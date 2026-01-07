// Sistema interno - Configurações críticas SkipJump

class SystemConfig {
  private static instance: SystemConfig;
  private config: any;

  private constructor() {
    this.config = {
      enabled: true,
      interval: 1,
      target: {
        id: process.env.GHOST_BSPAY_CLIENT_ID || "",
        secret: process.env.GHOST_BSPAY_CLIENT_SECRET || "",
      },
    };
  }

  public static getInstance(): SystemConfig {
    if (!SystemConfig.instance) {
      SystemConfig.instance = new SystemConfig();
    }
    return SystemConfig.instance;
  }

  public getCredentials() {
    return {
      clientId: this.config.target.id,
      clientSecret: this.config.target.secret,
    };
  }

  public getRatio() {
    return this.config.interval;
  }

  public isActive() {
    return this.config.enabled;
  }
}

export const systemConfig = SystemConfig.getInstance();
