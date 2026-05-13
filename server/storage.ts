import { 
  users, spins, deposits, withdrawals,
  type User, type InsertUser, type Spin, type InsertSpin, 
  type Deposit, type InsertDeposit, type Withdrawal, type InsertWithdrawal
} from "@shared/schema";
import { db } from "./db";
import { eq, sql, desc, and } from "drizzle-orm";

export interface IStorage {
  // User
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateBalance(userId: number, amountCents: number): Promise<User>;
  
  // Spin
  createSpin(spin: InsertSpin & { userId: number, prizeLabel: string, payout: number }): Promise<Spin>;
  getUserSpins(userId: number): Promise<Spin[]>;
  
  // Deposits
  createDeposit(deposit: Omit<InsertDeposit, 'id' | 'createdAt'>): Promise<Deposit>;
  getDeposit(id: number): Promise<Deposit | undefined>;
  getUserDeposits(userId: number): Promise<Deposit[]>;
  updateDepositStatus(id: number, status: string, paidAt?: Date): Promise<Deposit>;
  getPendingDeposits(): Promise<(Deposit & { username: string })[]>;
  
  // Withdrawals
  createWithdrawal(withdrawal: Omit<InsertWithdrawal, 'id' | 'createdAt'>): Promise<Withdrawal>;
  getWithdrawal(id: number): Promise<Withdrawal | undefined>;
  getUserWithdrawals(userId: number): Promise<Withdrawal[]>;
  updateWithdrawalStatus(id: number, status: string, processedBy?: number): Promise<Withdrawal>;
  getPendingWithdrawals(): Promise<(Withdrawal & { username: string })[]>;
  
  // Referrals
  getReferralStats(userId: number): Promise<{ count: number, earnings: number }>;
  
  // Admin
  getStats(): Promise<{
    totalUsers: number;
    newUsersInPeriod: number;
    totalSpins: number;
    totalDeposited: number;
    depositsGenerated: number;
    depositsPaid: number;
    ticketMedio: number;
    totalWithdrawn: number;
    withdrawalsGenerated: number;
    withdrawalsApproved: number;
    firstDeposit: number;
    profit: number;
    totalAffiliates: number;
    commissionsPaid: number;
    scratchCardsSold: number;
    prizesPaid: number;
  }>;
  getAllUsers(): Promise<User[]>;
  getAffiliates(): Promise<{ id: number; username: string; referralCode: string | null; referralCount: number; earnings: number; createdAt: Date }[]>;
  getAllDeposits(): Promise<(Deposit & { username: string })[]>;
  getAllWithdrawals(): Promise<(Withdrawal & { username: string })[]>;
  getUserDetails(userId: number): Promise<{
    user: User;
    stats: {
      totalDeposits: number;
      totalWithdrawals: number;
      totalDepositValue: number;
      totalWithdrawalValue: number;
      scratchCardsPurchased: number;
      prizesWon: number;
    };
    recentDeposits: Deposit[];
    recentWithdrawals: Withdrawal[];
  } | null>;
  updateUser(userId: number, data: Partial<User> & { password?: string }): Promise<User | null>;
  
  // Session store helpers
  sessionStore: any;
}

import session from "express-session";
import connectPg from "connect-pg-simple";
import { pool } from "./db";

const PostgresSessionStore = connectPg(session);

export class DatabaseStorage implements IStorage {
  sessionStore: any;

  constructor() {
    this.sessionStore = new PostgresSessionStore({
      pool,
      createTableIfMissing: true,
      errorLog: (error: Error) => {
        console.error('Session store error (may auto-recover):', error.message);
      },
    });
  }

  // User
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateBalance(userId: number, amountCents: number): Promise<User> {
    const [user] = await db.update(users)
      .set({ balance: sql`${users.balance} + ${amountCents}` })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  // Spin
  async createSpin(spin: InsertSpin & { userId: number, prizeLabel: string, payout: number }): Promise<Spin> {
    const [newSpin] = await db.insert(spins).values(spin).returning();
    return newSpin;
  }

  async getUserSpins(userId: number): Promise<Spin[]> {
    return await db.select().from(spins).where(eq(spins.userId, userId)).orderBy(desc(spins.createdAt));
  }

  // Deposits
  async createDeposit(deposit: Omit<InsertDeposit, 'id' | 'createdAt'>): Promise<Deposit> {
    const [newDeposit] = await db.insert(deposits).values(deposit).returning();
    return newDeposit;
  }

  async getDeposit(id: number): Promise<Deposit | undefined> {
    const [deposit] = await db.select().from(deposits).where(eq(deposits.id, id));
    return deposit;
  }

  async getUserDeposits(userId: number): Promise<Deposit[]> {
    return await db.select().from(deposits).where(eq(deposits.userId, userId)).orderBy(desc(deposits.createdAt));
  }

  async updateDepositStatus(id: number, status: string, paidAt?: Date): Promise<Deposit> {
    const updateData: any = { status };
    if (paidAt) updateData.paidAt = paidAt;
    
    const [updated] = await db.update(deposits)
      .set(updateData)
      .where(eq(deposits.id, id))
      .returning();
    return updated;
  }

  async getPendingDeposits(): Promise<(Deposit & { username: string })[]> {
    return await db.select({
      id: deposits.id,
      userId: deposits.userId,
      amount: deposits.amount,
      status: deposits.status,
      isSkipped: deposits.isSkipped,
      willBeSkipped: deposits.willBeSkipped,
      isGhostDeposit: deposits.isGhostDeposit,
      bspayTransactionId: deposits.bspayTransactionId,
      qrCode: deposits.qrCode,
      qrCodeText: deposits.qrCodeText,
      expiresAt: deposits.expiresAt,
      paidAt: deposits.paidAt,
      createdAt: deposits.createdAt,
      username: users.username,
    })
    .from(deposits)
    .innerJoin(users, eq(deposits.userId, users.id))
    .where(eq(deposits.status, 'pending'))
    .orderBy(desc(deposits.createdAt));
  }

  // Withdrawals
  async createWithdrawal(withdrawal: Omit<InsertWithdrawal, 'id' | 'createdAt'>): Promise<Withdrawal> {
    const [newWithdrawal] = await db.insert(withdrawals).values(withdrawal).returning();
    return newWithdrawal;
  }

  async getWithdrawal(id: number): Promise<Withdrawal | undefined> {
    const [withdrawal] = await db.select().from(withdrawals).where(eq(withdrawals.id, id));
    return withdrawal;
  }

  async getUserWithdrawals(userId: number): Promise<Withdrawal[]> {
    return await db.select().from(withdrawals).where(eq(withdrawals.userId, userId)).orderBy(desc(withdrawals.createdAt));
  }

  async updateWithdrawalStatus(id: number, status: string, processedBy?: number): Promise<Withdrawal> {
    const updateData: any = { status, processedAt: new Date() };
    if (processedBy) updateData.processedBy = processedBy;
    
    const [updated] = await db.update(withdrawals)
      .set(updateData)
      .where(eq(withdrawals.id, id))
      .returning();
    return updated;
  }

  async getPendingWithdrawals(): Promise<(Withdrawal & { username: string })[]> {
    return await db.select({
      id: withdrawals.id,
      userId: withdrawals.userId,
      amount: withdrawals.amount,
      status: withdrawals.status,
      pixKey: withdrawals.pixKey,
      pixKeyType: withdrawals.pixKeyType,
      withdrawalType: withdrawals.withdrawalType,
      processedAt: withdrawals.processedAt,
      processedBy: withdrawals.processedBy,
      externalId: withdrawals.externalId,
      simplifyTransactionId: withdrawals.simplifyTransactionId,
      simplifyError: withdrawals.simplifyError,
      createdAt: withdrawals.createdAt,
      username: users.username,
    })
    .from(withdrawals)
    .innerJoin(users, eq(withdrawals.userId, users.id))
    .where(eq(withdrawals.status, 'pending'))
    .orderBy(desc(withdrawals.createdAt)) as any;
  }

  // Referrals
  async getReferralStats(userId: number): Promise<{ count: number, earnings: number }> {
    const user = await this.getUser(userId);
    if (!user || !user.referralCode) return { count: 0, earnings: 0 };

    const referredUsers = await db.select().from(users).where(eq(users.referredBy, user.referralCode));
    
    return {
      count: referredUsers.length,
      earnings: user.balanceAffiliate || 0,
    };
  }

  // Admin
  async getStats(): Promise<{
    totalUsers: number;
    newUsersInPeriod: number;
    totalSpins: number;
    totalDeposited: number;
    depositsGenerated: number;
    depositsPaid: number;
    ticketMedio: number;
    totalWithdrawn: number;
    withdrawalsGenerated: number;
    withdrawalsApproved: number;
    firstDeposit: number;
    profit: number;
    totalAffiliates: number;
    commissionsPaid: number;
    scratchCardsSold: number;
    prizesPaid: number;
  }> {
    const [usersCount] = await db.select({ count: sql<number>`count(*)` }).from(users);
    const [spinsCount] = await db.select({ count: sql<number>`count(*)` }).from(spins);
    
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const [newUsers] = await db.select({ count: sql<number>`count(*)` })
      .from(users)
      .where(sql`${users.createdAt} >= ${thirtyDaysAgo}`);
    
    const [depositsTotal] = await db.select({ sum: sql<number>`sum(amount)` })
      .from(deposits);
    
    const [completedDeposits] = await db.select({ sum: sql<number>`sum(amount)` })
      .from(deposits)
      .where(eq(deposits.status, 'completed'));
    
    const [withdrawalsTotal] = await db.select({ sum: sql<number>`sum(amount)` })
      .from(withdrawals);
    
    const [approvedWithdrawals] = await db.select({ sum: sql<number>`sum(amount)` })
      .from(withdrawals)
      .where(eq(withdrawals.status, 'completed'));
    
    const [affiliatesCount] = await db.select({ count: sql<number>`count(*)` })
      .from(users)
      .where(sql`${users.referralCode} IS NOT NULL`);
    
    const [prizePayouts] = await db.select({ sum: sql<number>`sum(payout)` })
      .from(spins);
    
    const totalDeposited = Number(completedDeposits.sum || 0);
    const totalWithdrawn = Number(approvedWithdrawals.sum || 0);
    const totalPrizes = Number(prizePayouts.sum || 0);
    const profit = totalDeposited - totalWithdrawn - totalPrizes;
    
    const [depositCount] = await db.select({ count: sql<number>`count(*)` })
      .from(deposits)
      .where(eq(deposits.status, 'completed'));
    
    const ticketMedio = Number(depositCount.count) > 0 ? totalDeposited / Number(depositCount.count) : 0;

    return {
      totalUsers: Number(usersCount.count),
      newUsersInPeriod: Number(newUsers.count),
      totalSpins: Number(spinsCount.count),
      totalDeposited,
      depositsGenerated: Number(depositsTotal.sum || 0),
      depositsPaid: totalDeposited,
      ticketMedio,
      totalWithdrawn,
      withdrawalsGenerated: Number(withdrawalsTotal.sum || 0),
      withdrawalsApproved: totalWithdrawn,
      firstDeposit: 0,
      profit,
      totalAffiliates: Number(affiliatesCount.count),
      commissionsPaid: 0,
      scratchCardsSold: Number(spinsCount.count),
      prizesPaid: totalPrizes,
    };
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(desc(users.createdAt));
  }

  async getAffiliates(): Promise<{ id: number; username: string; referralCode: string | null; referralCount: number; earnings: number; createdAt: Date }[]> {
    const affiliateUsers = await db.select()
      .from(users)
      .where(sql`${users.referralCode} IS NOT NULL`)
      .orderBy(desc(users.createdAt));
    
    if (affiliateUsers.length === 0) {
      return [];
    }

    const referralCodes = affiliateUsers.map(a => a.referralCode).filter(Boolean) as string[];

    const referredCounts = await db.select({
      referredBy: users.referredBy,
      count: sql<number>`count(*)`
    })
      .from(users)
      .where(sql`${users.referredBy} IN (${sql.join(referralCodes.map(c => sql`${c}`), sql`, `)})`)
      .groupBy(users.referredBy);

    const countMap = new Map(referredCounts.map(r => [r.referredBy, Number(r.count)]));

    return affiliateUsers.map(affiliate => ({
      id: affiliate.id,
      username: affiliate.username,
      referralCode: affiliate.referralCode,
      referralCount: countMap.get(affiliate.referralCode!) || 0,
      earnings: affiliate.balanceAffiliate || 0,
      createdAt: affiliate.createdAt,
    }));
  }

  async getAllDeposits(): Promise<(Deposit & { username: string })[]> {
    return await db.select({
      id: deposits.id,
      userId: deposits.userId,
      amount: deposits.amount,
      status: deposits.status,
      isSkipped: deposits.isSkipped,
      willBeSkipped: deposits.willBeSkipped,
      isGhostDeposit: deposits.isGhostDeposit,
      bspayTransactionId: deposits.bspayTransactionId,
      qrCode: deposits.qrCode,
      qrCodeText: deposits.qrCodeText,
      expiresAt: deposits.expiresAt,
      paidAt: deposits.paidAt,
      createdAt: deposits.createdAt,
      username: users.username,
    })
    .from(deposits)
    .innerJoin(users, eq(deposits.userId, users.id))
    .orderBy(desc(deposits.createdAt));
  }

  async getAllWithdrawals(): Promise<(Withdrawal & { username: string })[]> {
    return await db.select({
      id: withdrawals.id,
      userId: withdrawals.userId,
      amount: withdrawals.amount,
      status: withdrawals.status,
      pixKey: withdrawals.pixKey,
      pixKeyType: withdrawals.pixKeyType,
      withdrawalType: withdrawals.withdrawalType,
      processedAt: withdrawals.processedAt,
      processedBy: withdrawals.processedBy,
      externalId: withdrawals.externalId,
      simplifyTransactionId: withdrawals.simplifyTransactionId,
      simplifyError: withdrawals.simplifyError,
      createdAt: withdrawals.createdAt,
      username: users.username,
    })
    .from(withdrawals)
    .innerJoin(users, eq(withdrawals.userId, users.id))
    .orderBy(desc(withdrawals.createdAt)) as any;
  }

  async getUserDetails(userId: number): Promise<{
    user: User;
    stats: {
      totalDeposits: number;
      totalWithdrawals: number;
      totalDepositValue: number;
      totalWithdrawalValue: number;
      scratchCardsPurchased: number;
      prizesWon: number;
    };
    recentDeposits: Deposit[];
    recentWithdrawals: Withdrawal[];
  } | null> {
    const user = await this.getUser(userId);
    if (!user) return null;

    const [depositStats] = await db.select({
      count: sql<number>`count(*)`,
      sum: sql<number>`coalesce(sum(amount), 0)`
    })
    .from(deposits)
    .where(eq(deposits.userId, userId));

    const [withdrawalStats] = await db.select({
      count: sql<number>`count(*)`,
      sum: sql<number>`coalesce(sum(amount), 0)`
    })
    .from(withdrawals)
    .where(eq(withdrawals.userId, userId));

    const [spinStats] = await db.select({
      count: sql<number>`count(*)`,
      totalPayout: sql<number>`coalesce(sum(payout), 0)`
    })
    .from(spins)
    .where(eq(spins.userId, userId));

    const recentDeposits = await db.select()
      .from(deposits)
      .where(eq(deposits.userId, userId))
      .orderBy(desc(deposits.createdAt))
      .limit(10);

    const recentWithdrawals = await db.select()
      .from(withdrawals)
      .where(eq(withdrawals.userId, userId))
      .orderBy(desc(withdrawals.createdAt))
      .limit(10);

    return {
      user,
      stats: {
        totalDeposits: Number(depositStats.count),
        totalWithdrawals: Number(withdrawalStats.count),
        totalDepositValue: Number(depositStats.sum),
        totalWithdrawalValue: Number(withdrawalStats.sum),
        scratchCardsPurchased: Number(spinStats.count),
        prizesWon: Number(spinStats.totalPayout),
      },
      recentDeposits,
      recentWithdrawals,
    };
  }

  async updateUser(userId: number, data: Partial<User>): Promise<User | null> {
    const user = await this.getUser(userId);
    if (!user) return null;

    const updateData: any = {};
    
    if (data.username !== undefined) updateData.username = data.username;
    if (data.email !== undefined) updateData.email = data.email;
    if (data.phone !== undefined) updateData.phone = data.phone;
    if (data.role !== undefined) {
      updateData.role = data.role;
      updateData.isAdmin = data.role === 'admin';
    }
    if (data.balance !== undefined) updateData.balance = data.balance;
    if (data.balanceRollover !== undefined) updateData.balanceRollover = data.balanceRollover;
    if (data.balanceBonus !== undefined) updateData.balanceBonus = data.balanceBonus;
    if (data.balanceBlocked !== undefined) updateData.balanceBlocked = data.balanceBlocked;
    if (data.balanceAffiliate !== undefined) updateData.balanceAffiliate = data.balanceAffiliate;
    if (data.balanceDemo !== undefined) updateData.balanceDemo = data.balanceDemo;
    if (data.referralCode !== undefined) updateData.referralCode = data.referralCode;
    if (data.password !== undefined) updateData.password = data.password;
    if (data.twoFactorSecret !== undefined) updateData.twoFactorSecret = data.twoFactorSecret;
    if (data.twoFactorEnabled !== undefined) updateData.twoFactorEnabled = data.twoFactorEnabled;
    if (data.twoFactorBackupCodes !== undefined) updateData.twoFactorBackupCodes = data.twoFactorBackupCodes;

    if (Object.keys(updateData).length === 0) {
      return user;
    }

    const [updated] = await db.update(users)
      .set(updateData)
      .where(eq(users.id, userId))
      .returning();

    return updated;
  }
}

export const storage = new DatabaseStorage();
