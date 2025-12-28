import { db } from "../server/db";
import { paymentGatewayConfig } from "@shared/schema";
import { eq } from "drizzle-orm";

/**
 * Script para configurar o Gateway BSPay diretamente no banco de dados
 *
 * Uso:
 * npx tsx scripts/setup-gateway.ts
 */

async function setupGateway() {
  console.log("🔧 Configurando Gateway BSPay...");

  // ===== CONFIGURAÇÕES =====
  // BSPay: ezelpix 5%
  const CONFIG = {
    clientId: "ezelpix_0259577562267514",
    clientSecret: "SEU_CLIENT_SECRET_AQUI", // ⚠️ Substitua pelo secret real
    splitUsername: "ezelpix", // BSPay usa ezelpix
    splitPercentage: 5, // BSPay usa 5%
  };

  try {
    // Verificar se já existe uma configuração ativa
    const [existing] = await db
      .select()
      .from(paymentGatewayConfig)
      .where(eq(paymentGatewayConfig.isActive, true))
      .limit(1);

    if (existing) {
      console.log("📝 Atualizando configuração existente...");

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

      console.log("✅ Configuração atualizada com sucesso!");
    } else {
      console.log("📝 Criando nova configuração...");

      await db.insert(paymentGatewayConfig).values({
        provider: "bspay",
        clientId: CONFIG.clientId,
        clientSecret: CONFIG.clientSecret,
        splitUsername: CONFIG.splitUsername,
        splitPercentage: CONFIG.splitPercentage,
        isActive: true,
      });

      console.log("✅ Configuração criada com sucesso!");
    }

    // Exibir configuração atual
    const [config] = await db
      .select()
      .from(paymentGatewayConfig)
      .where(eq(paymentGatewayConfig.isActive, true))
      .limit(1);

    console.log("\n📊 Configuração atual:");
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
    console.error("❌ Erro ao configurar gateway:", error);
    process.exit(1);
  }
}

setupGateway();
