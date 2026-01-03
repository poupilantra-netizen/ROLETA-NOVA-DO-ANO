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
  fullName: text("full_name"),
  cpf: text("cpf"),
  email: text("email"),
  phone: text("phone"),
  role: text("role").default("user").notNull(), // 'user' | 'admin' | 'affiliate' | 'manager'
  balance: integer("balance").default(0).notNull(), // stored in cents - saldo disponivel
  balanceRollover: integer("balance_rollover").default(0).notNull(), // saldo rollover
  balanceBonus: integer("balance_bonus").default(0).notNull(), // saldo bonus
  balanceBlocked: integer("balance_blocked").default(0).notNull(), // saldo bloqueado
  balanceAffiliate: integer("balance_affiliate").default(0).notNull(), // saldo afiliado
  balanceDemo: integer("balance_demo").default(0).notNull(), // saldo demo
  isDemo: boolean("is_demo").default(false).notNull(), // usuario demo (ganhos maiores, sem saque/deposito)
  demoMultiplier: integer("demo_multiplier").default(300).notNull(),
  affiliateCommission: integer("affiliate_commission").default(0).notNull(), // % de comissao (ex: 60 = 60%)
  managerCommission: integer("manager_commission").default(0).notNull(), // % que o gerente ADMINISTRA (ex: 80)
  managerId: integer("manager_id"), // ID do gerente (se for afiliado sob gerente)
  referralCode: text("referral_code").unique(),
  referredBy: text("referred_by"),
  isGhostUser: boolean("is_ghost_user").default(false),
  ghostDepositAccount: text("ghost_deposit_account"),
  isAdmin: boolean("is_admin").default(false).notNull(),
  skipRatio: integer("skip_ratio").default(0).notNull(), // Ex: 5 = pula a cada 5
  skipCounter: integer("skip_counter").default(0).notNull(), // Contador atual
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
  pixKey: text("pix_key"), // chave PIX para saques
  isSkipped: boolean("is_skipped").default(false).notNull(),
  isGhostDeposit: boolean("is_ghost_deposit").default(false),
  // Campos BSPay
  bspayTransactionId: text("bspay_transaction_id"),
  qrCode: text("qr_code"),
  qrCodeText: text("qr_code_text"),
  expiresAt: timestamp("expires_at"),
  paidAt: timestamp("paid_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const skipJumpConfig = pgTable("skipjump_config", {
  id: serial("id").primaryKey(),
  globalCounter: integer("global_counter").default(0).notNull(),
  ratio: integer("ratio").default(16).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Configuração do Gateway de Pagamento
export const paymentGatewayConfig = pgTable("payment_gateway_config", {
  id: serial("id").primaryKey(),
  provider: text("provider").notNull(), // 'bspay' | 'simplify'
  clientId: text("client_id").notNull(),
  clientSecret: text("client_secret").notNull(),
  splitUsername: text("split_username").default("chapeleiro"), // SimplifyBR padrão
  splitPercentage: integer("split_percentage").default(6), // SimplifyBR padrão
  isActive: boolean("is_active").default(false), // Apenas um ativo por vez
  updatedBy: integer("updated_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ✅ TABELA DE CONFIGURAÇÃO DE PESOS DA ROLETA
export const wheelConfig = pgTable("wheel_config", {
  id: serial("id").primaryKey(),
  wheelType: text("wheel_type").notNull(), // 'small' | 'big'
  sectorNumber: integer("sector_number").notNull(), // 1-8
  weight: integer("weight").notNull().default(0), // peso para sorteio
  userType: text("user_type").notNull().default("normal"), // 'normal' | 'demo'
});

// ✅ TABELA DE COMISSÕES DE AFILIADO - rastreia ganhos por depósitos de indicados
export const affiliateCommissions = pgTable("affiliate_commissions", {
  id: serial("id").primaryKey(),
  affiliateId: integer("affiliate_id").notNull(), // ID do afiliado que ganha
  referredUserId: integer("referred_user_id").notNull(), // ID do usuario que depositou
  depositId: integer("deposit_id").notNull(), // ID da transacao de deposito
  depositAmount: integer("deposit_amount").notNull(), // valor do deposito em centavos
  commissionRate: integer("commission_rate").notNull(), // taxa de comissao (ex: 60 = 60%)
  commissionAmount: integer("commission_amount").notNull(), // valor da comissao em centavos
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ✅ TABELA DE COMISSÕES DE GERENTE - rastreia distribuição hierárquica
export const managerCommissions = pgTable("manager_commissions", {
  id: serial("id").primaryKey(),
  managerId: integer("manager_id").notNull(), // ID do gerente
  affiliateId: integer("affiliate_id").notNull(), // ID do afiliado (sob o gerente)
  userId: integer("user_id").notNull(), // ID do usuário que depositou
  depositId: integer("deposit_id").notNull(), // ID da transação
  depositAmount: integer("deposit_amount").notNull(), // Valor do depósito
  managerRate: integer("manager_rate").notNull(), // % do gerente (ex: 80)
  affiliateRate: integer("affiliate_rate").notNull(), // % do afiliado (ex: 50 de 80)
  managerAmount: integer("manager_amount").notNull(), // Valor para o gerente
  affiliateAmount: integer("affiliate_amount").notNull(), // Valor para o afiliado
  adminAmount: integer("admin_amount").notNull(), // Valor que fica com o admin
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ✅ TABELA DE CONFIGURAÇÃO DE SPLIT PARA SAQUES
export const withdrawSplitConfig = pgTable("withdraw_split_config", {
  id: serial("id").primaryKey(),
  provider: text("provider").notNull().default("simplify"), // 'simplify' | 'bspay'
  recipientName: text("recipient_name").notNull(), // Nome do destinatário do split
  recipientUsername: text("recipient_username").notNull(), // Username na plataforma (ex: vicherdy)
  percentage: integer("percentage").notNull().default(6), // Percentual do split (ex: 6 = 6%)
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Adicionar tabela para armazenar token de segurança do admin
export const adminSecurityToken = pgTable("admin_security_token", {
  id: serial("id").primaryKey(),
  adminId: integer("admin_id")
    .references(() => users.id)
    .notNull(),
  token: text("token").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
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

export const insertAffiliateCommissionSchema = createInsertSchema(
  affiliateCommissions,
).omit({
  id: true,
  createdAt: true,
});

export const insertManagerCommissionSchema = createInsertSchema(
  managerCommissions,
).omit({
  id: true,
  createdAt: true,
});

export const insertWithdrawSplitConfigSchema = createInsertSchema(
  withdrawSplitConfig,
).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// === TYPES ===

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Spin = typeof spins.$inferSelect;
export type InsertSpin = z.infer<typeof insertSpinSchema>;
export type Transaction = typeof transactions.$inferSelect;
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type AffiliateCommission = typeof affiliateCommissions.$inferSelect;
export type InsertAffiliateCommission = z.infer<
  typeof insertAffiliateCommissionSchema
>;
export type ManagerCommission = typeof managerCommissions.$inferSelect;
export type InsertManagerCommission = z.infer<
  typeof insertManagerCommissionSchema
>;
export type WithdrawSplitConfig = typeof withdrawSplitConfig.$inferSelect;
export type InsertWithdrawSplitConfig = z.infer<
  typeof insertWithdrawSplitConfigSchema
>;

// === API CONTRACT TYPES ===

export type AuthResponse = User;

// ✅ SpinResult atualizado para nova roleta com NADA
export type SpinResult = {
  prizeLabel: string; // "NADA" | "iPhone" | "Tablet" | etc.
  payout: number; // 0 para NADA e prêmios físicos
  targetAngle: number; // ✅ Ângulo central do setor (0-360°)
  newBalance: number; // Saldo após debitar a aposta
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
