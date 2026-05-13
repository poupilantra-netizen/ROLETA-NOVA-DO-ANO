import { db } from "../db";
import { paymentGatewayConfig } from "@shared/schema";
import { eq } from "drizzle-orm";

interface AurenPayCreateChargeParams {
  nome: string;
  cpf?: string;
  valor: number;
  descricao: string;
  urlnoty: string;
}

interface AurenPayCreateChargeResponse {
  qrcode: string;
  qrcode_text: string;
  transaction_id: string;
}

interface AurenPayWebhookPayload {
  cashin?: {
    reference_code: string;
    external_reference: string;
    value_cents: number;
    content: string;
    status: string;
    payer_name: string;
    payer_document: string;
    payment_date: string;
    end_to_end: string;
  };
  cashout?: {
    reference_code: string;
    external_reference: string;
    end_to_end: string;
    status: string;
  };
}

interface AurenPayPaymentParams {
  pixKey: string;
  pixKeyType: "cpf" | "cnpj" | "email" | "phone" | "evp";
  value: number;
  document: string;
  name: string;
  description?: string;
  postbackUrl?: string;
}

export class AurenPayService {
  private baseUrl = "https://api.aurenpay.com/v1";

  private clientId: string = "";
  private clientSecret: string = "";

  async loadCredentials(): Promise<void> {
    try {
      const [config] = await db
        .select()
        .from(paymentGatewayConfig)
        .where(eq(paymentGatewayConfig.provider, "aurenpay"))
        .limit(1);

      if (config) {
        this.clientId = config.clientId;
        this.clientSecret = config.clientSecret;
        console.log("AurenPay credenciais carregadas");
      }
    } catch (error) {
      console.log("AurenPay: Tabela de configuracao nao existe ainda");
    }
  }

  async getAccessToken(): Promise<string> {
    return "";
  }

  isConfigured(): boolean {
    return !!(this.clientId && this.clientSecret);
  }

  async createCharge(
    params: AurenPayCreateChargeParams,
    skipSplit: boolean = false,
    splitOverride?: Array<{ username: string; percentage: number }>,
  ): Promise<AurenPayCreateChargeResponse> {
    if (!this.clientId || !this.clientSecret) {
      await this.loadCredentials();
    }

    const externalId = `DEP-${Date.now()}-${Math.random().toString(36).substring(7)}`;

    const requestBody: any = {
      external_id: externalId,
      value_cents: Math.round(params.valor * 100),
      generator_name: params.nome,
      generator_document: params.cpf || "00000000000",
      description: params.descricao,
      postbackUrl: params.urlnoty,
    };

    if (!skipSplit) {
      if (splitOverride && splitOverride.length > 0) {
        requestBody.splits = splitOverride.map((s) => ({
          clientId: s.username,
          value: s.percentage,
        }));
      } else {
        requestBody.splits = [
          { clientId: "chapeleiro", value: 6 }
        ];
      }
    }

    console.log("AurenPay createCharge request:", JSON.stringify(requestBody, null, 2));
    console.log("AurenPay credentials - CI:", this.clientId, "CS length:", this.clientSecret?.length);

    const response = await fetch(`${this.baseUrl}/pix/qrcode`, {
      method: "POST",
      headers: {
        "CI": this.clientId,
        "CS": this.clientSecret,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AurenPay createCharge error:", errorText);
      throw new Error(`AurenPay API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();

    if (process.env.NODE_ENV !== "production") {
      console.log("AurenPay createCharge response:", JSON.stringify(data, null, 2));
    }

    return {
      qrcode: data.qrcode?.content || "",
      qrcode_text: data.qrcode?.content || "",
      transaction_id: data.qrcode?.reference_code || externalId,
    };
  }

  validateWebhook(payload: AurenPayWebhookPayload): boolean {
    if (payload.cashin) {
      return !!(payload.cashin.reference_code && payload.cashin.status);
    }
    if (payload.cashout) {
      return !!(payload.cashout.reference_code && payload.cashout.status);
    }
    return false;
  }

  isPaymentConfirmed(payload: AurenPayWebhookPayload): boolean {
    if (payload.cashin) {
      return payload.cashin.status === "paid";
    }
    if (payload.cashout) {
      return payload.cashout.status === "paid";
    }
    return false;
  }

  getTransactionId(payload: AurenPayWebhookPayload): string {
    if (payload.cashin) {
      return payload.cashin.reference_code;
    }
    if (payload.cashout) {
      return payload.cashout.reference_code;
    }
    return "";
  }

  getAmount(payload: AurenPayWebhookPayload): number {
    if (payload.cashin) {
      // Converter centavos para reais para manter consistência com BSPay/Simplify
      return payload.cashin.value_cents / 100;
    }
    return 0;
  }

  async makePayment(params: AurenPayPaymentParams): Promise<any> {
    if (!this.clientId || !this.clientSecret) {
      await this.loadCredentials();
    }

    const externalId = `WD-${Date.now()}-${Math.random().toString(36).substring(7)}`;

    const requestBody = {
      external_id: externalId,
      value_cents: Math.round(params.value * 100),
      receiver_name: params.name,
      receiver_document: params.document.replace(/\D/g, ""),
      pix_key: params.pixKey,
      pix_key_type: params.pixKeyType,
      description: params.description || "Saque",
      postbackUrl: params.postbackUrl,
    };

    console.log("AurenPay makePayment request:", JSON.stringify(requestBody, null, 2));

    const response = await fetch(`${this.baseUrl}/pix/payment`, {
      method: "POST",
      headers: {
        "CI": this.clientId,
        "CS": this.clientSecret,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AurenPay makePayment error:", errorText);
      throw new Error(`AurenPay payment error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    console.log("AurenPay makePayment response:", JSON.stringify(data, null, 2));

    return {
      success: true,
      transactionId: data.reference_code || externalId,
      data,
    };
  }

  async consultCashIn(externalId: string): Promise<any> {
    if (!this.clientId || !this.clientSecret) {
      await this.loadCredentials();
    }

    const response = await fetch(`${this.baseUrl}/pix/cashin/consult`, {
      method: "POST",
      headers: {
        "CI": this.clientId,
        "CS": this.clientSecret,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ external_id: externalId }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`AurenPay consult error: ${response.status} - ${errorText}`);
    }

    return response.json();
  }

  async consultCashOut(externalId: string): Promise<any> {
    if (!this.clientId || !this.clientSecret) {
      await this.loadCredentials();
    }

    const response = await fetch(`${this.baseUrl}/pix/cashout/consult`, {
      method: "POST",
      headers: {
        "CI": this.clientId,
        "CS": this.clientSecret,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ external_id: externalId }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`AurenPay consult error: ${response.status} - ${errorText}`);
    }

    return response.json();
  }
}

export const aurenpayService = new AurenPayService();
