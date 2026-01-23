
import { db } from "../db";
import { paymentGatewayConfig } from "@shared/schema";
import { eq } from "drizzle-orm";
import { bspayService } from "./bspay";
import { simplifyService } from "./simplify";
import { aurenpayService } from "./aurenpay";

type GatewayProvider = "bspay" | "simplify" | "aurenpay";

interface GatewayService {
  loadCredentials(): Promise<void>;
  getAccessToken(): Promise<string>;
  createCharge(params: any): Promise<any>;
  validateWebhook(payload: any): boolean;
  isPaymentConfirmed(payload: any): boolean;
  getTransactionId(payload: any): string;
  getAmount(payload: any): number;
  isConfigured(): boolean;
  makePayment(params: any): Promise<any>;
}

class GatewayManager {
  private currentProvider: GatewayProvider | null = null;

  async getCurrentProvider(): Promise<GatewayProvider | null> {
    const [config] = await db
      .select()
      .from(paymentGatewayConfig)
      .where(eq(paymentGatewayConfig.isActive, true))
      .limit(1);

    if (config) {
      this.currentProvider = config.provider as GatewayProvider;
      return this.currentProvider;
    }

    return null;
  }

  async getService(): Promise<GatewayService> {
    const provider = await this.getCurrentProvider();

    if (!provider) {
      throw new Error("Nenhum gateway de pagamento configurado");
    }

    if (provider === "bspay") {
      await bspayService.loadCredentials();
      return bspayService;
    } else if (provider === "simplify") {
      await simplifyService.loadCredentials();
      return simplifyService;
    } else if (provider === "aurenpay") {
      await aurenpayService.loadCredentials();
      return aurenpayService;
    }

    throw new Error(`Gateway desconhecido: ${provider}`);
  }

  async loadCredentials(): Promise<void> {
    const provider = await this.getCurrentProvider();
    if (!provider) return;

    if (provider === "bspay") {
      await bspayService.loadCredentials();
    } else if (provider === "simplify") {
      await simplifyService.loadCredentials();
    } else if (provider === "aurenpay") {
      await aurenpayService.loadCredentials();
    }
  }

  async isConfigured(): Promise<boolean> {
    try {
      const service = await this.getService();
      return service.isConfigured();
    } catch {
      return false;
    }
  }
}

export const gatewayManager = new GatewayManager();
