import type { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';

interface ActionToken {
  token: string;
  action: string;
  targetId: string;
  userId: number;
  ip: string;
  userAgent: string;
  expiresAt: number;
  used: boolean;
}

const actionTokens = new Map<string, ActionToken>();
const TOKEN_EXPIRY_MS = 5 * 60 * 1000;

function cleanupExpiredTokens() {
  const now = Date.now();
  for (const [key, token] of actionTokens.entries()) {
    if (token.expiresAt < now || token.used) {
      actionTokens.delete(key);
    }
  }
}

setInterval(cleanupExpiredTokens, 60000);

export function generateActionToken(
  action: string,
  targetId: string,
  userId: number,
  ip: string,
  userAgent: string
): string {
  const token = crypto.randomBytes(32).toString('hex');
  
  actionTokens.set(token, {
    token,
    action,
    targetId,
    userId,
    ip,
    userAgent: userAgent.substring(0, 100),
    expiresAt: Date.now() + TOKEN_EXPIRY_MS,
    used: false,
  });
  
  return token;
}

export function validateActionToken(
  token: string,
  action: string,
  targetId: string,
  userId: number,
  ip: string
): { valid: boolean; error?: string } {
  const stored = actionTokens.get(token);
  
  if (!stored) {
    return { valid: false, error: 'Token de ação inválido ou expirado' };
  }
  
  if (stored.used) {
    actionTokens.delete(token);
    return { valid: false, error: 'Token já foi utilizado' };
  }
  
  if (stored.expiresAt < Date.now()) {
    actionTokens.delete(token);
    return { valid: false, error: 'Token expirado' };
  }
  
  if (stored.action !== action) {
    return { valid: false, error: 'Ação não corresponde ao token' };
  }
  
  if (stored.targetId !== targetId) {
    return { valid: false, error: 'ID do alvo não corresponde ao token' };
  }
  
  if (stored.userId !== userId) {
    return { valid: false, error: 'Usuário não corresponde ao token' };
  }
  
  if (stored.ip !== ip) {
    console.warn(`[ActionToken] IP mismatch - Token IP: ${stored.ip}, Request IP: ${ip}`);
  }
  
  stored.used = true;
  actionTokens.delete(token);
  
  return { valid: true };
}

export function requireActionToken(action: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const token = req.headers['x-action-token'] as string;
    const user = req.user as any;
    
    if (!token) {
      return res.status(403).json({ 
        message: 'Token de ação obrigatório',
        requiresActionToken: true 
      });
    }
    
    const targetId = req.params.id || req.params.userId || req.body?.id;
    
    if (!targetId) {
      return res.status(400).json({ message: 'ID do alvo não encontrado' });
    }
    
    const result = validateActionToken(
      token,
      action,
      targetId.toString(),
      user.id,
      req.ip || ''
    );
    
    if (!result.valid) {
      console.warn(`[ActionToken] Validation failed - Action: ${action}, User: ${user.id}, Error: ${result.error}`);
      return res.status(403).json({ 
        message: result.error,
        requiresActionToken: true 
      });
    }
    
    next();
  };
}

export function hideAdminRoutesFromNonAdmins(req: Request, res: Response, next: NextFunction) {
  const user = req.user as any;
  
  if (!user || !user.isAdmin) {
    return res.status(404).json({ message: 'Rota não encontrada' });
  }
  
  next();
}
