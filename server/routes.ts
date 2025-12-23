
import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { db } from "./db";
import { users, transactions, spins } from "@shared/schema";
import { eq, desc, sql } from "drizzle-orm";
import { api } from "@shared/routes";
import {
  SETORES_ROLETA_PEQUENA,
  SETORES_ROLETA_GRANDE,
  calcularAnguloMedioSetor,
  sortearPremioComPeso,
} from "@shared/wheel-config";

// ============================================
// ROTAS DA API
// ============================================

export function registerRoutes(httpServer: Server, app: Express) {
  setupAuth(app);

  // Rota de spin da roleta
  app.post(api.wheel.spin.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const user = req.user as any;
    const { wheelType, betAmount } = api.wheel.spin.input.parse(req.body);

    // Validar saldo
    const [userData] = await db.select().from(users).where(eq(users.id, user.id));
    if (userData.balance < betAmount) {
      return res.status(400).json({ message: "Saldo insuficiente" });
    }

    // Sortear prêmio
    const setores = wheelType === "big" ? SETORES_ROLETA_BIG : SETORES_ROLETA_EXTERNA;
    const setorSorteado = sortearPremioComPeso(setores);
    const targetAngle = calcularAnguloRoleta(setorSorteado);

    const prizeLabel = setorSorteado.premio;
    const payout = setorSorteado.valorNumerico;

    // Atualizar saldo
    const newBalance = userData.balance - betAmount + payout;
    await db.update(users).set({ balance: newBalance }).where(eq(users.id, user.id));

    // Registrar spin
    await db.insert(spins).values({
      userId: user.id,
      wheelType,
      prizeLabel,
      payout,
    });

    res.json({ prizeLabel, payout, targetAngle, newBalance });
  });

  // Rota de claim de prêmio
  app.post(api.wheel.claimPrize.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const user = req.user as any;
    const { payout } = api.wheel.claimPrize.input.parse(req.body);

    const [userData] = await db.select().from(users).where(eq(users.id, user.id));
    const newBalance = userData.balance + payout;

    await db.update(users).set({ balance: newBalance }).where(eq(users.id, user.id));

    res.json({ newBalance });
  });

  // Rota de histórico de transações
  app.get(api.wallet.history.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const user = req.user as any;
    const txs = await db
      .select()
      .from(transactions)
      .where(eq(transactions.userId, user.id))
      .orderBy(desc(transactions.createdAt))
      .limit(50);

    res.json(txs);
  });

  // Rota de depósito
  app.post(api.wallet.deposit.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const user = req.user as any;
    const { amount } = api.wallet.deposit.input.parse(req.body);

    const [userData] = await db.select().from(users).where(eq(users.id, user.id));
    const newBalance = userData.balance + amount;

    await db.update(users).set({ balance: newBalance }).where(eq(users.id, user.id));

    await db.insert(transactions).values({
      userId: user.id,
      type: "deposit",
      amount,
      status: "completed",
    });

    res.json({ newBalance });
  });

  // Rota de saque
  app.post(api.wallet.withdraw.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const user = req.user as any;
    const { amount, pixKey } = api.wallet.withdraw.input.parse(req.body);

    const [userData] = await db.select().from(users).where(eq(users.id, user.id));

    if (userData.balance < amount) {
      return res.status(400).json({ message: "Saldo insuficiente" });
    }

    const newBalance = userData.balance - amount;
    await db.update(users).set({ balance: newBalance }).where(eq(users.id, user.id));

    await db.insert(transactions).values({
      userId: user.id,
      type: "withdrawal",
      amount,
      status: "pending",
      pixKey,
    });

    res.json({ newBalance });
  });

  // Rota de saldo
  app.get(api.wallet.balance.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const user = req.user as any;
    const [userData] = await db.select().from(users).where(eq(users.id, user.id));

    res.json({ balance: userData.balance });
  });

  // Rotas admin
  app.get(api.admin.users.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const user = req.user as any;
    if (!user.isAdmin) return res.sendStatus(403);

    const allUsers = await db.select().from(users);
    res.json(allUsers);
  });

  app.get(api.admin.transactions.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const user = req.user as any;
    if (!user.isAdmin) return res.sendStatus(403);

    const allTransactions = await db
      .select()
      .from(transactions)
      .orderBy(desc(transactions.createdAt))
      .limit(100);

    res.json(allTransactions);
  });

  app.post(api.admin.approveWithdrawal.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const user = req.user as any;
    if (!user.isAdmin) return res.sendStatus(403);

    const transactionId = parseInt(req.params.id);

    const [transaction] = await db
      .select()
      .from(transactions)
      .where(eq(transactions.id, transactionId));

    if (!transaction) return res.sendStatus(404);

    await db
      .update(transactions)
      .set({ status: "completed" })
      .where(eq(transactions.id, transactionId));

    res.json(transaction);
  });

  app.post(api.admin.rejectWithdrawal.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const user = req.user as any;
    if (!user.isAdmin) return res.sendStatus(403);

    const transactionId = parseInt(req.params.id);

    const [transaction] = await db
      .select()
      .from(transactions)
      .where(eq(transactions.id, transactionId));

    if (!transaction) return res.sendStatus(404);

    await db
      .update(transactions)
      .set({ status: "rejected" })
      .where(eq(transactions.id, transactionId));

    res.json(transaction);
  });
}
