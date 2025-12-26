
import { db } from "../server/db";
import { paymentGatewayConfig } from "@shared/schema";
import { eq } from "drizzle-orm";

/**
 * Script para visualizar a configuração atual do Gateway BSPay
 * 
 * Uso:
 * npx tsx scripts/view-gateway.ts
 */

async function viewGateway() {
  console.log("🔍 Buscando configuração do Gateway BSPay...\n");

  try {
    const [config] = await db
      .select()
      .from(paymentGatewayConfig)
      .where(eq(paymentGatewayConfig.isActive, true))
      .limit(1);

    if (!config) {
      console.log("⚠️  Nenhuma configuração ativa encontrada.");
      console.log("💡 Execute 'npx tsx scripts/setup-gateway.ts' para configurar.");
      process.exit(0);
    }

    console.log("📊 Configuração Ativa:");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("  ID:", config.id);
    console.log("  Provider:", config.provider);
    console.log("  Client ID:", config.clientId);
    console.log("  Client Secret:", config.clientSecret.substring(0, 10) + "..." + " (" + config.clientSecret.length + " chars)");
    console.log("  Split Username:", config.splitUsername);
    console.log("  Split Percentage:", config.splitPercentage + "%");
    console.log("  Status:", config.isActive ? "✅ Ativo" : "❌ Inativo");
    console.log("  Criado em:", config.createdAt.toLocaleString("pt-BR"));
    console.log("  Atualizado em:", config.updatedAt.toLocaleString("pt-BR"));
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");

    process.exit(0);
  } catch (error) {
    console.error("❌ Erro ao buscar configuração:", error);
    process.exit(1);
  }
}

viewGateway();
