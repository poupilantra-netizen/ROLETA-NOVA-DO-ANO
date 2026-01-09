import type { Request, Response, NextFunction } from 'express';
import { sanitizeResponse, encryptPayload, createRef } from '../utils/crypto';

export function sanitizeApiResponse(req: Request, res: Response, next: NextFunction) {
  const originalJson = res.json.bind(res);
  const originalSend = res.send.bind(res);
  
  res.json = function(data: any) {
    const sanitized = sanitizeResponse(data, true);
    return originalJson(sanitized);
  };
  
  // Also wrap res.send for JSON objects
  res.send = function(data: any) {
    // If it's an object or array (not string/buffer), sanitize it
    if (data && typeof data === 'object' && !Buffer.isBuffer(data)) {
      // Preserve array structure - sanitize each item but keep as array
      if (Array.isArray(data)) {
        const sanitizedArray = data.map(item => sanitizeResponse(item, true));
        return originalJson(sanitizedArray);
      }
      const sanitized = sanitizeResponse(data, true);
      return originalJson(sanitized);
    }
    return originalSend(data);
  } as any;
  
  next();
}

export function encryptApiResponse(req: Request, res: Response, next: NextFunction) {
  const originalJson = res.json.bind(res);
  
  res.json = function(data: any) {
    const sanitized = sanitizeResponse(data, true);
    const encrypted = encryptPayload(sanitized);
    
    return originalJson({
      _encrypted: true,
      data: encrypted.encrypted,
      iv: encrypted.iv,
      tag: encrypted.tag
    });
  };
  
  next();
}

export { sanitizeResponse, createRef };
