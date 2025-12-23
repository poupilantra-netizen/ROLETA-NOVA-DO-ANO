
import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { db } from "./db";
import { users, transactions, wheelSpins } from "@shared/schema";
import { eq, desc, sql } from "drizzle-orm";
import { api } from "@shared/routes";

// ============================================
// SETORES DA ROLETA
// ============================================

interface SetorRoleta {
  premio: string;
  valorNumerico: number;
  anguloInicio: number;
  anguloFim: number;
  peso: number;
}

const SETORES_ROLETA_EXTERNA: SetorRoleta[] = [
  { premio: "R$ 0,00", valorNumerico: 0, anguloInicio: 0, anguloFim: 45, peso: 40 },
  { premio: "R$ 6,00", valorNumerico: 600, anguloInicio: 45, anguloFim: 90, peso: 20 },
  { premio: "R$ 10,00", valorNumerico: 1000, anguloInicio: 90, anguloFim: 135, peso: 15 },
  { premio: "R$ 20,00", valorNumerico: 2000, anguloInicio: 135, anguloFim: 180, peso: 10 },
  { premio: "R$ 50,00", valorNumerico: 5000, anguloInicio: 180, anguloFim: 225, peso: 8 },
  { premio: "R$ 500,00", valorNumerico: 50000, anguloInicio: 225, anguloFim: 270, peso: 4 },
  { premio: "R$ 1.000,00", valorNumerico: 100000, anguloInicio: 270, anguloFim: 315, peso: 2 },
  { premio: "R$ 0,50", valorNumerico: 50, anguloInicio: 315, anguloFim: 360, peso: 1 },
];

const SETORES_ROLETA_BIG: SetorRoleta[] = [
  { premio: "iPhone", valorNumerico: 0, anguloInicio: 0, anguloFim: 45, peso: 1 },
  { premio: "Tablet", valorNumerico: 0, anguloInicio: 45, anguloFim: 90, peso: 2 },
  { premio: "Geladeira", valorNumerico: 0, anguloInicio: 90, anguloFim: 135, peso: 3 },
  { premio: "TV Smart", valorNumerico: 0, anguloInicio: 135, anguloFim: 180, peso: 4 },
  { premio: "Notebook", valorNumerico: 0, anguloInicio: 180, anguloFim: 225, peso: 5 },
  { premio: "Playstation", valorNumerico: 0, anguloInicio: 225, anguloFim: 270, peso: 6 },
  { premio: "Bicicleta elétrica", valorNumerico: 0, anguloInicio: 270, anguloFim: 315, peso: 7 },
  { premio: "Smartwatch", valorNumerico: 0, anguloInicio: 315, anguloFim: 360, peso: 8 },
];

function calcularAnguloRoleta(setorSorteado: SetorRoleta): number {
  return (setorSorteado.anguloInicio + setorSorteado.anguloFim) / 2;
}

function sortearPremioComPeso(setores: SetorRoleta[]): SetorRoleta {
  const pesoTotal = setores.reduce((acc, setor) => acc + setor.peso, 0);
  let random = Math.random() * pesoTotal;

  for (const setor of setores) {
    random -= setor.peso;
    if (random <= 0) {
      return setor;
    }
  }
  return setores[0];
}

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
    await db.insert(wheelSpins).values({
      userId: user.id,
      wheelType,
      betAmount,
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
  app.get(api.wallet.transactions.path, async (req, res) => {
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

  app.post(api.admin.approveTransaction.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const user = req.user as any;
    if (!user.isAdmin) return res.sendStatus(403);

    const { transactionId } = api.admin.approveTransaction.input.parse(req.body);

    await db
      .update(transactions)
      .set({ status: "completed" })
      .where(eq(transactions.id, transactionId));

    res.json({ message: "Transação aprovada" });
  });

  app.post(api.admin.rejectTransaction.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const user = req.user as any;
    if (!user.isAdmin) return res.sendStatus(403);

    const { transactionId } = api.admin.rejectTransaction.input.parse(req.body);

    await db
      .update(transactions)
      .set({ status: "rejected" })
      .where(eq(transactions.id, transactionId));

    res.json({ message: "Transação rejeitada" });
  });

  // Rota de indicados
  app.get(api.referrals.list.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const user = req.user as any;
    const referrals = await db
      .select()
      .from(users)
      .where(eq(users.referredBy, user.username));

    res.json(referrals);
  });
}
