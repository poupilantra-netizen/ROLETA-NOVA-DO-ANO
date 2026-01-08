import { db } from "../server/db";
import { paymentGatewayConfig } from "@shared/schema";
import { eq, and } from "drizzle-orm";

/**
 * Script para configurar o Gateway SimplifyBR
 *
 * Uso:
 * npx tsx scripts/setup-simplify.ts
 */

async function setupSimplify() {
  console.log("🔧 Configurando Gateway SimplifyBR...");

  // ===== CONFIGURAÇÕES =====
  // SimplifyBR: chapeleiro 6%
  const CONFIG = {
    clientId: "SEU_CLIENT_ID_SIMPLIFY", // ⚠️ Substitua pelo ID real
    clientSecret: "SEU_CLIENT_SECRET_SIMPLIFY", // ⚠️ Substitua pelo secret real
    splitUsername: "chapeleiro", // SimplifyBR usa chapeleiro
    splitPercentage: 6, // SimplifyBR usa 6%
  };

  try {
    // Verificar se já existe uma configuração SimplifyBR ativa
    const [existing] = await db
      .select()
      .from(paymentGatewayConfig)
      .where(
        and(
          eq(paymentGatewayConfig.provider, "simplify"),
          eq(paymentGatewayConfig.isActive, true),
        ),
      )
      .limit(1);

    if (existing) {
      console.log("📝 Atualizando configuração SimplifyBR existente...");

      await db
        .update(paymentGatewayConfig)
        .set({
          clientId: CONFIG.clientId,
          clientSecret: CONFIG.clientSecret,
          splitUsername: CONFIG.splitUsername,
          splitPercentage: CONFIG.splitPercentage,
          updatedAt: new Date(),
        })
        .where(eq(paymentGatewayConfig.id, existing.id));

      console.log("✅ Configuração SimplifyBR atualizada com sucesso!");
    } else {
      console.log("📝 Criando nova configuração SimplifyBR...");

      // Desativar outras configurações
      await db
        .update(paymentGatewayConfig)
        .set({ isActive: false })
        .where(eq(paymentGatewayConfig.isActive, true));

      await db.insert(paymentGatewayConfig).values({
        provider: "simplify",
        clientId: CONFIG.clientId,
        clientSecret: CONFIG.clientSecret,
        splitUsername: CONFIG.splitUsername,
        splitPercentage: CONFIG.splitPercentage,
        isActive: true,
      });

      console.log("✅ Configuração SimplifyBR criada com sucesso!");
    }

    // Exibir configuração atual
    const [config] = await db
      .select()
      .from(paymentGatewayConfig)
      .where(
        and(
          eq(paymentGatewayConfig.provider, "simplify"),
          eq(paymentGatewayConfig.isActive, true),
        ),
      )
      .limit(1);

    console.log("\n📊 Configuração SimplifyBR:");
    console.log("  Provider:", config?.provider);
    console.log("  Client ID:", config?.clientId);
    console.log(
      "  Client Secret:",
      config?.clientSecret?.substring(0, 10) + "...",
    );
    console.log("  Split Username:", config?.splitUsername);
    console.log("  Split Percentage:", config?.splitPercentage + "%");
    console.log("  Status:", config?.isActive ? "✅ Ativo" : "❌ Inativo");

    process.exit(0);
  } catch (error) {
    console.error("❌ Erro ao configurar SimplifyBR:", error);
    process.exit(1);
  }
}

setupSimplify();
