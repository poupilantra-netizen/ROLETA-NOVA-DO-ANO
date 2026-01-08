import * as OTPAuth from "otpauth";
import crypto from "crypto";

const APP_NAME = "ROLETA 2026";

export function generateTwoFactorSecret(username: string): {
  secret: string;
  otpauthUrl: string;
} {
  const totp = new OTPAuth.TOTP({
    issuer: APP_NAME,
    label: username,
    algorithm: "SHA1",
    digits: 6,
    period: 30,
    secret: new OTPAuth.Secret({ size: 20 }),
  });

  return {
    secret: totp.secret.base32,
    otpauthUrl: totp.toString(),
  };
}

export function verifyTwoFactorCode(secret: string, code: string): boolean {
  try {
    const totp = new OTPAuth.TOTP({
      issuer: APP_NAME,
      label: "user",
      algorithm: "SHA1",
      digits: 6,
      period: 30,
      secret: OTPAuth.Secret.fromBase32(secret),
    });

    // Window 2 = permite códigos até 60 segundos antes/depois (para drift de relógio)
    const delta = totp.validate({ token: code, window: 2 });
    return delta !== null;
  } catch {
    return false;
  }
}

export function generateBackupCodes(count: number = 8): string[] {
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    const code = crypto.randomBytes(4).toString("hex").toUpperCase();
    const formatted = `${code.slice(0, 4)}-${code.slice(4)}`;
    codes.push(formatted);
  }
  return codes;
}

export function hashBackupCode(code: string): string {
  return crypto.createHash("sha256").update(code.replace("-", "").toUpperCase()).digest("hex");
}

export function verifyBackupCode(code: string, hashedCodes: string[]): {
  valid: boolean;
  usedIndex: number;
} {
  const hashedInput = hashBackupCode(code);
  const index = hashedCodes.findIndex((hashed) => hashed === hashedInput);
  return {
    valid: index !== -1,
    usedIndex: index,
  };
}
