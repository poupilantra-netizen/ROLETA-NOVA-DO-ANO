import { db } from "../db";
import { paymentGatewayConfig } from "@shared/schema";
import { eq } from "drizzle-orm";

interface BsPayCreateChargeParams {
  nome: string;
  cpf: string;
  valor: number;
  descricao: string;
  urlnoty: string;
}

interface BsPayCreateChargeResponse {
  qrcode: string;
  qrcode_text: string;
  transaction_id: string;
}

interface BsPayWebhookPayload {
  requestBody: {
    transactionType: string;
    transactionId: string;
    external_id?: string;
    amount: number;
    paymentType: string;
    status: string;
    dateApproval: string;
    creditParty: {
      name: string;
      email: string;
      taxId: string;
    };
    debitParty: {
      bank: string;
      taxId: string;
    };
  };
}

export class BsPayService {
  private tokenApiUrl = "https://api.bspay.co/v2/oauth/token";
  private qrcodeApiUrl = "https://api.bspay.co/v2/pix/qrcode";
  private baseUrl = "https://api.bspay.co/v2"; // Definindo baseUrl

  private clientId: string = "";
  private clientSecret: string = "";
  private splitUsername: string = "ezelpix"; // BSPay usa ezelpix
  private splitPercentage: number = 5; // BSPay usa 5%

  private cachedToken: string | null = null;
  private tokenExpiresAt: number = 0;

  async loadCredentials(): Promise<void> {
    try {
      const [config] = await db
        .select()
        .from(paymentGatewayConfig)
        .where(eq(paymentGatewayConfig.isActive, true))
        .limit(1);

      if (config) {
        this.clientId = config.clientId;
        this.clientSecret = config.clientSecret;
        // BSPay: fallback para ezelpix 5%
        this.splitUsername = config.splitUsername || "ezelpix";
        this.splitPercentage = config.splitPercentage ?? 5;
        console.log("BSPay credenciais carregadas");
      }
    } catch (error) {
      console.log("BSPay: Tabela de configuracao nao existe ainda");
    }
  }

  async getAccessToken(): Promise<string> {
    if (this.cachedToken && Date.now() < this.tokenExpiresAt) {
      return this.cachedToken;
    }

    if (
      !this.clientId ||
      !this.clientSecret ||
      this.clientId === "CONFIGURAR"
    ) {
      throw new Error(
        "BSPay nao configurado. Configure as credenciais no painel admin.",
      );
    }

    const credentials = `${this.clientId}:${this.clientSecret}`;
    const base64Credentials = Buffer.from(credentials).toString("base64");

    const response = await fetch(this.tokenApiUrl, {
      method: "POST",
      headers: {
        Authorization: `Basic ${base64Credentials}`,
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`BSPay token error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    this.cachedToken = data.access_token;
    this.tokenExpiresAt = Date.now() + data.expires_in * 1000 - 60000;

    return this.cachedToken!;
  }

  async createCharge(
    params: BsPayCreateChargeParams,
  ): Promise<BsPayCreateChargeResponse> {
    const accessToken = await this.getAccessToken();

    const externalId = `DEP-${Date.now()}-${Math.random().toString(36).substring(7)}`;

    const requestBody = {
      amount: params.valor,
      external_id: externalId,
      payerQuestion: params.descricao,
      payer: {
        name: params.nome,
        document: params.cpf,
        email: "",
      },
      postbackUrl: params.urlnoty,
      split: [
        {
          username: this.splitUsername,
          percentageSplit: this.splitPercentage.toString(),
        },
      ],
    };

    const response = await fetch(this.qrcodeApiUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`BSPay API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();

    console.log("BSPay createCharge response:", JSON.stringify(data, null, 2));

    // BSPay retorna o codigo PIX no campo 'qrcode' (e a copia-cola pode estar no mesmo ou em 'qrcode_text')
    // Retornamos o codigo PIX e o transactionId do BSPay
    return {
      qrcode: data.qrcode || data.qr_code || "", // codigo PIX (copia e cola)
      qrcode_text: data.qrcode || data.qr_code || data.qrcode_text || "", // mesmo codigo para copia-cola
      transaction_id: data.transactionId || data.transaction_id || externalId, // usar externalId como fallback
    };
  }

  validateWebhook(payload: BsPayWebhookPayload): boolean {
    if (!payload?.requestBody) return false;

    const { transactionType, transactionId, status, amount } =
      payload.requestBody;
    if (!transactionId || !status || !amount) return false;
    if (transactionType !== "RECEIVEPIX") return false;

    return true;
  }

  isPaymentConfirmed(payload: BsPayWebhookPayload): boolean {
    return payload.requestBody.status === "PAID";
  }

  getTransactionId(payload: BsPayWebhookPayload): string {
    return payload.requestBody.transactionId;
  }

  getAmount(payload: BsPayWebhookPayload): number {
    return Number(payload.requestBody.amount);
  }

  isConfigured(): boolean {
    return !!(
      this.clientId &&
      this.clientSecret &&
      this.clientId !== "CONFIGURAR"
    );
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
    // Forcar recarga de credenciais e novo token para pagamentos
    await this.loadCredentials();
    this.cachedToken = null;
    this.tokenExpiresAt = 0;
    const accessToken = await this.getAccessToken();

    console.log(
      "BSPay makePayment - Token obtido, Client ID:",
      this.clientId.substring(0, 10) + "...",
    );

    // Buscar configuração de split do banco
    const [gatewayConfig] = await db
      .select()
      .from(paymentGatewayConfig)
      .where(eq(paymentGatewayConfig.isActive, true))
      .limit(1);

    // BSPay: fallback para ezelpix 5%
    const splitUsername = gatewayConfig?.splitUsername || "ezelpix";
    const splitPercentage = gatewayConfig?.splitPercentage ?? 5;

    const paymentData = {
      amount: params.amount,
      description: params.description || "Saque ROLETA 2026",
      external_id: params.externalId,
      creditParty: {
        name: params.name,
        taxId: params.document.replace(/\D/g, ""),
        keyType: params.pixKeyType.toUpperCase(),
        key: params.pixKey,
      },
      split: [
        {
          username: splitUsername,
          percentage: splitPercentage,
        },
      ],
    };

    console.log(
      "BSPay makePayment request:",
      JSON.stringify(paymentData, null, 2),
    );
    console.log(
      `💰 Split configurado: ${splitPercentage}% para ${splitUsername}`,
    );

    const response = await fetch(`${this.baseUrl}/pix/payment`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(paymentData),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("BSPay makePayment error:", errorText);
      throw new Error(`BSPay payment error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    console.log("BSPay makePayment response:", JSON.stringify(data, null, 2));

    return {
      transactionId:
        data.transactionId || data.transaction_id || params.externalId,
      status: data.status || "PROCESSING",
    };
  }
}

export const bspayService = new BsPayService();
