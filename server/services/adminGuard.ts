import { createHash } from "crypto";
import { pool } from "../db";

const PROTECTED_ADMIN_ID = process.env.PROTECTED_ADMIN_ID 
  ? parseInt(process.env.PROTECTED_ADMIN_ID) 
  : null;
const ADMIN_RECOVERY_TOKEN = process.env.ADMIN_RECOVERY_TOKEN || null;

export function hashAdminToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function verifyRecoveryToken(providedToken: string): boolean {
  if (!ADMIN_RECOVERY_TOKEN) return false;
  return providedToken === ADMIN_RECOVERY_TOKEN;
}

export async function initializeAdminGuard(): Promise<void> {
  const client = await pool.connect();
  try {
    // Verificar quantos admins existem
    const result = await client.query(`SELECT id, username FROM users WHERE is_admin = true`);
    const admins = result.rows;
    const adminCount = admins.length;
    
    if (adminCount > 1) {
      console.log(`[AdminGuard] ALERTA: ${adminCount} admins encontrados!`);
      
      // Se temos um admin protegido definido, remover is_admin de todos os outros
      if (PROTECTED_ADMIN_ID) {
        const unauthorizedAdmins = admins.filter((a: any) => a.id !== PROTECTED_ADMIN_ID);
        if (unauthorizedAdmins.length > 0) {
          console.log(`[AdminGuard] Removendo privilégios de ${unauthorizedAdmins.length} admins não autorizados...`);
          await client.query(`
            UPDATE users SET is_admin = false, role = 'user' 
            WHERE is_admin = true AND id != $1
          `, [PROTECTED_ADMIN_ID]);
          console.log(`[AdminGuard] ✅ Admins não autorizados removidos: ${unauthorizedAdmins.map((a: any) => a.username).join(', ')}`);
        }
      } else {
        console.warn("[AdminGuard] AVISO: Múltiplos admins mas PROTECTED_ADMIN_ID não definido!");
      }
    }
    
    // Sempre tentar criar o index de admin único (se já existe, ignora)
    try {
      await client.query(`
        CREATE UNIQUE INDEX IF NOT EXISTS users_single_admin_idx 
        ON users (is_admin) 
        WHERE is_admin = true
      `);
    } catch (e) {
      // Index já existe ou conflito - ignorar
    }

    // Limpar triggers antigos
    await client.query(`DROP TRIGGER IF EXISTS enforce_single_admin_trigger ON users`);
    await client.query(`DROP FUNCTION IF EXISTS enforce_single_admin() CASCADE`);
    await client.query(`DROP TRIGGER IF EXISTS protect_admin_update ON users`);
    await client.query(`DROP TRIGGER IF EXISTS protect_admin_delete ON users`);
    await client.query(`DROP FUNCTION IF EXISTS prevent_admin_demotion() CASCADE`);
    await client.query(`DROP TRIGGER IF EXISTS protect_admin_guard_trigger ON admin_guard`);
    await client.query(`DROP FUNCTION IF EXISTS protect_admin_guard() CASCADE`);

    console.log("[AdminGuard] Protecao configurada");
    
    if (PROTECTED_ADMIN_ID) {
      console.log(`[AdminGuard] Admin protegido: ID ${PROTECTED_ADMIN_ID}`);
    } else {
      console.log("[AdminGuard] AVISO: Nenhum admin protegido definido em PROTECTED_ADMIN_ID");
    }
  } catch (error) {
    console.error("[AdminGuard] Erro ao configurar protecao:", error);
  } finally {
    client.release();
  }
}

export function getProtectedAdminId(): number | null {
  return PROTECTED_ADMIN_ID;
}

export function isSystemLocked(): boolean {
  return PROTECTED_ADMIN_ID !== null && ADMIN_RECOVERY_TOKEN !== null;
}

export function canModifyAdmin(adminId: number, recoveryToken?: string): boolean {
  if (!PROTECTED_ADMIN_ID || adminId !== PROTECTED_ADMIN_ID) {
    return true;
  }
  if (!recoveryToken || !ADMIN_RECOVERY_TOKEN) {
    return false;
  }
  return recoveryToken === ADMIN_RECOVERY_TOKEN;
}

export function canDeleteAdmin(adminId: number, recoveryToken?: string): boolean {
  return canModifyAdmin(adminId, recoveryToken);
}
