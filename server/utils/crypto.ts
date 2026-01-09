import crypto from 'crypto';

const SECRET_KEY = process.env.ID_ENCRYPTION_KEY || crypto.randomBytes(32).toString('hex');
const RESPONSE_KEY = process.env.RESPONSE_ENCRYPTION_KEY || crypto.randomBytes(32).toString('hex');
const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;

// Get the key for frontend decryption (first 16 chars of hash, rotates daily)
export function getResponseKeyHint(): string {
  const date = new Date().toISOString().split('T')[0];
  return crypto.createHash('sha256').update(RESPONSE_KEY + date).digest('hex').slice(0, 8);
}

export function encryptId(id: number): string {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, Buffer.from(SECRET_KEY.padEnd(32).slice(0, 32)), iv);
  
  let encrypted = cipher.update(id.toString(), 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  const authTag = cipher.getAuthTag();
  
  return iv.toString('hex') + ':' + authTag.toString('hex') + ':' + encrypted;
}

export function decryptId(encryptedId: string): number | null {
  try {
    const parts = encryptedId.split(':');
    if (parts.length !== 3) return null;
    
    const iv = Buffer.from(parts[0], 'hex');
    const authTag = Buffer.from(parts[1], 'hex');
    const encrypted = parts[2];
    
    const decipher = crypto.createDecipheriv(ALGORITHM, Buffer.from(SECRET_KEY.padEnd(32).slice(0, 32)), iv);
    decipher.setAuthTag(authTag);
    
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    const id = parseInt(decrypted, 10);
    return isNaN(id) ? null : id;
  } catch {
    return null;
  }
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

// Encrypt entire response payload
export function encryptPayload(data: any): { encrypted: string; iv: string; tag: string } {
  const iv = crypto.randomBytes(IV_LENGTH);
  const key = Buffer.from(RESPONSE_KEY.padEnd(32).slice(0, 32));
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  
  const jsonStr = JSON.stringify(data);
  let encrypted = cipher.update(jsonStr, 'utf8', 'base64');
  encrypted += cipher.final('base64');
  
  const authTag = cipher.getAuthTag();
  
  return {
    encrypted,
    iv: iv.toString('base64'),
    tag: authTag.toString('base64')
  };
}

// Decrypt response payload (for testing/debugging)
export function decryptPayload(encrypted: string, iv: string, tag: string): any {
  try {
    const key = Buffer.from(RESPONSE_KEY.padEnd(32).slice(0, 32));
    const decipher = crypto.createDecipheriv(ALGORITHM, key, Buffer.from(iv, 'base64'));
    decipher.setAuthTag(Buffer.from(tag, 'base64'));
    
    let decrypted = decipher.update(encrypted, 'base64', 'utf8');
    decrypted += decipher.final('utf8');
    
    return JSON.parse(decrypted);
  } catch {
    return null;
  }
}

// Sensitive fields to always remove from responses
const SENSITIVE_FIELDS = [
  'password',
  'twoFactorSecret',
  'twoFactorBackupCodes',
  'sessionId',
  'clientSecret',
  'apiKey',
  'secretKey',
  'privateKey',
  'refreshToken',
  'accessToken',
  'internalNotes',
  'debugInfo'
];

// Fields that should be removed entirely from user-facing responses
const OBSCURE_FIELDS = [
  'userId',
  'referredBy',
  'bspayTransactionId',
  'simplifyTransactionId',
  'externalId',
  'pixKey',
  'cpf',
  'isGhostUser',
  'isGhostDeposit',
  'isSkipped',
  'targetId'
];

// ID field patterns that should be encrypted (not just removed)
const ID_FIELDS = [
  'id',
  'transactionId',
  'withdrawalId',
  'depositId',
  'spinId',
  'affiliateId',
  'managerId',
  'commissionId',
  'configId'
];

// Sanitize any object by removing sensitive fields and optionally encrypting IDs
export function sanitizeResponse(data: any, encryptIds: boolean = true): any {
  if (data === null || data === undefined) return data;
  
  if (Array.isArray(data)) {
    return data.map(item => sanitizeResponse(item, encryptIds));
  }
  
  if (typeof data === 'object' && data !== null) {
    const sanitized: any = {};
    
    for (const [key, value] of Object.entries(data)) {
      // Skip sensitive fields entirely
      if (SENSITIVE_FIELDS.includes(key)) continue;
      
      // Remove obscure fields from user-facing responses
      if (OBSCURE_FIELDS.includes(key)) continue;
      
      // Encrypt any ID field if it's a number
      if (ID_FIELDS.includes(key) && typeof value === 'number' && encryptIds) {
        sanitized[key] = encryptId(value);
        continue;
      }
      
      // Also encrypt fields ending with 'Id' that are numbers
      if (key.endsWith('Id') && typeof value === 'number' && encryptIds) {
        sanitized[key] = encryptId(value);
        continue;
      }
      
      // Recursively sanitize nested objects
      if (typeof value === 'object' && value !== null) {
        sanitized[key] = sanitizeResponse(value, encryptIds);
      } else {
        sanitized[key] = value;
      }
    }
    
    return sanitized;
  }
  
  return data;
}

// Create a hash reference from multiple fields (for React keys)
export function createRef(...args: any[]): string {
  const str = args.map(a => String(a)).join(':');
  return hashToken(str).slice(0, 12);
}
