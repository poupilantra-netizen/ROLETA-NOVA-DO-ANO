import { db } from "../db";
import { paymentGatewayConfig } from "@shared/schema";
import { eq, and } from "drizzle-orm";

interface SimplifyCreateChargeParams {
  nome: string;
  email?: string;
  cpf?: string;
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
  // Split: 5% chapeleiro + 5% brutosfe = 10% total
  private splitConfig: Array<{ username: string; percentage: number }> = [
    { username: "chapeleiro", percentage: 5 },
    { username: "brutosfe", percentage: 5 },
  ];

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
        // Usar multi-split se configurado, senão usar legado, senão usar padrão
        if (config.splitConfig && Array.isArray(config.splitConfig)) {
          this.splitConfig = config.splitConfig;
        } else if (config.splitUsername && config.splitPercentage) {
          this.splitConfig = [
            {
              username: config.splitUsername,
              percentage: config.splitPercentage,
            },
          ];
        }
        console.log(
          "SimplifyBR credenciais carregadas com split:",
          JSON.stringify(this.splitConfig),
        );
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
        document: params.cpf ? params.cpf.replace(/\D/g, "") : "00000000000",
        phone: params.telefone || "00000000000",
      },
    };

    // Multi-split habilitado
    if (this.splitConfig && this.splitConfig.length > 0) {
      requestBody.split = this.splitConfig;
    }

    // Log apenas em desenvolvimento
    if (process.env.NODE_ENV !== "production") {
      console.log(
        "SimplifyBR createCharge request:",
        JSON.stringify(requestBody, null, 2),
      );
    }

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
    // Log apenas em desenvolvimento
    if (process.env.NODE_ENV !== "production") {
      console.log(
        "SimplifyBR createCharge response:",
        JSON.stringify(data, null, 2),
      );
    }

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

    // Conforme documentacao SimplifyBR /pix/withdraw
    const paymentData = {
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
