import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

// ============================================
// CONFIGURAÇÃO DA ROLETA - SETORES EXTERNOS
// ============================================
interface SetorRoleta {
  premio: string;
  valorNumerico: number; // Em centavos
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

/**
 * Sorteia um prêmio baseado nos pesos configurados
 */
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

interface AnguloResultado {
  anguloNoSetor: number;
  anguloInvertido: number;
  anguloFinal: number;
  voltasCompletas: number;
}

/**
 * Calcula o ângulo exato para a roleta parar no prêmio sorteado
 * Retorna ângulo aleatório DENTRO do setor, invertido para o ponteiro fixo
 */
function calcularAnguloRoleta(setorSorteado: SetorRoleta): AnguloResultado {
  // 1. Gerar ângulo aleatório DENTRO do setor
  const anguloNoSetor = Math.random() * 
    (setorSorteado.anguloFim - setorSorteado.anguloInicio) + 
    setorSorteado.anguloInicio;
  
  // 2. INVERTER o ângulo (pois a seta está fixa no topo em 0°)
  const anguloInvertido = 360 - anguloNoSetor;
  
  // 3. Adicionar voltas completas (efeito visual dramático)
  const voltasCompletas = 4;
  const anguloFinal = (voltasCompletas * 360) + anguloInvertido;
  
  return {
    anguloNoSetor,
    anguloInvertido,
    anguloFinal,
    voltasCompletas
  };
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

    // Sorteia o prêmio usando os setores configurados
    const setores = wheelType === "big" ? SETORES_ROLETA_BIG : SETORES_ROLETA_EXTERNA;
    const setorSorteado = sortearPremioComPeso(setores);
    
    // Calcula ângulos da roleta
    const angulos = calcularAnguloRoleta(setorSorteado);
    
    const prizeLabel = setorSorteado.premio;
    const payout = setorSorteado.valorNumerico;
    const saldoAnterior = user.balance;

    // Registra a girada no histórico (sem creditar ainda)
    await storage.createSpin({
      userId: user.id,
      wheelType,
      prizeLabel,
      payout,
    });

    // Busca saldo atualizado
    const updatedUser = await storage.getUser(user.id);
    const saldoAtual = updatedUser?.balance || 0;
    const lucro = payout - betAmount;

    console.log("🎰 Spin result:", {
      wheelType,
      betAmount,
      prizeLabel,
      angulo: angulos.anguloFinal.toFixed(2),
      anguloInvertido: angulos.anguloInvertido.toFixed(2),
      payout,
      lucro,
      balance: saldoAtual,
    });

    // Resposta no formato do documento
    res.json({
      success: true,
      angulo: angulos.anguloFinal,
      premio: prizeLabel,
      valorPremio: payout,
      prizeLabel, // Compatibilidade com frontend atual
      payout,     // Compatibilidade com frontend atual
      saldoAnterior,
      saldoAtual,
      newBalance: saldoAtual, // Compatibilidade com frontend atual
      lucro,
      targetAngle: angulos.anguloInvertido, // Para o frontend (0-360°)
      detalhes: {
        userId: user.id,
        valorAposta: betAmount,
        anguloNoSetor: angulos.anguloNoSetor,
        anguloInvertido: angulos.anguloInvertido,
        voltasCompletas: angulos.voltasCompletas,
        timestamp: new Date().toISOString()
      }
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

  // ============================================
  // ENDPOINTS CONFORME DOCUMENTAÇÃO
  // ============================================
  
  /**
   * POST /api/girar-roleta
   * Sorteia prêmio e retorna ângulo final com 4 voltas
   */
  app.post("/api/girar-roleta", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const user = req.user as any;
    const { valorAposta = 300 } = req.body; // Default R$ 3,00 em centavos

    // Valida valor da aposta
    const validBets = [300, 500];
    if (!validBets.includes(valorAposta)) {
      return res.status(400).json({ 
        success: false, 
        error: "Valor de aposta inválido" 
      });
    }

    if (user.balance < valorAposta) {
      return res.status(400).json({ 
        success: false, 
        error: "Saldo insuficiente",
        saldoAtual: user.balance / 100
      });
    }

    const saldoAnterior = user.balance / 100;

    // Debita o custo da aposta
    await storage.updateBalance(user.id, -valorAposta);

    // Sorteia o prêmio
    const setorSorteado = sortearPremioComPeso(SETORES_ROLETA_EXTERNA);
    const angulos = calcularAnguloRoleta(setorSorteado);
    
    const premio = setorSorteado.premio;
    const valorPremio = setorSorteado.valorNumerico / 100; // Converter para reais

    // Registra a girada
    await storage.createSpin({
      userId: user.id,
      wheelType: "small",
      prizeLabel: premio,
      payout: setorSorteado.valorNumerico,
    });

    // Busca saldo atualizado
    const updatedUser = await storage.getUser(user.id);
    const saldoAtual = (updatedUser?.balance || 0) / 100;
    const lucro = valorPremio - (valorAposta / 100);

    console.log("🎰 Girar Roleta:", {
      premio,
      angulo: angulos.anguloFinal,
      valorPremio,
      lucro,
      saldoAtual,
    });

    // Resposta conforme documento
    res.json({
      success: true,
      angulo: Math.round(angulos.anguloFinal),
      premio,
      valorPremio,
      saldoAnterior,
      saldoAtual,
      lucro
    });
  });

  /**
   * GET /api/saldo/:userId
   * Consulta saldo do usuário
   */
  app.get("/api/saldo/:userId", async (req, res) => {
    const { userId } = req.params;
    
    const user = await storage.getUser(parseInt(userId));
    if (!user) {
      return res.status(404).json({
        success: false,
        error: "Usuário não encontrado"
      });
    }

    res.json({
      success: true,
      userId: user.id,
      nome: user.username,
      saldo: user.balance / 100, // Em reais
      totalJogadas: 0 // TODO: contar do histórico
    });
  });

  /**
   * GET /api/historico/:userId
   * Consulta histórico de jogadas
   */
  app.get("/api/historico/:userId", async (req, res) => {
    const { userId } = req.params;
    const limit = parseInt(req.query.limit as string) || 10;
    
    const user = await storage.getUser(parseInt(userId));
    if (!user) {
      return res.status(404).json({
        success: false,
        error: "Usuário não encontrado"
      });
    }

    const spins = await storage.getUserSpins(parseInt(userId));
    
    res.json({
      success: true,
      historico: spins.slice(-limit).reverse().map(spin => ({
        timestamp: spin.createdAt,
        premio: spin.prizeLabel,
        valorPremio: spin.payout / 100,
        angulo: 0 // Não armazenamos o ângulo
      }))
    });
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
