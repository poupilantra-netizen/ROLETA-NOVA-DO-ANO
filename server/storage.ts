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
  getStats(): Promise<{ totalUsers: number, totalSpins: number, totalDeposited: number, totalWithdrawn: number }>;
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
  async getStats(): Promise<{ totalUsers: number, totalSpins: number, totalDeposited: number, totalWithdrawn: number }> {
    const [usersCount] = await db.select({ count: sql<number>`count(*)` }).from(users);
    const [spinsCount] = await db.select({ count: sql<number>`count(*)` }).from(spins);
    
    // Aggregates
    const [deposits] = await db.select({ sum: sql<number>`sum(amount)` }).from(transactions).where(eq(transactions.type, 'deposit'));
    const [withdrawals] = await db.select({ sum: sql<number>`sum(amount)` }).from(transactions).where(eq(transactions.type, 'withdraw'));

    return {
      totalUsers: Number(usersCount.count),
      totalSpins: Number(spinsCount.count),
      totalDeposited: Number(deposits.sum || 0),
      totalWithdrawn: Number(withdrawals.sum || 0),
    };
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
    .where(eq(transactions.status, 'pending'))
    .orderBy(desc(transactions.createdAt));
  }
}

export const storage = new DatabaseStorage();
