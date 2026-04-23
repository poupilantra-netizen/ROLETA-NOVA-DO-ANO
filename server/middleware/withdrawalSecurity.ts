import { createHmac, createHash, timingSafeEqual, randomBytes } from "crypto";
import type { Request, Response, NextFunction } from "express";
import { db } from "../db";
import { withdrawalSessions } from "@shared/schema";
import { eq, lt } from "drizzle-orm";

// ─── Constantes ──────────────────────────────────────────────────────────────

const APPROVAL_PASSWORD_HASH = createHash("sha256")
  .update(process.env.WITHDRAWAL_APPROVAL_KEY || "SAQUE_APROVADO_2026")
  .digest("hex");

const HMAC_KEY = process.env.WITHDRAWAL_HMAC_KEY || "copa-saque-hmac-2026";

// Layer 2 — Anti-replay: aceita tokens gerados dentro de ±60 segundos
const TIMESTAMP_TOLERANCE_MS = 60 * 1000;
// Guarda nonces usados por 3 minutos (para cleanup)
const NONCE_CLEANUP_TTL_MS = 3 * 60 * 1000;

// Layer 1 — Brute-force: max 5 tentativas erradas em janela de 10 min → bloqueia por 10 min
const APPROVAL_MAX_ATTEMPTS = 5;
const APPROVAL_WINDOW_MS    = 10 * 60 * 1000;
const APPROVAL_BLOCK_MS     = 10 * 60 * 1000;

// Layer 3 — Rate limit de aprovações CONCLUÍDAS: max 5 por minuto
const APPROVAL_RATE_MAX        = 5;
const APPROVAL_RATE_WINDOW_MS  = 60 * 1000;

// ─── Stores in-memory ────────────────────────────────────────────────────────

const usedNonces = new Map<string, number>();

interface BFRecord { count: number; windowStart: number; blockedUntil?: number }
const approvalBruteForce = new Map<string, BFRecord>();

interface RLRecord { count: number; windowStart: number }
const approvalRateLimit = new Map<string, RLRecord>();

// ─── Cleanup ─────────────────────────────────────────────────────────────────

function cleanupNonces() {
  const now = Date.now();
  for (const [nonce, ts] of Array.from(usedNonces)) {
    if (now - ts > NONCE_CLEANUP_TTL_MS) usedNonces.delete(nonce);
  }
}

// ─── Layer 2: Anti-replay — Token gerado pelo servidor com timestamp + nonce + HMAC ───

export function generateApproveToken(adminId: number): string {
  const timestamp = Date.now().toString();
  const nonce = randomBytes(16).toString("hex");
  const payload = `${adminId}:${timestamp}:${nonce}`;
  const sig = createHmac("sha256", HMAC_KEY).update(payload).digest("hex");
  return Buffer.from(`${payload}:${sig}`).toString("base64url");
}

type TokenVerifyResult =
  | { valid: true }
  | { valid: false; reason: "expired" | "replay" | "invalid" };

export function verifyApproveToken(token: string, adminId: number): TokenVerifyResult {
  try {
    cleanupNonces();
    const decoded = Buffer.from(token, "base64url").toString("utf8");
    const parts = decoded.split(":");
    if (parts.length !== 4) return { valid: false, reason: "invalid" };

    const [tokenAdminId, timestamp, nonce, sig] = parts;
    if (parseInt(tokenAdminId) !== adminId) return { valid: false, reason: "invalid" };

    const now = Date.now();
    const ts = parseInt(timestamp);
    if (isNaN(ts) || Math.abs(now - ts) > TIMESTAMP_TOLERANCE_MS) {
      return { valid: false, reason: "expired" };
    }

    // Nonce já usado → replay detectado
    if (usedNonces.has(nonce)) return { valid: false, reason: "replay" };

    // Verificar HMAC com timingSafeEqual
    const payload = `${tokenAdminId}:${timestamp}:${nonce}`;
    const expectedSig = createHmac("sha256", HMAC_KEY).update(payload).digest("hex");
    const sigBuf = Buffer.from(sig, "hex");
    const expBuf = Buffer.from(expectedSig, "hex");
    if (sigBuf.length !== expBuf.length) return { valid: false, reason: "invalid" };
    if (!timingSafeEqual(sigBuf, expBuf)) return { valid: false, reason: "invalid" };

    // Marcar nonce como usado
    usedNonces.set(nonce, now);
    return { valid: true };
  } catch {
    return { valid: false, reason: "invalid" };
  }
}

// ─── Layer 1: Brute-force na senha ───────────────────────────────────────────

/** Retorna se o IP está bloqueado e quantos segundos faltam */
export function checkApprovalBruteForce(ip: string): { blocked: boolean; remaining?: number } {
  const now = Date.now();
  const record = approvalBruteForce.get(ip);
  if (!record) return { blocked: false };

  // Se há bloqueio ativo
  if (record.blockedUntil && now < record.blockedUntil) {
    return { blocked: true, remaining: Math.ceil((record.blockedUntil - now) / 1000) };
  }

  // Bloqueio expirou → limpar
  if (record.blockedUntil && now >= record.blockedUntil) {
    approvalBruteForce.delete(ip);
    return { blocked: false };
  }

  // Janela de tentativas expirou sem bloqueio → limpar
  if (now - record.windowStart > APPROVAL_WINDOW_MS) {
    approvalBruteForce.delete(ip);
    return { blocked: false };
  }

  return { blocked: false };
}

/**
 * Registra uma tentativa de senha errada.
 * Retorna { attemptsLeft, blockedFor? }.
 * blockedFor (segundos) só presente quando acabou de ser bloqueado agora.
 */
export function recordFailedApprovalAttempt(
  ip: string,
): { attemptsLeft: number; blockedFor?: number } {
  const now = Date.now();
  const existing = approvalBruteForce.get(ip);

  let record: BFRecord;

  if (!existing || now - existing.windowStart > APPROVAL_WINDOW_MS) {
    record = { count: 1, windowStart: now };
  } else {
    record = { ...existing, count: existing.count + 1 };
  }

  if (record.count >= APPROVAL_MAX_ATTEMPTS) {
    record.blockedUntil = now + APPROVAL_BLOCK_MS;
    approvalBruteForce.set(ip, record);
    return { attemptsLeft: 0, blockedFor: Math.ceil(APPROVAL_BLOCK_MS / 1000) };
  }

  approvalBruteForce.set(ip, record);
  return { attemptsLeft: APPROVAL_MAX_ATTEMPTS - record.count };
}

export function clearApprovalBruteForce(ip: string) {
  approvalBruteForce.delete(ip);
}

// ─── Layer 3: Rate limit de aprovações BEM-SUCEDIDAS ─────────────────────────

/**
 * Deve ser chamado apenas APÓS a aprovação ser concluída com sucesso.
 * Retorna se a aprovação pode prosseguir e quantos segundos faltam para liberar.
 */
export function checkAndIncrementApprovalRateLimit(ip: string): { allowed: boolean; remaining?: number } {
  const now = Date.now();
  const record = approvalRateLimit.get(ip);

  if (!record || now - record.windowStart > APPROVAL_RATE_WINDOW_MS) {
    // Nova janela
    approvalRateLimit.set(ip, { count: 1, windowStart: now });
    return { allowed: true };
  }

  if (record.count >= APPROVAL_RATE_MAX) {
    const remaining = Math.ceil((record.windowStart + APPROVAL_RATE_WINDOW_MS - now) / 1000);
    return { allowed: false, remaining: remaining > 0 ? remaining : 1 };
  }

  record.count++;
  approvalRateLimit.set(ip, record);
  return { allowed: true };
}

// ─── Senha de aprovação ───────────────────────────────────────────────────────

export function verifyApprovalPassword(password: string): boolean {
  const hash = createHash("sha256").update(password).digest("hex");
  const a = Buffer.from(hash, "hex");
  const b = Buffer.from(APPROVAL_PASSWORD_HASH, "hex");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

// ─── Sessão 2FA de saques ─────────────────────────────────────────────────────

export async function hasActiveWithdrawalSession(adminId: number): Promise<{ active: boolean; expiresAt?: Date }> {
  const now = new Date();
  await db.delete(withdrawalSessions).where(lt(withdrawalSessions.expiresAt, now));
  const [session] = await db
    .select()
    .from(withdrawalSessions)
    .where(eq(withdrawalSessions.adminId, adminId))
    .limit(1);
  if (!session) return { active: false };
  return { active: true, expiresAt: session.expiresAt };
}

export async function createWithdrawalSession(adminId: number): Promise<Date> {
  const now = new Date();
  await db.delete(withdrawalSessions).where(lt(withdrawalSessions.expiresAt, now));
  await db.delete(withdrawalSessions).where(eq(withdrawalSessions.adminId, adminId));
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
  await db.insert(withdrawalSessions).values({ adminId, expiresAt });
  return expiresAt;
}

export async function requireWithdrawal2FASession(req: Request, res: Response, next: NextFunction) {
  const user = req.user as any;
  if (!user || !user.isAdmin) {
    return res.status(403).json({ message: "Acesso negado" });
  }
  const result = await hasActiveWithdrawalSession(user.id);
  if (!result.active) {
    return res.status(428).json({
      message: "Sessao 2FA de saque expirada. Verifique novamente.",
      requiresWd2FA: true,
    });
  }
  next();
}

export function detectPixKeyTypeForSimplify(pixKey: string): "cpf" | "cnpj" | "email" | "phone" | "random" {
  if (!pixKey) return "cpf";
  const cleaned = pixKey.replace(/\D/g, "");
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(pixKey)) return "email";
  if (/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(pixKey)) return "random";
  if (cleaned.length === 14) return "cnpj";
  if (cleaned.length === 11 && /^[1-9]/.test(cleaned[0])) {
    const first = parseInt(cleaned[0]);
    if (first >= 1 && first <= 9 && !cleaned.startsWith("0")) {
      const possiblePhone = cleaned;
      if (possiblePhone.length === 11 && parseInt(possiblePhone[2]) >= 6) return "phone";
    }
    return "cpf";
  }
  return "cpf";
}
