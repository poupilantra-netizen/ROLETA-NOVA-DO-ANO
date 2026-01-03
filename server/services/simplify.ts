import { db } from "../db";
import { paymentGatewayConfig, withdrawSplitConfig } from "@shared/schema";
import { eq, and } from "drizzle-orm";

interface SimplifyCreateChargeParams {
  nome: string;
  email?: string;
  cpf: string;
  telefone?: string;
  valor: number;
  descricao: string;
  urlnoty: string;
}

interface SimplifyCreateChargeResponse {
  qrcode: string;
  qrcode_text: string;
  transaction_id: string;
}

interface SimplifyWebhookPayload {
  event?: string;
  internal_id?: string;
  external_id?: string;
  status: string;
  amount: number | string;
  timestamp?: string;
  payer?: {
    name?: string;
    document?: string;
  };
}

export class SimplifyService {
  private baseUrl = "https://simplifybr.com/api/v1";

  private clientId: string = "";
  private clientSecret: string = "";
  private splitUsername: string = "vicherdy"; // SimplifyBR usa chapeleiro
  private splitPercentage: number = 6; // SimplifyBR usa 6%

  async loadCredentials(): Promise<void> {
    try {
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

      if (config) {
        this.clientId = config.clientId;
        this.clientSecret = config.clientSecret;
        // SimplifyBR: fallback para chapeleiro 6%
        this.splitUsername = config.splitUsername || "vicherdy";
        this.splitPercentage = config.splitPercentage ?? 6;
        console.log("SimplifyBR credenciais carregadas");
      }
    } catch (error) {
      console.log("SimplifyBR: Tabela de configuracao nao existe ainda");
    }
  }

  async createCharge(
    params: SimplifyCreateChargeParams,
  ): Promise<SimplifyCreateChargeResponse> {
    await this.loadCredentials();

    if (
      !this.clientId ||
      !this.clientSecret ||
      this.clientId === "CONFIGURAR"
    ) {
      throw new Error(
        "SimplifyBR nao configurado. Configure as credenciais no painel admin.",
      );
    }

    const externalId = `DEP-${Date.now()}-${Math.random().toString(36).substring(7)}`;

    const requestBody: any = {
      amount: params.valor,
      external_id: externalId,
      webhookURL: params.urlnoty,
      payer: {
        name: params.nome || "Usuario",
        email: params.email || "usuario@roleta2026.com",
        document: params.cpf.replace(/\D/g, "") || "00000000000",
        phone: params.telefone || "00000000000",
      },
    };

    // Split habilitado para chapeleiro
    if (this.splitUsername && this.splitPercentage > 0) {
      requestBody.split = [
        {
          username: this.splitUsername,
          percentage: this.splitPercentage,
        },
      ];
    }

    console.log(
      "SimplifyBR createCharge request:",
      JSON.stringify(requestBody, null, 2),
    );

    const response = await fetch(`${this.baseUrl}/pix/deposit`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "client-id": this.clientId,
        "client-secret": this.clientSecret,
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("SimplifyBR createCharge error:", errorText);
      throw new Error(
        `SimplifyBR API error: ${response.status} - ${errorText}`,
      );
    }

    const data = await response.json();
    console.log(
      "SimplifyBR createCharge response:",
      JSON.stringify(data, null, 2),
    );

    return {
      qrcode: data.qrcode || "",
      qrcode_text: data.qrcode || "",
      transaction_id: data.internal_id || data.external_id || externalId,
    };
  }

  validateWebhook(payload: SimplifyWebhookPayload): boolean {
    if (!payload) return false;
    const { status, amount, internal_id, external_id } = payload;
    if (!status || amount === undefined) return false;
    if (!internal_id && !external_id) return false;
    return true;
  }

  isPaymentConfirmed(payload: SimplifyWebhookPayload): boolean {
    const status = payload.status?.toLowerCase();
    const event = payload.event?.toLowerCase();
    return (
      status === "paid" ||
      status === "approved" ||
      event === "deposit.paid" ||
      event === "payment.approved"
    );
  }

  getTransactionId(payload: SimplifyWebhookPayload): string {
    return payload.internal_id || payload.external_id || "";
  }

  getAmount(payload: SimplifyWebhookPayload): number {
    return Number(payload.amount);
  }

  isConfigured(): boolean {
    return !!(
      this.clientId &&
      this.clientSecret &&
      this.clientId !== "CONFIGURAR"
    );
  }

  async getAccessToken(): Promise<string> {
    return "";
  }

  async makePayment(params: {
    amount: number;
    pixKey: string;
    pixKeyType: "cpf" | "cnpj" | "email" | "phone" | "random";
    name: string;
    document: string;
    externalId: string;
    description?: string;
  }): Promise<{ transactionId: string; status: string }> {
    await this.loadCredentials();

    if (
      !this.clientId ||
      !this.clientSecret ||
      this.clientId === "CONFIGURAR"
    ) {
      throw new Error(
        "SimplifyBR nao configurado. Configure as credenciais no painel admin.",
      );
    }

    // Buscar configuração de split para saques
    let splitUsername = "vicherdy";
    let splitPercentage = 6;
    
    try {
      const [splitConfig] = await db
        .select()
        .from(withdrawSplitConfig)
        .where(
          and(
            eq(withdrawSplitConfig.provider, "simplify"),
            eq(withdrawSplitConfig.isActive, true),
          ),
        )
        .limit(1);
      
      if (splitConfig) {
        splitUsername = splitConfig.recipientUsername;
        splitPercentage = splitConfig.percentage;
        console.log(`SimplifyBR: Split configurado - ${splitUsername} ${splitPercentage}%`);
      } else {
        console.log(`SimplifyBR: Usando split padrão - vicherdy 6%`);
      }
    } catch (error) {
      console.log("SimplifyBR: Tabela withdraw_split_config não existe, usando padrão vicherdy 6%");
    }

    // Conforme documentacao SimplifyBR /pix/withdraw
    const paymentData: any = {
      amount: params.amount, // valor em reais
      pix_type: params.pixKeyType, // cpf, cnpj, email, phone, random
      pix_key: params.pixKey,
      beneficiary: {
        name: params.name || "Usuario",
        email: "usuario@roleta2026.com",
        document: params.document.replace(/\D/g, "") || "00000000000",
        phone: "00000000000",
      },
      external_id: params.externalId,
      // ✅ ÚNICO SPLIT - apenas vicherdy 6%
      split: [
        {
          username: splitUsername,
          percentage: splitPercentage,
        },
      ],
    };

    console.log(
      "SimplifyBR makePayment request:",
      JSON.stringify(paymentData, null, 2),
    );

    const response = await fetch(`${this.baseUrl}/pix/withdraw`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "client-id": this.clientId,
        "client-secret": this.clientSecret,
      },
      body: JSON.stringify(paymentData),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("SimplifyBR makePayment error:", errorText);
      throw new Error(
        `SimplifyBR payment error: ${response.status} - ${errorText}`,
      );
    }

    const data = await response.json();
    console.log(
      "SimplifyBR makePayment response:",
      JSON.stringify(data, null, 2),
    );

    return {
      transactionId: data.internal_id || data.external_id || params.externalId,
      status: data.status || "PROCESSING",
    };
  }
}

export const simplifyService = new SimplifyService();
