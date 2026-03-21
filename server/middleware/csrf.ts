import type { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { ROUTES } from '@shared/routes';

declare module 'express-session' {
  interface SessionData {
    csrfToken?: string;
    csrfTokenExpires?: number;
  }
}

const CSRF_TOKEN_EXPIRY = 3600000;
const EXEMPT_PATHS = [
  ROUTES.auth.login,
  ROUTES.auth.register,
  ROUTES.auth.logout,
  '/api/user'
];

export function generateCSRFToken(req: Request): string {
  const token = crypto.randomBytes(32).toString('hex');
  
  if (req.session) {
    req.session.csrfToken = token;
    req.session.csrfTokenExpires = Date.now() + CSRF_TOKEN_EXPIRY;
  }
  
  return token;
}

export function csrfProtection(req: Request, res: Response, next: NextFunction) {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    return next();
  }
  
  const isExempt = EXEMPT_PATHS.some(path => req.path === path || req.path.startsWith(path + '/'));
  if (isExempt) {
    return next();
  }

  // Require CSRF only for admin routes — other routes are protected by session auth
  const requiresCsrf = req.path.includes('/adm/');
  if (!requiresCsrf) {
    return next();
  }
  
  const tokenFromHeader = req.headers['x-csrf-token'] as string;
  const tokenFromSession = req.session?.csrfToken;
  const tokenExpires = req.session?.csrfTokenExpires;
  
  if (!tokenFromHeader || !tokenFromSession) {
    return res.status(403).json({ message: 'Token CSRF ausente' });
  }
  
  if (tokenFromHeader !== tokenFromSession) {
    console.warn(`[CSRF] Token mismatch - IP: ${req.ip}, Path: ${req.path}`);
    return res.status(403).json({ message: 'Token CSRF inválido' });
  }
  
  if (tokenExpires && Date.now() > tokenExpires) {
    delete req.session.csrfToken;
    delete req.session.csrfTokenExpires;
    return res.status(403).json({ message: 'Token CSRF expirado' });
  }
  
  next();
}

export function refreshCSRFToken(req: Request, res: Response, next: NextFunction) {
  if (req.session && req.session.csrfToken) {
    const remaining = (req.session.csrfTokenExpires || 0) - Date.now();
    if (remaining < CSRF_TOKEN_EXPIRY / 2) {
      generateCSRFToken(req);
    }
  }
  next();
}
