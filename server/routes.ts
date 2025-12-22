import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

const PRIZES = {
  big: [
    "iPhone", "Tablet", "Geladeira", "TV Smart", 
    "Notebook", "Playstation", "Bicicleta elétrica", "Smartwatch"
  ],
  small: [
    50, 300, 600, 1000, 2000, 5000, 50000, 100000 // in cents: R$0.50 to R$1000
  ]
};

// Simple probability distribution (can be tuned)
function getWeightedRandomIndex(length: number): number {
  // Higher indices (better prizes) have lower probability
  // This is a simple linear weight. Real gambling apps use complex RNG.
  const weights = Array.from({ length }, (_, i) => length - i); // [8, 7, 6, ..., 1]
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  let random = Math.random() * totalWeight;

  for (let i = 0; i < length; i++) {
    if (random < weights[i]) return i;
    random -= weights[i];
  }
  return 0;
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  setupAuth(app);

  // === WHEEL ROUTES ===
  app.post(api.wheel.spin.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const user = req.user as any;
    const { wheelType } = api.wheel.spin.input.parse(req.body);

    // Cost per spin (e.g., R$ 1.00 = 100 cents)
    const SPIN_COST = 100;

    if (user.balance < SPIN_COST) {
      return res.status(403).json({ message: "Insufficient funds" });
    }

    // Deduct balance
    await storage.updateBalance(user.id, -SPIN_COST);

    let prizeLabel = "";
    let payout = 0;
    let prizeIndex = 0;

    if (wheelType === 'big') {
      prizeIndex = getWeightedRandomIndex(PRIZES.big.length);
      prizeLabel = PRIZES.big[prizeIndex];
      // Physical prizes have 0 direct cash payout
      payout = 0; 
    } else {
      prizeIndex = getWeightedRandomIndex(PRIZES.small.length);
      payout = PRIZES.small[prizeIndex];
      prizeLabel = `R$ ${(payout / 100).toFixed(2)}`;
    }

    // Award payout (if any)
    if (payout > 0) {
      await storage.updateBalance(user.id, payout);
    }

    // Record spin
    await storage.createSpin({
      userId: user.id,
      wheelType,
      prizeLabel,
      payout
    });

    const updatedUser = await storage.getUser(user.id);

    res.json({
      prizeLabel,
      payout,
      newBalance: updatedUser?.balance || 0,
      prizeIndex
    });
  });

  // === WALLET ROUTES ===
  app.get(api.wallet.balance.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const user = await storage.getUser((req.user as any).id);
    res.json({ balance: user?.balance || 0 });
  });

  app.post(api.wallet.deposit.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const { amount } = req.body; // Validation normally via Zod in a middleware or explicit parse

    // Mock deposit logic: immediately successful
    const tx = await storage.createTransaction({
      userId: (req.user as any).id,
      type: 'deposit',
      amount,
      status: 'completed'
    });

    await storage.updateBalance((req.user as any).id, amount);

    // Check for referral bonus (simplified)
    const user = await storage.getUser((req.user as any).id);
    if (user?.referredBy) {
      const referrer = await storage.getUserByUsername(user.referredBy); // Actually referredBy stores code, need lookup logic. 
      // For simplicity in this demo, we skip complex referral lookup unless we added index on referralCode
      // Assuming referredBy stores the CODE.
      // NOTE: In schema, referredBy is just text. Ideally we look up user by referralCode.
      // We will skip actual bonus credit for this MVP step to keep it safe.
    }

    res.status(201).json(tx);
  });

  app.post(api.wallet.withdraw.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const { amount } = req.body;
    const user = req.user as any;

    if (user.balance < amount) {
      return res.status(400).json({ message: "Insufficient funds" });
    }

    // Create pending withdrawal
    const tx = await storage.createTransaction({
      userId: user.id,
      type: 'withdraw',
      amount,
      status: 'pending'
    });

    // Deduct balance immediately (lock funds)
    await storage.updateBalance(user.id, -amount);

    res.status(201).json(tx);
  });

  app.get(api.wallet.history.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const txs = await storage.getUserTransactions((req.user as any).id);
    res.json(txs);
  });

  // === REFERRAL ROUTES ===
  app.get(api.referral.stats.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const stats = await storage.getReferralStats((req.user as any).id);
    const user = req.user as any;
    res.json({
      referralCode: user.referralCode || `REF-${user.id}`, // Fallback
      referralCount: stats.count,
      totalEarnings: stats.earnings
    });
  });

  // === ADMIN ROUTES ===
  app.get(api.admin.stats.path, async (req, res) => {
    if (!req.isAuthenticated() || !(req.user as any).isAdmin) return res.sendStatus(403);
    const stats = await storage.getStats();
    res.json(stats);
  });

  app.get(api.admin.users.path, async (req, res) => {
    if (!req.isAuthenticated() || !(req.user as any).isAdmin) return res.sendStatus(403);
    const users = await storage.getAllUsers();
    res.json(users);
  });

  app.get(api.admin.affiliates.path, async (req, res) => {
    if (!req.isAuthenticated() || !(req.user as any).isAdmin) return res.sendStatus(403);
    const affiliates = await storage.getAffiliates();
    res.json(affiliates);
  });

  app.get(api.admin.transactions.path, async (req, res) => {
    if (!req.isAuthenticated() || !(req.user as any).isAdmin) return res.sendStatus(403);
    const txs = await storage.getAllTransactions();
    res.json(txs);
  });

  app.get(api.admin.pendingWithdrawals.path, async (req, res) => {
    if (!req.isAuthenticated() || !(req.user as any).isAdmin) return res.sendStatus(403);
    const withdrawals = await storage.getPendingWithdrawals();
    res.json(withdrawals);
  });

  app.post(api.admin.approveWithdrawal.path, async (req, res) => {
    if (!req.isAuthenticated() || !(req.user as any).isAdmin) return res.sendStatus(403);
    const id = parseInt(req.params.id);
    const tx = await storage.updateTransactionStatus(id, 'completed');
    res.json(tx);
  });

  app.post(api.admin.rejectWithdrawal.path, async (req, res) => {
    if (!req.isAuthenticated() || !(req.user as any).isAdmin) return res.sendStatus(403);
    const id = parseInt(req.params.id);
    const tx = await storage.updateTransactionStatus(id, 'rejected');
    res.json(tx);
  });

  app.get(api.admin.userDetails.path, async (req, res) => {
    if (!req.isAuthenticated() || !(req.user as any).isAdmin) return res.sendStatus(403);
    const id = parseInt(req.params.id);
    const details = await storage.getUserDetails(id);
    if (!details) return res.status(404).json({ message: 'User not found' });
    res.json(details);
  });

  app.put(api.admin.updateUser.path, async (req, res) => {
    if (!req.isAuthenticated() || !(req.user as any).isAdmin) return res.sendStatus(403);
    const id = parseInt(req.params.id);

    let updateData = { ...req.body };

    // Hash password if provided
    if (updateData.password && updateData.password.trim() !== '') {
      const { scrypt, randomBytes } = await import('crypto');
      const { promisify } = await import('util');
      const scryptAsync = promisify(scrypt);
      const salt = randomBytes(16).toString('hex');
      const buf = (await scryptAsync(updateData.password, salt, 64)) as Buffer;
      updateData.password = `${buf.toString('hex')}.${salt}`;
    } else {
      delete updateData.password;
    }

    const user = await storage.updateUser(id, updateData);
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  });

  app.get(api.auth.me.path, (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    res.json(req.user);
  });

  // TEMPORARY: Make current user admin (REMOVE IN PRODUCTION)
  app.post('/api/dev/make-admin', async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const userId = (req.user as any).id;
    const user = await storage.updateUser(userId, { role: 'admin', isAdmin: true });
    res.json(user);
  });

  return httpServer;
}