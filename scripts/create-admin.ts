import { scrypt, randomBytes } from "crypto";
import { promisify } from "util";
import { db } from "../server/db";
import { users } from "../shared/schema";

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function createAdmin() {
  const hashedPassword = await hashPassword("admin123");
  
  try {
    const [admin] = await db.insert(users).values({
      username: "admin",
      password: hashedPassword,
      role: "admin",
      isAdmin: true,
      email: "admin@roleta2026.com",
    }).returning();
    
    console.log("Admin user created:", admin.username);
  } catch (e: any) {
    if (e.code === '23505') {
      console.log("Admin user already exists");
    } else {
      throw e;
    }
  }
  
  process.exit(0);
}

createAdmin();
