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

async function createAdminUser() {
  try {
    // Check if admin already exists
    const existingAdmin = await db
      .select()
      .from(users)
      .where(eq(users.username, "admin"));
    
    if (existingAdmin.length > 0) {
      console.log("Admin user already exists!");
      process.exit(0);
    }

    // Create admin user with password "admin123"
    const hashedPassword = await hashPassword("admin$2026");
    
    const adminUser = await db.insert(users).values({
      username: "admin",
      password: hashedPassword,
      isAdmin: true,
      role: "admin",
      balance: 999999999, // Large balance for testing
      referralCode: "ADMIN2026",
    }).returning();

    console.log("✅ Admin user created successfully!");
    console.log("Username: admin");
    console.log("Password: admin123");
    console.log("User ID:", adminUser[0].id);
    process.exit(0);
  } catch (error) {
    console.error("Error creating admin user:", error);
    process.exit(1);
  }
}

createAdminUser();
