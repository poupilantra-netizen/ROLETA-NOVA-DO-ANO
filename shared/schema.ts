
import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// === TABLE DEFINITIONS ===

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  email: text("email"),
  phone: text("phone"),
  role: text("role").default("user").notNull(), // 'user' | 'admin' | 'affiliate' | 'manager'
  balance: integer("balance").default(0).notNull(), // stored in cents - saldo disponivel
  balanceRollover: integer("balance_rollover").default(0).notNull(), // saldo rollover
  balanceBonus: integer("balance_bonus").default(0).notNull(), // saldo bonus
  balanceBlocked: integer("balance_blocked").default(0).notNull(), // saldo bloqueado
  balanceAffiliate: integer("balance_affiliate").default(0).notNull(), // saldo afiliado
  balanceDemo: integer("balance_demo").default(0).notNull(), // saldo demo
  referralCode: text("referral_code").unique(),
  referredBy: text("referred_by"),
  isAdmin: boolean("is_admin").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const spins = pgTable("spins", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  wheelType: text("wheel_type").notNull(), // 'big' | 'small'
  prizeLabel: text("prize_label").notNull(),
  payout: integer("payout").default(0).notNull(), // cents (0 for physical prizes)
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  type: text("type").notNull(), // 'deposit' | 'withdraw' | 'referral_bonus'
  amount: integer("amount").notNull(), // cents
  status: text("status").notNull().default("pending"), // 'pending' | 'completed' | 'rejected'
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// === SCHEMAS ===

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
  referredBy: true,
});

export const insertSpinSchema = createInsertSchema(spins).pick({
  wheelType: true,
});

export const insertTransactionSchema = createInsertSchema(transactions).pick({
  type: true,
  amount: true,
});

// === TYPES ===

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Spin = typeof spins.$inferSelect;
export type InsertSpin = z.infer<typeof insertSpinSchema>;

export type Transaction = typeof transactions.$inferSelect;
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;

// === API CONTRACT TYPES ===

export type AuthResponse = User;

export type SpinResult = {
  prizeLabel: string;
  payout: number;
  newBalance: number;
  prizeIndex: number; // For frontend animation
};

export type DashboardStats = {
  totalSpins: number;
  totalPayout: number;
  referralCount: number;
  referralEarnings: number;
};
