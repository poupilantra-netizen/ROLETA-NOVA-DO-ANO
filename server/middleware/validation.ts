import { Request, Response, NextFunction } from "express";
import { z, ZodSchema } from "zod";
import crypto from "crypto";
import { verifyTwoFactorCode } from "../services/twoFactor";

const PROTECTED_ADMIN_ID = process.env.PROTECTED_ADMIN_ID ? parseInt(process.env.PROTECTED_ADMIN_ID, 10) : null;
const ADMIN_2FA_SECRET = process.env.ADMIN_2FA_SECRET || null;

function isProtectedAdmin(userId: number): boolean {
  return PROTECTED_ADMIN_ID !== null && userId === PROTECTED_ADMIN_ID;
}

function getAdmin2FASecret(userId: number): string | null {
  if (isProtectedAdmin(userId) && ADMIN_2FA_SECRET) {
    return ADMIN_2FA_SECRET;
  }
  return null;
}

function isAdmin2FAEnabled(userId: number): boolean {
  return isProtectedAdmin(userId) && ADMIN_2FA_SECRET !== null;
}

export function validateBody<T extends ZodSchema>(schema: T) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    
    if (!result.success) {
      return res.status(400).json({
        message: "Dados inválidos",
        errors: result.error.flatten().fieldErrors,
      });
    }

    req.body = result.data;
    next();
  };
}

export function validateParams<T extends ZodSchema>(schema: T) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.params);
    
    if (!result.success) {
      return res.status(400).json({
        message: "Parâmetros inválidos",
        errors: result.error.flatten().fieldErrors,
      });
    }

    req.params = result.data;
    next();
  };
}

export function validateQuery<T extends ZodSchema>(schema: T) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.query);
    
    if (!result.success) {
      return res.status(400).json({
        message: "Query inválida",
        errors: result.error.flatten().fieldErrors,
      });
    }

    req.query = result.data;
    next();
  };
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.isAuthenticated()) {
    return res.sendStatus(401);
  }
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.isAuthenticated()) {
    return res.sendStatus(401);
  }
  
  const user = req.user as any;
  if (!user.isAdmin && user.role !== "admin") {
    return res.sendStatus(403);
  }
  next();
}

export function requireAffiliate(req: Request, res: Response, next: NextFunction) {
  if (!req.isAuthenticated()) {
    return res.sendStatus(401);
  }
  
  const user = req.user as any;
  if (user.role !== "affiliate" && user.role !== "manager" && user.role !== "admin") {
    return res.sendStatus(403);
  }
  next();
}

const idParamSchema = z.object({
  id: z.string().regex(/^\d+$/, "ID deve ser um número").transform(Number),
});

export const validateIdParam = validateParams(idParamSchema);

export function sanitizeInput(input: string): string {
  if (typeof input !== "string") return input;
  return input
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, 1000);
}

export function rateLimitKey(req: Request): string {
  const ip = req.ip || req.socket.remoteAddress || "unknown";
  const userId = (req.user as any)?.id || "anonymous";
  return `${ip}:${userId}`;
}

// ============================================
// WEBHOOK VERIFICATION (HMAC)
// ============================================

export function verifyWebhookSignature(secretKey: string, headerName: string = "x-webhook-signature") {
  return (req: Request, res: Response, next: NextFunction) => {
    const signature = req.headers[headerName.toLowerCase()] as string;
    
    if (!signature) {
      console.warn(`[SECURITY] Webhook sem assinatura de ${req.ip}`);
      return res.status(401).json({ message: "Assinatura de webhook ausente" });
    }

    const rawBody = (req as any).rawBody;
    if (!rawBody) {
      console.warn(`[SECURITY] Webhook sem rawBody de ${req.ip}`);
      return res.status(400).json({ message: "Body não disponível para verificação" });
    }

    const expectedSignature = crypto
      .createHmac("sha256", secretKey)
      .update(rawBody)
      .digest("hex");

    // Handle length mismatch (timingSafeEqual requires same length)
    const sigBuffer = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expectedSignature);
    
    if (sigBuffer.length !== expectedBuffer.length) {
      console.warn(`[SECURITY] Assinatura de webhook com tamanho inválido de ${req.ip}`);
      return res.status(401).json({ message: "Assinatura de webhook inválida" });
    }

    const isValid = crypto.timingSafeEqual(sigBuffer, expectedBuffer);

    if (!isValid) {
      console.warn(`[SECURITY] Assinatura de webhook inválida de ${req.ip}`);
      return res.status(401).json({ message: "Assinatura de webhook inválida" });
    }

    next();
  };
}

// Verificação de IP para webhooks (lista branca)
export function verifyWebhookIP(allowedIPs: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const clientIP = req.ip || req.socket.remoteAddress || "";
    
    // Se lista vazia, aceitar qualquer IP (para desenvolvimento)
    if (allowedIPs.length === 0) {
      return next();
    }

    const isAllowed = allowedIPs.some(ip => 
      clientIP === ip || 
      clientIP.endsWith(ip) || 
      (ip.includes("/") && isIPInRange(clientIP, ip))
    );

    if (!isAllowed) {
      console.warn(`[SECURITY] Webhook de IP não autorizado: ${clientIP}`);
      return res.status(403).json({ message: "IP não autorizado" });
    }

    next();
  };
}

// Verificar se IP está em um range CIDR (simplificado)
function isIPInRange(ip: string, cidr: string): boolean {
  // Implementação básica - em produção usar biblioteca especializada
  const [range, bits] = cidr.split("/");
  if (!bits) return ip === range;
  
  // Simplificado: apenas verifica prefixo
  const prefix = range.split(".").slice(0, parseInt(bits) / 8).join(".");
  return ip.startsWith(prefix);
}

// Rate limiter específico para webhooks (mais restritivo)
export function webhookRateLimit(maxRequests: number = 100, windowMs: number = 60000) {
  const requests = new Map<string, { count: number; resetTime: number }>();

  return (req: Request, res: Response, next: NextFunction) => {
    const clientIP = req.ip || req.socket.remoteAddress || "unknown";
    const now = Date.now();

    const record = requests.get(clientIP);
    
    if (!record || now > record.resetTime) {
      requests.set(clientIP, { count: 1, resetTime: now + windowMs });
      return next();
    }

    if (record.count >= maxRequests) {
      console.warn(`[SECURITY] Webhook rate limit excedido para ${clientIP}`);
      return res.status(429).json({ message: "Rate limit excedido" });
    }

    record.count++;
    next();
  };
}

// Log de auditoria para ações sensíveis
export function auditLog(action: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = req.user as any;
    const ip = req.ip || req.socket.remoteAddress;
    const timestamp = new Date().toISOString();
    
    console.log(JSON.stringify({
      type: "AUDIT",
      action,
      timestamp,
      userId: user?.id || null,
      username: user?.username || null,
      isAdmin: user?.isAdmin || false,
      ip,
      method: req.method,
      path: req.path,
      userAgent: req.headers["user-agent"],
    }));

    next();
  };
}

// Rate limit para tentativas de 2FA invalidas
const twoFactorAttempts = new Map<number, { count: number; blockedUntil: number }>();

// Middleware para exigir 2FA em operacoes sensiveis (admin)
export function require2FA(req: Request, res: Response, next: NextFunction) {
  const user = req.user as any;
  
  if (!user || !user.isAdmin) {
    return res.status(403).json({ message: "Acesso negado" });
  }

  const is2FAEnabled = isProtectedAdmin(user.id) 
    ? isAdmin2FAEnabled(user.id) 
    : (user.twoFactorEnabled && user.twoFactorSecret);

  const secret = isProtectedAdmin(user.id)
    ? getAdmin2FASecret(user.id)
    : user.twoFactorSecret;

  if (!is2FAEnabled || !secret) {
    console.warn(`[SECURITY] Admin ${user.username} sem 2FA acessando operacao sensivel`);
    return next();
  }

  // Verificar se usuario esta bloqueado por tentativas invalidas
  const now = Date.now();
  const attempts = twoFactorAttempts.get(user.id);
  if (attempts && attempts.blockedUntil > now) {
    const remainingSeconds = Math.ceil((attempts.blockedUntil - now) / 1000);
    console.warn(`[SECURITY] Admin ${user.username} bloqueado por tentativas 2FA invalidas`);
    return res.status(429).json({ 
      message: `Muitas tentativas invalidas. Tente novamente em ${remainingSeconds} segundos.`,
      requires2FA: true,
      blockedSeconds: remainingSeconds
    });
  }

  // Verificar codigo 2FA no header ou body
  const code = req.headers["x-2fa-code"] as string || req.body?.twoFactorCode;
  
  if (!code) {
    return res.status(428).json({ 
      message: "Codigo 2FA obrigatorio para esta operacao",
      requires2FA: true 
    });
  }

  const isValid = verifyTwoFactorCode(secret, code);
  
  if (!isValid) {
    // Incrementar contador de tentativas invalidas
    const current = twoFactorAttempts.get(user.id) || { count: 0, blockedUntil: 0 };
    current.count++;
    
    // Bloquear apos 5 tentativas por 5 minutos
    if (current.count >= 5) {
      current.blockedUntil = now + (5 * 60 * 1000);
      current.count = 0;
      console.warn(`[SECURITY] Admin ${user.username} bloqueado por 5 minutos - muitas tentativas 2FA`);
    }
    
    twoFactorAttempts.set(user.id, current);
    
    return res.status(401).json({ 
      message: "Codigo 2FA invalido",
      requires2FA: true,
      attemptsRemaining: 5 - current.count
    });
  }

  // Limpar tentativas apos sucesso
  twoFactorAttempts.delete(user.id);
  
  // Log de auditoria
  console.log(JSON.stringify({
    type: "AUDIT",
    action: "2FA_VERIFIED",
    timestamp: new Date().toISOString(),
    userId: user.id,
    username: user.username,
    ip: req.ip || req.socket.remoteAddress,
    path: req.path,
  }));

  next();
}
