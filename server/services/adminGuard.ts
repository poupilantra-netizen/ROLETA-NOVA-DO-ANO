import { createHash, randomBytes } from "crypto";
import { pool } from "../db";

export function hashAdminToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function generateSecureToken(): string {
  return randomBytes(32).toString("hex");
}

export async function initializeAdminGuard(): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS users_single_admin_idx 
      ON users (is_admin) 
      WHERE is_admin = true
    `);

    await client.query(`
      CREATE OR REPLACE FUNCTION prevent_admin_demotion()
      RETURNS TRIGGER AS $$
      DECLARE
        protected_id INTEGER;
        provided_token TEXT;
        stored_hash TEXT;
      BEGIN
        SELECT protected_admin_id, token_hash INTO protected_id, stored_hash
        FROM admin_guard
        LIMIT 1;

        IF protected_id IS NULL THEN
          RETURN NEW;
        END IF;

        IF TG_OP = 'UPDATE' THEN
          IF OLD.id = protected_id AND (NEW.is_admin = false OR NEW.role != 'admin') THEN
            provided_token := current_setting('app.admin_token', true);
            IF provided_token IS NULL OR encode(sha256(provided_token::bytea), 'hex') != stored_hash THEN
              RAISE EXCEPTION 'Nao e possivel demover o admin protegido sem token valido';
            END IF;
          END IF;
        END IF;

        IF TG_OP = 'DELETE' THEN
          IF OLD.id = protected_id THEN
            provided_token := current_setting('app.admin_token', true);
            IF provided_token IS NULL OR encode(sha256(provided_token::bytea), 'hex') != stored_hash THEN
              RAISE EXCEPTION 'Nao e possivel excluir o admin protegido sem token valido';
            END IF;
          END IF;
          RETURN OLD;
        END IF;

        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
    `);

    await client.query(`
      DROP TRIGGER IF EXISTS protect_admin_update ON users;
      CREATE TRIGGER protect_admin_update
      BEFORE UPDATE ON users
      FOR EACH ROW
      EXECUTE FUNCTION prevent_admin_demotion();
    `);

    await client.query(`
      DROP TRIGGER IF EXISTS protect_admin_delete ON users;
      CREATE TRIGGER protect_admin_delete
      BEFORE DELETE ON users
      FOR EACH ROW
      EXECUTE FUNCTION prevent_admin_demotion();
    `);

    await client.query(`
      CREATE OR REPLACE FUNCTION enforce_single_admin()
      RETURNS TRIGGER AS $$
      DECLARE
        admin_count INTEGER;
      BEGIN
        IF NEW.is_admin = true THEN
          SELECT COUNT(*) INTO admin_count FROM users WHERE is_admin = true AND id != NEW.id;
          IF admin_count > 0 THEN
            RAISE EXCEPTION 'Sistema permite apenas 1 administrador';
          END IF;
        END IF;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
    `);

    await client.query(`
      DROP TRIGGER IF EXISTS enforce_single_admin_trigger ON users;
      CREATE TRIGGER enforce_single_admin_trigger
      BEFORE INSERT OR UPDATE ON users
      FOR EACH ROW
      EXECUTE FUNCTION enforce_single_admin();
    `);

    await client.query(`
      CREATE OR REPLACE FUNCTION protect_admin_guard()
      RETURNS TRIGGER AS $$
      DECLARE
        provided_token TEXT;
        stored_hash TEXT;
      BEGIN
        IF TG_OP = 'INSERT' THEN
          IF (SELECT COUNT(*) FROM admin_guard) > 0 THEN
            RAISE EXCEPTION 'admin_guard ja possui registro - sistema bloqueado';
          END IF;
          RETURN NEW;
        END IF;

        SELECT token_hash INTO stored_hash FROM admin_guard LIMIT 1;
        provided_token := current_setting('app.admin_token', true);
        
        IF provided_token IS NULL OR encode(sha256(provided_token::bytea), 'hex') != stored_hash THEN
          RAISE EXCEPTION 'Operacao requer token de admin valido';
        END IF;

        IF TG_OP = 'DELETE' THEN
          RETURN OLD;
        END IF;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
    `);

    await client.query(`
      DROP TRIGGER IF EXISTS protect_admin_guard_trigger ON admin_guard;
      CREATE TRIGGER protect_admin_guard_trigger
      BEFORE INSERT OR UPDATE OR DELETE ON admin_guard
      FOR EACH ROW
      EXECUTE FUNCTION protect_admin_guard();
    `);

    console.log("[AdminGuard] Triggers de protecao criados com sucesso");
  } catch (error) {
    console.error("[AdminGuard] Erro ao criar triggers:", error);
    throw error;
  } finally {
    client.release();
  }
}

export async function lockAdmin(adminId: number): Promise<{ success: boolean; token?: string; error?: string }> {
  const client = await pool.connect();
  try {
    const existing = await client.query("SELECT * FROM admin_guard LIMIT 1");
    if (existing.rows.length > 0) {
      return { success: false, error: "Sistema ja possui admin protegido" };
    }

    const adminCheck = await client.query(
      "SELECT id, is_admin FROM users WHERE id = $1",
      [adminId]
    );
    if (adminCheck.rows.length === 0 || !adminCheck.rows[0].is_admin) {
      return { success: false, error: "Usuario nao e admin" };
    }

    const token = generateSecureToken();
    const tokenHash = hashAdminToken(token);

    await client.query(
      `INSERT INTO admin_guard (protected_admin_id, token_hash, locked_at) 
       VALUES ($1, $2, NOW())`,
      [adminId, tokenHash]
    );

    console.log(`[AdminGuard] Admin ${adminId} protegido com sucesso`);
    return { success: true, token };
  } catch (error: any) {
    console.error("[AdminGuard] Erro ao proteger admin:", error);
    return { success: false, error: error.message };
  } finally {
    client.release();
  }
}

export async function getProtectedAdminId(): Promise<number | null> {
  const client = await pool.connect();
  try {
    const result = await client.query("SELECT protected_admin_id FROM admin_guard LIMIT 1");
    return result.rows.length > 0 ? result.rows[0].protected_admin_id : null;
  } finally {
    client.release();
  }
}

export async function isSystemLocked(): Promise<boolean> {
  const client = await pool.connect();
  try {
    const result = await client.query("SELECT COUNT(*) as count FROM admin_guard");
    return parseInt(result.rows[0].count) > 0;
  } finally {
    client.release();
  }
}
