import { createHmac, createHash, timingSafeEqual, randomBytes } from "crypto";
import type { Request, Response, NextFunction } from "express";
import { db } from "../db";
import { withdrawalSessions } from "@shared/schema";
import { eq, lt } from "drizzle-orm";

const APPROVAL_PASSWORD_HASH = createHash("sha256")
  .update(process.env.WITHDRAWAL_APPROVAL_KEY || "SAQUE_APROVADO_2026")
  .digest("hex");

const HMAC_KEY = process.env.WITHDRAWAL_HMAC_KEY || "copa-saque-hmac-2026";

const TOKEN_TTL_MS = 3 * 60 * 1000;

const usedNonces = new Map<string, number>();

const approvalBruteForce = new Map<string, { count: number; resetAt: number }>();
const APPROVAL_MAX_ATTEMPTS = 5;
const APPROVAL_BLOCK_MS = 15 * 60 * 1000;

const approvalRateLimit = new Map<string, { count: number; windowStart: number }>();
const APPROVAL_RATE_MAX = 5;
const APPROVAL_RATE_WINDOW_MS = 60 * 1000;

function cleanupNonces() {
  const now = Date.now();
  for (const [nonce, ts] of Array.from(usedNonces)) {
    if (now - ts > TOKEN_TTL_MS * 2) usedNonces.delete(nonce);
  }
}

export function generateApproveToken(adminId: number): string {
  const timestamp = Date.now().toString();
  const nonce = randomBytes(16).toString("hex");
  const payload = `${adminId}:${timestamp}:${nonce}`;
  const sig = createHmac("sha256", HMAC_KEY).update(payload).digest("hex");
  return Buffer.from(`${payload}:${sig}`).toString("base64url");
}

export function verifyApproveToken(token: string, adminId: number): boolean {
  try {
    cleanupNonces();
    const decoded = Buffer.from(token, "base64url").toString("utf8");
    const parts = decoded.split(":");
    if (parts.length !== 4) return false;
    const [tokenAdminId, timestamp, nonce, sig] = parts;
    if (parseInt(tokenAdminId) !== adminId) return false;
    const now = Date.now();
    const ts = parseInt(timestamp);
    if (isNaN(ts) || now - ts > TOKEN_TTL_MS) return false;
    if (usedNonces.has(nonce)) return false;
    const payload = `${tokenAdminId}:${timestamp}:${nonce}`;
    const expectedSig = createHmac("sha256", HMAC_KEY).update(payload).digest("hex");
    const sigBuf = Buffer.from(sig, "hex");
    const expBuf = Buffer.from(expectedSig, "hex");
    if (sigBuf.length !== expBuf.length) return false;
    if (!timingSafeEqual(sigBuf, expBuf)) return false;
    usedNonces.set(nonce, now);
    return true;
  } catch {
    return false;
  }
}

export function verifyApprovalPassword(password: string): boolean {
  const hash = createHash("sha256").update(password).digest("hex");
  const a = Buffer.from(hash, "hex");
  const b = Buffer.from(APPROVAL_PASSWORD_HASH, "hex");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function checkApprovalBruteForce(ip: string): { blocked: boolean; remaining?: number; attemptsLeft?: number } {
  const now = Date.now();
  const record = approvalBruteForce.get(ip);
  if (record && now < record.resetAt) {
    return { blocked: true, remaining: Math.ceil((record.resetAt - now) / 1000) };
  }
  if (record && now >= record.resetAt) {
    approvalBruteForce.delete(ip);
  }
  return { blocked: false };
}

export function recordFailedApprovalAttempt(ip: string): number {
  const now = Date.now();
  const record = approvalBruteForce.get(ip) || { count: 0, resetAt: 0 };
  if (now >= record.resetAt) record.count = 0;
  record.count++;
  if (record.count >= APPROVAL_MAX_ATTEMPTS) {
    record.resetAt = now + APPROVAL_BLOCK_MS;
    approvalBruteForce.set(ip, record);
    return 0;
  }
  record.resetAt = now + APPROVAL_BLOCK_MS;
  approvalBruteForce.set(ip, record);
  return APPROVAL_MAX_ATTEMPTS - record.count;
}

export function clearApprovalBruteForce(ip: string) {
  approvalBruteForce.delete(ip);
}

export function checkApprovalRateLimit(ip: string): boolean {
  const now = Date.now();
  const record = approvalRateLimit.get(ip) || { count: 0, windowStart: now };
  if (now - record.windowStart > APPROVAL_RATE_WINDOW_MS) {
    record.count = 1;
    record.windowStart = now;
    approvalRateLimit.set(ip, record);
    return true;
  }
  if (record.count >= APPROVAL_RATE_MAX) return false;
  record.count++;
  approvalRateLimit.set(ip, record);
  return true;
}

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
