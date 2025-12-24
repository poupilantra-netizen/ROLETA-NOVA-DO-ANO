import {
  pgTable,
  text,
  serial,
  integer,
  boolean,
  timestamp,
  jsonb,
} from "drizzle-orm/pg-core";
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

// ✅ TABELA DE SPINS - Compatível com NADA e prêmios físicos
export const spins = pgTable("spins", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  wheelType: text("wheel_type").notNull(), // 'big' | 'small'
  prizeLabel: text("prize_label").notNull(), // ✅ Aceita "NADA", "iPhone", "Tablet", etc.
  payout: integer("payout").default(0).notNull(), // ✅ cents (0 para NADA e prêmios físicos)
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  type: text("type").notNull(), // 'deposit' | 'withdraw' | 'referral_bonus'
  amount: integer("amount").notNull(), // cents
  status: text("status").notNull().default("pending"), // 'pending' | 'completed' | 'rejected'
  pixKey: text("pix_key"), // ✅ Adicionado: chave PIX para saques
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ✅ TABELA DE CONFIGURAÇÃO DE PESOS DA ROLETA
export const wheelConfig = pgTable("wheel_config", {
  id: serial("id").primaryKey(),
  wheelType: text("wheel_type").notNull(), // 'small' | 'big'
  sectorNumber: integer("sector_number").notNull(), // 1-8
  weight: integer("weight").notNull().default(0), // peso para sorteio
});

// === SCHEMAS ===

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
  phone: true,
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

// ✅ SpinResult atualizado para nova roleta com NADA
export type SpinResult = {
  prizeLabel: string; // "NADA" | "iPhone" | "Tablet" | etc.
  payout: number; // 0 para NADA e prêmios físicos
  targetAngle: number; // ✅ Ângulo central do setor (0-360°)
  newBalance: number; // Saldo após debitar aposta
  numero?: number; // ✅ Número visual (1-8) - opcional
};

export type DashboardStats = {
  totalSpins: number;
  totalPayout: number;
  referralCount: number;
  referralEarnings: number;
};

// ✅ NOVOS TIPOS PARA MELHOR TIPAGEM

// Prêmios possíveis na roleta
export type PrizeLabel =
  | "NADA"
  | "iPhone"
  | "Esmalte de unha"
  | "Geladeira"
  | "TV Smart"
  | "PlayStation"
  | "Fone de ouvido"
  | "Bicicleta";

// Status de transação
export type TransactionStatus = "pending" | "completed" | "rejected";

// Tipos de transação
export type TransactionType = "deposit" | "withdrawal" | "referral_bonus";

// Tipos de roleta
export type WheelType = "big" | "small";

// Role de usuário
export type UserRole = "user" | "admin" | "affiliate" | "manager";

// ✅ HELPERS DE VALIDAÇÃO

// Validar se é um prêmio válido
export function isValidPrize(prize: string): prize is PrizeLabel {
  const validPrizes: PrizeLabel[] = [
    "NADA",
    "iPhone",
    "Esmalte de unha",
    "Geladeira",
    "TV Smart",
    "PlayStation",
    "Fone de ouvido",
    "Bicicleta",
  ];
  return validPrizes.includes(prize as PrizeLabel);
}

// Verificar se é NADA
export function isNadaPrize(prize: string): boolean {
  return prize === "NADA";
}

// Verificar se é prêmio físico (não monetário)
export function isPhysicalPrize(prize: string): boolean {
  return isValidPrize(prize) && prize !== "NADA";
}

// Formatar valor em centavos para real
export function formatCurrency(cents: number): string {
  return `R$ ${(cents / 100).toFixed(2)}`;
}

// ✅ CONSTANTES

export const PRIZE_LABELS: PrizeLabel[] = [
  "NADA",
  "iPhone",
  "Esmalte de unha",
  "Geladeira",
  "TV Smart",
  "PlayStation",
  "Fone de ouvido",
  "Bicicleta",
];

export const TRANSACTION_STATUSES: TransactionStatus[] = [
  "pending",
  "completed",
  "rejected",
];

export const TRANSACTION_TYPES: TransactionType[] = [
  "deposit",
  "withdrawal",
  "referral_bonus",
];

export const USER_ROLES: UserRole[] = ["user", "admin", "affiliate", "manager"];
