import type { Request, Response, NextFunction } from 'express';
import { sanitizeResponse, encryptPayload, createRef } from '../utils/crypto';

export function sanitizeApiResponse(req: Request, res: Response, next: NextFunction) {
  const originalJson = res.json.bind(res);
  
  res.json = function(data: any) {
    const sanitized = sanitizeResponse(data, true);
    return originalJson(sanitized);
  };
  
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
