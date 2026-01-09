import type { Request, Response, NextFunction } from 'express';

const BLOCKED_USER_AGENTS = [
  'curl',
  'wget',
  'python-requests',
  'httpie',
  'insomnia'
];

const ALLOWED_ORIGINS = [
  process.env.FRONTEND_URL,
  process.env.REPL_SLUG ? `https://${process.env.REPL_SLUG}.${process.env.REPL_OWNER?.toLowerCase()}.repl.co` : null,
  'http://localhost:5000',
  'http://0.0.0.0:5000'
].filter(Boolean) as string[];

export function validateApiOrigin(req: Request, res: Response, next: NextFunction) {
  if (req.method === 'GET' || req.path.startsWith('/api/auth')) {
    return next();
  }
  
  const origin = req.headers.origin;
  const referer = req.headers.referer;
  const userAgent = (req.headers['user-agent'] || '').toLowerCase();
  
  const isBlockedAgent = BLOCKED_USER_AGENTS.some(agent => userAgent.includes(agent));
  
  if (isBlockedAgent && process.env.NODE_ENV === 'production') {
    console.warn(`[SECURITY] Blocked request from user-agent: ${userAgent}, IP: ${req.ip}`);
    return res.status(403).json({ message: 'Acesso negado' });
  }
  
  if (process.env.NODE_ENV === 'production') {
    const isValidOrigin = origin && ALLOWED_ORIGINS.some(allowed => origin.startsWith(allowed));
    const isValidReferer = referer && ALLOWED_ORIGINS.some(allowed => referer.startsWith(allowed));
    
    if (!isValidOrigin && !isValidReferer) {
      console.warn(`[SECURITY] Invalid origin/referer - Origin: ${origin}, Referer: ${referer}, IP: ${req.ip}`);
      return res.status(403).json({ message: 'Origem não autorizada' });
    }
  }
  
  next();
}

export function addSecurityHeaders(req: Request, res: Response, next: NextFunction) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  
  next();
}
