import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

const PRIZES = {
  big: [
    "iPhone",
    "Tablet",
    "Geladeira",
    "TV Smart",
    "Notebook",
    "Playstation",
    "Bicicleta elétrica",
    "Smartwatch",
  ],
  // Nova ordem conforme SETORES_ROLETA_EXTERNA
  // [R$ 0,00, R$ 6,00, R$ 10,00, R$ 20,00, R$ 50,00, R$ 500,00, R$ 1.000,00, R$ 0,50]
  small: [0, 600, 1000, 2000, 5000, 50000, 100000, 50],
};

// Pesos para roleta pequena (soma = 100%)
const PRIZE_WEIGHTS_SMALL = [40, 20, 15, 10, 8, 4, 2, 1];

// ============================================
// SISTEMA DE ÂNGULOS UNIFICADO - CANVAS ONLY
// ============================================
// Canvas desenha segmentos começando do topo (índice 0 = topo)
// com offset de -90° aplicado internamente no Canvas
// Cada segmento tem 45° (360° / 8 segmentos)
//
// Mapeamento direto: índice × 45°
// Índice 0 = 0°   (topo)
// Índice 1 = 45°  (direita-cima)
// Índice 2 = 90°  (direita)
// Índice 3 = 135° (direita-baixo)
// Índice 4 = 180° (baixo)
// Índice 5 = 225° (esquerda-baixo)
// Índice 6 = 270° (esquerda)
// Índice 7 = 315° (esquerda-cima)

const PRIZE_ANGLES_BIG: Record<string, number> = {
  iPhone: 0,
  Tablet: 45,
  Geladeira: 90,
  "TV Smart": 135,
  Notebook: 180,
  Playstation: 225,
  "Bicicleta elétrica": 270,
  Smartwatch: 315,
};

// Nova ordem: R$ 0,00 no índice 0 (topo)
const PRIZE_ANGLES_SMALL: Record<string, number> = {
  "R$ 0,00": 0,      // Índice 0 - 0°-45°
  "R$ 6,00": 45,     // Índice 1 - 45°-90°
  "R$ 10,00": 90,    // Índice 2 - 90°-135°
  "R$ 20,00": 135,   // Índice 3 - 135°-180°
  "R$ 50,00": 180,   // Índice 4 - 180°-225°
  "R$ 500,00": 225,  // Índice 5 - 225°-270°
  "R$ 1.000,00": 270, // Índice 6 - 270°-315°
  "R$ 0,50": 315,    // Índice 7 - 315°-360°
};

// Função de peso com pesos específicos da configuração
function getWeightedRandomIndex(weights: number[]): number {
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  let random = Math.random() * totalWeight;

  for (let i = 0; i < weights.length; i++) {
    if (random < weights[i]) return i;
    random -= weights[i];
  }
  return 0;
}

export async function registerRoutes(
  httpServer: Server,
  app: Express,
): Promise<Server> {
  setupAuth(app);

  app.post(api.wheel.spin.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const user = req.user as any;
    const { wheelType, betAmount } = api.wheel.spin.input.parse(req.body);

    // Valida valor da aposta
    const validBets = wheelType === "small" ? [300, 500] : [500, 1000];
    if (!validBets.includes(betAmount)) {
      return res.status(400).json({ message: "Invalid bet amount" });
    }

    if (user.balance < betAmount) {
      return res.status(403).json({ message: "Insufficient funds" });
    }

    // Debita o custo da aposta
    await storage.updateBalance(user.id, -betAmount);

    let prizeLabel = "";
    let payout = 0;
    let prizeIndex = 0;

    // Sorteia o prêmio baseado no tipo de roleta
    if (wheelType === "big") {
      // Pesos padrão para roleta grande (decrescente)
      const bigWeights = [8, 7, 6, 5, 4, 3, 2, 1];
      prizeIndex = getWeightedRandomIndex(bigWeights);
      prizeLabel = PRIZES.big[prizeIndex];
      payout = 0; // Prêmios físicos não creditam automaticamente
    } else {
      // Usa pesos específicos da configuração SETORES_ROLETA_EXTERNA
      prizeIndex = getWeightedRandomIndex(PRIZE_WEIGHTS_SMALL);
      payout = PRIZES.small[prizeIndex];
      prizeLabel = `R$ ${(payout / 100).toFixed(2).replace(".", ",")}`;
    }

    // Registra a girada no histórico (sem creditar ainda)
    await storage.createSpin({
      userId: user.id,
      wheelType,
      prizeLabel,
      payout,
    });

    // Busca saldo atualizado
    const updatedUser = await storage.getUser(user.id);

    // Obtém o ângulo do prêmio sorteado (sistema Canvas)
    const prizeAngles =
      wheelType === "big" ? PRIZE_ANGLES_BIG : PRIZE_ANGLES_SMALL;
    const targetAngle = prizeAngles[prizeLabel] ?? 0;

    console.log("🎰 Spin result:", {
      wheelType,
      betAmount,
      prizeIndex,
      prizeLabel,
      targetAngle,
      payout,
      balance: updatedUser?.balance,
    });

    res.json({
      prizeLabel,
      payout,
      newBalance: updatedUser?.balance || 0,
      targetAngle, // Ângulo para alinhar no topo
    });
  });

  // Nova rota para resgatar prêmio
  app.post("/api/wheel/claim-prize", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    const { payout } = req.body;
    const user = req.user as any;
    
    if (payout > 0) {
      await storage.updateBalance(user.id, payout);
      const updatedUser = await storage.getUser(user.id);
      res.json({ newBalance: updatedUser?.balance || 0 });
    } else {
      res.json({ newBalance: user.balance });
    }
  });

  app.get(api.wallet.balance.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const user = await storage.getUser((req.user as any).id);
    res.json({ balance: user?.balance || 0 });
  });

  app.post(api.wallet.deposit.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const { amount } = req.body;

    const tx = await storage.createTransaction({
      userId: (req.user as any).id,
      type: "deposit",
      amount,
      status: "completed",
    });

    await storage.updateBalance((req.user as any).id, amount);

    res.status(201).json(tx);
  });

  app.post(api.wallet.withdraw.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const { amount } = req.body;
    const user = req.user as any;

    if (user.balance < amount) {
      return res.status(400).json({ message: "Insufficient funds" });
    }

    const tx = await storage.createTransaction({
      userId: user.id,
      type: "withdraw",
      amount,
      status: "pending",
    });

    await storage.updateBalance(user.id, -amount);

    res.status(201).json(tx);
  });

  app.get(api.wallet.history.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const txs = await storage.getUserTransactions((req.user as any).id);
    res.json(txs);
  });

  app.get(api.referral.stats.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const stats = await storage.getReferralStats((req.user as any).id);
    const user = req.user as any;
    res.json({
      referralCode: user.referralCode || `REF-${user.id}`,
      referralCount: stats.count,
      totalEarnings: stats.earnings,
    });
  });

  app.get(api.admin.stats.path, async (req, res) => {
    if (!req.isAuthenticated() || !(req.user as any).isAdmin)
      return res.sendStatus(403);
    const stats = await storage.getStats();
    res.json(stats);
  });

  app.get(api.admin.users.path, async (req, res) => {
    if (!req.isAuthenticated() || !(req.user as any).isAdmin)
      return res.sendStatus(403);
    const users = await storage.getAllUsers();
    res.json(users);
  });

  app.get(api.admin.affiliates.path, async (req, res) => {
    if (!req.isAuthenticated() || !(req.user as any).isAdmin)
      return res.sendStatus(403);
    const affiliates = await storage.getAffiliates();
    res.json(affiliates);
  });

  app.get(api.admin.transactions.path, async (req, res) => {
    if (!req.isAuthenticated() || !(req.user as any).isAdmin)
      return res.sendStatus(403);
    const txs = await storage.getAllTransactions();
    res.json(txs);
  });

  app.get(api.admin.pendingWithdrawals.path, async (req, res) => {
    if (!req.isAuthenticated() || !(req.user as any).isAdmin)
      return res.sendStatus(403);
    const withdrawals = await storage.getPendingWithdrawals();
    res.json(withdrawals);
  });

  app.post(api.admin.approveWithdrawal.path, async (req, res) => {
    if (!req.isAuthenticated() || !(req.user as any).isAdmin)
      return res.sendStatus(403);
    const id = parseInt(req.params.id);
    const tx = await storage.updateTransactionStatus(id, "completed");
    res.json(tx);
  });

  app.post(api.admin.rejectWithdrawal.path, async (req, res) => {
    if (!req.isAuthenticated() || !(req.user as any).isAdmin)
      return res.sendStatus(403);
    const id = parseInt(req.params.id);
    const tx = await storage.updateTransactionStatus(id, "rejected");
    res.json(tx);
  });

  app.get(api.admin.userDetails.path, async (req, res) => {
    if (!req.isAuthenticated() || !(req.user as any).isAdmin)
      return res.sendStatus(403);
    const id = parseInt(req.params.id);
    const details = await storage.getUserDetails(id);
    if (!details) return res.status(404).json({ message: "User not found" });
    res.json(details);
  });

  app.put(api.admin.updateUser.path, async (req, res) => {
    if (!req.isAuthenticated() || !(req.user as any).isAdmin)
      return res.sendStatus(403);
    const id = parseInt(req.params.id);

    let updateData = { ...req.body };

    if (updateData.password && updateData.password.trim() !== "") {
      const { scrypt, randomBytes } = await import("crypto");
      const { promisify } = await import("util");
      const scryptAsync = promisify(scrypt);
      const salt = randomBytes(16).toString("hex");
      const buf = (await scryptAsync(updateData.password, salt, 64)) as Buffer;
      updateData.password = `${buf.toString("hex")}.${salt}`;
    } else {
      delete updateData.password;
    }

    const user = await storage.updateUser(id, updateData);
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  });

  app.get(api.auth.me.path, (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    res.json(req.user);
  });

  app.post("/api/dev/make-admin", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const userId = (req.user as any).id;
    const user = await storage.updateUser(userId, {
      role: "admin",
      isAdmin: true,
    });
    res.json(user);
  });

  return httpServer;
}
