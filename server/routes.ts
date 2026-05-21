import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import rateLimit from "express-rate-limit";
import { setupAuth, hashPassword, comparePasswords, regenerateSession, requireFreshUser } from "./auth";
import { db, withRetry } from "./db";
import { requireAuth, requireAdmin, validateBody, validateIdParam, webhookRateLimit, auditLog, require2FA } from "./middleware/validation";
import {
  generateApproveToken,
  verifyApproveToken,
  verifyApprovalPassword,
  checkApprovalBruteForce,
  recordFailedApprovalAttempt,
  clearApprovalBruteForce,
  checkAndIncrementApprovalRateLimit,
  hasActiveWithdrawalSession,
  createWithdrawalSession,
  requireWithdrawal2FASession,
  detectPixKeyTypeForSimplify,
} from "./middleware/withdrawalSecurity";
import { validateApiOrigin, addSecurityHeaders } from "./middleware/apiSecurity";
import { generateCSRFToken, csrfProtection, refreshCSRFToken } from "./middleware/csrf";
import { encryptId, decryptId, hashToken, sanitizeResponse, createRef } from "./utils/crypto";
import { sanitizeApiResponse } from "./middleware/responseEncryption";
import { generateActionToken, requireActionToken, hideAdminRoutesFromNonAdmins } from "./middleware/actionToken";
import { bindSessionMetadata, validateSessionSecurity, incrementSessionVersion, storeSessionVersion } from "./middleware/sessionSecurity";
import {
  users,
  deposits,
  withdrawals,
  withdrawalSessions,
  spins,
  wheelConfig,
  affiliateCommissions,
  managerCommissions,
  paymentGatewayConfig,
  skipJumpConfig,
  systemConfig as systemConfigTable,
  notifications,
} from "@shared/schema";
import { systemConfig } from "./internal";
import { bspayService } from "./services/bspay";
import { simplifyService } from "./services/simplify";
import { gatewayManager } from "./services/gateway";
import { eq, ne, desc, sql, and, count, sum, gte, gt, or, inArray, ilike, max } from "drizzle-orm";
import { api, ROUTES, API_PREFIX } from "@shared/routes";
import {
  getSetoresByType,
  calcularAnguloMedioSetor,
  sortearPremioComPesoDinamico,
  getSetoresComPesosDinamicos,
  atualizarPesosDinamicos,
  getPesosDinamicos,
  type SetorRoleta,
} from "@shared/wheel-config";

// ============================================
// VALIDAR CONFIGURAÇÃO AO INICIAR (OPCIONAL)
// ============================================
// Descomentar para ver tabela de validação no console
// validarConfiguracao();

// ============================================
// ROTAS DA API
// ============================================

export async function registerRoutes(httpServer: Server, app: Express) {
  setupAuth(app);

  // Security middlewares
  app.use(addSecurityHeaders);
  app.use('/api', validateApiOrigin);
  app.use('/api', refreshCSRFToken);
  app.use('/api', sanitizeApiResponse);
  
  // Session security - bind metadata and validate session integrity
  app.use(bindSessionMetadata);
  app.use('/api', validateSessionSecurity);

  // CSRF Token endpoint
  app.get(ROUTES.auth.csrfToken, requireAuth, (req: Request, res: Response) => {
    const token = generateCSRFToken(req);
    res.json({ csrfToken: token });
  });

  // Apply CSRF protection to admin mutation routes
  app.use(`/api/${API_PREFIX}/adm`, (req: Request, res: Response, next: NextFunction) => {
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
      return next();
    }
    return csrfProtection(req, res, next);
  });

  // Apply CSRF protection to affiliate mutation routes (withdrawals)
  app.use(`/api/${API_PREFIX}/a`, (req: Request, res: Response, next: NextFunction) => {
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
      return next();
    }
    return csrfProtection(req, res, next);
  });

  // Hide admin routes from non-admins (return 404 instead of 403)
  app.use(`/api/${API_PREFIX}/adm`, hideAdminRoutesFromNonAdmins);

  // Generate action token for critical operations
  app.post(ROUTES.auth.actionToken, requireAdmin, (req: Request, res: Response) => {
    const user = req.user as any;
    const { action, targetId } = req.body;
    
    if (!action) {
      return res.status(400).json({ message: 'Ação é obrigatória' });
    }
    
    const effectiveTargetId = targetId || 'system';
    
    const validActions = [
      'approve_withdrawal', 'reject_withdrawal',
      'approve_deposit', 'reject_deposit',
      'delete_user', 'update_user', 'create_user',
      'set_skip_ratio', 'toggle_demo', 'update_demo_multiplier',
      'set_affiliate_commission', 'update_wheel_config',
      'set_manager_commission', 'demote_manager',
      'promote_affiliate', 'update_affiliate_commission'
    ];
    
    if (!validActions.includes(action)) {
      return res.status(400).json({ message: 'Ação inválida' });
    }
    
    const token = generateActionToken(
      action,
      effectiveTargetId.toString(),
      user.id,
      req.ip || '',
      req.headers['user-agent'] || ''
    );
    
    res.json({ actionToken: token, expiresIn: 300 });
  });

  // ============================================
  // CARREGAR CREDENCIAIS DO GATEWAY ATIVO AO INICIAR
  // ============================================
  try {
    await gatewayManager.loadCredentials();
    const provider = await gatewayManager.getCurrentProvider();
    if (provider) {
      console.log(`Gateway ${provider.toUpperCase()} carregado`);
    }
  } catch (error) {
    console.log("Gateway: Aguardando configuracao");
  }

  // ============================================
  // CARREGAR PESOS DO BANCO DE DADOS AO INICIAR
  // Separados por userType: normal e demo
  // ============================================
  try {
    const dbWeights = await db.select().from(wheelConfig);

    if (dbWeights.length > 0) {
      // SMALL - Normal
      const smallNormal = dbWeights
        .filter(
          (w) =>
            w.wheelType === "small" && (w.userType === "normal" || !w.userType),
        )
        .map((w) => ({ numero: w.sectorNumber, peso: w.weight }));

      // SMALL - Demo
      const smallDemo = dbWeights
        .filter((w) => w.wheelType === "small" && w.userType === "demo")
        .map((w) => ({ numero: w.sectorNumber, peso: w.weight }));

      // BIG - Normal
      const bigNormal = dbWeights
        .filter(
          (w) =>
            w.wheelType === "big" && (w.userType === "normal" || !w.userType),
        )
        .map((w) => ({ numero: w.sectorNumber, peso: w.weight }));

      // BIG - Demo
      const bigDemo = dbWeights
        .filter((w) => w.wheelType === "big" && w.userType === "demo")
        .map((w) => ({ numero: w.sectorNumber, peso: w.weight }));

      // INNER - Normal
      const innerNormal = dbWeights
        .filter(
          (w) =>
            w.wheelType === "inner" && (w.userType === "normal" || !w.userType),
        )
        .map((w) => ({ numero: w.sectorNumber, peso: w.weight }));

      // INNER - Demo
      const innerDemo = dbWeights
        .filter((w) => w.wheelType === "inner" && w.userType === "demo")
        .map((w) => ({ numero: w.sectorNumber, peso: w.weight }));

      if (smallNormal.length > 0) {
        atualizarPesosDinamicos("small", "normal", smallNormal);
        console.log("📂 Pesos SMALL-NORMAL carregados");
      }
      if (smallDemo.length > 0) {
        atualizarPesosDinamicos("small", "demo", smallDemo);
        console.log("📂 Pesos SMALL-DEMO carregados");
      }
      if (innerNormal.length > 0) {
        atualizarPesosDinamicos("inner", "normal", innerNormal);
        console.log("📂 Pesos INNER-NORMAL carregados");
      }
      if (innerDemo.length > 0) {
        atualizarPesosDinamicos("inner", "demo", innerDemo);
        console.log("📂 Pesos INNER-DEMO carregados");
      }
      if (bigNormal.length > 0) {
        atualizarPesosDinamicos("big", "normal", bigNormal);
        console.log("📂 Pesos BIG-NORMAL carregados");
      }
      if (bigDemo.length > 0) {
        atualizarPesosDinamicos("big", "demo", bigDemo);
        console.log("📂 Pesos BIG-DEMO carregados");
      }
    } else {
      console.log(
        "📂 Nenhum peso personalizado no banco. Usando valores padrão.",
      );
    }
  } catch (error) {
    console.error("⚠️ Erro ao carregar pesos do banco:", error);
  }

  // ============================================
  // ROTA: Girar Roleta
  // ✅ Nova lógica: R$5 = só roleta interna, R$10 = ambas roletas
  // ============================================
  app.post(api.wheel.spin.path, requireAuth, async (req, res) => {
    const user = req.user as any;

    try {
      const validatedInput = api.wheel.spin.input.safeParse(req.body);
      if (!validatedInput.success) {
        return res.status(400).json({ message: "Dados inválidos" });
      }
      const { wheelType, betAmount } = validatedInput.data;

      // Nova lógica de apostas:
      // R$ 3 (300) = Gira APENAS a roleta interna (dinheiro)
      // R$ 5 (500) = Gira AMBAS roletas (prêmio físico + dinheiro)
      if (betAmount !== 300 && betAmount !== 500) {
        return res
          .status(400)
          .json({ message: "Aposta deve ser R$ 3 ou R$ 5" });
      }

      // Validar saldo
      const [userData] = await db
        .select()
        .from(users)
        .where(eq(users.id, user.id));

      if (!userData) {
        return res.status(404).json({ message: "Usuário não encontrado" });
      }

      // Para usuários DEMO, usar balanceDemo; para normais, usar balance
      const isDemo = userData.isDemo;
      const currentBalance = isDemo ? userData.balanceDemo : userData.balance;

      if (currentBalance < betAmount) {
        return res.status(403).json({ message: "Saldo insuficiente" });
      }

      // Determinar qual roleta girar baseado no valor da aposta
      const spinInnerOnly = betAmount === 300; // R$3 = só inner
      const spinBoth = betAmount === 500; // R$5 = ambas

      // Sortear prêmio da roleta INTERNA (sempre gira)
      const setorInner: SetorRoleta = sortearPremioComPesoDinamico("inner", isDemo);
      const innerAngle = calcularAnguloMedioSetor(setorInner);
      const innerPrize = setorInner.premio;
      const innerPayout = setorInner.valorNumerico;

      // Sortear prêmio da roleta EXTERNA (só se R$10)
      let setorOuter: SetorRoleta | null = null;
      let outerAngle: number | null = null;
      let outerPrize: string | null = null;
      let outerPayout = 0;

      if (spinBoth) {
        setorOuter = sortearPremioComPesoDinamico("small", isDemo);
        outerAngle = calcularAnguloMedioSetor(setorOuter);
        outerPrize = setorOuter.premio;
        outerPayout = setorOuter.valorNumerico;
      }

      // Calcular payout total (inner + outer se aplicável)
      const totalPayout = innerPayout + outerPayout;

      // Atualizar saldo (debitar aposta)
      const newBalance = currentBalance - betAmount;
      if (isDemo) {
        await db
          .update(users)
          .set({ balanceDemo: newBalance })
          .where(eq(users.id, user.id));
      } else {
        const currentRollover = userData.balanceRollover || 0;
        const newRollover = Math.max(currentRollover - betAmount, 0);
        await db
          .update(users)
          .set({ balance: newBalance, balanceRollover: newRollover })
          .where(eq(users.id, user.id));
      }

      // Registrar spin no histórico
      const prizeLabel = spinBoth 
        ? `${outerPrize} + ${innerPrize}` 
        : innerPrize;

      await db.insert(spins).values({
        userId: user.id,
        wheelType: spinBoth ? "small" : "inner",
        prizeLabel,
        payout: totalPayout,
      });

      // Log
      if (process.env.NODE_ENV === 'production') {
        console.log(`🎰 ${userData.username}: ${prizeLabel}`);
      } else {
        console.log(
          spinBoth ? "🎁💰 Spin Result - DUPLO:" : "💰 Spin Result - INNER:",
          {
            usuario: userData.username,
            tipo: spinBoth ? "AMBAS ROLETAS (R$5)" : "SÓ INTERNA (R$3)",
            aposta: `R$ ${(betAmount / 100).toFixed(2)}`,
            innerPrize,
            innerAngle: `${innerAngle}°`,
            outerPrize: outerPrize || "N/A",
            outerAngle: outerAngle ? `${outerAngle}°` : "N/A",
            totalPayout: `R$ ${(totalPayout / 100).toFixed(2)}`,
            saldo: `R$ ${(newBalance / 100).toFixed(2)}`,
          },
        );
      }

      // Resposta com dados de ambas roletas
      res.json({
        // Dados da roleta interna (sempre presente)
        innerPrize,
        innerPayout,
        innerAngle,
        innerNumero: setorInner.numero,
        // Dados da roleta externa (só se R$10)
        outerPrize,
        outerPayout,
        outerAngle,
        outerNumero: setorOuter?.numero || null,
        // Totais
        totalPayout,
        newBalance,
        spinBoth,
        // Compatibilidade
        prizeLabel,
        payout: totalPayout,
        targetAngle: spinBoth ? outerAngle : innerAngle,
        numero: spinBoth ? setorOuter?.numero : setorInner.numero,
      });
    } catch (error: any) {
      console.error("❌ Erro no spin:", error);
      res.status(400).json({
        message: error.message || "Erro ao girar roleta",
      });
    }
  });

  // ============================================
  // ROTA: Resgatar Prêmio
  // ✅ Não credita se for "NADA" (payout = 0)
  // ============================================
  app.post(api.wheel.claimPrize.path, requireAuth, async (req, res) => {
    const user = req.user as any;

    try {
      const validatedInput = api.wheel.claimPrize.input.safeParse(req.body);
      if (!validatedInput.success) {
        return res.status(400).json({ message: "Dados inválidos" });
      }
      const { payout } = validatedInput.data;

      // Se payout = 0, apenas retorna o saldo atual (NADA ou prêmio físico)
      if (payout <= 0) {
        const [userData] = await db
          .select()
          .from(users)
          .where(eq(users.id, user.id));

        // Para usuários DEMO, retornar balanceDemo
        const currentBalance = userData?.isDemo
          ? userData.balanceDemo
          : userData?.balance;
        return res.json({ newBalance: currentBalance || 0 });
      }

      // Buscar dados atuais do usuário
      const [userData] = await db
        .select()
        .from(users)
        .where(eq(users.id, user.id));

      if (!userData) {
        return res.status(404).json({ message: "Usuário não encontrado" });
      }

      // Para usuários DEMO, usar/atualizar balanceDemo; para normais, usar balance
      const isDemo = userData.isDemo;
      const currentBalance = isDemo ? userData.balanceDemo : userData.balance;
      const newBalance = currentBalance + payout;

      if (isDemo) {
        await db
          .update(users)
          .set({ balanceDemo: newBalance })
          .where(eq(users.id, user.id));
      } else {
        await db
          .update(users)
          .set({ balance: newBalance })
          .where(eq(users.id, user.id));
      }

      console.log("💰 Prêmio resgatado:", {
        usuario: userData.username,
        payout: `R$ ${(payout / 100).toFixed(2)}`,
        novoSaldo: `R$ ${(newBalance / 100).toFixed(2)}`,
        isDemo,
      });

      res.json({ newBalance });
    } catch (error: any) {
      console.error("❌ Erro ao resgatar prêmio:", error);
      res.status(400).json({
        message: error.message || "Erro ao resgatar prêmio",
      });
    }
  });

  // ============================================
  // ROTAS: Carteira (Wallet)
  // ============================================

  app.get(api.wallet.balance.path, requireAuth, async (req, res) => {
    const user = req.user as any;
    const [userData] = await db
      .select()
      .from(users)
      .where(eq(users.id, user.id));

    if (!userData) {
      return res.status(404).json({ message: "Usuário não encontrado" });
    }

    // Para usuarios DEMO, retornar balanceDemo; para normais, retornar balance
    
    const balance = userData.isDemo ? userData.balanceDemo : userData.balance;
    res.json({ 
      balance, 
      isDemo: userData.isDemo,
      balanceRollover: userData.balanceRollover || 0,
    });
  });

  // Recarga de saldo DEMO (apenas para usuários DEMO)
  
  app.post(ROUTES.wallet.demoReload, requireAuth, async (req, res) => {
    const user = req.user as any;

    try {
      const [userData] = await db
        .select()
        .from(users)
        .where(eq(users.id, user.id));

      if (!userData) {
        return res.status(404).json({ message: "Usuário não encontrado" });
      }

      if (!userData.isDemo) {
        return res.status(403).json({
          message:
            "Apenas usuarios DEMO podem recarregar saldo de demonstracao",
        });
      }

      // Recarregar com R$ 100,00 de saldo demo
      
      const reloadAmount = 10000; // 100 reais em centavos
      const newBalanceDemo = userData.balanceDemo + reloadAmount;

      await db
        .update(users)
        .set({ balanceDemo: newBalanceDemo })
        .where(eq(users.id, user.id));

      console.log("🎮 Recarga DEMO realizada:", {
        usuario: userData.username,
        valor: `R$ ${(reloadAmount / 100).toFixed(2)}`,
        novoSaldoDemo: `R$ ${(newBalanceDemo / 100).toFixed(2)}`,
      });

      res.json({
        balance: newBalanceDemo,
        message: "Saldo demo recarregado com sucesso!",
      });
    } catch (error: any) {
      console.error("❌ Erro na recarga DEMO:", error);
      res
        .status(400)
        .json({ message: error.message || "Erro ao recarregar saldo demo" });
    }
  });

  // Saque simulado DEMO (apenas para usuários DEMO)
  app.post(ROUTES.wallet.demoWithdraw, requireAuth, async (req, res) => {
    const user = req.user as any;

    try {
      const { amount, pixKey } = req.body;

      if (!amount || amount <= 0) {
        return res.status(400).json({ message: "Valor inválido" });
      }

      if (!pixKey) {
        return res.status(400).json({ message: "Chave PIX é obrigatória" });
      }

      const [userData] = await db
        .select()
        .from(users)
        .where(eq(users.id, user.id));

      if (!userData) {
        return res.status(404).json({ message: "Usuário não encontrado" });
      }

      if (!userData.isDemo) {
        return res.status(403).json({
          message: "Apenas usuarios DEMO podem fazer saques simulados",
        });
      }

      if (userData.balanceDemo < amount) {
        return res.status(400).json({ message: "Saldo insuficiente" });
      }

      // Debitar saldo demo
      const newBalanceDemo = userData.balanceDemo - amount;

      await db
        .update(users)
        .set({ balanceDemo: newBalanceDemo })
        .where(eq(users.id, user.id));

      // Criar saque simulado (já aprovado)
      const [withdrawal] = await db
        .insert(withdrawals)
        .values({
          userId: user.id,
          amount,
          status: "completed",
          pixKey,
          withdrawalType: "user",
        })
        .returning();

      console.log("🎮 Saque DEMO simulado:", {
        usuario: userData.username,
        valor: `R$ ${(amount / 100).toFixed(2)}`,
        novoSaldoDemo: `R$ ${(newBalanceDemo / 100).toFixed(2)}`,
        pixKey,
      });

      res.status(201).json({
        withdrawal,
        newBalance: newBalanceDemo,
        message: "Saque processado com sucesso!",
      });
    } catch (error: any) {
      console.error("❌ Erro no saque DEMO:", error);
      res
        .status(400)
        .json({ message: error.message || "Erro ao processar saque demo" });
    }
  });

  app.get(api.wallet.history.path, requireAuth, async (req, res) => {
    const user = req.user as any;
    
    // Query both deposits and withdrawals
    const userDeposits = await db
      .select()
      .from(deposits)
      .where(eq(deposits.userId, user.id))
      .orderBy(desc(deposits.createdAt))
      .limit(50);

    const userWithdrawals = await db
      .select()
      .from(withdrawals)
      .where(eq(withdrawals.userId, user.id))
      .orderBy(desc(withdrawals.createdAt))
      .limit(50);

    // Combine and sort by createdAt
    const combined = [
      ...userDeposits.map(d => ({
        ref: hashToken(`dep:${d.id}:${d.createdAt}:${user.id}`).slice(0, 12),
        type: "deposit" as const,
        amount: d.amount,
        status: d.status,
        createdAt: d.createdAt ? d.createdAt.toISOString() : null,
      })),
      ...userWithdrawals.map(w => ({
        ref: hashToken(`wd:${w.id}:${w.createdAt}:${user.id}`).slice(0, 12),
        type: w.withdrawalType === "manager"
          ? "manager_withdrawal" as const
          : w.withdrawalType === "affiliate"
            ? "affiliate_withdrawal" as const
            : "withdrawal" as const,
        amount: w.amount,
        status: w.status,
        createdAt: w.createdAt ? w.createdAt.toISOString() : null,
      })),
    ].sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
     .slice(0, 50);

    res.json(combined);
  });

  // ============================================
  // ROTAS: Perfil do Usuario
  // ============================================

  app.patch(ROUTES.profile.update, requireAuth, async (req, res) => {
    const user = req.user as any;

    try {
      const { fullName, email, phone } = req.body;

      const updateData: any = {};
      if (fullName !== undefined) updateData.fullName = fullName;
      if (email !== undefined) updateData.email = email;
      if (phone !== undefined) updateData.phone = phone;

      if (Object.keys(updateData).length === 0) {
        return res.status(400).json({ message: "Nenhum dado para atualizar" });
      }

      await db.update(users).set(updateData).where(eq(users.id, user.id));

      const [updatedUser] = await db
        .select()
        .from(users)
        .where(eq(users.id, user.id));

      console.log("Perfil atualizado:", {
        usuario: updatedUser.username,
        dados: updateData,
      });

      res.json(sanitizeResponse(updatedUser));
    } catch (error: any) {
      console.error("Erro ao atualizar perfil:", error);
      res
        .status(400)
        .json({ message: error.message || "Erro ao atualizar perfil" });
    }
  });

  app.post(ROUTES.profile.changePassword, requireAuth, async (req, res) => {
    const user = req.user as any;

    try {
      const { currentPassword, newPassword } = req.body;

      if (!currentPassword || !newPassword) {
        return res
          .status(400)
          .json({ message: "Senha atual e nova senha sao obrigatorias" });
      }

      if (newPassword.length < 4) {
        return res
          .status(400)
          .json({ message: "A nova senha deve ter pelo menos 4 caracteres" });
      }

      const [userData] = await db
        .select()
        .from(users)
        .where(eq(users.id, user.id));

      if (!userData) {
        return res.status(404).json({ message: "Usuario nao encontrado" });
      }

      const isValidPassword = await comparePasswords(
        currentPassword,
        userData.password,
      );
      if (!isValidPassword) {
        return res.status(401).json({ message: "Senha atual incorreta" });
      }

      const hashedPassword = await hashPassword(newPassword);

      await db
        .update(users)
        .set({ password: hashedPassword })
        .where(eq(users.id, user.id));

      // SEGURANÇA REFORÇADA: Incrementar versão de sessão (invalida TODAS as sessões antigas)
      await incrementSessionVersion(user.id);
      
      // Atualizar a sessão atual com a nova versão
      const [updatedUserData] = await db
        .select({ sessionVersion: users.sessionVersion })
        .from(users)
        .where(eq(users.id, user.id));
      
      if (updatedUserData) {
        storeSessionVersion(req, updatedUserData.sessionVersion);
      }

      // Também deletar sessões antigas como medida extra
      const currentSessionId = req.sessionID;
      try {
        const userIdPattern = `%"user":${user.id}%`;
        await db.execute(
          sql`DELETE FROM session WHERE sess::text LIKE ${userIdPattern} AND sid != ${currentSessionId}`
        );
        console.log("🔒 Sessões antigas invalidadas para:", userData.username);
      } catch (sessionErr) {
        console.error("Erro ao invalidar sessões:", sessionErr);
      }

      console.log("🔐 Senha alterada com invalidação de sessões:", { 
        usuario: userData.username,
        ip: req.ip || req.headers['x-forwarded-for'] || 'unknown',
        newSessionVersion: updatedUserData?.sessionVersion,
        timestamp: new Date().toISOString()
      });

      res.json({ message: "Senha alterada com sucesso" });
    } catch (error: any) {
      console.error("Erro ao alterar senha:", error);
      res
        .status(400)
        .json({ message: error.message || "Erro ao alterar senha" });
    }
  });

  app.post(api.wallet.deposit.path, requireAuth, async (req, res) => {
    const user = req.user as any;

    try {
      const validatedInput = api.wallet.deposit.input.safeParse(req.body);
      if (!validatedInput.success) {
        return res.status(400).json({ message: "Dados inválidos" });
      }
      const { amount } = validatedInput.data;

      if (amount <= 0) {
        return res.status(400).json({ message: "Valor inválido" });
      }

      const [userData] = await db
        .select()
        .from(users)
        .where(eq(users.id, user.id));

      if (!userData) {
        return res.status(404).json({ message: "Usuário não encontrado" });
      }

      // Bloquear depósitos para usuários DEMO
      if (userData.isDemo) {
        return res
          .status(403)
          .json({ message: "Usuarios DEMO nao podem fazer depositos" });
      }

      // ✅ SISTEMA DE BÔNUS DE DEPÓSITO
      let bonusAmount = 0;
      if (amount >= 50000) {
        // R$500+ → Bônus R$300
        bonusAmount = 30000;
      } else if (amount >= 25000) {
        // R$250+ → Bônus R$100
        bonusAmount = 10000;
      } else if (amount >= 5000) {
        // R$50+ → Bônus R$20
        bonusAmount = 2000;
      }

      // Calcular novo saldo (depósito + bônus)
      const newBalance = userData.balance + amount + bonusAmount;
      
      // Rollover 1x do bônus (usuário precisa apostar o valor do bônus antes de sacar)
      const currentRollover = userData.balanceRollover || 0;
      const newRollover = currentRollover + bonusAmount; // 1x do bônus

      await db
        .update(users)
        .set({ 
          balance: newBalance,
          balanceRollover: newRollover
        })
        .where(eq(users.id, user.id));
      
      if (bonusAmount > 0) {
        console.log("🎁 Bônus de depósito aplicado:", {
          usuario: userData.username,
          deposito: `R$ ${(amount / 100).toFixed(2)}`,
          bonus: `R$ ${(bonusAmount / 100).toFixed(2)}`,
          rollover: `R$ ${(newRollover / 100).toFixed(2)}`,
        });
      }

      // ✅ VERIFICAR SE DEVE PULAR ESTE DEPÓSITO
      let isSkipped = false;
      let skipInfo = null;

      if (userData.referredBy) {
        // Buscar afiliado/gerente
        let [affiliate] = await db
          .select()
          .from(users)
          .where(eq(users.referralCode, userData.referredBy));

        if (
          !affiliate &&
          (userData.referredBy.startsWith("REF-") ||
            userData.referredBy.startsWith("MGR-"))
        ) {
          const id = parseInt(userData.referredBy.replace(/^(REF-|MGR-)/, ""));
          if (!isNaN(id)) {
            [affiliate] = await db.select().from(users).where(eq(users.id, id));
          }
        }

        if (affiliate) {
          // ✅ VERIFICAR SKIP RATIO
          if (affiliate.skipRatio > 0) {
            // Incrementar contador
            const newCounter = affiliate.skipCounter + 1;

            // Verificar se deve pular
            if (newCounter >= affiliate.skipRatio) {
              isSkipped = true;
              skipInfo = {
                affiliateId: affiliate.id,
                affiliateName: affiliate.username,
                skipRatio: affiliate.skipRatio,
                counter: newCounter,
              };

              // Resetar contador
              await db
                .update(users)
                .set({ skipCounter: 0 })
                .where(eq(users.id, affiliate.id));
            } else {
              // Apenas incrementar contador
              await db
                .update(users)
                .set({ skipCounter: newCounter })
                .where(eq(users.id, affiliate.id));
            }
          }
        }
      }

      const [deposit] = await db
        .insert(deposits)
        .values({
          userId: user.id,
          amount,
          status: "completed",
          isSkipped,
        })
        .returning();
    
    // Use deposit variable name but keep transaction alias for downstream commission code
    const transaction = deposit;

      console.log(
        isSkipped ? "⏭️  Depósito PULADO:" : "💵 Depósito realizado:",
        {
          usuario: userData.username,
          valor: `R$ ${(amount / 100).toFixed(2)}`,
          bonus: bonusAmount > 0 ? `R$ ${(bonusAmount / 100).toFixed(2)}` : "N/A",
          novoSaldo: `R$ ${(newBalance / 100).toFixed(2)}`,
          rollover: `R$ ${(newRollover / 100).toFixed(2)}`,
          isSkipped,
          skipInfo: isSkipped ? skipInfo : undefined,
        },
      );

      // ✅ PROCESSAR COMISSÕES (APENAS SE NÃO PULADO)
      if (!isSkipped && userData.referredBy) {
        let [affiliate] = await db
          .select()
          .from(users)
          .where(eq(users.referralCode, userData.referredBy));

        // Tentar padrões alternativos se não encontrou
        if (!affiliate) {
          if (userData.referredBy.startsWith("REF-")) {
            const affiliateId = parseInt(
              userData.referredBy.replace("REF-", ""),
            );
            if (!isNaN(affiliateId)) {
              [affiliate] = await db
                .select()
                .from(users)
                .where(eq(users.id, affiliateId));
            }
          } else if (userData.referredBy.startsWith("AFF-")) {
            const affiliateId = parseInt(
              userData.referredBy.replace("AFF-", ""),
            );
            if (!isNaN(affiliateId)) {
              [affiliate] = await db
                .select()
                .from(users)
                .where(eq(users.id, affiliateId));
            }
          } else if (userData.referredBy.startsWith("MGR-")) {
            const managerId = parseInt(userData.referredBy.replace("MGR-", ""));
            if (!isNaN(managerId)) {
              [affiliate] = await db
                .select()
                .from(users)
                .where(eq(users.id, managerId));
            }
          }
        }

        if (affiliate && (affiliate.role === "affiliate" || affiliate.role === "manager")) {
          // ✅ VERIFICAR MODO CPA - Se ativo, só conta primeiro depósito (FTD)
          let shouldProcessCommission = true;

          if (affiliate.cpaMode && affiliate.role === "affiliate") {
            const previousDeposits = await db
              .select({ count: count() })
              .from(deposits)
              .where(and(eq(deposits.userId, userData.id), eq(deposits.status, "completed")));
            const depositCount = previousDeposits[0]?.count || 0;
            if (depositCount > 1) {
              shouldProcessCommission = false;
              console.log("⏭️ Modo CPA ativo - comissão não processada:", {
                afiliado: affiliate.username,
                usuario: userData.username,
              });
            }
          }

          if (shouldProcessCommission) {
            try {
              await db.transaction(async (tx) => {
                await processNLevelCommissions(tx, affiliate, userData, transaction.id, amount);
              });
            } catch (commissionError) {
              console.error("⚠️ Erro ao processar comissões N-nível:", commissionError);
            }
          }
        }
      }

      res.status(201).json({
        ...transaction,
        bonusAmount,
        totalCredited: amount + bonusAmount,
        rollover: newRollover,
        message: bonusAmount > 0 
          ? `Depósito de R$ ${(amount / 100).toFixed(2)} + Bônus de R$ ${(bonusAmount / 100).toFixed(2)}!`
          : `Depósito de R$ ${(amount / 100).toFixed(2)} realizado com sucesso!`,
      });
    } catch (error: any) {
      console.error("❌ Erro no depósito:", error);
      res.status(400).json({
        message: error.message || "Erro ao processar depósito",
      });
    }
  });

  app.post(api.wallet.withdraw.path, requireAuth, async (req, res) => {
    const user = req.user as any;

    try {
      const validatedInput = api.wallet.withdraw.input.safeParse(req.body);
      if (!validatedInput.success) {
        return res.status(400).json({ message: "Dados inválidos" });
      }
      const { amount, pixKey, password } = validatedInput.data;

      // Verificar senha antes de processar saque
      const [userForPassword] = await db
        .select({ password: users.password })
        .from(users)
        .where(eq(users.id, user.id));
      
      if (!userForPassword) {
        return res.status(404).json({ message: "Usuário não encontrado" });
      }

      const isPasswordValid = await comparePasswords(password, userForPassword.password);
      if (!isPasswordValid) {
        console.log("⚠️ Saque bloqueado - senha incorreta:", {
          evento: "SAQUE_SENHA_INCORRETA",
          userId: user.id,
          ip: req.ip || req.headers['x-forwarded-for'] || 'unknown',
          timestamp: new Date().toISOString(),
        });
        return res.status(401).json({ message: "Senha incorreta" });
      }

      if (amount <= 0) {
        return res.status(400).json({ message: "Valor inválido" });
      }

      const [userData] = await db
        .select()
        .from(users)
        .where(eq(users.id, user.id));

      if (!userData) {
        return res.status(404).json({ message: "Usuário não encontrado" });
      }

      // Bloquear saques para usuários DEMO
      if (userData.isDemo) {
        return res
          .status(403)
          .json({ message: "Usuarios DEMO nao podem fazer saques" });
      }

      // Bloquear saques se houver rollover pendente
      const pendingRollover = userData.balanceRollover || 0;
      if (pendingRollover > 0) {
        return res
          .status(403)
          .json({ 
            message: `Voce precisa movimentar R$ ${(pendingRollover / 100).toFixed(2).replace(".", ",")} antes de sacar` 
          });
      }

      // Valor mínimo de saque: R$ 30,00 (3000 centavos)
      const MIN_WITHDRAWAL = 3000; // R$ 30,00
      if (amount < MIN_WITHDRAWAL) {
        return res
          .status(400)
          .json({ message: "Valor mínimo de saque: R$ 30,00" });
      }

      if (userData.balance < amount) {
        return res.status(400).json({ message: "Saldo insuficiente" });
      }

      const newBalance = userData.balance - amount;

      await db
        .update(users)
        .set({ balance: newBalance })
        .where(eq(users.id, user.id));

      const [withdrawal] = await db
        .insert(withdrawals)
        .values({
          userId: user.id,
          amount,
          status: "pending",
          pixKey: pixKey || null,
          withdrawalType: "user",
        })
        .returning();

      const logData = {
        evento: "SAQUE_USUARIO",
        withdrawalId: withdrawal.id,
        usuario: userData.username || 'UNDEFINED',
        userId: user.id,
        valor: `R$ ${(amount / 100).toFixed(2)}`,
        saldoAnterior: `R$ ${(userData.balance / 100).toFixed(2)}`,
        novoSaldo: `R$ ${(newBalance / 100).toFixed(2)}`,
        pixKey: pixKey || "não informado",
        ip: req.ip || req.headers['x-forwarded-for'] || 'unknown',
        xForwardedFor: req.headers['x-forwarded-for'] || 'none',
        xRealIp: req.headers['x-real-ip'] || 'none',
        userAgent: (req.headers['user-agent'] || 'unknown').substring(0, 150),
        origin: req.headers['origin'] || 'unknown',
        referer: req.headers['referer'] || 'none',
        timestamp: new Date().toISOString(),
      };
      console.log("💸 Saque solicitado:", JSON.stringify(logData));

      res.status(201).json(withdrawal);
    } catch (error: any) {
      console.error("❌ Erro no saque:", error);
      res.status(400).json({
        message: error.message || "Erro ao processar saque",
      });
    }
  });

  // ============================================
  // ROTAS ADMIN - Gerenciar Skip Ratio
  // ============================================

  app.put(`/api/${API_PREFIX}/adm/users/:userId/skip`, requireAdmin, async (req, res) => {
    const userId = decryptId(req.params.userId);
    if (!userId) {
      return res.status(400).json({ message: "ID de usuário inválido" });
    }

    const { skipRatio } = req.body;
    if (typeof skipRatio !== "number" || skipRatio < 0 || skipRatio > 100) {
      return res
        .status(400)
        .json({ message: "Skip ratio deve ser entre 0 e 100" });
    }

    const [updated] = await db
      .update(users)
      .set({
        skipRatio,
        skipCounter: 0, // Resetar contador
      })
      .where(eq(users.id, userId))
      .returning();

    if (!updated) {
      return res.status(404).json({ message: "Usuário não encontrado" });
    }

    console.log(
      `⏭️  Admin definiu skip ratio de ${updated.username}: ${skipRatio}`,
    );

    res.json(updated);
  });

  // Reset 2FA - Remove autenticação de dois fatores de um usuário
  app.post(`/api/${API_PREFIX}/adm/users/:userId/reset-2fa`, requireAdmin, auditLog("RESET_2FA"), async (req, res) => {
    const userId = decryptId(req.params.userId);
    if (!userId) {
      return res.status(400).json({ message: "ID de usuário inválido" });
    }

    const target = await db.query.users.findFirst({ where: eq(users.id, userId) });
    if (!target) {
      return res.status(404).json({ message: "Usuário não encontrado" });
    }

    await db
      .update(users)
      .set({
        twoFactorEnabled: false,
        twoFactorSecret: null,
        twoFactorBackupCodes: null,
      })
      .where(eq(users.id, userId));

    console.log(`🔐 Admin ${(req.user as any)?.username} resetou o 2FA de ${target.username}`);
    res.json({ message: "2FA removido com sucesso", username: target.username });
  });

  // Toggle CPA Mode - Modo onde afiliado só ganha comissão no FTD
  app.put(`/api/${API_PREFIX}/adm/users/:userId/cpa`, requireAdmin, async (req, res) => {
    const userId = decryptId(req.params.userId);
    if (!userId) {
      return res.status(400).json({ message: "ID de usuário inválido" });
    }

    const { cpaMode } = req.body;
    if (typeof cpaMode !== "boolean") {
      return res
        .status(400)
        .json({ message: "cpaMode deve ser true ou false" });
    }

    const [updated] = await db
      .update(users)
      .set({ cpaMode })
      .where(eq(users.id, userId))
      .returning();

    if (!updated) {
      return res.status(404).json({ message: "Usuário não encontrado" });
    }

    console.log(
      `🎯 Admin ${cpaMode ? "ativou" : "desativou"} modo CPA para ${updated.username}`,
    );

    res.json(updated);
  });

  app.get(`/api/${API_PREFIX}/adm/users/:userId/skipinfo`, requireAdmin, async (req, res) => {
    const userId = decryptId(req.params.userId);
    if (!userId) {
      return res.status(400).json({ message: "ID de usuário inválido" });
    }

    const [user] = await db.select().from(users).where(eq(users.id, userId));

    if (!user) {
      return res.status(404).json({ message: "Usuário não encontrado" });
    }

    // Usar o mesmo fallback que o endpoint de affiliates
    const referralCode = user.referralCode || `REF-${user.id}`;

    // Buscar depósitos pulados de usuários indicados por este afiliado
    const [skippedCount] = await db
      .select({ count: count() })
      .from(deposits)
      .where(
        and(
          eq(deposits.status, "completed"),
          eq(deposits.isSkipped, true),
          sql`${deposits.userId} IN (
          SELECT id FROM users WHERE referred_by = ${referralCode}
        )`,
        ),
      );

    // Buscar depósitos contados (não pulados) de usuários indicados por este afiliado
    const [countedCount] = await db
      .select({ count: count() })
      .from(deposits)
      .where(
        and(
          eq(deposits.status, "completed"),
          eq(deposits.isSkipped, false),
          sql`${deposits.userId} IN (
          SELECT id FROM users WHERE referred_by = ${referralCode}
        )`,
        ),
      );

    res.json({
      user: {
        id: user.id,
        username: user.username,
        skipRatio: user.skipRatio,
        skipCounter: user.skipCounter,
      },
      stats: {
        totalSkipped: skippedCount?.count || 0,
        totalCounted: countedCount?.count || 0,
        nextSkipIn:
          user.skipRatio > 0 ? user.skipRatio - user.skipCounter : null,
      },
    });
  });

  // ============================================
  // ROTAS: Programa de Afiliados
  // ============================================

  app.get(api.referral.stats.path, requireAuth, async (req, res) => {
    const user = req.user as any;

    // Contar usuários referidos
    const referredUsers = await db
      .select({ count: count() })
      .from(users)
      .where(eq(users.referredBy, user.referralCode || `REF-${user.id}`));

    const referralCount = referredUsers[0]?.count || 0;

    // TODO: Calcular ganhos de afiliado (depende da sua lógica de comissão)
    const totalEarnings = 0;

    res.json({
      referralCode: user.referralCode || `REF-${user.id}`,
      referralCount,
      totalEarnings,
    });
  });

  // ============================================
  // ROTAS: Admin
  // ============================================

  app.get(api.admin.users.path, requireAdmin, async (req, res) => {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const offset = (page - 1) * limit;
    const search = (req.query.search as string) || "";

    // Construir condição de busca
    let whereCondition = eq(users.isGhostUser, false);
    if (search.trim()) {
      const searchTerm = `%${search.trim().toLowerCase()}%`;
      whereCondition = and(
        eq(users.isGhostUser, false),
        or(
          sql`LOWER(${users.username}) LIKE ${searchTerm}`,
          sql`LOWER(${users.email}) LIKE ${searchTerm}`,
          sql`${users.phone} LIKE ${searchTerm}`,
          sql`CAST(${users.id} AS TEXT) LIKE ${searchTerm}`
        )
      ) as any;
    }

    // Contar total de usuarios (com filtro de busca)
    const [countResult] = await db
      .select({ count: count() })
      .from(users)
      .where(whereCondition);
    const totalCount = countResult?.count || 0;

    // Query otimizada - buscar usuarios com ghost totals em uma única query
    const usersWithGhostResult = await db.execute(sql`
      SELECT 
        u.*,
        COALESCE(ghost.total, 0) as ghost_total
      FROM users u
      LEFT JOIN (
        SELECT user_id, SUM(amount) as total
        FROM deposits
        WHERE status = 'completed' AND is_ghost_deposit = true
        GROUP BY user_id
      ) ghost ON ghost.user_id = u.id
      WHERE u.is_ghost_user = false
      ${search.trim() ? sql`AND (
        LOWER(u.username) LIKE ${`%${search.trim().toLowerCase()}%`}
        OR LOWER(u.email) LIKE ${`%${search.trim().toLowerCase()}%`}
        OR u.phone LIKE ${`%${search.trim()}%`}
        OR CAST(u.id AS TEXT) LIKE ${`%${search.trim()}%`}
      )` : sql``}
      ORDER BY u.created_at DESC
      LIMIT ${limit} OFFSET ${offset}
    `);

    const usersWithAdjustedBalance = usersWithGhostResult.rows.map((row: any) => {
      const ghostTotal = Number(row.ghost_total || 0);
      const visibleBalance = Math.max(0, row.balance - ghostTotal);
      return {
        id: encryptId(row.id),
        username: row.username,
        email: row.email,
        phone: row.phone,
        balance: visibleBalance,
        realBalance: row.balance,
        balanceDemo: row.balance_demo,
        balanceAffiliate: row.balance_affiliate,
        isAdmin: row.is_admin,
        isDemo: row.is_demo,
        role: row.role,
        referralCode: row.referral_code,
        referredBy: row.referred_by,
        createdAt: row.created_at,
        managerId: row.manager_id ? encryptId(row.manager_id) : null,
        affiliateCommission: row.affiliate_commission,
        skipRatio: row.skip_ratio,
        skipCounter: row.skip_counter,
      };
    });

    res.json({
      users: usersWithAdjustedBalance,
      totalCount,
      page,
      limit,
      totalPages: Math.ceil(totalCount / limit),
    });
  });

  app.get(api.admin.transactions.path, requireAdmin, async (req, res) => {
    const searchUsername = req.query.search as string | undefined;
    const hasSearch = searchUsername && searchUsername.trim().length > 0;
    
    // Quando há busca por username, buscar TODOS os depósitos desse usuário
    const depositConditions = [
      eq(users.isGhostUser, false),
      eq(deposits.isGhostDeposit, false),
    ];
    
    if (hasSearch) {
      depositConditions.push(ilike(users.username, `%${searchUsername.trim()}%`));
    }
    
    // Query deposits
    const allDeposits = await db
      .select({
        id: deposits.id,
        userId: deposits.userId,
        amount: deposits.amount,
        status: deposits.status,
        createdAt: deposits.createdAt,
        username: users.username,
      })
      .from(deposits)
      .leftJoin(users, eq(deposits.userId, users.id))
      .where(and(...depositConditions))
      .orderBy(desc(deposits.createdAt))
      .limit(hasSearch ? 500 : 100);

    // Query withdrawals — exclui demos (saques simulados não devem aparecer no admin)
    const withdrawalConditions = [eq(users.isGhostUser, false), eq(users.isDemo, false)];
    if (hasSearch) {
      withdrawalConditions.push(ilike(users.username, `%${searchUsername.trim()}%`));
    }
    
    const allWithdrawals = await db
      .select({
        id: withdrawals.id,
        userId: withdrawals.userId,
        amount: withdrawals.amount,
        status: withdrawals.status,
        pixKey: withdrawals.pixKey,
        withdrawalType: withdrawals.withdrawalType,
        processedAt: withdrawals.processedAt,
        isManualApproval: withdrawals.isManualApproval,
        createdAt: withdrawals.createdAt,
        username: users.username,
        userRole: users.role,
        managerId: users.managerId,
      })
      .from(withdrawals)
      .leftJoin(users, eq(withdrawals.userId, users.id))
      .where(and(...withdrawalConditions))
      .orderBy(desc(withdrawals.createdAt))
      .limit(hasSearch ? 500 : 100);

    // Buscar nomes dos gerentes responsáveis
    const managerIdSet = Array.from(
      new Set(allWithdrawals.map(w => w.managerId).filter((id): id is number => id != null))
    );
    const managerNameMap = new Map<number, string>();
    if (managerIdSet.length > 0) {
      const managersList = await db
        .select({ id: users.id, username: users.username })
        .from(users)
        .where(inArray(users.id, managerIdSet));
      for (const m of managersList) managerNameMap.set(m.id, m.username);
    }

    // Combine and sort
    const allTransactions = [
      ...allDeposits.map(d => ({
        id: encryptId(d.id),
        userId: d.userId ? encryptId(d.userId) : null,
        type: "deposit" as const,
        amount: d.amount,
        status: d.status,
        pixKey: null,
        createdAt: d.createdAt ? d.createdAt.toISOString() : null,
        username: d.username,
        managerName: null as string | null,
      })),
      ...allWithdrawals.map(w => ({
        id: encryptId(w.id),
        userId: w.userId ? encryptId(w.userId) : null,
        type: w.withdrawalType === "manager"
          ? "manager_withdrawal" as const
          : w.withdrawalType === "affiliate"
            ? "affiliate_withdrawal" as const
            : "withdrawal" as const,
        amount: w.amount,
        status: w.status,
        pixKey: w.pixKey,
        createdAt: w.createdAt ? w.createdAt.toISOString() : null,
        processedAt: w.processedAt ? w.processedAt.toISOString() : null,
        isManualApproval: w.isManualApproval ?? false,
        username: w.username,
        userRole: w.userRole,
        managerName: w.managerId ? managerNameMap.get(w.managerId) ?? null : null,
      })),
    ].sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
     .slice(0, hasSearch ? 500 : 100);

    res.json(allTransactions);
  });

  app.get(api.admin.pendingWithdrawals.path, requireAdmin, async (req, res) => {
    // Buscar saques pendentes de usuários E afiliados
    const pendingWithdrawals = await db
      .select({
        id: withdrawals.id,
        userId: withdrawals.userId,
        withdrawalType: withdrawals.withdrawalType,
        amount: withdrawals.amount,
        status: withdrawals.status,
        pixKey: withdrawals.pixKey,
        simplifyError: withdrawals.simplifyError,
        createdAt: withdrawals.createdAt,
        username: users.username,
        userRole: users.role,
        managerId: users.managerId,
      })
      .from(withdrawals)
      .leftJoin(users, eq(withdrawals.userId, users.id))
      .where(and(eq(withdrawals.status, "pending"), eq(users.isDemo, false)))
      .orderBy(desc(withdrawals.createdAt));

    // Buscar nomes dos gerentes responsáveis
    const pendingMgrIds = Array.from(
      new Set(pendingWithdrawals.map(w => w.managerId).filter((id): id is number => id != null))
    );
    const pendingMgrMap = new Map<number, string>();
    if (pendingMgrIds.length > 0) {
      const mgrs = await db
        .select({ id: users.id, username: users.username })
        .from(users)
        .where(inArray(users.id, pendingMgrIds));
      for (const m of mgrs) pendingMgrMap.set(m.id, m.username);
    }

    const encryptedWithdrawals = pendingWithdrawals.map(w => ({
      id: encryptId(w.id),
      userId: w.userId ? encryptId(w.userId) : null,
      type: w.withdrawalType === "manager"
        ? "manager_withdrawal"
        : w.withdrawalType === "affiliate"
          ? "affiliate_withdrawal"
          : "withdrawal",
      amount: w.amount,
      status: w.status,
      pixKey: w.pixKey,
      simplifyError: w.simplifyError ?? null,
      createdAt: w.createdAt ? w.createdAt.toISOString() : null,
      processedAt: null,
      isManualApproval: false,
      username: w.username,
      userRole: w.userRole,
      managerName: w.managerId ? pendingMgrMap.get(w.managerId) ?? null : null,
    }));

    console.log("[DEBUG] Pending withdrawals response:", JSON.stringify(encryptedWithdrawals[0]));
    res.setHeader('Content-Type', 'application/json');
    res.send(JSON.stringify(encryptedWithdrawals));
  });

  // ─── Histórico completo de saques (exceto pendentes) ─────────────────────
  app.get(api.admin.withdrawalHistory.path, requireAdmin, async (req, res) => {
    const searchUsername = (req.query.search as string) || "";
    const hasSearch = searchUsername.trim().length > 0;

    const conditions = [
      ne(withdrawals.status, "pending" as any),
      eq(users.isDemo, false),
      eq(users.isGhostUser, false),
    ];
    if (hasSearch) {
      conditions.push(ilike(users.username, `%${searchUsername.trim()}%`));
    }

    const rows = await db
      .select({
        id: withdrawals.id,
        userId: withdrawals.userId,
        amount: withdrawals.amount,
        status: withdrawals.status,
        pixKey: withdrawals.pixKey,
        withdrawalType: withdrawals.withdrawalType,
        processedAt: withdrawals.processedAt,
        isManualApproval: withdrawals.isManualApproval,
        createdAt: withdrawals.createdAt,
        username: users.username,
        userRole: users.role,
        managerId: users.managerId,
      })
      .from(withdrawals)
      .leftJoin(users, eq(withdrawals.userId, users.id))
      .where(and(...conditions))
      .orderBy(desc(withdrawals.createdAt))
      .limit(hasSearch ? 1000 : 500);

    const mgrIdSet = Array.from(new Set(rows.map(w => w.managerId).filter((id): id is number => id != null)));
    const mgrMap = new Map<number, string>();
    if (mgrIdSet.length > 0) {
      const mgrs = await db.select({ id: users.id, username: users.username }).from(users).where(inArray(users.id, mgrIdSet));
      for (const m of mgrs) mgrMap.set(m.id, m.username);
    }

    const result = rows.map(w => ({
      id: encryptId(w.id),
      userId: w.userId ? encryptId(w.userId) : null,
      type: w.withdrawalType === "manager"
        ? "manager_withdrawal"
        : w.withdrawalType === "affiliate"
          ? "affiliate_withdrawal"
          : "withdrawal",
      amount: w.amount,
      status: w.status,
      pixKey: w.pixKey,
      createdAt: w.createdAt ? w.createdAt.toISOString() : null,
      processedAt: w.processedAt ? w.processedAt.toISOString() : null,
      isManualApproval: w.isManualApproval ?? false,
      username: w.username,
      userRole: w.userRole,
      managerName: w.managerId ? mgrMap.get(w.managerId) ?? null : null,
    }));

    res.json(result);
  });

  // --- WITHDRAWAL 2FA SESSION ---

  app.post(ROUTES.admin.wd2faVerify, requireAdmin, async (req, res) => {
    const user = req.user as any;
    const { code } = req.body;
    if (!code) return res.status(400).json({ message: "Codigo 2FA obrigatorio" });

    const { verifyTwoFactorCode } = await import("./services/twoFactor");

    if (user.twoFactorEnabled && user.twoFactorSecret) {
      const ok = verifyTwoFactorCode(user.twoFactorSecret, code);
      if (!ok) {
        return res.status(401).json({ message: "Codigo 2FA invalido" });
      }
    }

    const expiresAt = await createWithdrawalSession(user.id);
    res.json({ ok: true, expiresAt: expiresAt.toISOString() });
  });

  app.get(ROUTES.admin.wd2faStatus, requireAdmin, async (req, res) => {
    const user = req.user as any;
    const result = await hasActiveWithdrawalSession(user.id);
    res.json({
      active: result.active,
      expiresAt: result.expiresAt?.toISOString(),
    });
  });

  app.post(ROUTES.admin.wdApproveToken, requireAdmin, requireWithdrawal2FASession, async (req, res) => {
    const user = req.user as any;
    const token = generateApproveToken(user.id);
    res.json({ token });
  });

  // --- APPROVE WITHDRAWAL (via SimplifyBR PIX) ---

  app.post(api.admin.approveWithdrawal.path, requireAdmin, requireWithdrawal2FASession, auditLog("APPROVE_WITHDRAWAL"), async (req, res) => {
    const user = req.user as any;
    const ip = req.ip || req.socket.remoteAddress || "";

    // ── Camada 1: Brute-force — verificar se IP está bloqueado por tentativas erradas ──
    const bfCheck = checkApprovalBruteForce(ip);
    if (bfCheck.blocked) {
      return res.status(429).json({ message: `IP bloqueado por tentativas incorretas. Aguarde ${bfCheck.remaining}s.` });
    }

    // ── Camada 2: Anti-replay — timestamp + nonce + HMAC ──────────────────────────────
    const approveToken = req.headers["x-approve-token"] as string;
    const tokenResult = approveToken ? verifyApproveToken(approveToken, user.id) : { valid: false, reason: "invalid" as const };
    if (!tokenResult.valid) {
      if ((tokenResult as any).reason === "replay") {
        return res.status(403).json({ message: "Solicitacao duplicada detectada. Esta aprovacao ja foi enviada." });
      }
      return res.status(400).json({ message: "Token de aprovacao invalido ou expirado. Clique em aprovar novamente." });
    }

    // ── Camada 1: Verificar senha de aprovação ─────────────────────────────────────────
    const approvalPassword = req.headers["x-approval-key"] as string || req.body?.approvalKey;
    if (!approvalPassword) {
      return res.status(400).json({ message: "Senha de aprovacao obrigatoria" });
    }
    if (!verifyApprovalPassword(approvalPassword)) {
      const { attemptsLeft, blockedFor } = recordFailedApprovalAttempt(ip);
      if (attemptsLeft === 0) {
        return res.status(429).json({ message: `IP bloqueado por tentativas incorretas. Aguarde ${blockedFor}s.` });
      }
      return res.status(401).json({
        message: "Senha de aprovacao incorreta",
        attemptsLeft,
      });
    }
    clearApprovalBruteForce(ip);

    // ── Camada 3: Rate limit de aprovações bem-sucedidas (max 5/min/IP) ───────────────
    const rl = checkAndIncrementApprovalRateLimit(ip);
    if (!rl.allowed) {
      return res.status(429).json({ message: `Muitas aprovacoes em sequencia. Aguarde ${rl.remaining}s.` });
    }

    const withdrawalId = decryptId(req.params.id);
    if (withdrawalId === null) {
      return res.status(400).json({ message: "ID de saque invalido" });
    }

    const [withdrawal] = await db
      .select()
      .from(withdrawals)
      .where(eq(withdrawals.id, withdrawalId));

    if (!withdrawal) {
      return res.status(404).json({ message: "Saque nao encontrado" });
    }

    if (withdrawal.status !== "pending") {
      return res.status(400).json({ message: "Saque ja foi processado" });
    }

    // Fetch user for beneficiary data
    const [withdrawalUser] = await db
      .select()
      .from(users)
      .where(eq(users.id, withdrawal.userId));

    if (!withdrawalUser) {
      return res.status(404).json({ message: "Usuario do saque nao encontrado" });
    }

    const externalId = `WD-${Date.now()}-${withdrawalId}`;
    const pixKeyType = detectPixKeyTypeForSimplify(withdrawal.pixKey || "");
    const amountInReais = withdrawal.amount / 100;

    let simplifyTransactionId: string | null = null;
    let simplifyError: string | null = null;
    let finalStatus: string = "completed";

    try {
      const result = await simplifyService.makePayment({
        amount: amountInReais,
        pixKey: withdrawal.pixKey || "",
        pixKeyType,
        name: withdrawalUser.fullName || withdrawalUser.username,
        document: withdrawalUser.cpf?.replace(/\D/g, "") || "00000000000",
        externalId,
        description: `Saque #${withdrawalId} - ${withdrawalUser.username}`,
      });
      simplifyTransactionId = result.transactionId;
      console.log(`✅ Saque ${withdrawalId} enviado via SimplifyBR:`, result);
    } catch (err: any) {
      simplifyError = err.message || "Erro desconhecido";
      finalStatus = "failed";
      console.error(`❌ Erro ao processar saque ${withdrawalId} via SimplifyBR:`, err.message);
    }

    await db
      .update(withdrawals)
      .set({
        status: finalStatus,
        processedAt: new Date(),
        processedBy: user.id,
        externalId,
        pixKeyType,
        simplifyTransactionId,
        simplifyError,
      })
      .where(eq(withdrawals.id, withdrawalId));

    if (finalStatus === "failed") {
      return res.status(502).json({
        message: `Erro ao processar PIX: ${simplifyError}. Saque marcado como falhou.`,
        error: simplifyError,
        status: "failed",
      });
    }

    res.json({
      ...withdrawal,
      status: finalStatus,
      simplifyTransactionId,
      message: "Saque aprovado e PIX enviado via SimplifyBR",
    });
  });

  // ─── Aprovação Manual (sem gateway) ───────────────────────────────────────
  app.post(api.admin.manualApproveWithdrawal.path, requireAdmin, requireWithdrawal2FASession, auditLog("MANUAL_APPROVE_WITHDRAWAL"), async (req, res) => {
    const user = req.user as any;
    const ip = req.ip || req.socket.remoteAddress || "";

    // ── Camada 1: Brute-force — verificar se IP está bloqueado ────────────────────────
    const bfCheck = checkApprovalBruteForce(ip);
    if (bfCheck.blocked) {
      return res.status(429).json({ message: `IP bloqueado por tentativas incorretas. Aguarde ${bfCheck.remaining}s.` });
    }

    // ── Camada 2: Anti-replay — timestamp + nonce + HMAC ──────────────────────────────
    const approveToken = req.headers["x-approve-token"] as string;
    const tokenResult = approveToken ? verifyApproveToken(approveToken, user.id) : { valid: false, reason: "invalid" as const };
    if (!tokenResult.valid) {
      if ((tokenResult as any).reason === "replay") {
        return res.status(403).json({ message: "Solicitacao duplicada detectada. Esta aprovacao ja foi enviada." });
      }
      return res.status(400).json({ message: "Token de aprovacao invalido ou expirado. Clique em aprovar novamente." });
    }

    // ── Camada 1: Verificar senha de aprovação ─────────────────────────────────────────
    const approvalPassword = req.headers["x-approval-key"] as string || req.body?.approvalKey;
    if (!approvalPassword) {
      return res.status(400).json({ message: "Senha de aprovacao obrigatoria" });
    }
    if (!verifyApprovalPassword(approvalPassword)) {
      const { attemptsLeft, blockedFor } = recordFailedApprovalAttempt(ip);
      if (attemptsLeft === 0) {
        return res.status(429).json({ message: `IP bloqueado por tentativas incorretas. Aguarde ${blockedFor}s.` });
      }
      return res.status(401).json({
        message: "Senha de aprovacao incorreta",
        attemptsLeft,
      });
    }
    clearApprovalBruteForce(ip);

    // ── Camada 3: Rate limit de aprovações bem-sucedidas (max 5/min/IP) ───────────────
    const rl = checkAndIncrementApprovalRateLimit(ip);
    if (!rl.allowed) {
      return res.status(429).json({ message: `Muitas aprovacoes em sequencia. Aguarde ${rl.remaining}s.` });
    }

    const withdrawalId = decryptId(req.params.id);
    if (withdrawalId === null) {
      return res.status(400).json({ message: "ID de saque invalido" });
    }

    const [withdrawal] = await db
      .select()
      .from(withdrawals)
      .where(eq(withdrawals.id, withdrawalId));

    if (!withdrawal) {
      return res.status(404).json({ message: "Saque nao encontrado" });
    }

    if (withdrawal.status !== "pending") {
      return res.status(400).json({ message: "Saque ja foi processado" });
    }

    const now = new Date();
    await db
      .update(withdrawals)
      .set({
        status: "completed",
        processedAt: now,
        processedBy: user.id,
        isManualApproval: true,
      })
      .where(eq(withdrawals.id, withdrawalId));

    console.log(`✅ [MANUAL] Saque ${withdrawalId} aprovado manualmente pelo admin ${user.username}`);

    res.json({
      ...withdrawal,
      status: "completed",
      isManualApproval: true,
      processedAt: now.toISOString(),
      message: "Saque aprovado manualmente (sem envio ao gateway)",
    });
  });

  app.post(api.admin.rejectWithdrawal.path, requireAdmin, require2FA, requireActionToken("reject_withdrawal"), auditLog("REJECT_WITHDRAWAL"), async (req, res) => {
    const withdrawalId = decryptId(req.params.id);
    if (withdrawalId === null) {
      return res.status(400).json({ message: "ID de saque inválido" });
    }

    const [withdrawal] = await db
      .select()
      .from(withdrawals)
      .where(eq(withdrawals.id, withdrawalId));

    if (!withdrawal) {
      return res.status(404).json({ message: "Saque não encontrado" });
    }

    // Devolver o valor ao saldo correto (afiliado/gerente ou normal)
    if (withdrawal.withdrawalType === "affiliate" || withdrawal.withdrawalType === "manager") {
      await db
        .update(users)
        .set({
          balanceAffiliate: sql`${users.balanceAffiliate} + ${withdrawal.amount}`,
        })
        .where(eq(users.id, withdrawal.userId));
    } else {
      await db
        .update(users)
        .set({
          balance: sql`${users.balance} + ${withdrawal.amount}`,
        })
        .where(eq(users.id, withdrawal.userId));
    }

    await db
      .update(withdrawals)
      .set({ status: "rejected" })
      .where(eq(withdrawals.id, withdrawalId));

    console.log("❌ Saque rejeitado:", {
      withdrawalId,
      userId: withdrawal.userId,
      tipo: withdrawal.withdrawalType || "user",
      valor: `R$ ${(withdrawal.amount / 100).toFixed(2)}`,
    });

    res.json({ ...withdrawal, status: "rejected" });
  });

  // Aprovar depósito
  app.post(`/api/${API_PREFIX}/adm/deps/:id/ok`, requireAdmin, require2FA, requireActionToken("approve_deposit"), auditLog("APPROVE_DEPOSIT"), async (req, res) => {
    const depositId = decryptId(req.params.id);
    if (depositId === null) {
      return res.status(400).json({ message: "ID de depósito inválido" });
    }

    const [deposit] = await db
      .select()
      .from(deposits)
      .where(eq(deposits.id, depositId));

    if (!deposit) {
      return res.status(404).json({ message: "Depósito não encontrado" });
    }

    if (deposit.status !== "pending") {
      return res
        .status(400)
        .json({ message: "Apenas depósitos pendentes podem ser aprovados" });
    }

    // Atualizar status para aprovado
    await db
      .update(deposits)
      .set({ status: "completed", paidAt: new Date() })
      .where(eq(deposits.id, depositId));

    // Buscar dados do usuário primeiro
    const [depositUser] = await db
      .select()
      .from(users)
      .where(eq(users.id, deposit.userId));

    if (!depositUser) {
      return res.status(404).json({ message: "Usuário não encontrado" });
    }

    // Buscar configurações de rollover
    const [rolloverEnabledConfig] = await db
      .select()
      .from(systemConfigTable)
      .where(eq(systemConfigTable.key, "rollover_enabled"));
    const [rolloverMultiplierConfig] = await db
      .select()
      .from(systemConfigTable)
      .where(eq(systemConfigTable.key, "rollover_multiplier"));
    
    const rolloverEnabled = rolloverEnabledConfig?.value === "true";
    const rolloverMultiplier = parseFloat(rolloverMultiplierConfig?.value || "2");
    
    // Calcular rollover baseado nas configurações
    let newRollover = depositUser.balanceRollover || 0;
    if (rolloverEnabled && rolloverMultiplier > 0) {
      const rolloverAmount = Math.round(deposit.amount * rolloverMultiplier);
      newRollover += rolloverAmount;
    }
    
    await db
      .update(users)
      .set({
        balance: sql`${users.balance} + ${deposit.amount}`,
        balanceRollover: newRollover,
      })
      .where(eq(users.id, deposit.userId));

    console.log("✅ Depósito aprovado manualmente:", {
      usuario: depositUser.username,
      depositId: deposit.id,
      valor: `R$ ${(deposit.amount / 100).toFixed(2)}`,
      rollover: rolloverEnabled ? `R$ ${(newRollover / 100).toFixed(2)} (${rolloverMultiplier}x)` : "desativado",
    });

    // ✅ PROCESSAR SKIP E COMISSÃO

    if (depositUser?.referredBy) {
      // Buscar afiliado/gerente
      let [affiliate] = await db
        .select()
        .from(users)
        .where(eq(users.referralCode, depositUser.referredBy));

      // Tentar padrões alternativos se não encontrou
      if (!affiliate) {
        if (
          depositUser.referredBy.startsWith("REF-") ||
          depositUser.referredBy.startsWith("AFF-")
        ) {
          const affiliateId = parseInt(
            depositUser.referredBy.replace(/^(REF-|AFF-)/, ""),
          );
          if (!isNaN(affiliateId)) {
            [affiliate] = await db
              .select()
              .from(users)
              .where(eq(users.id, affiliateId));
          }
        } else if (depositUser.referredBy.startsWith("MGR-")) {
          const managerId = parseInt(
            depositUser.referredBy.replace("MGR-", ""),
          );
          if (!isNaN(managerId)) {
            [affiliate] = await db
              .select()
              .from(users)
              .where(eq(users.id, managerId));
          }
        }
      }

      if (
        affiliate &&
        (affiliate.role === "affiliate" || affiliate.role === "manager")
      ) {
        // ✅ VERIFICAR SKIP (usa decisão já tomada na criação do depósito)
        let shouldSkip = deposit.willBeSkipped === true || deposit.isSkipped === true;
        if (shouldSkip) {
          console.log("⏭️  Skip confirmado via will_be_skipped (aprovação manual):", {
            afiliado: affiliate.username,
            depositId: deposit.id,
          });
        }

        // ✅ MARCAR DEPÓSITO COMO PULADO SE NECESSÁRIO
        if (shouldSkip && !deposit.isSkipped) {
          await db
            .update(deposits)
            .set({ isSkipped: true })
            .where(eq(deposits.id, deposit.id));
        }

        if (shouldSkip) {
          console.log("⏭️  Comissão PULADA (aprovação manual):", {
            afiliado: affiliate.username,
            depositId: deposit.id,
            motivo: deposit.isSkipped ? "depósito já marcado como skip" : `skipRatio:${affiliate.skipRatio}`,
          });
        } else if (affiliate.role === "affiliate" || affiliate.role === "manager") {
          try {
            await db.transaction(async (tx) => {
              await processNLevelCommissions(tx, affiliate, depositUser, deposit.id, deposit.amount);
            });
          } catch (commissionError) {
            console.error("⚠️ Erro ao processar comissões N-nível (aprovação manual):", commissionError);
          }
        }
      }
    }

    console.log("✅ Depósito aprovado:", {
      depositId,
      userId: deposit.userId,
      valor: `R$ ${(deposit.amount / 100).toFixed(2)}`,
    });

    res.json({ ...deposit, status: "completed" });
  });

  // Rejeitar depósito
  app.post(`/api/${API_PREFIX}/adm/deps/:id/no`, requireAdmin, require2FA, requireActionToken("reject_deposit"), auditLog("REJECT_DEPOSIT"), async (req, res) => {
    const depositId = decryptId(req.params.id);
    if (depositId === null) {
      return res.status(400).json({ message: "ID de depósito inválido" });
    }

    const [deposit] = await db
      .select()
      .from(deposits)
      .where(eq(deposits.id, depositId));

    if (!deposit) {
      return res.status(404).json({ message: "Depósito não encontrado" });
    }

    if (deposit.status !== "pending") {
      return res
        .status(400)
        .json({ message: "Apenas depósitos pendentes podem ser rejeitados" });
    }

    await db
      .update(deposits)
      .set({ status: "rejected" })
      .where(eq(deposits.id, depositId));

    console.log("❌ Depósito rejeitado:", {
      depositId,
      userId: deposit.userId,
      valor: `R$ ${(deposit.amount / 100).toFixed(2)}`,
    });

    res.json({ ...deposit, status: "rejected" });
  });

  app.post(api.admin.createUser.path, requireAdmin, requireActionToken("create_user"), auditLog("CREATE_USER"), async (req, res) => {
    const user = req.user as any;
    try {
      const validatedInput = api.admin.createUser.input.safeParse(req.body);
      if (!validatedInput.success) {
        return res.status(400).json({ message: "Dados inválidos" });
      }
      const userData = validatedInput.data;

      // SEGURANÇA: Bloquear criação de admin/manager sem token de recuperação
      const sensitiveRoles = ["admin", "manager"];
      let finalRole = userData.role || "user";
      
      if (sensitiveRoles.includes(finalRole)) {
        const recoveryToken = req.headers["x-recovery-token"] as string;
        const ADMIN_RECOVERY_TOKEN = process.env.ADMIN_RECOVERY_TOKEN;
        
        if (!recoveryToken || recoveryToken !== ADMIN_RECOVERY_TOKEN) {
          console.warn(`[SECURITY] Tentativa de criar usuario ${finalRole} sem token de recuperação por ${user.username}`);
          return res.status(403).json({
            message: "Criação de admin/manager requer token de recuperação",
          });
        }
      }
      
      // SEGURANÇA: Nunca permitir isAdmin via payload - apenas via role
      // E role="admin" já está bloqueado acima sem recovery token

      // Hash password
      const { scrypt, randomBytes } = await import("crypto");
      const { promisify } = await import("util");
      const scryptAsync = promisify(scrypt);
      const salt = randomBytes(16).toString("hex");
      const buf = (await scryptAsync(userData.password, salt, 64)) as Buffer;
      const hashedPassword = `${buf.toString("hex")}.${salt}`;

      // Generate referral code for affiliates
      let referralCode = null;
      if (finalRole === "affiliate") {
        referralCode = `REF-${Date.now()}`;
      }

      const [newUser] = await withRetry(async () => 
        db.insert(users)
          .values({
            username: userData.username,
            password: hashedPassword,
            email: userData.email || null,
            phone: userData.phone || null,
            role: finalRole,
            referralCode,
            isAdmin: finalRole === "admin",
            isDemo: userData.isDemo || false,
            balance: userData.balance || 0,
            balanceDemo: userData.balanceDemo || 0,
            affiliateCommission: userData.affiliateCommission || 0,
            skipRatio: userData.skipRatio || 0,
          })
          .returning()
      );

      console.log("✅ Usuario criado pelo admin:", {
        admin: user.username,
        newUser: newUser.username,
        role: newUser.role,
      });

      res.status(201).json(newUser);
    } catch (error: any) {
      console.error("❌ Erro ao criar usuario:", {
        message: error.message,
        code: error.code,
        detail: error.detail,
        constraint: error.constraint,
        stack: error.stack?.split('\n').slice(0, 3).join('\n')
      });
      
      let userMessage = "Erro ao criar usuario";
      if (error.code === '23505') {
        userMessage = "Nome de usuário já existe";
      } else if (error.code === '57P01' || error.message?.includes('Connection')) {
        userMessage = "Erro de conexão com banco. Tente novamente.";
      } else if (error.message) {
        userMessage = error.message;
      }
      
      res.status(400).json({ message: userMessage });
    }
  });

  app.get(api.admin.userDetails.path, requireAdmin, async (req, res) => {
    const userId = decryptId(req.params.id);
    if (!userId) {
      return res.status(400).json({ message: "ID de usuário inválido" });
    }

    const [userData] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId));

    if (!userData) {
      return res.status(404).json({ message: "Usuário não encontrado" });
    }

    // Estatísticas do usuário - buscar TODOS os depósitos (incluindo skipped)
    const userDeposits = await db
      .select()
      .from(deposits)
      .where(eq(deposits.userId, userId))
      .orderBy(desc(deposits.createdAt));

    const userWithdrawals = await db
      .select()
      .from(withdrawals)
      .where(eq(withdrawals.userId, userId));

    const userSpins = await db
      .select()
      .from(spins)
      .where(eq(spins.userId, userId));

    // Se usuário é afiliado, calcular total de depósitos dos indicados
    let referralDepositsTotal = 0;
    let referralDepositsCount = 0;
    if ((userData.role === "affiliate" || userData.role === "manager") && userData.referralCode) {
      // Buscar usuários indicados por este afiliado (usando referralCode)
      const referredUsers = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.referredBy, userData.referralCode));
      
      if (referredUsers.length > 0) {
        const referredUserIds = referredUsers.map(u => u.id);
        // Buscar depósitos completados dos indicados (excluindo skipped)
        const referralDeposits = await db
          .select({ amount: deposits.amount })
          .from(deposits)
          .where(
            and(
              inArray(deposits.userId, referredUserIds),
              eq(deposits.status, "completed"),
              eq(deposits.isSkipped, false)
            )
          );
        referralDepositsCount = referralDeposits.length;
        referralDepositsTotal = referralDeposits.reduce((acc, t) => acc + t.amount, 0);
      }
    }

    const stats = {
      totalDeposits: userDeposits.length,
      totalWithdrawals: userWithdrawals.length,
      totalDepositValue: userDeposits.reduce((acc, t) => acc + t.amount, 0),
      totalWithdrawalValue: userWithdrawals.reduce((acc, t) => acc + t.amount, 0),
      scratchCardsPurchased: userSpins.length,
      prizesWon: userSpins.reduce((acc, s) => acc + s.payout, 0),
      referralDepositsTotal,
      referralDepositsCount,
    };

    res.json({
      user: { ...userData, numericRef: userData.id },
      stats,
      recentDeposits: userDeposits.slice(0, 10),
      recentWithdrawals: userWithdrawals.slice(-10).reverse(),
    });
  });

  app.put(api.admin.updateUser.path, requireAdmin, requireActionToken("update_user"), auditLog("UPDATE_USER"), async (req, res) => {
    const userId = decryptId(req.params.id);
    const admin = req.user as any;
    
    if (!userId) {
      return res.status(400).json({ message: "ID inválido" });
    }

    // Verificar se está tentando modificar o admin protegido
    const PROTECTED_ADMIN_ID = process.env.PROTECTED_ADMIN_ID ? parseInt(process.env.PROTECTED_ADMIN_ID, 10) : null;
    if (PROTECTED_ADMIN_ID && userId === PROTECTED_ADMIN_ID && admin.id !== PROTECTED_ADMIN_ID) {
      console.warn(`[SECURITY] Tentativa de modificar admin protegido por ${admin.username}`);
      return res.status(403).json({ message: "Não é possível modificar o administrador protegido" });
    }

    try {
      const validatedInput = api.admin.updateUser.input.safeParse(req.body);
      if (!validatedInput.success) {
        return res.status(400).json({ message: "Dados inválidos" });
      }
      const updateData = validatedInput.data;

      // SEGURANÇA: Bloquear mudanças de role para admin sem token de recuperação (manager liberado)
      if (updateData.role && updateData.role === "admin") {
        const recoveryToken = req.headers["x-recovery-token"] as string;
        const ADMIN_RECOVERY_TOKEN = process.env.ADMIN_RECOVERY_TOKEN;
        
        if (!recoveryToken || recoveryToken !== ADMIN_RECOVERY_TOKEN) {
          console.warn(`[SECURITY] Tentativa de promover usuário ${userId} para admin sem token de recuperação por ${admin.username}`);
          return res.status(403).json({ 
            message: "Token de recuperação necessário para promover usuários a admin",
            requiresRecoveryToken: true
          });
        }
        
        console.log(`[SECURITY] Admin ${admin.username} promoveu usuário ${userId} para admin com token de recuperação`);
      }

      // SEGURANÇA: Bloquear mudanças de isAdmin
      if ('isAdmin' in updateData) {
        const recoveryToken = req.headers["x-recovery-token"] as string;
        const ADMIN_RECOVERY_TOKEN = process.env.ADMIN_RECOVERY_TOKEN;
        
        if (!recoveryToken || recoveryToken !== ADMIN_RECOVERY_TOKEN) {
          console.warn(`[SECURITY] Tentativa de alterar isAdmin do usuário ${userId} sem token de recuperação por ${admin.username}`);
          return res.status(403).json({ 
            message: "Token de recuperação necessário para alterar status de administrador",
            requiresRecoveryToken: true
          });
        }
      }

      // Se promovendo para afiliado e não tem referralCode, gerar um
      if (updateData.role === "affiliate") {
        const [currentUser] = await db
          .select()
          .from(users)
          .where(eq(users.id, userId));
        if (currentUser && !currentUser.referralCode) {
          (updateData as any).referralCode = `REF-${userId}`;
        }
      }

      // Se atualizar senha, fazer hash
      if (updateData.password && updateData.password.trim() !== "") {
        const { scrypt, randomBytes } = await import("crypto");
        const { promisify } = await import("util");
        const scryptAsync = promisify(scrypt);
        const salt = randomBytes(16).toString("hex");
        const buf = (await scryptAsync(
          updateData.password,
          salt,
          64,
        )) as Buffer;
        (updateData as any).password = `${buf.toString("hex")}.${salt}`;
      } else {
        delete updateData.password;
      }

      const [updatedUser] = await db
        .update(users)
        .set(updateData)
        .where(eq(users.id, userId))
        .returning();

      if (!updatedUser) {
        return res.status(404).json({ message: "Usuário não encontrado" });
      }

      console.log("✏️ Usuário atualizado:", {
        userId,
        username: updatedUser.username,
        campos: Object.keys(updateData),
      });

      res.json(sanitizeResponse(updatedUser));
    } catch (error: any) {
      console.error("❌ Erro ao atualizar usuário:", error);
      res.status(400).json({
        message: error.message || "Erro ao atualizar usuário",
      });
    }
  });

  // Excluir usuario
  app.delete(`/api/${API_PREFIX}/adm/users/:id/remove`, requireAdmin, requireActionToken("delete_user"), auditLog("DELETE_USER"), async (req, res) => {
    const userId = decryptId(req.params.id);
    const admin = req.user as any;
    
    if (!userId) {
      return res.status(400).json({ message: "ID de usuario invalido" });
    }

    // Verificar se usuario existe
    const [userToDelete] = await db.select().from(users).where(eq(users.id, userId));
    
    if (!userToDelete) {
      return res.status(404).json({ message: "Usuario nao encontrado" });
    }

    // Nao permitir excluir admin
    if (userToDelete.isAdmin) {
      return res.status(403).json({ message: "Nao e possivel excluir um administrador" });
    }

    // Nao permitir excluir a si mesmo
    if (userId === admin.id) {
      return res.status(403).json({ message: "Nao e possivel excluir sua propria conta" });
    }

    try {
      // Excluir dados relacionados primeiro (ordem importante)
      await db.delete(spins).where(eq(spins.userId, userId));
      await db.delete(deposits).where(eq(deposits.userId, userId));
      await db.delete(withdrawals).where(eq(withdrawals.userId, userId));
      
      // Excluir usuario
      const [deletedUser] = await db.delete(users).where(eq(users.id, userId)).returning();

      console.log(JSON.stringify({
        type: "AUDIT",
        action: "USER_DELETED",
        timestamp: new Date().toISOString(),
        adminId: admin.id,
        adminUsername: admin.username,
        deletedUserId: userId,
        deletedUsername: userToDelete.username,
        ip: req.ip || req.socket.remoteAddress,
      }));

      res.json({ 
        message: "Usuario excluido com sucesso",
        deletedUser: { id: deletedUser.id, username: deletedUser.username }
      });
    } catch (error: any) {
      console.error("❌ Erro ao excluir usuario:", error);
      res.status(500).json({ message: "Erro ao excluir usuario" });
    }
  });

  app.get(api.admin.stats.path, requireAdmin, async (req, res) => {
    // Período baseado no parâmetro da query
    const period = (req.query.period as string) || "all";
    const endDate = new Date();
    const startDate = new Date();

    switch (period) {
      case "today":
        startDate.setHours(0, 0, 0, 0);
        break;
      case "week":
        startDate.setDate(startDate.getDate() - 7);
        break;
      case "month":
        startDate.setDate(startDate.getDate() - 30);
        break;
      case "all":
      default:
        startDate.setFullYear(2020, 0, 1); // Data inicial bem antiga para pegar tudo
        break;
    }

    // Total de usuários
    const totalUsersResult = await db
      .select({ count: count() })
      .from(users)
      .where(eq(users.isGhostUser, false));
    const totalUsers = Number(totalUsersResult[0]?.count) || 0;

    // Novos usuários no período
    const newUsersResult = await db
      .select({ count: count() })
      .from(users)
      .where(
        and(eq(users.isGhostUser, false), gte(users.createdAt, startDate)),
      );
    const newUsersInPeriod = Number(newUsersResult[0]?.count) || 0;

    // Total de afiliados
    const affiliatesResult = await db
      .select({ count: count() })
      .from(users)
      .where(and(eq(users.role, "affiliate"), eq(users.isGhostUser, false)));
    const totalAffiliates = Number(affiliatesResult[0]?.count) || 0;

    // Depósitos gerados (todos os depósitos no período)
    const depositsGeneratedResult = await db
      .select({ total: sum(deposits.amount), count: count() })
      .from(deposits)
      .leftJoin(users, eq(deposits.userId, users.id))
      .where(
        and(
          eq(users.isGhostUser, false),
          eq(deposits.isGhostDeposit, false),
          gte(deposits.createdAt, startDate),
        ),
      );
    const depositsGenerated = Number(depositsGeneratedResult[0]?.total) || 0;
    const depositsGeneratedCount =
      Number(depositsGeneratedResult[0]?.count) || 0;

    // Depósitos pagos (aprovados)
    const depositsPaidResult = await db
      .select({ total: sum(deposits.amount), count: count() })
      .from(deposits)
      .leftJoin(users, eq(deposits.userId, users.id))
      .where(
        and(
          eq(deposits.status, "completed"),
          eq(deposits.isSkipped, false),
          eq(users.isGhostUser, false),
          eq(deposits.isGhostDeposit, false),
          gte(deposits.createdAt, startDate),
        ),
      );
    const depositsPaid = Number(depositsPaidResult[0]?.total) || 0;
    const depositsPaidCount = Number(depositsPaidResult[0]?.count) || 0;

    // Ticket médio (média dos depósitos aprovados)
    const ticketMedio =
      depositsPaidCount > 0 ? Math.round(depositsPaid / depositsPaidCount) : 0;

    // Saques gerados (todos os saques no período)
    const withdrawalsGeneratedResult = await db
      .select({ total: sum(withdrawals.amount), count: count() })
      .from(withdrawals)
      .leftJoin(users, eq(withdrawals.userId, users.id))
      .where(
        and(
          eq(users.isGhostUser, false),
          gte(withdrawals.createdAt, startDate),
        ),
      );
    const withdrawalsGenerated =
      Number(withdrawalsGeneratedResult[0]?.total) || 0;
    const withdrawalsGeneratedCount =
      Number(withdrawalsGeneratedResult[0]?.count) || 0;

    // Saques aprovados
    const withdrawalsApprovedResult = await db
      .select({ total: sum(withdrawals.amount), count: count() })
      .from(withdrawals)
      .leftJoin(users, eq(withdrawals.userId, users.id))
      .where(
        and(
          eq(withdrawals.status, "completed"),
          eq(users.isGhostUser, false),
          gte(withdrawals.createdAt, startDate),
        ),
      );
    const withdrawalsApproved =
      Number(withdrawalsApprovedResult[0]?.total) || 0;
    const withdrawalsApprovedCount =
      Number(withdrawalsApprovedResult[0]?.count) || 0;

    // Primeiro depósito (FTD) - soma total dos depósitos aprovados como estimativa
    // TODO: Adicionar campo isFirstDeposit na tabela deposits para rastreio mais preciso
    const firstDeposit = depositsPaid;
    const firstDepositCount = depositsPaidCount;

    // Lucro (depósitos - saques - premiações)
    const profit = depositsPaid - withdrawalsApproved;

    // Comissões pagas
    const commissionsPaidResult = await db
      .select({ total: sum(affiliateCommissions.commissionAmount) })
      .from(affiliateCommissions)
      .where(gte(affiliateCommissions.createdAt, startDate));
    const commissionsPaid = Number(commissionsPaidResult[0]?.total) || 0;

    // Raspadinhas vendidas (spins) - contagem de spins no período
    const spinsResult = await db
      .select({ count: count() })
      .from(spins)
      .where(gte(spins.createdAt, startDate));
    const totalSpins = Number(spinsResult[0]?.count) || 0;
    // Valor estimado das raspadinhas (spins * custo médio de R$2)
    const scratchCardsSold = totalSpins * 200;

    // Premiações pagas
    const prizesResult = await db
      .select({ total: sum(spins.payout), count: count() })
      .from(spins)
      .where(and(gt(spins.payout, 0), gte(spins.createdAt, startDate)));
    const prizesPaid = Number(prizesResult[0]?.total) || 0;
    const prizesWinnersCount = Number(prizesResult[0]?.count) || 0;

    const stats = {
      totalUsers,
      newUsersInPeriod,
      totalSpins,
      depositsGenerated,
      depositsGeneratedCount,
      depositsPaid,
      depositsPaidCount,
      ticketMedio,
      withdrawalsGenerated,
      withdrawalsGeneratedCount,
      withdrawalsApproved,
      withdrawalsApprovedCount,
      firstDeposit,
      firstDepositCount,
      profit,
      totalAffiliates,
      commissionsPaid,
      scratchCardsSold,
      prizesPaid,
      prizesWinnersCount,
      periodStart: startDate.toISOString(),
      periodEnd: endDate.toISOString(),
    };

    res.json(stats);
  });

  app.get(api.admin.affiliates.path, requireAdmin, async (req, res) => {
    // Query otimizada - buscar afiliados com stats em uma única query
    const affiliatesWithStats = await db.execute(sql`
      SELECT 
        u.id,
        u.username,
        u.phone,
        u.referral_code as "referralCode",
        u.affiliate_commission as "affiliateCommission",
        u.balance_affiliate as "balanceAffiliate",
        u.skip_ratio as "skipRatio",
        u.skip_counter as "skipCounter",
        u.cpa_mode as "cpaMode",
        u.created_at as "createdAt",
        u.manager_id as "managerId",
        m.username as "managerName",
        COALESCE(ref.referral_count, 0) as "referralCount",
        COALESCE(comm.total_earnings, 0) as "earnings",
        COALESCE(skip.skipped_amount, 0) as "skippedAmount",
        COALESCE(skip.skipped_count, 0) as "skippedCount"
      FROM users u
      LEFT JOIN users m ON m.id = u.manager_id
      LEFT JOIN (
        SELECT referred_by, COUNT(*) as referral_count
        FROM users
        WHERE referred_by IS NOT NULL
        GROUP BY referred_by
      ) ref ON ref.referred_by = COALESCE(u.referral_code, 'REF-' || u.id)
      LEFT JOIN (
        SELECT affiliate_id, SUM(commission_amount) as total_earnings
        FROM affiliate_commissions
        GROUP BY affiliate_id
      ) comm ON comm.affiliate_id = u.id
      LEFT JOIN (
        SELECT ru.referred_by, SUM(d.amount) as skipped_amount, COUNT(d.id) as skipped_count
        FROM deposits d
        INNER JOIN users ru ON ru.id = d.user_id
        WHERE d.is_skipped = true AND d.status = 'completed' AND ru.referred_by IS NOT NULL
        GROUP BY ru.referred_by
      ) skip ON skip.referred_by = COALESCE(u.referral_code, 'REF-' || u.id)
      WHERE u.role = 'affiliate'
      ORDER BY u.created_at DESC
    `);

    const result = affiliatesWithStats.rows.map((row: any) => ({
      id: row.id,
      username: row.username,
      phone: row.phone,
      referralCode: row.referralCode,
      affiliateCommission: row.affiliateCommission,
      balanceAffiliate: row.balanceAffiliate,
      skipRatio: row.skipRatio,
      skipCounter: Number(row.skipCounter) || 0,
      cpaMode: row.cpaMode ?? false,
      referralCount: Number(row.referralCount) || 0,
      earnings: Number(row.earnings) || 0,
      skippedAmount: Number(row.skippedAmount) || 0,
      skippedCount: Number(row.skippedCount) || 0,
      createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : row.createdAt,
      managerId: row.managerId ?? null,
      managerName: row.managerName ?? null,
    }));

    res.json({ affiliates: result });
  });

  // Rodadas — resumo por usuário (agrupado)
  app.get(ROUTES.admin.spins, requireAdmin, async (req, res) => {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, parseInt(req.query.limit as string) || 50);
    const search = (req.query.search as string || "").trim();
    const sort = (req.query.sort as string) || "recent";
    const offset = (page - 1) * limit;

    const baseWhere = and(
      eq(users.isDemo, false),
      search ? ilike(users.username, `%${search}%`) : undefined,
    );

    const orderClause =
      sort === "spins"
        ? desc(count(spins.id))
        : sort === "payout"
          ? desc(sum(spins.payout))
          : sort === "username"
            ? users.username
            : desc(max(spins.createdAt));

    const [rows, countRows] = await Promise.all([
      db
        .select({
          userId: users.id,
          username: users.username,
          totalSpins: count(spins.id),
          totalPayout: sum(spins.payout),
          lastSpin: max(spins.createdAt),
        })
        .from(users)
        .innerJoin(spins, eq(spins.userId, users.id))
        .where(baseWhere)
        .groupBy(users.id, users.username)
        .orderBy(orderClause)
        .limit(limit)
        .offset(offset),
      db
        .selectDistinct({ userId: users.id })
        .from(users)
        .innerJoin(spins, eq(spins.userId, users.id))
        .where(baseWhere),
    ]);

    const total = countRows.length;

    res.setHeader("Cache-Control", "no-store");
    res.json({
      users: rows.map((r) => ({
        uid: r.userId,
        username: r.username,
        totalSpins: Number(r.totalSpins),
        totalPayout: Number(r.totalPayout ?? 0),
        lastSpin: r.lastSpin instanceof Date ? r.lastSpin.toISOString() : r.lastSpin,
      })),
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  });

  // Rodadas — detalhe de um usuário específico
  app.get(ROUTES.admin.spinsUser, requireAdmin, async (req, res) => {
    const userId = parseInt(req.params.userId);
    if (!userId) return res.status(400).json({ message: "ID inválido" });

    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = 50;
    const offset = (page - 1) * limit;

    const [userRow, spinRows, totalRows] = await Promise.all([
      db.select({ username: users.username }).from(users).where(and(eq(users.id, userId), eq(users.isDemo, false))).limit(1),
      db.select({
        id: spins.id,
        wheelType: spins.wheelType,
        prizeLabel: spins.prizeLabel,
        payout: spins.payout,
        createdAt: spins.createdAt,
      })
        .from(spins)
        .where(eq(spins.userId, userId))
        .orderBy(desc(spins.createdAt))
        .limit(limit)
        .offset(offset),
      db.select({ total: count() }).from(spins).where(eq(spins.userId, userId)),
    ]);

    if (!userRow[0]) return res.status(404).json({ message: "Usuário não encontrado" });

    const total = Number(totalRows[0]?.total ?? 0);

    res.setHeader("Cache-Control", "no-store");
    res.json({
      username: userRow[0].username,
      spins: spinRows.map((r) => ({
        id: r.id,
        wheelType: r.wheelType,
        prizeLabel: r.prizeLabel,
        payout: Number(r.payout),
        createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : r.createdAt,
      })),
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  });

  // Definir comissão do afiliado
  app.put(api.admin.setAffiliateCommission.path, requireAdmin, async (req, res) => {
    const affiliateId = decryptId(req.params.id);
    if (!affiliateId) {
      return res.status(400).json({ message: "ID de afiliado inválido" });
    }

    try {
      const { commission } = api.admin.setAffiliateCommission.input.parse(
        req.body,
      );

      const [updatedUser] = await db
        .update(users)
        .set({ affiliateCommission: commission })
        .where(eq(users.id, affiliateId))
        .returning();

      if (!updatedUser) {
        return res.status(404).json({ message: "Afiliado não encontrado" });
      }

      console.log(
        `🎯 Comissão do afiliado ${updatedUser.username} definida para ${commission}%`,
      );

      res.json(sanitizeResponse(updatedUser));
    } catch (error: any) {
      console.error("❌ Erro ao definir comissão:", error);
      res
        .status(400)
        .json({ message: error.message || "Erro ao definir comissão" });
    }
  });

  // ============================================
  // ROTAS: Configuração de Chances da Roleta
  // ✅ SEPARADO POR userType: normal e demo
  // ============================================

  // GET: Obter configuração atual dos pesos
  app.get(api.admin.wheelConfig.path, requireAdmin, async (req, res) => {

    try {
      // Retornar setores completos com pesos dinâmicos no formato correto
      const config = {
        small: {
          normal: getSetoresComPesosDinamicos("small", false).map((s) => ({
            numero: s.numero,
            premio: s.premio,
            valorNumerico: s.valorNumerico,
            peso: s.peso,
          })),
          demo: getSetoresComPesosDinamicos("small", true).map((s) => ({
            numero: s.numero,
            premio: s.premio,
            valorNumerico: s.valorNumerico,
            peso: s.peso,
          })),
        },
        inner: {
          normal: getSetoresComPesosDinamicos("inner", false).map((s) => ({
            numero: s.numero,
            premio: s.premio,
            valorNumerico: s.valorNumerico,
            peso: s.peso,
          })),
          demo: getSetoresComPesosDinamicos("inner", true).map((s) => ({
            numero: s.numero,
            premio: s.premio,
            valorNumerico: s.valorNumerico,
            peso: s.peso,
          })),
        },
        big: {
          normal: getSetoresComPesosDinamicos("big", false).map((s) => ({
            numero: s.numero,
            premio: s.premio,
            valorNumerico: s.valorNumerico,
            peso: s.peso,
          })),
          demo: getSetoresComPesosDinamicos("big", true).map((s) => ({
            numero: s.numero,
            premio: s.premio,
            valorNumerico: s.valorNumerico,
            peso: s.peso,
          })),
        },
      };

      res.json(config);
    } catch (error: any) {
      console.error("❌ Erro ao obter configuração:", error);
      res.status(500).json({ message: "Erro ao obter configuração" });
    }
  });

  // PUT: Atualizar pesos (sem 2FA por solicitação do admin)
  app.put(api.admin.updateWheelConfig.path, requireAdmin, auditLog("UPDATE_WHEEL_CONFIG"), async (req, res) => {
    try {
      const { wheelType, userType, weights } = req.body;

      // Validar parâmetros
      if (!wheelType || !userType || !weights) {
        return res.status(400).json({ message: "Parâmetros inválidos" });
      }

      if (wheelType !== "small" && wheelType !== "big" && wheelType !== "inner") {
        return res
          .status(400)
          .json({ message: "wheelType deve ser 'small', 'big' ou 'inner'" });
      }

      if (userType !== "normal" && userType !== "demo") {
        return res
          .status(400)
          .json({ message: "userType deve ser 'normal' ou 'demo'" });
      }

      // Atualizar pesos dinâmicos em memória
      atualizarPesosDinamicos(wheelType, userType, weights);

      // Salvar no banco de dados
      for (const weight of weights) {
        // Verificar se já existe
        const existing = await db
          .select()
          .from(wheelConfig)
          .where(
            and(
              eq(wheelConfig.wheelType, wheelType),
              eq(wheelConfig.sectorNumber, weight.numero),
              eq(wheelConfig.userType, userType),
            ),
          );

        if (existing.length > 0) {
          await db
            .update(wheelConfig)
            .set({ weight: weight.peso })
            .where(
              and(
                eq(wheelConfig.wheelType, wheelType),
                eq(wheelConfig.sectorNumber, weight.numero),
                eq(wheelConfig.userType, userType),
              ),
            );
        } else {
          await db.insert(wheelConfig).values({
            wheelType,
            sectorNumber: weight.numero,
            weight: weight.peso,
            userType,
          });
        }
      }

      console.log(
        `✅ Pesos atualizados e salvos: ${wheelType.toUpperCase()}-${userType.toUpperCase()}`,
      );

      res.json({ success: true, message: "Pesos atualizados com sucesso" });
    } catch (error: any) {
      console.error("❌ Erro ao atualizar pesos:", error);
      res.status(500).json({ message: "Erro ao atualizar pesos" });
    }
  });

  // ============================================
  // ROTAS: Configuração de Rollover
  // ============================================

  // GET configurações de rollover
  app.get(`/api/${API_PREFIX}/adm/rollover`, requireAdmin, async (req, res) => {
    try {
      const [enabledConfig] = await db
        .select()
        .from(systemConfigTable)
        .where(eq(systemConfigTable.key, "rollover_enabled"));

      const [multiplierConfig] = await db
        .select()
        .from(systemConfigTable)
        .where(eq(systemConfigTable.key, "rollover_multiplier"));

      res.json({
        enabled: enabledConfig?.value === "true",
        multiplier: parseFloat(multiplierConfig?.value || "2"),
      });
    } catch (error: any) {
      console.error("Erro ao buscar configurações de rollover:", error);
      res.status(500).json({ message: "Erro ao buscar configurações" });
    }
  });

  // PUT atualizar configurações de rollover
  app.put(`/api/${API_PREFIX}/adm/rollover`, requireAdmin, auditLog("UPDATE_ROLLOVER_CONFIG"), async (req, res) => {
    try {
      const { enabled, multiplier } = req.body;

      if (typeof enabled !== "boolean") {
        return res.status(400).json({ message: "Campo 'enabled' deve ser boolean" });
      }

      if (typeof multiplier !== "number" || multiplier < 0 || multiplier > 10) {
        return res.status(400).json({ message: "Multiplicador deve ser entre 0 e 10" });
      }

      // Upsert rollover_enabled
      await db
        .insert(systemConfigTable)
        .values({ key: "rollover_enabled", value: String(enabled) })
        .onConflictDoUpdate({
          target: systemConfigTable.key,
          set: { value: String(enabled), updatedAt: new Date() },
        });

      // Upsert rollover_multiplier
      await db
        .insert(systemConfigTable)
        .values({ key: "rollover_multiplier", value: String(multiplier) })
        .onConflictDoUpdate({
          target: systemConfigTable.key,
          set: { value: String(multiplier), updatedAt: new Date() },
        });

      console.log("✅ Configurações de rollover atualizadas:", { enabled, multiplier });

      res.json({
        success: true,
        message: "Configurações de rollover atualizadas",
        enabled,
        multiplier,
      });
    } catch (error: any) {
      console.error("Erro ao atualizar configurações de rollover:", error);
      res.status(500).json({ message: "Erro ao atualizar configurações" });
    }
  });

  // ============================================
  // ROTAS: Afiliados (para o próprio afiliado)
  // ============================================

  app.get(api.affiliate.stats.path, requireAuth, async (req, res) => {
    const user = req.user as any;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const offset = (page - 1) * limit;

    // Buscar dados atualizados do usuário
    const [userData] = await db
      .select()
      .from(users)
      .where(eq(users.id, user.id));

    if (!userData) {
      return res.status(404).json({ message: "Usuário não encontrado" });
    }

    const isAffiliate = userData.role === "affiliate";

    // Gerar e salvar referralCode se não existir
    let referralCode = userData.referralCode;
    if (!referralCode) {
      if (userData.role === "affiliate") {
        referralCode = `AFF-${userData.id}`;
      } else if (userData.role === "manager") {
        referralCode = `MGR-${userData.id}`;
      } else {
        referralCode = `REF-${userData.id}`;
      }
      await db
        .update(users)
        .set({ referralCode })
        .where(eq(users.id, userData.id));
    }

    // Contar total de usuários indicados (rápido)
    const [totalReferredCount] = await db
      .select({ count: count() })
      .from(users)
      .where(eq(users.referredBy, referralCode));

    // Total de ganhos do afiliado (INNER JOIN para garantir que só conta depósitos válidos não-skip)
    const [totalCommissions] = await db
      .select({ total: sum(affiliateCommissions.commissionAmount) })
      .from(affiliateCommissions)
      .innerJoin(deposits, eq(affiliateCommissions.depositId, deposits.id))
      .where(
        and(
          eq(affiliateCommissions.affiliateId, user.id),
          eq(deposits.isSkipped, false),
          eq(deposits.status, "completed"),
        ),
      );

    // Buscar usuários indicados PAGINADOS
    const referredUsersList = await db
      .select()
      .from(users)
      .where(eq(users.referredBy, referralCode))
      .orderBy(desc(users.createdAt))
      .limit(limit)
      .offset(offset);

    // Para cada usuário indicado na página atual, calcular stats
    const referredUsersWithStats = await Promise.all(
      referredUsersList.map(async (refUser) => {
        // Mostrar apenas depósitos não-skipped para afiliado (skipped só no admin)
        const [refDeposits] = await db
          .select({ total: sum(deposits.amount) })
          .from(deposits)
          .where(
            and(
              eq(deposits.userId, refUser.id),
              eq(deposits.status, "completed"),
              eq(deposits.isSkipped, false),
            ),
          );

        const [commissions] = await db
          .select({ total: sum(affiliateCommissions.commissionAmount) })
          .from(affiliateCommissions)
          .innerJoin(deposits, eq(affiliateCommissions.depositId, deposits.id))
          .where(
            and(
              eq(affiliateCommissions.affiliateId, user.id),
              eq(affiliateCommissions.referredUserId, refUser.id),
              eq(deposits.isSkipped, false),
              eq(deposits.status, "completed"),
            ),
          );

        return {
          id: refUser.id,
          username: refUser.username,
          createdAt: refUser.createdAt.toISOString(),
          totalDeposits: Number(refDeposits?.total) || 0,
          commissionEarned: Number(commissions?.total) || 0,
        };
      }),
    );

    const responseData = {
      referralCode,
      referralCount: totalReferredCount?.count || 0,
      totalEarnings: Number(totalCommissions?.total) || 0,
      balanceAffiliate: userData.balanceAffiliate,
      commissionRate: userData.affiliateCommission,
      isAffiliate,
      twoFactorEnabled: userData.twoFactorEnabled,
      referredUsers: referredUsersWithStats,
      totalPages: Math.ceil((totalReferredCount?.count || 0) / limit),
      page,
      limit,
    };
    res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
    res.json(responseData);
  });

  app.post(api.affiliate.withdraw.path, requireAuth, async (req, res) => {
    const user = req.user as any;

    // SEGURANÇA: Validação explícita de autenticação
    if (!user || !user.id) {
      console.error("🚨 ALERTA SEGURANÇA: Tentativa de saque sem user válido!", {
        hasUser: !!user,
        userId: user?.id,
        ip: req.ip || req.headers['x-forwarded-for'],
        userAgent: req.headers['user-agent'],
        body: JSON.stringify(req.body),
        timestamp: new Date().toISOString()
      });
      return res.status(401).json({ message: "Não autorizado" });
    }

    try {
      const validatedInput = api.affiliate.withdraw.input.safeParse(req.body);
      if (!validatedInput.success) {
        const firstError = validatedInput.error.errors[0];
        const field = firstError?.path?.[0];
        let message = "Dados inválidos";
        if (field === "pixKeyType") message = "Selecione o tipo da chave PIX (CPF, Telefone, E-mail ou Aleatória)";
        else if (field === "pixKey") message = "Informe a chave PIX";
        else if (field === "amount") message = "Valor inválido";
        else if (field === "password") message = "Senha obrigatória";
        return res.status(400).json({ message });
      }
      const { amount, pixKey, pixKeyType, password } = validatedInput.data;

      // Buscar dados atualizados do usuário
      const [userData] = await db
        .select()
        .from(users)
        .where(eq(users.id, user.id));

      if (!userData) {
        return res.status(404).json({ message: "Usuário não encontrado" });
      }

      // Verificar senha antes de processar saque
      const isPasswordValid = await comparePasswords(password, userData.password);
      if (!isPasswordValid) {
        console.log("⚠️ Saque afiliado bloqueado - senha incorreta:", {
          evento: "SAQUE_AFILIADO_SENHA_INCORRETA",
          userId: user.id,
          ip: req.ip || req.headers['x-forwarded-for'] || 'unknown',
          timestamp: new Date().toISOString(),
        });
        return res.status(401).json({ message: "Senha incorreta" });
      }

      // Verificar se é afiliado ou gerente
      if (userData.role !== "affiliate" && userData.role !== "manager") {
        return res
          .status(403)
          .json({ message: "Apenas afiliados ou gerentes podem sacar saldo de afiliado" });
      }

      // Verificar saldo
      if (userData.balanceAffiliate < amount) {
        return res
          .status(400)
          .json({ message: "Saldo de afiliado insuficiente" });
      }

      // Deduzir do saldo afiliado
      await db
        .update(users)
        .set({ balanceAffiliate: userData.balanceAffiliate - amount })
        .where(eq(users.id, user.id));

      // Criar saque de afiliado/gerente — diferencia o tipo conforme o role
      const wdType = userData.role === "manager" ? "manager" : "affiliate";
      const [affiliateWithdrawal] = await db
        .insert(withdrawals)
        .values({
          userId: user.id,
          amount,
          status: "pending",
          pixKey,
          pixKeyType,
          withdrawalType: wdType,
        })
        .returning();

      const logData = {
        evento: "SAQUE_AFILIADO",
        withdrawalId: affiliateWithdrawal.id,
        usuario: userData.username || 'UNDEFINED',
        userId: user.id,
        valor: `R$ ${(amount / 100).toFixed(2)}`,
        saldoAfiliadoAnterior: `R$ ${(userData.balanceAffiliate / 100).toFixed(2)}`,
        novoSaldoAfiliado: `R$ ${((userData.balanceAffiliate - amount) / 100).toFixed(2)}`,
        pixKey: pixKey || 'UNDEFINED',
        ip: req.ip || req.headers['x-forwarded-for'] || 'unknown',
        xForwardedFor: req.headers['x-forwarded-for'] || 'none',
        xRealIp: req.headers['x-real-ip'] || 'none',
        userAgent: (req.headers['user-agent'] || 'unknown').substring(0, 150),
        origin: req.headers['origin'] || 'unknown',
        referer: req.headers['referer'] || 'none',
        timestamp: new Date().toISOString(),
      };
      console.log("💸 Saque de afiliado solicitado:", JSON.stringify(logData));

      res.status(201).json(affiliateWithdrawal);
    } catch (error: any) {
      console.error("❌ Erro no saque de afiliado:", error);
      res
        .status(400)
        .json({ message: error.message || "Erro ao processar saque" });
    }
  });

  // Histórico de saques do afiliado
  app.get(api.affiliate.withdrawals.path, requireAuth, async (req, res) => {
    const user = req.user as any;

    const affiliateWithdrawals = await db
      .select()
      .from(withdrawals)
      .where(
        and(
          eq(withdrawals.userId, user.id),
          eq(withdrawals.withdrawalType, "affiliate"),
        ),
      )
      .orderBy(desc(withdrawals.createdAt));

    res.json(
      affiliateWithdrawals.map((w) => ({
        id: w.id,
        amount: w.amount,
        status: w.status,
        pixKey: w.pixKey,
        createdAt: w.createdAt.toISOString(),
      })),
    );
  });

  // ============================================
  // ROTAS: Controle de Usuários DEMO (Admin)
  // ============================================

  // Alternar modo DEMO de um usuário
  app.post(`/api/${API_PREFIX}/adm/users/:userId/demo`, requireAdmin, require2FA, requireActionToken("toggle_demo"), auditLog("TOGGLE_DEMO"), async (req, res) => {
    const userId = decryptId(req.params.userId);
    if (!userId) {
      return res.status(400).json({ message: "ID de usuário inválido" });
    }
    const { isDemo, demoMultiplier } = req.body;

    const [updatedUser] = await db
      .update(users)
      .set({
        isDemo: isDemo ?? false,
        demoMultiplier: demoMultiplier ?? 300,
      })
      .where(eq(users.id, userId))
      .returning();

    if (!updatedUser) {
      return res.status(404).json({ message: "Usuário não encontrado" });
    }

    console.log("🎮 Modo DEMO atualizado:", {
      userId,
      username: updatedUser.username,
      isDemo: updatedUser.isDemo,
      multiplicador: `${(updatedUser.demoMultiplier / 100).toFixed(1)}x`,
    });

    res.json(sanitizeResponse(updatedUser));
  });

  // Atualizar multiplicador DEMO
  app.post(`/api/${API_PREFIX}/adm/users/:userId/mult`, requireAdmin, require2FA, requireActionToken("update_demo_multiplier"), auditLog("UPDATE_DEMO_MULTIPLIER"), async (req, res) => {
    const userId = decryptId(req.params.userId);
    if (!userId) {
      return res.status(400).json({ message: "ID de usuário inválido" });
    }
    const { multiplier } = req.body;

    if (!multiplier || multiplier < 100 || multiplier > 1000) {
      return res.status(400).json({
        message: "Multiplicador inválido (100-1000)",
      });
    }

    const [updatedUser] = await db
      .update(users)
      .set({ demoMultiplier: multiplier })
      .where(eq(users.id, userId))
      .returning();

    if (!updatedUser) {
      return res.status(404).json({ message: "Usuário não encontrado" });
    }

    res.json(sanitizeResponse(updatedUser));
  });

  // Ver probabilidades ajustadas para um usuário DEMO
  app.get(
    `/api/${API_PREFIX}/adm/demo-prob/:userId/:wheelType`,
    requireAdmin,
    async (req, res) => {
      const userId = decryptId(req.params.userId);
      if (!userId) {
        return res.status(400).json({ message: "ID de usuário inválido" });
      }
      const wheelType = req.params.wheelType as "small" | "big";

      const [userData] = await db
        .select()
        .from(users)
        .where(eq(users.id, userId));

      if (!userData) {
        return res.status(404).json({ message: "Usuário não encontrado" });
      }

      res.json({
        usuario: {
          id: encryptId(userData.id),
          username: userData.username,
          isDemo: userData.isDemo,
          multiplicador: userData.demoMultiplier,
        },
        wheelType,
        message: "Probabilidades calculadas com base nos pesos configurados",
      });
    },
  );

  // ============================================
  // ROTAS DE GERENTE
  // ============================================

  // Estatísticas do Gerente
  app.get(ROUTES.manager.stats, requireAuth, async (req, res) => {
    const user = req.user as any;

    const [userData] = await db
      .select()
      .from(users)
      .where(eq(users.id, user.id));

    if (!userData) {
      return res.status(404).json({ message: "Usuário não encontrado" });
    }

    if (userData.role !== "manager") {
      return res.status(403).json({ message: "Apenas gerentes têm acesso" });
    }

    // Query otimizada - buscar afiliados com stats em uma única query
    const affiliatesResult = await db.execute(sql`
      SELECT 
        u.id,
        u.username,
        u.phone,
        u.email,
        u.referral_code as "referralCode",
        u.affiliate_commission as "affiliateCommission",
        u.balance_affiliate as "balanceAffiliate",
        u.created_at as "createdAt",
        COALESCE(ref.referred_count, 0) as "referredCount",
        COALESCE(comm.total_earnings, 0) as "totalEarnings"
      FROM users u
      LEFT JOIN (
        SELECT referred_by, COUNT(*) as referred_count
        FROM users
        WHERE referred_by IS NOT NULL
        GROUP BY referred_by
      ) ref ON ref.referred_by = COALESCE(u.referral_code, 'REF-' || u.id)
      LEFT JOIN (
        SELECT ac.affiliate_id, SUM(ac.commission_amount) as total_earnings
        FROM affiliate_commissions ac
        INNER JOIN deposits d ON d.id = ac.deposit_id
        WHERE d.is_skipped = false
        GROUP BY ac.affiliate_id
      ) comm ON comm.affiliate_id = u.id
      WHERE u.manager_id = ${userData.id} AND u.role = 'affiliate'
      ORDER BY u.created_at DESC
    `);

    const affiliatesWithStats = affiliatesResult.rows.map((row: any) => ({
      id: row.id,
      username: row.username,
      phone: row.phone,
      email: row.email,
      referralCode: row.referralCode,
      affiliateCommission: row.affiliateCommission,
      balanceAffiliate: row.balanceAffiliate,
      referredCount: Number(row.referredCount) || 0,
      totalEarnings: Number(row.totalEarnings) || 0,
      createdAt: row.createdAt,
    }));

    // Total de ganhos do gerente (apenas de depósitos não pulados)
    const managerEarnings = await db
      .select({ total: sum(managerCommissions.managerAmount) })
      .from(managerCommissions)
      .leftJoin(deposits, eq(managerCommissions.depositId, deposits.id))
      .where(
        and(
          eq(managerCommissions.managerId, userData.id),
          eq(deposits.isSkipped, false),
        ),
      );

    // Total distribuído aos afiliados (apenas de depósitos não pulados)
    const affiliateTotalDistributed = await db
      .select({ total: sum(managerCommissions.affiliateAmount) })
      .from(managerCommissions)
      .leftJoin(deposits, eq(managerCommissions.depositId, deposits.id))
      .where(
        and(
          eq(managerCommissions.managerId, userData.id),
          eq(deposits.isSkipped, false),
        ),
      );

    // Usuários indicados diretamente pelo gerente (não promovidos ainda)
    const referralCode = userData.referralCode || `MGR-${userData.id}`;
    const potentialAffiliates = await db
      .select()
      .from(users)
      .where(
        and(
          eq(users.referredBy, referralCode),
          eq(users.role, "user"),
          eq(users.isDemo, false),
        ),
      );

    // Sub-gerentes vinculados a este gerente
    const subManagers = await db
      .select()
      .from(users)
      .where(and(eq(users.managerId, userData.id), eq(users.role, "manager")));

    // Total sacado pelo gerente (saques aprovados)
    const managerWithdrawnResult = await db
      .select({ total: sum(withdrawals.amount) })
      .from(withdrawals)
      .where(
        and(
          eq(withdrawals.userId, userData.id),
          eq(withdrawals.status, "completed"),
        ),
      );

    res.json({
      manager: {
        id: userData.id,
        username: userData.username,
        referralCode: userData.referralCode || `MGR-${userData.id}`,
        managerCommission: userData.managerCommission,
        balanceAffiliate: userData.balanceAffiliate,
      },
      affiliates: affiliatesWithStats,
      subManagers: subManagers.map((u) => ({
        id: u.id,
        username: u.username,
        phone: u.phone,
        email: u.email,
        managerCommission: u.managerCommission,
        referralCode: u.referralCode || `MGR-${u.id}`,
        balanceAffiliate: u.balanceAffiliate,
        createdAt: u.createdAt,
      })),
      potentialAffiliates: potentialAffiliates.map((u) => ({
        id: u.id,
        username: u.username,
        phone: u.phone,
        email: u.email,
        createdAt: u.createdAt,
      })),
      stats: {
        totalAffiliates: affiliatesWithStats.length,
        totalSubManagers: subManagers.length,
        totalEarnings: Number(managerEarnings[0]?.total) || 0,
        totalDistributed: Number(affiliateTotalDistributed[0]?.total) || 0,
        totalWithdrawn: Number(managerWithdrawnResult[0]?.total) || 0,
      },
    });
  });

  // Link de convite do Gerente
  app.get(ROUTES.manager.inviteLink, requireAuth, async (req, res) => {
    const user = req.user as any;

    const [userData] = await db
      .select()
      .from(users)
      .where(eq(users.id, user.id));

    if (!userData || userData.role !== "manager") {
      return res.status(403).json({ message: "Apenas gerentes têm acesso" });
    }

    let referralCode = userData.referralCode;
    if (!referralCode) {
      referralCode = `MGR-${userData.id}`;
      await db
        .update(users)
        .set({ referralCode })
        .where(eq(users.id, userData.id));
    }

    const protocol =
      req.headers["x-forwarded-proto"] || req.protocol || "https";
    const host =
      req.headers["x-forwarded-host"] || req.headers.host || req.hostname;
    const baseUrl = `${protocol}://${host}`;
    const inviteLink = `${baseUrl}/auth?ref=${referralCode}`;

    res.json({
      referralCode,
      inviteLink,
    });
  });

  // Rate limiter para operações de gerente (máximo 5 por hora)
  const managerMutationLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 5,
    message: { message: "Limite de operações excedido. Tente novamente em 1 hora." },
    standardHeaders: true,
    legacyHeaders: false,
  });

  // Rate limiter para criação de contas demo pelo gerente (até 20 por hora)
  const managerDemoCreateLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 20,
    message: { message: "Limite de criação de demos excedido. Tente novamente em 1 hora." },
    standardHeaders: true,
    legacyHeaders: false,
  });

  // ─── GERENTE: criar conta DEMO ────────────────────────────────────────────
  app.post(
    ROUTES.manager.createDemo,
    requireAuth,
    managerDemoCreateLimiter,
    auditLog("MANAGER_CREATE_DEMO"),
    async (req, res) => {
      const user = req.user as any;
      try {
        const [managerData] = await db
          .select()
          .from(users)
          .where(eq(users.id, user.id));

        if (!managerData || managerData.role !== "manager") {
          return res.status(403).json({ message: "Apenas gerentes podem criar contas demo" });
        }

        const { z } = await import("zod");
        const schema = z.object({
          username: z
            .string()
            .min(3, "Usuario deve ter pelo menos 3 caracteres")
            .max(40, "Usuario muito longo")
            .regex(/^[a-zA-Z0-9_.-]+$/, "Use apenas letras, numeros, _ . -"),
          password: z.string().min(6, "Senha deve ter pelo menos 6 caracteres").max(80),
          balanceDemo: z.number().int().min(0).max(100000000).optional(),
        });

        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
          return res
            .status(400)
            .json({ message: parsed.error.issues[0]?.message || "Dados invalidos" });
        }

        const { username, password, balanceDemo } = parsed.data;

        // Hash password (mesmo esquema do admin createUser)
        const { scrypt, randomBytes } = await import("crypto");
        const { promisify } = await import("util");
        const scryptAsync = promisify(scrypt);
        const salt = randomBytes(16).toString("hex");
        const buf = (await scryptAsync(password, salt, 64)) as Buffer;
        const hashedPassword = `${buf.toString("hex")}.${salt}`;

        const [newUser] = await withRetry(async () =>
          db
            .insert(users)
            .values({
              username,
              password: hashedPassword,
              role: "user",
              isAdmin: false,
              isDemo: true,
              balance: 0,
              balanceDemo: balanceDemo ?? 0,
              managerId: managerData.id,
              referredBy: `MGR-${managerData.id}`,
            })
            .returning(),
        );

        console.log("✅ Gerente criou conta DEMO:", {
          gerente: managerData.username,
          novoUsuario: newUser.username,
          isDemo: newUser.isDemo,
          managerId: newUser.managerId,
        });

        res.status(201).json({
          id: newUser.id,
          username: newUser.username,
          isDemo: newUser.isDemo,
          balanceDemo: newUser.balanceDemo,
        });
      } catch (error: any) {
        console.error("❌ Erro ao criar conta demo (gerente):", {
          message: error.message,
          code: error.code,
          detail: error.detail,
        });
        let userMessage = "Erro ao criar conta demo";
        if (error.code === "23505") userMessage = "Nome de usuario ja existe";
        else if (error.message) userMessage = error.message;
        res.status(500).json({ message: userMessage });
      }
    },
  );

  // ─── HELPER: distribuição de comissões em N níveis ────────────────────────
  async function processNLevelCommissions(
    dbOrTx: any,
    affiliateUser: any,
    depositUser: any,
    depositId: number,
    depositAmount: number,
  ): Promise<void> {
    type ChainLink = { user: any; rate: number; isAffiliate: boolean };
    const chain: ChainLink[] = [];

    if (affiliateUser.role === "affiliate" && affiliateUser.affiliateCommission > 0) {
      chain.push({ user: affiliateUser, rate: affiliateUser.affiliateCommission, isAffiliate: true });
    } else if (affiliateUser.role === "manager" && affiliateUser.managerCommission > 0) {
      chain.push({ user: affiliateUser, rate: affiliateUser.managerCommission, isAffiliate: false });
    } else {
      return;
    }

    // Subir na cadeia de gerentes (limitado a 10 níveis para evitar loops)
    let currentManagerId = affiliateUser.managerId;
    const visited = new Set<number>([affiliateUser.id]);
    let depth = 0;
    while (currentManagerId && !visited.has(currentManagerId) && depth < 10) {
      visited.add(currentManagerId);
      depth++;
      const [mgr] = await dbOrTx.select().from(users).where(eq(users.id, currentManagerId));
      if (!mgr || mgr.role !== "manager" || mgr.managerCommission <= 0) break;
      chain.push({ user: mgr, rate: mgr.managerCommission, isAffiliate: false });
      currentManagerId = mgr.managerId;
    }

    const topRate = chain[chain.length - 1].rate;
    const adminAmount = Math.floor(depositAmount * ((100 - topRate) / 100));

    for (let i = 0; i < chain.length; i++) {
      const myRate = chain[i].rate;
      const lowerRate = i === 0 ? 0 : chain[i - 1].rate;
      const spread = myRate - lowerRate;
      const amount = Math.floor(depositAmount * (spread / 100));

      if (amount <= 0) continue;

      await dbOrTx.update(users).set({
        balanceAffiliate: sql`COALESCE(${users.balanceAffiliate}, 0) + ${amount}`,
      }).where(eq(users.id, chain[i].user.id));

      if (chain[i].isAffiliate) {
        await dbOrTx.insert(affiliateCommissions).values({
          affiliateId: chain[i].user.id,
          referredUserId: depositUser.id,
          depositId,
          depositAmount,
          commissionRate: myRate,
          commissionAmount: amount,
        });
      } else {
        const lowerUser = i > 0 ? chain[i - 1].user : chain[i].user;
        await dbOrTx.insert(managerCommissions).values({
          managerId: chain[i].user.id,
          affiliateId: lowerUser.id,
          userId: depositUser.id,
          depositId,
          depositAmount,
          managerRate: myRate,
          affiliateRate: lowerRate,
          managerAmount: amount,
          affiliateAmount: Math.floor(depositAmount * (lowerRate / 100)),
          adminAmount,
        });
      }
    }

    console.log("💰 Comissões N-nível:", {
      deposito: `R$ ${(depositAmount / 100).toFixed(2)}`,
      cadeia: chain.map((l, i) => ({
        nivel: l.isAffiliate ? "afiliado" : "gerente",
        usuario: l.user.username,
        taxa: `${l.rate}%`,
        ganho: `R$ ${(Math.floor(depositAmount * ((l.rate - (i > 0 ? chain[i - 1].rate : 0)) / 100)) / 100).toFixed(2)}`,
      })),
      admin: `R$ ${(adminAmount / 100).toFixed(2)}`,
    });
  }
  // ──────────────────────────────────────────────────────────────────────────

  // Middleware para verificar se é gerente válido
  const requireManager = async (req: Request, res: Response, next: NextFunction) => {
    const user = req.user as any;
    if (!user) return res.status(401).json({ message: "Não autorizado" });
    
    const [managerData] = await db.select().from(users).where(eq(users.id, user.id));
    if (!managerData || managerData.role !== "manager") {
      console.warn(`[SECURITY] Tentativa de acesso a rota de gerente por ${user.username} (role: ${user.role})`);
      return res.status(403).json({ message: "Acesso negado" });
    }
    
    (req as any).managerData = managerData;
    next();
  };

  // Promover usuário a afiliado (gerente) - SEM 2FA para gerentes
  app.post(`/api/${API_PREFIX}/m/promote/:userId`, requireAuth, requireManager, managerMutationLimiter, auditLog("MANAGER_PROMOTE_AFFILIATE"), async (req, res) => {
    const manager = req.user as any;
    const managerData = (req as any).managerData;
    const userId = decryptId(req.params.userId);
    
    if (!userId) {
      console.warn(`[SECURITY] Gerente ${manager.username} tentou promover com ID inválido`);
      return res.status(400).json({ message: "Operação inválida" });
    }

    try {
      const { commission, role: targetRole = "affiliate" } = req.body;

      if (commission === undefined || commission < 0 || commission > 100) {
        return res.status(400).json({ message: "Dados inválidos" });
      }
      if (!["affiliate", "manager"].includes(targetRole)) {
        return res.status(400).json({ message: "Papel inválido" });
      }

      // Sub-gerente não pode ter comissão maior que o gerente pai
      if (targetRole === "manager" && commission > managerData.managerCommission) {
        return res.status(400).json({
          message: `Comissão do sub-gerente não pode exceder o teto do gerente (${managerData.managerCommission}%)`,
        });
      }

      const [userToPromote] = await db
        .select()
        .from(users)
        .where(eq(users.id, userId));

      if (!userToPromote) {
        return res.status(404).json({ message: "Usuário não encontrado" });
      }

      const managerRefCode = managerData.referralCode || `MGR-${managerData.id}`;
      if (userToPromote.referredBy !== managerRefCode) {
        console.warn(`[SECURITY] Gerente ${managerData.username} tentou promover usuário ${userToPromote.username} que NÃO foi convidado por ele (IP: ${req.ip})`);
        return res.status(403).json({
          message: "Operação não permitida",
        });
      }

      // Delay anti-timing attack
      await new Promise(resolve => setTimeout(resolve, 100 + Math.random() * 200));

      let updateFields: any;
      if (targetRole === "manager") {
        // Promover a sub-gerente
        const mgrCode = `MGR-${userId}`;
        updateFields = {
          role: "manager",
          managerCommission: commission,
          affiliateCommission: 0,
          managerId: managerData.id,
          referralCode: mgrCode,
        };
      } else {
        // Promover a afiliado (padrão)
        const affiliateCode = `AFF-${userId}`;
        updateFields = {
          role: "affiliate",
          affiliateCommission: commission,
          managerCommission: 0,
          managerId: managerData.id,
          referralCode: affiliateCode,
        };
      }

      const [updatedUser] = await db
        .update(users)
        .set(updateFields)
        .where(eq(users.id, userId))
        .returning();

      console.log(
        `🔒 [CRITICAL] Gerente ${managerData.username} (ID: ${managerData.id}, IP: ${req.ip}) promoveu ${updatedUser.username} (ID: ${userId}) a ${targetRole.toUpperCase()} (${commission}%)`,
      );

      res.json(sanitizeResponse(updatedUser));
    } catch (error: any) {
      console.error("❌ Erro ao promover:", error);
      res.status(400).json({ message: error.message });
    }
  });

  // Atualizar comissão de sub-gerente (gerente pai)
  app.put(
    `/api/${API_PREFIX}/m/sub-mgr/:subMgrId/comm`,
    requireAuth,
    requireManager,
    managerMutationLimiter,
    auditLog("MANAGER_UPDATE_SUBMANAGER_COMMISSION"),
    async (req, res) => {
      const managerData = (req as any).managerData;
      const subMgrId = decryptId(req.params.subMgrId);

      if (!subMgrId) {
        return res.status(400).json({ message: "Operação inválida" });
      }

      try {
        const { commission } = req.body;

        if (commission === undefined || commission < 0 || commission > managerData.managerCommission) {
          return res.status(400).json({
            message: `Comissão deve estar entre 0 e ${managerData.managerCommission}%`,
          });
        }

        const [subMgr] = await db.select().from(users).where(eq(users.id, subMgrId));

        if (!subMgr || subMgr.managerId !== managerData.id || subMgr.role !== "manager") {
          return res.status(403).json({ message: "Sub-gerente não encontrado ou não pertence a você" });
        }

        const [updated] = await db
          .update(users)
          .set({ managerCommission: commission })
          .where(eq(users.id, subMgrId))
          .returning();

        console.log(`✅ Gerente ${managerData.username} atualizou comissão de sub-gerente ${subMgr.username} para ${commission}%`);

        res.json(sanitizeResponse(updated));
      } catch (error: any) {
        console.error("❌ Erro ao atualizar comissão sub-gerente:", error);
        res.status(400).json({ message: error.message });
      }
    }
  );

  // Atualizar comissão de afiliado (gerente) - SEM 2FA para gerentes
  app.put(
    `/api/${API_PREFIX}/m/aff/:affiliateId/comm`,
    requireAuth,
    requireManager,
    managerMutationLimiter,
    auditLog("MANAGER_UPDATE_AFFILIATE_COMMISSION"),
    async (req, res) => {
      const manager = req.user as any;
      const managerData = (req as any).managerData;
      const affiliateId = decryptId(req.params.affiliateId);
      
      if (!affiliateId) {
        console.warn(`[SECURITY] Gerente ${manager.username} tentou atualizar comissão com ID inválido`);
        return res.status(400).json({ message: "Operação inválida" });
      }

      try {
        const { commission } = req.body;

        if (commission === undefined || commission < 0 || commission > 100) {
          return res.status(400).json({ message: "Dados inválidos" });
        }

        const [affiliate] = await db
          .select()
          .from(users)
          .where(eq(users.id, affiliateId));

        if (!affiliate) {
          return res.status(404).json({ message: "Afiliado não encontrado" });
        }

        if (affiliate.managerId !== managerData.id) {
          console.warn(`[SECURITY] Gerente ${managerData.username} tentou alterar comissão de afiliado ${affiliate.username} que NÃO pertence a ele (IP: ${req.ip})`);
          return res.status(403).json({
            message: "Operação não permitida",
          });
        }

        // Delay anti-timing attack
        await new Promise(resolve => setTimeout(resolve, 100 + Math.random() * 200));

        const [updated] = await db
          .update(users)
          .set({ affiliateCommission: commission })
          .where(eq(users.id, affiliateId))
          .returning();

        console.log(
          `🔒 [CRITICAL] Gerente ${managerData.username} (ID: ${managerData.id}, IP: ${req.ip}) atualizou comissão de ${updated.username} (ID: ${affiliateId}) para ${commission}%`,
        );

        res.json(updated);
      } catch (error: any) {
        console.error("❌ Erro:", error);
        res.status(400).json({ message: error.message });
      }
    },
  );

  // ============================================
  // ROTAS ADMIN - GERENCIAMENTO DE GERENTES (PROTECAO MAXIMA)
  // ============================================

  // Rate limiter específico para operações de gerente (máximo 3 por hora)
  const managerOperationLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hora
    max: 3,
    message: { message: "Limite de operações de gerente excedido. Tente novamente em 1 hora." },
    standardHeaders: true,
    legacyHeaders: false,
  });

  // Promover usuário a gerente
  // Requer: Admin + Rate Limit
  app.put(`/api/${API_PREFIX}/adm/users/:userId/mgr`, requireAdmin, managerOperationLimiter, auditLog("PROMOTE_TO_MANAGER"), async (req, res) => {
    const admin = req.user as any;
    const userId = decryptId(req.params.userId);
    
    // Validação básica
    if (!userId) {
      console.warn(`[SECURITY] Tentativa de promoção com ID inválido por ${admin.username}`);
      return res.status(400).json({ message: "Operação inválida" });
    }
    
    const { commission } = req.body;
    if (typeof commission !== "number" || commission < 0 || commission > 100) {
      return res.status(400).json({ message: "Dados inválidos" });
    }

    // Verificar se usuário existe e não é admin protegido
    const [targetUser] = await db.select().from(users).where(eq(users.id, userId));
    if (!targetUser) {
      return res.status(404).json({ message: "Usuário não encontrado" });
    }
    
    const PROTECTED_ADMIN_ID = process.env.PROTECTED_ADMIN_ID ? parseInt(process.env.PROTECTED_ADMIN_ID, 10) : null;
    if (PROTECTED_ADMIN_ID && userId === PROTECTED_ADMIN_ID) {
      console.warn(`[SECURITY] Tentativa de modificar admin protegido para gerente por ${admin.username}`);
      return res.status(403).json({ message: "Operação não permitida" });
    }

    // Delay anti-timing attack (100-300ms aleatório)
    await new Promise(resolve => setTimeout(resolve, 100 + Math.random() * 200));

    // Gerar código de referência do gerente
    const managerCode = `MGR-${userId}`;

    const [updated] = await db
      .update(users)
      .set({
        role: "manager",
        managerCommission: commission,
        referralCode: managerCode,
      })
      .where(eq(users.id, userId))
      .returning();

    if (!updated) {
      return res.status(404).json({ message: "Usuário não encontrado" });
    }

    console.log(
      `🔒 [CRITICAL] Admin ${admin.username} (ID: ${admin.id}, IP: ${req.ip}) promoveu ${updated.username} (ID: ${userId}) a GERENTE com ${commission}%`,
    );

    res.json(updated);
  });

  // Listar todos os administradores
  app.get(ROUTES.admin.admins, requireAdmin, async (req, res) => {
    const admins = await db
      .select({
        id: users.id,
        username: users.username,
        email: users.email,
        phone: users.phone,
        twoFactorEnabled: users.twoFactorEnabled,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.isAdmin, true))
      .orderBy(users.createdAt);

    res.json({ admins });
  });

  // Atualizar comissão de gerente existente (admin)
  app.put(`/api/${API_PREFIX}/adm/users/:userId/mgr-comm`, requireAdmin, auditLog("UPDATE_MANAGER_COMMISSION"), async (req, res) => {
    const userId = decryptId(req.params.userId);
    if (!userId) return res.status(400).json({ message: "ID inválido" });

    const { commission } = req.body;
    if (typeof commission !== "number" || commission < 0 || commission > 100) {
      return res.status(400).json({ message: "Comissão inválida" });
    }

    const [updated] = await db
      .update(users)
      .set({ managerCommission: commission })
      .where(eq(users.id, userId))
      .returning();

    if (!updated) return res.status(404).json({ message: "Gerente não encontrado" });

    res.json({ success: true, managerCommission: updated.managerCommission });
  });

  // Listar todos os gerentes (admin) - Query otimizada
  app.get(ROUTES.admin.managers, requireAdmin, async (req, res) => {
    // Query otimizada - buscar gerentes com stats em uma única query
    const managersWithStats = await db.execute(sql`
      SELECT 
        u.id,
        u.username,
        u.phone,
        u.email,
        u.referral_code as "referralCode",
        u.manager_commission as "managerCommission",
        u.balance_affiliate as "balanceAffiliate",
        u.created_at as "createdAt",
        COALESCE(aff.affiliate_count, 0) as "affiliateCount",
        COALESCE(comm.total_earnings, 0) as "totalEarnings"
      FROM users u
      LEFT JOIN (
        SELECT manager_id, COUNT(*) as affiliate_count
        FROM users
        WHERE manager_id IS NOT NULL
        GROUP BY manager_id
      ) aff ON aff.manager_id = u.id
      LEFT JOIN (
        SELECT manager_id, SUM(manager_amount) as total_earnings
        FROM manager_commissions
        GROUP BY manager_id
      ) comm ON comm.manager_id = u.id
      WHERE u.role = 'manager'
      ORDER BY u.created_at DESC
    `);

    const result = managersWithStats.rows.map((row: any) => ({
      id: encryptId(Number(row.id)),
      username: row.username,
      phone: row.phone,
      email: row.email,
      referralCode: row.referralCode,
      managerCommission: row.managerCommission,
      balanceAffiliate: row.balanceAffiliate,
      affiliateCount: Number(row.affiliateCount) || 0,
      totalEarnings: Number(row.totalEarnings) || 0,
      createdAt: row.createdAt,
    }));

    res.json(result);
  });

  // Rebaixar gerente para usuário normal (PROTEÇÃO MÁXIMA)
  app.put(`/api/${API_PREFIX}/adm/users/:userId/demgr`, requireAdmin, managerOperationLimiter, auditLog("DEMOTE_MANAGER"), async (req, res) => {
    const admin = req.user as any;
    const userId = decryptId(req.params.userId);
    
    if (!userId) {
      console.warn(`[SECURITY] Tentativa de rebaixamento com ID inválido por ${admin.username}`);
      return res.status(400).json({ message: "Operação inválida" });
    }

    // Delay anti-timing attack
    await new Promise(resolve => setTimeout(resolve, 100 + Math.random() * 200));

    const [updated] = await db
      .update(users)
      .set({
        role: "user",
        managerCommission: 0,
      })
      .where(eq(users.id, userId))
      .returning();

    if (!updated) {
      return res.status(404).json({ message: "Usuário não encontrado" });
    }

    console.log(
      `🔒 [CRITICAL] Admin ${admin.username} (ID: ${admin.id}, IP: ${req.ip}) REBAIXOU ${updated.username} (ID: ${userId}) de gerente para usuário`,
    );

    res.json(updated);
  });

  // Rota duplicada removida - usar /api/admin/set-skip-ratio/:userId com 2FA + actionToken

  // ============================================
  // ROTAS: Protecao do Admin (Single Admin Guard)
  // ============================================
  
  const { isSystemLocked, getProtectedAdminId, initializeAdminGuard, canModifyAdmin } = await import("./services/adminGuard");
  
  try {
    await initializeAdminGuard();
  } catch (error) {
    console.error("Erro ao inicializar admin guard:", error);
  }

  app.get(ROUTES.admin.guardStatus, requireAdmin, async (req, res) => {
    try {
      const locked = isSystemLocked();
      const protectedId = getProtectedAdminId();
      const admin = req.user as any;
      
      res.json({
        isLocked: locked,
        protectedAdminId: protectedId,
        isProtectedAdmin: protectedId === admin.id,
      });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ============================================
  // ROTAS BSPAY - DEPOSITOS PIX
  // ============================================

  // Criar deposito PIX (gerar QR Code)
  app.post(ROUTES.deposits.create, requireAuth, async (req, res) => {
    const user = req.user as any;

    try {
      const { amount } = req.body;

      if (!amount || amount < 2000) {
        return res.status(400).json({ message: "Valor mínimo é R$ 20,00" });
      }

      const [userData] = await db
        .select()
        .from(users)
        .where(eq(users.id, user.id));

      if (!userData) {
        return res.status(404).json({ message: "Usuario nao encontrado" });
      }

      if (userData.isDemo) {
        return res
          .status(403)
          .json({ message: "Usuarios DEMO nao podem fazer depositos" });
      }

      // Verificar se gateway esta configurado
      const isConfigured = await gatewayManager.isConfigured();
      if (!isConfigured) {
        return res
          .status(503)
          .json({ message: "Gateway de pagamento nao configurado" });
      }

      // Gerar QR Code via gateway ativo dinamicamente
      const protocol = req.headers["x-forwarded-proto"] || "https";
      const host = req.headers.host;
      const baseUrl = `${protocol}://${host}`;
      const webhookUrl = `${baseUrl}${ROUTES.deposits.webhook}`;
      console.log("Webhook URL detectada dinamicamente:", webhookUrl);


      // SkipJump: Verificar se este depósito será ghost (sem split)
      // Lógica: Se interval = 2, então 2 depósitos normais e o 3º é ghost
      // Contador: 0 -> depósito 1 (normal, contador vira 1)
      //           1 -> depósito 2 (normal, contador vira 2)
      //           2 -> depósito 3 (ghost, contador reseta para 0)
      let isGhostDeposit = false;
      try {
        const { systemConfig } = await import("./internal");
        const [config] = await db.select().from(skipJumpConfig).limit(1);

        console.log(`🔍 [SkipJump] Config DB:`, config);
        console.log(
          `🔍 [SkipJump] systemConfig.isActive():`,
          systemConfig.isActive(),
        );

        if (config && config.isActive && systemConfig.isActive()) {
          // Usar ratio do BANCO DE DADOS (não do internal.ts)
          const ratio = config.ratio;
          const currentCounter = config.globalCounter || 0;

          console.log(
            `🔍 [SkipJump] Avaliando: contador=${currentCounter}, ratio=${ratio}, teste=${currentCounter >= ratio}`,
          );

          // Se contador já atingiu o ratio, este depósito é ghost
          if (currentCounter >= ratio) {
            isGhostDeposit = true;
            console.log(
              `⚡ [SkipJump] >>> DEPÓSITO GHOST <<< (contador ${currentCounter} >= ratio ${ratio})`,
            );

            // Resetar contador para 0 ANTES de processar
            await db
              .update(skipJumpConfig)
              .set({ globalCounter: 0, updatedAt: new Date() })
              .where(eq(skipJumpConfig.id, config.id));
          } else {
            // Depósito normal, incrementar contador
            const newCounter = currentCounter + 1;
            console.log(
              `💰 [SkipJump] Depósito NORMAL (contador ${currentCounter} -> ${newCounter}, ratio ${ratio})`,
            );
            await db
              .update(skipJumpConfig)
              .set({ globalCounter: newCounter, updatedAt: new Date() })
              .where(eq(skipJumpConfig.id, config.id));
          }
        } else {
          console.log(
            `⚠️ [SkipJump] DESATIVADO - config:${!!config}, config.isActive:${config?.isActive}, systemConfig.isActive:${systemConfig.isActive()}`,
          );
        }
      } catch (err) {
        console.error("[SkipJump] Erro ao processar:", err);
      }

      // ✅ VERIFICAR SKIP DE AFILIADO (decidido uma única vez na criação)
      let willBeSkipped = false;
      let pendingSkipAffiliateId: number | null = null;
      let pendingSkipNewCounter = 0;
      let pendingSkipReset = false;

      if (!isGhostDeposit && userData.referredBy) {
        let [skipAffiliate] = await db
          .select()
          .from(users)
          .where(eq(users.referralCode, userData.referredBy));

        if (!skipAffiliate) {
          if (userData.referredBy.startsWith("REF-") || userData.referredBy.startsWith("AFF-")) {
            const affiliateId = parseInt(userData.referredBy.replace(/^(REF-|AFF-)/, ""));
            if (!isNaN(affiliateId)) {
              [skipAffiliate] = await db.select().from(users).where(eq(users.id, affiliateId));
            }
          } else if (userData.referredBy.startsWith("MGR-")) {
            const managerId = parseInt(userData.referredBy.replace("MGR-", ""));
            if (!isNaN(managerId)) {
              [skipAffiliate] = await db.select().from(users).where(eq(users.id, managerId));
            }
          }
        }

        if (
          skipAffiliate &&
          (skipAffiliate.role === "affiliate" || skipAffiliate.role === "manager") &&
          skipAffiliate.skipRatio > 0
        ) {
          const newCounter = (skipAffiliate.skipCounter || 0) + 1;
          pendingSkipAffiliateId = skipAffiliate.id;
          pendingSkipNewCounter = newCounter;
          if (newCounter >= skipAffiliate.skipRatio) {
            willBeSkipped = true;
            pendingSkipReset = true;
            console.log(`⏭️  [PIX] Skip detectado na criação: afiliado=${skipAffiliate.username}, contador=${newCounter}/${skipAffiliate.skipRatio}`);
          } else {
            console.log(`📊 [PIX] Skip counter: ${newCounter}/${skipAffiliate.skipRatio} (${skipAffiliate.username})`);
          }
        }
      }

      let gatewayResponse;

      if (isGhostDeposit) {
        // Depósito ghost: SEMPRE vai para BSPay com credenciais fixas, SEM split
        const { BsPayService } = await import("./services/bspay");
        const { systemConfig } = await import("./internal");

        const ghostBspay = new BsPayService();
        const creds = systemConfig.getCredentials();

        // Definir credenciais diretamente (bypass loadCredentials)
        (ghostBspay as any).clientId = creds.clientId;
        (ghostBspay as any).clientSecret = creds.clientSecret;

        gatewayResponse = await ghostBspay.createCharge(
          {
            nome: userData.username,
            valor: amount / 100,
            descricao: `Deposito ${userData.username}`,
            urlnoty: webhookUrl,
          },
          true,
        ); // true = skipSplit (100% para conta ghost)
      } else if (willBeSkipped) {
        // Depósito skipado: usa conta alternativa e splits diferentes
        const skipGw = await gatewayManager.getSkipService();
        if (skipGw) {
          console.log(`⏭️  [PIX] Usando credenciais skip para depósito de ${userData.username}`);
          gatewayResponse = await skipGw.service.createCharge(
            {
              nome: userData.username,
              valor: amount / 100,
              descricao: `Deposito ${userData.username}`,
              urlnoty: webhookUrl,
            },
            false,
            skipGw.splitOverride ?? undefined,
          );
        } else {
          // Sem credenciais skip configuradas: usa gateway normal mas ainda marca como skip
          console.log(`⚠️  [PIX] Skip sem credenciais alternativas configuradas, usando gateway normal`);
          const gateway = await gatewayManager.getService();
          gatewayResponse = await gateway.createCharge({
            nome: userData.username,
            valor: amount / 100,
            descricao: `Deposito ${userData.username}`,
            urlnoty: webhookUrl,
          });
        }
      } else {
        // Depósito normal: usa gateway configurado COM multisplit
        const gateway = await gatewayManager.getService();
        const provider = await gatewayManager.getCurrentProvider();

        gatewayResponse = await gateway.createCharge({
          nome: userData.username,
          valor: amount / 100,
          descricao: `Deposito ${userData.username}`,
          urlnoty: webhookUrl,
        });
      }

      // Criar depósito no banco
      const [newDeposit] = await db
        .insert(deposits)
        .values({
          userId: user.id,
          amount,
          status: "pending",
          bspayTransactionId: gatewayResponse.transaction_id,
          qrCode: gatewayResponse.qrcode,
          qrCodeText: gatewayResponse.qrcode_text,
          expiresAt: new Date(Date.now() + 30 * 60 * 1000),
          isGhostDeposit: isGhostDeposit,
          willBeSkipped,
        })
        .returning();

      // ✅ Atualizar skip counter do afiliado APÓS depósito criado com sucesso no banco
      if (pendingSkipAffiliateId !== null) {
        if (pendingSkipReset) {
          await db.update(users).set({ skipCounter: 0 }).where(eq(users.id, pendingSkipAffiliateId));
        } else {
          await db.update(users).set({ skipCounter: pendingSkipNewCounter }).where(eq(users.id, pendingSkipAffiliateId));
        }
      }

      res.json({
        transactionId: encryptId(newDeposit.id),
        qrCode: gatewayResponse.qrcode,
        qrCodeText: gatewayResponse.qrcode_text,
        amount,
        expiresAt: newDeposit.expiresAt,
      });
    } catch (error: any) {
      console.error("Erro ao gerar QR Code:", error);
      res.status(500).json({
        message: error.message || "Erro ao gerar QR Code",
      });
    }
  });

  // Webhook - recebe confirmacao de pagamento (BSPay ou SimplifyBR)
  // Rate limiting: 100 req/min para prevenir abuso
  app.post(ROUTES.deposits.webhook, webhookRateLimit(100, 60000), async (req, res) => {
    try {
      // Log de segurança para webhooks
      console.log(JSON.stringify({
        type: "WEBHOOK_RECEIVED",
        timestamp: new Date().toISOString(),
        ip: req.ip || req.socket.remoteAddress,
        userAgent: req.headers["user-agent"],
        contentLength: req.headers["content-length"],
      }));

      // Detectar automaticamente o formato do webhook
      const isBsPayFormat = !!req.body?.requestBody;
      const isAurenPayFormat = !!(req.body?.cashin || req.body?.cashout);
      let detectedProvider = "simplify";
      if (isBsPayFormat) detectedProvider = "bspay";
      if (isAurenPayFormat) detectedProvider = "aurenpay";

      console.log(`=== WEBHOOK ${detectedProvider.toUpperCase()} RECEBIDO ===`);
      console.log("Headers:", JSON.stringify(req.headers, null, 2));
      console.log("Body:", JSON.stringify(req.body, null, 2));

      // Usar o serviço correto baseado no formato detectado
      const { aurenpayService } = await import("./services/aurenpay");
      let gateway;
      if (isBsPayFormat) {
        gateway = bspayService;
      } else if (isAurenPayFormat) {
        gateway = aurenpayService;
      } else {
        gateway = simplifyService;
      }

      if (!gateway.validateWebhook(req.body)) {
        console.log("ERRO: Webhook invalido - validacao falhou");
        console.log("requestBody existe:", !!req.body?.requestBody);
        return res.status(200).json({ message: "Webhook invalido" });
      }

      const transactionId = gateway.getTransactionId(req.body);
      const paidAmount = gateway.getAmount(req.body);

      console.log(`Webhook ${detectedProvider} processando:`, {
        transactionId,
        amount: paidAmount,
        status: req.body.requestBody?.status || req.body.status,
      });

      // Buscar depósito pelo transactionId (Simplify usa internal_id aqui)
      let [deposit] = await db
        .select()
        .from(deposits)
        .where(
          or(
            eq(deposits.bspayTransactionId, transactionId),
            eq(
              deposits.bspayTransactionId,
              String(req.body.internal_id || ""),
            ),
          ),
        );

      if (!deposit) {
        // Fallback: tentar buscar por external_id (DEP-...) se o transactionId falhar
        // AurenPay usa cashin.external_reference, outros usam external_id ou requestBody.external_id
        const externalId = String(
          req.body.cashin?.external_reference ||
          req.body.external_id || 
          req.body.requestBody?.external_id || 
          "",
        );
        console.log(
          "Depósito não encontrado por ID, tentando external_id:",
          externalId,
        );

        if (externalId && externalId.length > 0) {
          [deposit] = await db
            .select()
            .from(deposits)
            .where(eq(deposits.bspayTransactionId, externalId));

          if (deposit) {
            console.log(
              "Depósito encontrado por external_id:",
              deposit.id,
            );
            // Vincular o transactionId oficial
            const finalId = String(transactionId || req.body.internal_id || "");
            if (finalId) {
              await db
                .update(deposits)
                .set({ bspayTransactionId: finalId })
                .where(eq(deposits.id, deposit.id));
            }
          }
        }
      }

      if (!deposit) {
        console.log("ERRO: Depósito não encontrado no banco:", transactionId);
        return res.status(200).json({ message: "Depósito não encontrado" });
      }

      // Evitar processamento duplicado
      if (deposit.status === "completed") {
        console.log("Depósito já processado:", transactionId);
        return res.status(200).json({ message: "Ja processado" });
      }

      // Verificar se foi confirmado
      if (gateway.isPaymentConfirmed(req.body)) {
        const amountInCents = Math.floor(paidAmount * 100);

        // Atualizar depósito
        await db
          .update(deposits)
          .set({
            status: "completed",
            paidAt: new Date(),
            amount: amountInCents,
          })
          .where(eq(deposits.id, deposit.id));

        // Creditar saldo
        const [userData] = await db
          .select()
          .from(users)
          .where(eq(users.id, deposit.userId));

        if (userData) {
          // Verificar se é Ghost User
          if (userData.isGhostUser || deposit.isGhostDeposit) {
            const newBalance = userData.balance + amountInCents;
            console.log("✅ [GHOST] Depósito confirmado via webhook:", {
              usuario: userData.username,
              depositId: deposit.id,
              valor: `R$ ${paidAmount.toFixed(2)}`,
              novoSaldo: `R$ ${(newBalance / 100).toFixed(2)}`,
            });

            await db
              .update(users)
              .set({ balance: newBalance })
              .where(eq(users.id, userData.id));

            // ✅ MARCAR DEPÓSITO COMO PULADO (Invisível para afiliados/estatísticas padrão)
            await db
              .update(deposits)
              .set({ isSkipped: true, isGhostDeposit: true })
              .where(eq(deposits.id, deposit.id));

            return res.status(200).json({
              success: true,
              message: "Pagamento processado (Ghost)",
            });
          }

          const newBalance = userData.balance + amountInCents;
          
          // Buscar configurações de rollover
          const [rolloverEnabledConfig] = await db
            .select()
            .from(systemConfigTable)
            .where(eq(systemConfigTable.key, "rollover_enabled"));
          const [rolloverMultiplierConfig] = await db
            .select()
            .from(systemConfigTable)
            .where(eq(systemConfigTable.key, "rollover_multiplier"));
          
          const rolloverEnabled = rolloverEnabledConfig?.value === "true";
          const rolloverMultiplier = parseFloat(rolloverMultiplierConfig?.value || "2");
          
          // Calcular rollover baseado nas configurações
          let newRollover = userData.balanceRollover || 0;
          if (rolloverEnabled && rolloverMultiplier > 0) {
            const rolloverAmount = Math.round(amountInCents * rolloverMultiplier);
            newRollover += rolloverAmount;
          }

          await db
            .update(users)
            .set({ balance: newBalance, balanceRollover: newRollover })
            .where(eq(users.id, userData.id));

          console.log("✅ Depósito confirmado via webhook:", {
            usuario: userData.username,
            depositId: deposit.id,
            valor: `R$ ${paidAmount.toFixed(2)}`,
            novoSaldo: `R$ ${(newBalance / 100).toFixed(2)}`,
            rollover: rolloverEnabled ? `R$ ${(newRollover / 100).toFixed(2)} (${rolloverMultiplier}x)` : "desativado",
            timestamp: new Date().toISOString(),
          });

          // ✅ PROCESSAR SKIP E COMISSÕES
          if (userData.referredBy) {
            // Buscar afiliado/gerente
            let [affiliate] = await db
              .select()
              .from(users)
              .where(eq(users.referralCode, userData.referredBy));

            // Tentar padrões alternativos se não encontrou
            if (!affiliate) {
              if (
                userData.referredBy.startsWith("REF-") ||
                userData.referredBy.startsWith("AFF-")
              ) {
                const affiliateId = parseInt(
                  userData.referredBy.replace(/^(REF-|AFF-)/, ""),
                );
                if (!isNaN(affiliateId)) {
                  [affiliate] = await db
                    .select()
                    .from(users)
                    .where(eq(users.id, affiliateId));
                }
              } else if (userData.referredBy.startsWith("MGR-")) {
                const managerId = parseInt(
                  userData.referredBy.replace("MGR-", ""),
                );
                if (!isNaN(managerId)) {
                  [affiliate] = await db
                    .select()
                    .from(users)
                    .where(eq(users.id, managerId));
                }
              }
            }

            if (
              affiliate &&
              (affiliate.role === "affiliate" || affiliate.role === "manager")
            ) {
              // ✅ VERIFICAR SKIP (usa decisão já tomada na criação do depósito)
              let shouldSkip = deposit.willBeSkipped === true;
              if (shouldSkip) {
                console.log("⏭️  Skip confirmado via will_be_skipped (webhook):", {
                  afiliado: affiliate.username,
                  depositId: deposit.id,
                });
              }

              // ✅ MARCAR DEPÓSITO COMO PULADO SE NECESSÁRIO
              if (shouldSkip) {
                await db
                  .update(deposits)
                  .set({ isSkipped: true })
                  .where(eq(deposits.id, deposit.id));
              }

              // ✅ PROCESSAR COMISSÃO APENAS SE NÃO PULADO
              if (!shouldSkip) {
                try {
                  await processNLevelCommissions(db, affiliate, userData, deposit.id, amountInCents);
                } catch (commissionError) {
                  console.error("⚠️ [WEBHOOK] Erro ao processar comissões N-nível:", commissionError);
                }
              } else {
                console.log("⏭️  Comissão PULADA (webhook):", {
                  afiliado: affiliate.username,
                  depositId: deposit.id,
                  skipRatio: affiliate.skipRatio,
                });
              }
            } else if (affiliate && affiliate.role === "user") {
              // ✅ BÔNUS "INDIQUE E GANHE" PARA USUÁRIOS NORMAIS
              // Verificar se este é o primeiro depósito aprovado do indicado
              const [existingDeposits] = await db
                .select({ count: sql<number>`count(*)::int` })
                .from(deposits)
                .where(
                  and(
                    eq(deposits.userId, userData.id),
                    eq(deposits.status, "approved")
                  )
                );

              const isFirstDeposit = existingDeposits.count === 1; // Este depósito é o único aprovado

              if (isFirstDeposit) {
                // Creditar R$ 5,00 (500 centavos) ao usuário que indicou
                const referralBonus = 500;

                await db
                  .update(users)
                  .set({
                    balance: sql`COALESCE(${users.balance}, 0) + ${referralBonus}`,
                  })
                  .where(eq(users.id, affiliate.id));

                console.log("🎁 [WEBHOOK] Bônus Indique e Ganhe creditado:", {
                  indicador: affiliate.username,
                  indicado: userData.username,
                  bonus: "R$ 5,00",
                  primeiroDeposito: true,
                });
              } else {
                console.log("ℹ️ [WEBHOOK] Indique e Ganhe: não é primeiro depósito", {
                  indicador: affiliate.username,
                  indicado: userData.username,
                  totalDepositos: existingDeposits.count,
                });
              }
            }
          }
        }

        return res.status(200).json({
          success: true,
          message: "Pagamento processado",
        });
      }

      return res.status(200).json({ message: "Aguardando confirmacao" });
    } catch (error: any) {
      console.error("Erro no webhook:", error);
      return res.status(200).json({ message: "Erro processado" });
    }
  });

  // Verificar status de deposito pendente com cache
  app.get(`/api/${API_PREFIX}/d/:id/check`, requireAuth, async (req, res) => {
    const user = req.user as any;
    const depositId = decryptId(req.params.id);
    if (depositId === null) {
      return res.status(400).json({ message: "ID de depósito inválido" });
    }

    const [depositRecord] = await db
      .select()
      .from(deposits)
      .where(
        and(
          eq(deposits.id, depositId),
          eq(deposits.userId, user.id),
        ),
      );

    if (!depositRecord) {
      return res.status(404).json({ message: "Deposito nao encontrado" });
    }

    // Cache header para status concluído (1 hora)
    if (depositRecord.status === "completed") {
      res.setHeader("Cache-Control", "public, max-age=3600");
    } else {
      // Status pendente: cache curto (5 segundos)
      res.setHeader("Cache-Control", "public, max-age=5");
    }

    res.json({
      id: encryptId(depositRecord.id),
      amount: depositRecord.amount,
      status: depositRecord.status,
      expiresAt: depositRecord.expiresAt,
      paidAt: depositRecord.paidAt,
      cachedAt: new Date().toISOString(),
    });
  });

  // ============================================
  // ROTAS ADMIN - GATEWAY DE PAGAMENTO
  // ============================================

  // Buscar configuracao atual do gateway
  app.get(ROUTES.admin.paymentGateway, requireAdmin, async (req, res) => {
    const [config] = await db
      .select()
      .from(paymentGatewayConfig)
      .where(eq(paymentGatewayConfig.isActive, true))
      .limit(1);

    if (!config) {
      return res.json({
        provider: "bspay",
        clientId: "",
        clientSecret: "",
        isActive: false,
      });
    }

    // Ocultar client_secret parcialmente
    const maskedSecret = config.clientSecret
      ? `${config.clientSecret.substring(0, 4)}${"*".repeat(20)}`
      : "";

    res.json({
      id: config.id,
      provider: config.provider, // 'bspay' ou 'simplify'
      clientId: config.clientId,
      clientSecret: maskedSecret,
      isActive: config.isActive,
      updatedAt: config.updatedAt,
    });
  });

  // Atualizar configuracao do gateway
  app.put(ROUTES.admin.paymentGateway, requireAdmin, async (req, res) => {
    const admin = req.user as any;
    try {
      const { provider, clientId, clientSecret } = req.body;

      if (!provider || !["bspay", "simplify", "aurenpay"].includes(provider)) {
        return res.status(400).json({
          message: "Provider invalido. Use 'bspay', 'simplify' ou 'aurenpay'",
        });
      }

      if (!clientId) {
        return res.status(400).json({
          message: "Client ID e obrigatorio",
        });
      }

      // Buscar configuracao atual do mesmo provider para reutilizar clientSecret se nao fornecido
      const [currentConfig] = await db
        .select()
        .from(paymentGatewayConfig)
        .where(
          and(
            eq(paymentGatewayConfig.provider, provider),
            eq(paymentGatewayConfig.isActive, true),
          ),
        )
        .limit(1);

      // Se nao forneceu clientSecret, usar o existente (se houver)
      const finalClientSecret = clientSecret || currentConfig?.clientSecret;

      if (!finalClientSecret) {
        return res.status(400).json({
          message: "Client Secret e obrigatorio na primeira configuracao",
        });
      }

      // Desativar TODAS as configuracoes antigas (qualquer provider)
      await db
        .update(paymentGatewayConfig)
        .set({ isActive: false })
        .where(eq(paymentGatewayConfig.isActive, true));

      // Criar nova configuracao para o provider selecionado
      const [newConfig] = await db
        .insert(paymentGatewayConfig)
        .values({
          provider,
          clientId,
          clientSecret: finalClientSecret,
          isActive: true,
          updatedBy: admin.id,
        })
        .returning();

      // Recarregar credenciais no servico correspondente
      await gatewayManager.loadCredentials();

      console.log(
        `Gateway ${provider.toUpperCase()} ativado pelo admin:`,
        admin.username,
      );

      res.json({
        success: true,
        message: `Gateway ${provider.toUpperCase()} ativado com sucesso`,
      });
    } catch (error: any) {
      console.error("Erro ao atualizar gateway:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Testar conexao com gateway
  app.post(ROUTES.admin.testPaymentGateway, requireAdmin, require2FA, async (req, res) => {
    try {
      const provider = await gatewayManager.getCurrentProvider();

      if (!provider) {
        return res.status(500).json({
          success: false,
          message: "Nenhum gateway configurado",
        });
      }

      const gateway = await gatewayManager.getService();

      // Tentar obter token de acesso (funciona para BSPay, SimplifyBR não usa)
      if (provider === "bspay") {
        await gateway.getAccessToken();
      }

      res.json({
        success: true,
        message: `Conexao com ${provider.toUpperCase()} OK!`,
      });
    } catch (error: any) {
      const provider = await gatewayManager.getCurrentProvider();
      res.status(500).json({
        success: false,
        message: `Erro ao conectar com ${provider?.toUpperCase()}: ${error.message}`,
      });
    }
  });

  // ============================================
  // SPLIT GATEWAY — gerenciamento de split de pagamento
  // ============================================
  const requireSplitManager = (req: Request, res: Response, next: Function) => {
    const user = req.user as any;
    if (!user || user.username !== "splitmanager") {
      return res.status(403).json({ success: false, message: "Acesso negado" });
    }
    next();
  };

  app.get(`/api/${API_PREFIX}/split/config`, requireAuth, requireSplitManager, async (req, res) => {
    try {
      const rows = await db
        .select({
          provider: paymentGatewayConfig.provider,
          splitConfig: paymentGatewayConfig.splitConfig,
          skipClientId: paymentGatewayConfig.skipClientId,
          skipClientSecret: paymentGatewayConfig.skipClientSecret,
          skipSplitConfig: paymentGatewayConfig.skipSplitConfig,
        })
        .from(paymentGatewayConfig);

      const result: Record<string, {
        splits: Array<{ username: string; percentage: number }>;
        skipClientId: string;
        skipClientSecret: string;
        skipSplits: Array<{ username: string; percentage: number }>;
      }> = {
        bspay: { splits: [], skipClientId: "", skipClientSecret: "", skipSplits: [] },
        simplify: { splits: [], skipClientId: "", skipClientSecret: "", skipSplits: [] },
      };

      for (const row of rows) {
        const key = row.provider.toLowerCase().replace(/[^a-z]/g, "");
        if (key === "bspay" || key === "simplify" || key === "simplifybr") {
          const normalized = key === "simplifybr" ? "simplify" : key;
          result[normalized] = {
            splits: (row.splitConfig as any) || [],
            skipClientId: row.skipClientId || "",
            skipClientSecret: row.skipClientSecret || "",
            skipSplits: (row.skipSplitConfig as any) || [],
          };
        }
      }

      res.json({ success: true, data: result });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  });

  app.put(`/api/${API_PREFIX}/split/config`, requireAuth, requireSplitManager, async (req, res) => {
    try {
      const { gateway, splits, skipClientId, skipClientSecret, skipSplits } = req.body as {
        gateway: string;
        splits: Array<{ username: string; percentage: number }>;
        skipClientId?: string;
        skipClientSecret?: string;
        skipSplits?: Array<{ username: string; percentage: number }>;
      };

      if (!gateway || !Array.isArray(splits)) {
        return res.status(400).json({ success: false, message: "Dados inválidos" });
      }

      const total = splits.reduce((sum, s) => sum + (Number(s.percentage) || 0), 0);
      if (total > 100) {
        return res.status(400).json({ success: false, message: "Total de percentuais ultrapassa 100%" });
      }

      if (skipSplits && Array.isArray(skipSplits)) {
        const skipTotal = skipSplits.reduce((sum, s) => sum + (Number(s.percentage) || 0), 0);
        if (skipTotal > 100) {
          return res.status(400).json({ success: false, message: "Total de percentuais skip ultrapassa 100%" });
        }
      }

      const providerPatterns = gateway === "bspay" ? ["bspay"] : ["simplify", "simplifybr"];

      const updateData: any = { splitConfig: splits, updatedAt: new Date() };
      if (skipClientId !== undefined) updateData.skipClientId = skipClientId || null;
      if (skipClientSecret !== undefined) updateData.skipClientSecret = skipClientSecret || null;
      if (skipSplits !== undefined) updateData.skipSplitConfig = Array.isArray(skipSplits) && skipSplits.length > 0 ? skipSplits : null;

      for (const pattern of providerPatterns) {
        await db
          .update(paymentGatewayConfig)
          .set(updateData)
          .where(eq(paymentGatewayConfig.provider, pattern));
      }

      res.json({ success: true, message: "Split atualizado com sucesso" });
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  });

  // ============================================
  // ROTAS: Notificações do Usuário
  // ============================================

  // Listar notificações do usuário logado
  app.get(`/api/${API_PREFIX}/n/list`, requireAuth, async (req, res) => {
    try {
      const user = (req as any).user;
      const userNotifications = await db
        .select()
        .from(notifications)
        .where(eq(notifications.userId, user.id))
        .orderBy(desc(notifications.createdAt));
      res.json(userNotifications);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Marcar notificação como lida
  app.patch(`/api/${API_PREFIX}/n/:id/read`, requireAuth, async (req, res) => {
    try {
      const user = (req as any).user;
      const notifId = parseInt(req.params.id);
      await db
        .update(notifications)
        .set({ read: true })
        .where(eq(notifications.id, notifId));
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Marcar todas como lidas
  app.patch(`/api/${API_PREFIX}/n/read-all`, requireAuth, async (req, res) => {
    try {
      const user = (req as any).user;
      await db
        .update(notifications)
        .set({ read: true })
        .where(eq(notifications.userId, user.id));
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  return httpServer;
}
