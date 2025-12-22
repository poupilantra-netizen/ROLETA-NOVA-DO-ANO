import { users, spins, transactions, type User, type InsertUser, type Spin, type InsertSpin, type Transaction, type InsertTransaction } from "@shared/schema";
import { db } from "./db";
import { eq, sql, desc } from "drizzle-orm";

export interface IStorage {
  // User
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateBalance(userId: number, amountCents: number): Promise<User>; // amount can be negative
  
  // Spin
  createSpin(spin: InsertSpin & { userId: number, prizeLabel: string, payout: number }): Promise<Spin>;
  getUserSpins(userId: number): Promise<Spin[]>;
  
  // Transactions
  createTransaction(transaction: InsertTransaction & { userId: number, status?: string }): Promise<Transaction>;
  getUserTransactions(userId: number): Promise<Transaction[]>;
  updateTransactionStatus(id: number, status: string): Promise<Transaction>;
  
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
  getAllTransactions(): Promise<(Transaction & { username: string })[]>;
  getPendingWithdrawals(): Promise<(Transaction & { username: string })[]>;
  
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
    // In a real app, use transactions to ensure atomic updates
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

  // Transactions
  async createTransaction(transaction: InsertTransaction & { userId: number, status?: string }): Promise<Transaction> {
    const [newTx] = await db.insert(transactions).values(transaction).returning();
    return newTx;
  }

  async getUserTransactions(userId: number): Promise<Transaction[]> {
    return await db.select().from(transactions).where(eq(transactions.userId, userId)).orderBy(desc(transactions.createdAt));
  }

  async updateTransactionStatus(id: number, status: string): Promise<Transaction> {
    const [updated] = await db.update(transactions)
      .set({ status })
      .where(eq(transactions.id, id))
      .returning();
    return updated;
  }

  // Referrals
  async getReferralStats(userId: number): Promise<{ count: number, earnings: number }> {
    // Placeholder logic for earnings calculation (assumes referral_bonus transactions exist)
    const user = await this.getUser(userId);
    if (!user || !user.referralCode) return { count: 0, earnings: 0 };

    const referredUsers = await db.select().from(users).where(eq(users.referredBy, user.referralCode));
    
    // Calculate total earnings from referral bonuses
    const bonuses = await db.select().from(transactions)
      .where(eq(transactions.userId, userId))
      //.where(eq(transactions.type, 'referral_bonus')); // You might want to filter strictly by type in real implementation

    const earnings = bonuses
      .filter(t => t.type === 'referral_bonus')
      .reduce((sum, t) => sum + t.amount, 0);

    return {
      count: referredUsers.length,
      earnings: earnings,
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
    
    const [deposits] = await db.select({ sum: sql<number>`sum(amount)` })
      .from(transactions)
      .where(eq(transactions.type, 'deposit'));
    
    const [completedDeposits] = await db.select({ sum: sql<number>`sum(amount)` })
      .from(transactions)
      .where(sql`${transactions.type} = 'deposit' AND ${transactions.status} = 'completed'`);
    
    const [withdrawals] = await db.select({ sum: sql<number>`sum(amount)` })
      .from(transactions)
      .where(eq(transactions.type, 'withdraw'));
    
    const [approvedWithdrawals] = await db.select({ sum: sql<number>`sum(amount)` })
      .from(transactions)
      .where(sql`${transactions.type} = 'withdraw' AND ${transactions.status} = 'completed'`);
    
    const [affiliatesCount] = await db.select({ count: sql<number>`count(*)` })
      .from(users)
      .where(sql`${users.referralCode} IS NOT NULL`);
    
    const [commissions] = await db.select({ sum: sql<number>`sum(amount)` })
      .from(transactions)
      .where(eq(transactions.type, 'referral_bonus'));
    
    const [prizePayouts] = await db.select({ sum: sql<number>`sum(payout)` })
      .from(spins);
    
    const totalDeposited = Number(completedDeposits.sum || 0);
    const totalWithdrawn = Number(approvedWithdrawals.sum || 0);
    const totalPrizes = Number(prizePayouts.sum || 0);
    const profit = totalDeposited - totalWithdrawn - totalPrizes;
    
    const depositCount = await db.select({ count: sql<number>`count(*)` })
      .from(transactions)
      .where(sql`${transactions.type} = 'deposit' AND ${transactions.status} = 'completed'`);
    
    const ticketMedio = depositCount[0].count > 0 ? totalDeposited / Number(depositCount[0].count) : 0;

    return {
      totalUsers: Number(usersCount.count),
      newUsersInPeriod: Number(newUsers.count),
      totalSpins: Number(spinsCount.count),
      totalDeposited,
      depositsGenerated: Number(deposits.sum || 0),
      depositsPaid: totalDeposited,
      ticketMedio,
      totalWithdrawn,
      withdrawalsGenerated: Number(withdrawals.sum || 0),
      withdrawalsApproved: totalWithdrawn,
      firstDeposit: 0,
      profit,
      totalAffiliates: Number(affiliatesCount.count),
      commissionsPaid: Number(commissions.sum || 0),
      scratchCardsSold: Number(prizePayouts.sum || 0),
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
    const affiliateIds = affiliateUsers.map(a => a.id);

    const referredCounts = await db.select({
      referredBy: users.referredBy,
      count: sql<number>`count(*)`
    })
      .from(users)
      .where(sql`${users.referredBy} IN (${sql.join(referralCodes.map(c => sql`${c}`), sql`, `)})`)
      .groupBy(users.referredBy);

    const earningsData = await db.select({
      userId: transactions.userId,
      sum: sql<number>`sum(amount)`
    })
      .from(transactions)
      .where(sql`${transactions.userId} IN (${sql.join(affiliateIds.map(id => sql`${id}`), sql`, `)}) AND ${transactions.type} = 'referral_bonus'`)
      .groupBy(transactions.userId);

    const countMap = new Map(referredCounts.map(r => [r.referredBy, Number(r.count)]));
    const earningsMap = new Map(earningsData.map(e => [e.userId, Number(e.sum || 0)]));

    return affiliateUsers.map(affiliate => ({
      id: affiliate.id,
      username: affiliate.username,
      referralCode: affiliate.referralCode,
      referralCount: countMap.get(affiliate.referralCode!) || 0,
      earnings: earningsMap.get(affiliate.id) || 0,
      createdAt: affiliate.createdAt,
    }));
  }

  async getAllTransactions(): Promise<(Transaction & { username: string })[]> {
    return await db.select({
      id: transactions.id,
      userId: transactions.userId,
      type: transactions.type,
      amount: transactions.amount,
      status: transactions.status,
      createdAt: transactions.createdAt,
      username: users.username
    })
    .from(transactions)
    .innerJoin(users, eq(transactions.userId, users.id))
    .orderBy(desc(transactions.createdAt));
  }

  async getPendingWithdrawals(): Promise<(Transaction & { username: string })[]> {
    return await db.select({
      id: transactions.id,
      userId: transactions.userId,
      type: transactions.type,
      amount: transactions.amount,
      status: transactions.status,
      createdAt: transactions.createdAt,
      username: users.username
    })
    .from(transactions)
    .innerJoin(users, eq(transactions.userId, users.id))
    .where(sql`${transactions.status} = 'pending' AND ${transactions.type} = 'withdraw'`)
    .orderBy(desc(transactions.createdAt));
  }
}

export const storage = new DatabaseStorage();
