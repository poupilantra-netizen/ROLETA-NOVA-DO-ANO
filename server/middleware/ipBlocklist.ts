import type { Request, Response, NextFunction } from 'express';

const BLOCKED_IPS = new Set([
  '136.111.203.8',
  '34.68.0.113',
  '35.192.213.80',
  '34.44.228.73',
  '34.42.50.202',
  '34.30.236.246',
  '35.188.33.28',
  '34.75.119.55',
  '34.60.174.245',
  '35.227.15.160',
  '35.224.23.137',
  '34.23.182.216',
  '34.26.99.240',
]);

if (process.env.BLOCKED_IPS) {
  process.env.BLOCKED_IPS.split(',').forEach(ip => {
    BLOCKED_IPS.add(ip.trim());
  });
}

function normalizeIp(ip: string): string {
  if (!ip) return '';
  let normalized = ip.trim();
  if (normalized.startsWith('::ffff:')) {
    normalized = normalized.substring(7);
  }
  return normalized;
}

export function addBlockedIp(ip: string): void {
  BLOCKED_IPS.add(normalizeIp(ip));
}

export function removeBlockedIp(ip: string): void {
  BLOCKED_IPS.delete(normalizeIp(ip));
}

export function isBlocked(ip: string): boolean {
  return BLOCKED_IPS.has(normalizeIp(ip));
}

export function getBlockedIps(): string[] {
  return Array.from(BLOCKED_IPS);
}

export function ipBlocklistMiddleware(req: Request, res: Response, next: NextFunction) {
  const clientIp = normalizeIp(req.ip || '');
  const forwardedFor = req.headers['x-forwarded-for'];
  const realIp = forwardedFor 
    ? normalizeIp(Array.isArray(forwardedFor) ? forwardedFor[0] : forwardedFor.split(',')[0])
    : clientIp;
  
  if (isBlocked(realIp) || isBlocked(clientIp)) {
    console.warn(`[IP-BLOCK] Blocked request from IP: ${realIp || clientIp}`);
    return res.status(403).json({ message: 'Acesso negado' });
  }
  
  next();
}
