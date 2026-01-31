import { scrypt, randomBytes } from "crypto";
import { promisify } from "util";
import { db } from "./db";
import { users } from "@shared/schema";
import { eq } from "drizzle-orm";

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

function generateSecurePassword(length = 20): string {
  const uppercase = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lowercase = 'abcdefghjkmnpqrstuvwxyz';
  const numbers = '23456789';
  const special = '@#$%&*!?';
  const allChars = uppercase + lowercase + numbers + special;
  
  let password = '';
  password += uppercase[Math.floor(Math.random() * uppercase.length)];
  password += lowercase[Math.floor(Math.random() * lowercase.length)];
  password += numbers[Math.floor(Math.random() * numbers.length)];
  password += special[Math.floor(Math.random() * special.length)];
  
  for (let i = 4; i < length; i++) {
    password += allChars[Math.floor(Math.random() * allChars.length)];
  }
  
  return password.split('').sort(() => Math.random() - 0.5).join('');
}

async function resetAdminPassword() {
  try {
    const existingAdmin = await db
      .select()
      .from(users)
      .where(eq(users.isAdmin, true));
    
    if (existingAdmin.length === 0) {
      console.log("Nenhum admin encontrado. Use create-admin.ts primeiro.");
      process.exit(1);
    }

    const admin = existingAdmin[0];
    const newPassword = generateSecurePassword(20);
    const hashedPassword = await hashPassword(newPassword);
    
    await db.update(users)
      .set({ password: hashedPassword })
      .where(eq(users.id, admin.id));

    console.log("");
    console.log("═══════════════════════════════════════════════════════");
    console.log("  ✅ SENHA DO ADMIN ATUALIZADA");
    console.log("═══════════════════════════════════════════════════════");
    console.log("");
    console.log(`  👤 Usuário: ${admin.username}`);
    console.log(`  🔐 Nova Senha: ${newPassword}`);
    console.log("");
    console.log("  ⚠️  IMPORTANTE: Guarde esta senha em local seguro!");
    console.log("  ⚠️  Esta senha não pode ser recuperada depois.");
    console.log("═══════════════════════════════════════════════════════");
    console.log("");
    
    process.exit(0);
  } catch (error) {
    console.error("Erro ao resetar senha:", error);
    process.exit(1);
  }
}

resetAdminPassword();
