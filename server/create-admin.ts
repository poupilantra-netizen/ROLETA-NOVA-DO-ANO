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

function generateSecurePassword(length = 16): string {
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

async function createAdminUser() {
  try {
    const existingAdmin = await db
      .select()
      .from(users)
      .where(eq(users.username, "masteradmin"));
    
    if (existingAdmin.length > 0) {
      console.log("Admin user already exists!");
      process.exit(0);
    }

    const securePassword = generateSecurePassword(20);
    const hashedPassword = await hashPassword(securePassword);
    
    const referralCode = `ADM${randomBytes(4).toString('hex').toUpperCase()}`;
    
    const adminUser = await db.insert(users).values({
      username: "masteradmin",
      password: hashedPassword,
      isAdmin: true,
      role: "admin",
      balance: 0,
      referralCode: referralCode,
    }).returning();

    console.log("");
    console.log("═══════════════════════════════════════════════════════");
    console.log("  ✅ ADMIN CRIADO COM SUCESSO");
    console.log("═══════════════════════════════════════════════════════");
    console.log("");
    console.log("  👤 Usuário: masteradmin");
    console.log(`  🔐 Senha:   ${securePassword}`);
    console.log(`  🆔 ID:      ${adminUser[0].id}`);
    console.log("");
    console.log("  ⚠️  IMPORTANTE: Guarde esta senha em local seguro!");
    console.log("  ⚠️  Esta senha não pode ser recuperada depois.");
    console.log("═══════════════════════════════════════════════════════");
    console.log("");
    
    process.exit(0);
  } catch (error) {
    console.error("Error creating admin user:", error);
    process.exit(1);
  }
}

createAdminUser();
