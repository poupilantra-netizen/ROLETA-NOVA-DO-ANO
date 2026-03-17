import type { Request, Response, NextFunction } from 'express';
import { API_PREFIX } from '@shared/routes';

const BLOCKED_USER_AGENTS = [
  'curl',
  'wget',
  'python-requests',
  'httpie',
  'insomnia',
  'postman'
];

const ALLOWED_HOSTS = (process.env.ALLOWED_HOSTS || '').split(',').filter(Boolean);

const ALLOWED_ORIGINS = [
  process.env.FRONTEND_URL,
  ...ALLOWED_HOSTS.map(h => `https://${h}`),
  ...ALLOWED_HOSTS.map(h => `https://www.${h}`),
  process.env.REPL_SLUG ? `https://${process.env.REPL_SLUG}.${process.env.REPL_OWNER?.toLowerCase()}.repl.co` : null,
  process.env.REPLIT_DEV_DOMAIN ? `https://${process.env.REPLIT_DEV_DOMAIN}` : null,
  // Domínios de produção Replit
  process.env.REPLIT_DEPLOYMENT_DOMAIN ? `https://${process.env.REPLIT_DEPLOYMENT_DOMAIN}` : null,
  process.env.REPL_SLUG ? `https://${process.env.REPL_SLUG}.replit.app` : null,
  'http://localhost:5000',
  'http://0.0.0.0:5000'
].filter(Boolean) as string[];

// Log ALLOWED_HOSTS for debugging
console.log('[API Security] ALLOWED_HOSTS from env:', process.env.ALLOWED_HOSTS);

// Log allowed origins on startup for debugging
console.log('[API Security] Allowed origins:', ALLOWED_ORIGINS);

// Paths that should skip origin validation (server-to-server webhooks)
const WEBHOOK_PATHS = [
  `/api/${API_PREFIX}/d/hook`,  // SimplifyBR/BSPay deposit webhook
];

export function validateApiOrigin(req: Request, res: Response, next: NextFunction) {
  // Skip validation for GET requests and auth routes
  if (req.method === 'GET' || req.path.startsWith(`/api/${API_PREFIX}/u`)) {
    return next();
  }
  
  // Skip validation for webhook endpoints (server-to-server)
  if (WEBHOOK_PATHS.some(path => req.path === path || req.path.endsWith('/hook'))) {
    console.log(`[API Security] Webhook request allowed: ${req.path}`);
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
    // Check static allowed origins first
    const isValidOrigin = origin && ALLOWED_ORIGINS.some(allowed => origin.startsWith(allowed));
    const isValidReferer = referer && ALLOWED_ORIGINS.some(allowed => referer.startsWith(allowed));
    
    // Also allow any .replit.app domain (production deployments)
    const isReplitAppOrigin = origin && origin.match(/^https:\/\/[a-z0-9-]+\.replit\.app$/i);
    const isReplitAppReferer = referer && referer.match(/^https:\/\/[a-z0-9-]+\.replit\.app/i);

    // Allow same-host requests (custom domains — e.g. roletadapascoa.com)
    const requestHost = req.get('host') || '';
    const isSameHostOrigin = origin && requestHost && origin.includes(requestHost);
    const isSameHostReferer = referer && requestHost && referer.includes(requestHost);
    
    if (!isValidOrigin && !isValidReferer && !isReplitAppOrigin && !isReplitAppReferer && !isSameHostOrigin && !isSameHostReferer) {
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
