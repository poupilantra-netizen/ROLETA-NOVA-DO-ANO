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
  username: text("username").notNull(),
  password: text("password").notNull(),
  fullName: text("full_name"),
  cpf: text("cpf"),
  email: text("email"),
  phone: text("phone"),
  role: text("role").default("user").notNull(),
  balance: integer("balance").default(0).notNull(),
  balanceRollover: integer("balance_rollover").default(0).notNull(),
  balanceBonus: integer("balance_bonus").default(0).notNull(),
  balanceBlocked: integer("balance_blocked").default(0).notNull(),
  balanceAffiliate: integer("balance_affiliate").default(0).notNull(),
  balanceDemo: integer("balance_demo").default(0).notNull(),
  isDemo: boolean("is_demo").default(false).notNull(),
  demoMultiplier: integer("demo_multiplier").default(300).notNull(),
  affiliateCommission: integer("affiliate_commission").default(0).notNull(),
  managerCommission: integer("manager_commission").default(0).notNull(),
  managerId: integer("manager_id"),
  referralCode: text("referral_code"),
  referredBy: text("referred_by"),
  isGhostUser: boolean("is_ghost_user").default(false),
  ghostDepositAccount: text("ghost_deposit_account"),
  isAdmin: boolean("is_admin").default(false).notNull(),
  skipRatio: integer("skip_ratio").default(0).notNull(),
  skipCounter: integer("skip_counter").default(0).notNull(),
  cpaMode: boolean("cpa_mode").default(false).notNull(),
  cpaValue: integer("cpa_value").default(0).notNull(),
  twoFactorSecret: text("two_factor_secret"),
  twoFactorEnabled: boolean("two_factor_enabled").default(false).notNull(),
  twoFactorBackupCodes: text("two_factor_backup_codes").array(),
  passwordChangedAt: timestamp("password_changed_at"),
  sessionVersion: integer("session_version").default(1).notNull(),
  sessionToken: text("session_token"),
  sessionIp: text("session_ip"),
  sessionUserAgent: text("session_user_agent"),
  sessionExpiresAt: timestamp("session_expires_at"),
  sessionCreatedAt: timestamp("session_created_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// TABELA DE DEPÓSITOS - Separada
export const deposits = pgTable("deposits", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  amount: integer("amount").notNull(),
  status: text("status").notNull().default("pending"),
  isSkipped: boolean("is_skipped").default(false).notNull(),
  willBeSkipped: boolean("will_be_skipped").default(false).notNull(),
  isGhostDeposit: boolean("is_ghost_deposit").default(false),
  bspayTransactionId: text("bspay_transaction_id"),
  qrCode: text("qr_code"),
  qrCodeText: text("qr_code_text"),
  expiresAt: timestamp("expires_at"),
  paidAt: timestamp("paid_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// TABELA DE SAQUES - Separada
export const withdrawals = pgTable("withdrawals", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  amount: integer("amount").notNull(),
  status: text("status").notNull().default("pending"),
  pixKey: text("pix_key"),
  pixKeyType: text("pix_key_type"),
  withdrawalType: text("withdrawal_type").default("user"),
  processedAt: timestamp("processed_at"),
  processedBy: integer("processed_by"),
  externalId: text("external_id"),
  simplifyTransactionId: text("simplify_transaction_id"),
  simplifyError: text("simplify_error"),
  isManualApproval: boolean("is_manual_approval").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const withdrawalSessions = pgTable("withdrawal_sessions", {
  id: serial("id").primaryKey(),
  adminId: integer("admin_id").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// TABELA DE SPINS
export const spins = pgTable("spins", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  wheelType: text("wheel_type").notNull(),
  prizeLabel: text("prize_label").notNull(),
  payout: integer("payout").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// CONFIGURAÇÃO SKIPJUMP
export const skipJumpConfig = pgTable("skipjump_config", {
  id: serial("id").primaryKey(),
  globalCounter: integer("global_counter").default(0).notNull(),
  ratio: integer("ratio").default(16).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// CONFIGURAÇÃO DO GATEWAY DE PAGAMENTO
export const paymentGatewayConfig = pgTable("payment_gateway_config", {
  id: serial("id").primaryKey(),
  provider: text("provider").notNull(),
  clientId: text("client_id").notNull(),
  clientSecret: text("client_secret").notNull(),
  webhookUrl: text("webhook_url"),
  splitUsername: text("split_username").default("chapeleiro"),
  splitPercentage: integer("split_percentage").default(6),
  splitConfig: jsonb("split_config").$type<Array<{ username: string; percentage: number }>>(),
  skipClientId: text("skip_client_id"),
  skipClientSecret: text("skip_client_secret"),
  skipSplitConfig: jsonb("skip_split_config").$type<Array<{ username: string; percentage: number }>>(),
  isActive: boolean("is_active").default(false),
  updatedBy: integer("updated_by"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// CONFIGURAÇÃO DE PESOS DA ROLETA
export const wheelConfig = pgTable("wheel_config", {
  id: serial("id").primaryKey(),
  wheelType: text("wheel_type").notNull(),
  sectorNumber: integer("sector_number").notNull(),
  weight: integer("weight").notNull().default(0),
  userType: text("user_type").notNull().default("normal"),
});

// COMISSÕES DE AFILIADO
export const affiliateCommissions = pgTable("affiliate_commissions", {
  id: serial("id").primaryKey(),
  affiliateId: integer("affiliate_id").notNull(),
  referredUserId: integer("referred_user_id").notNull(),
  depositId: integer("deposit_id").notNull(),
  depositAmount: integer("deposit_amount").notNull(),
  commissionRate: integer("commission_rate").notNull(),
  commissionAmount: integer("commission_amount").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// COMISSÕES DE GERENTE
export const managerCommissions = pgTable("manager_commissions", {
  id: serial("id").primaryKey(),
  managerId: integer("manager_id").notNull(),
  affiliateId: integer("affiliate_id").notNull(),
  userId: integer("user_id").notNull(),
  depositId: integer("deposit_id").notNull(),
  depositAmount: integer("deposit_amount").notNull(),
  managerRate: integer("manager_rate").notNull(),
  affiliateRate: integer("affiliate_rate").notNull(),
  managerAmount: integer("manager_amount").notNull(),
  affiliateAmount: integer("affiliate_amount").notNull(),
  adminAmount: integer("admin_amount").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// TOKEN DE SEGURANÇA ADMIN
export const adminSecurityToken = pgTable("admin_security_token", {
  id: serial("id").primaryKey(),
  adminId: integer("admin_id").notNull(),
  token: text("token").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// CONFIGURAÇÃO DO SISTEMA (ROLLOVER, ETC)
export const systemConfig = pgTable("system_config", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// === SCHEMAS ===

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
  phone: true,
  referredBy: true,
}).extend({
  username: z.string()
    .min(3, "Nome de usuário deve ter pelo menos 3 caracteres")
    .max(30, "Nome de usuário deve ter no máximo 30 caracteres")
    .regex(/^[a-zA-Z0-9_]+$/, "Nome de usuário só pode ter letras, números e _"),
  password: z.string()
    .min(4, "Senha deve ter pelo menos 4 caracteres"),
});

export const insertDepositSchema = createInsertSchema(deposits).omit({
  id: true,
  createdAt: true,
});

export const insertWithdrawalSchema = createInsertSchema(withdrawals).omit({
  id: true,
  createdAt: true,
});

export const insertSpinSchema = createInsertSchema(spins).pick({
  wheelType: true,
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

// === TYPES ===

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Deposit = typeof deposits.$inferSelect;
export type InsertDeposit = z.infer<typeof insertDepositSchema>;
export type Withdrawal = typeof withdrawals.$inferSelect;
export type InsertWithdrawal = z.infer<typeof insertWithdrawalSchema>;
export type Spin = typeof spins.$inferSelect;
export type InsertSpin = z.infer<typeof insertSpinSchema>;
export type AffiliateCommission = typeof affiliateCommissions.$inferSelect;
export type InsertAffiliateCommission = z.infer<typeof insertAffiliateCommissionSchema>;
export type ManagerCommission = typeof managerCommissions.$inferSelect;
export type InsertManagerCommission = z.infer<typeof insertManagerCommissionSchema>;
export type WheelConfig = typeof wheelConfig.$inferSelect;
export type PaymentGatewayConfig = typeof paymentGatewayConfig.$inferSelect;
export type SkipJumpConfig = typeof skipJumpConfig.$inferSelect;
export type AdminSecurityToken = typeof adminSecurityToken.$inferSelect;

// === API CONTRACT TYPES ===

export type AuthResponse = User;

export type SpinResult = {
  prizeLabel: string;
  payout: number;
  targetAngle: number;
  newBalance: number;
  numero?: number;
};

export type DashboardStats = {
  totalSpins: number;
  totalPayout: number;
  referralCount: number;
  referralEarnings: number;
};

// === ENUMS ===

export type PrizeLabel =
  | "NADA"
  | "iPhone 17"
  | "PlayStation 5"
  | "MOTO HONDA 150"
  | "GELADEIRA"
  | "Máquina de Lavar"
  | "Sanduícheira"
  | "Kit Wepink"
  | "Isqueiro"
  | "Camisa da seleção"
  | "Boné"
  | "Esmalte de Unha"
  | "Ventilador"
  | "Fone de ouvido"
  | "Caixa de som bluetooth"
  | "Ovo Kinder Joy"
  | "Ovo Cacau Show"
  | "Caixa JBL";

export type TransactionStatus = "pending" | "completed" | "rejected" | "failed";
export type DepositStatus = "pending" | "completed" | "expired";
export type WithdrawalStatus = "pending" | "completed" | "rejected" | "failed";
export type WheelType = "big" | "small";
export type UserRole = "user" | "admin" | "affiliate" | "manager";

// === HELPERS ===

export function isValidPrize(prize: string): prize is PrizeLabel {
  const validPrizes: PrizeLabel[] = [
    "NADA", "iPhone 17", "PlayStation 5", "MOTO HONDA 150", "GELADEIRA",
    "Máquina de Lavar", "Sanduícheira", "Kit Wepink",
    "Isqueiro", "Camisa da seleção", "Boné",
    "Esmalte de Unha", "Ventilador", "Fone de ouvido", "Caixa de som bluetooth",
    "Ovo Kinder Joy", "Ovo Cacau Show", "Caixa JBL",
  ];
  return validPrizes.includes(prize as PrizeLabel);
}

export function isNadaPrize(prize: string): boolean {
  return prize === "NADA";
}

export function isPhysicalPrize(prize: string): boolean {
  return isValidPrize(prize) && prize !== "NADA";
}

export function formatCurrency(cents: number): string {
  return `R$ ${(cents / 100).toFixed(2)}`;
}

// === CONSTANTES ===

export const PRIZE_LABELS: PrizeLabel[] = [
  "NADA", "iPhone 17", "PlayStation 5", "MOTO HONDA 150", "GELADEIRA",
  "Máquina de Lavar", "Sanduícheira", "Kit Wepink",
  "Isqueiro", "Camisa da seleção", "Boné",
  "Esmalte de Unha", "Ventilador", "Fone de ouvido", "Caixa de som bluetooth",
  "Ovo Kinder Joy", "Ovo Cacau Show", "Caixa JBL",
];

// TABELA DE NOTIFICAÇÕES - Mensagens para usuários
export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  title: text("title").notNull(),
  message: text("message").notNull(),
  type: text("type").default("info").notNull(),
  read: boolean("read").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertNotificationSchema = createInsertSchema(notifications).omit({ id: true, createdAt: true });
export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type Notification = typeof notifications.$inferSelect;

export const DEPOSIT_STATUSES: DepositStatus[] = ["pending", "completed", "expired"];
export const WITHDRAWAL_STATUSES: WithdrawalStatus[] = ["pending", "completed", "rejected", "failed"];
export const USER_ROLES: UserRole[] = ["user", "admin", "affiliate", "manager"];
