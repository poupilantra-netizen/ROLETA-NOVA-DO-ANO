import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { serveStatic } from "./static";
import { createServer } from "http";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { ROUTES, API_PREFIX } from "@shared/routes";

const app = express();
const httpServer = createServer(app);

// ============================================
// SECURITY HEADERS (Helmet)
// ============================================
const isProduction = process.env.NODE_ENV === "production";

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      // Production: stricter CSP; Development: allow for HMR/debugging
      scriptSrc: isProduction 
        ? ["'self'"] 
        : ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "blob:", "https:"],
      connectSrc: isProduction 
        ? ["'self'"] 
        : ["'self'", "wss:", "ws:"],
      frameSrc: ["'none'"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: isProduction ? [] : null,
    },
  },
  crossOriginEmbedderPolicy: false,
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  },
  referrerPolicy: { policy: "strict-origin-when-cross-origin" },
}));

// ============================================
// RATE LIMITING
// ============================================

// Rate limiter global (100 req/min por IP)
const globalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  message: { message: "Muitas requisições. Tente novamente em 1 minuto." },
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false },
});

// Rate limiter para login (5 tentativas/15 min por IP)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { message: "Muitas tentativas de login. Aguarde 15 minutos." },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  validate: { xForwardedForHeader: false },
});

// Rate limiter para registro (3 contas/hora por IP)
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 3,
  message: { message: "Limite de registros atingido. Aguarde 1 hora." },
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false },
});

// Rate limiter para transações financeiras (10/min por IP)
const financialLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { message: "Muitas operações financeiras. Aguarde 1 minuto." },
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false },
});

// Rate limiter para admin (50 req/min)
const adminLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 50,
  message: { message: "Limite de requisições admin atingido." },
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false },
});

// Aplicar rate limiters por rota (usando rotas ofuscadas)
app.use(ROUTES.auth.login, loginLimiter);
app.use(ROUTES.auth.register, registerLimiter);
app.use(ROUTES.wallet.deposit, financialLimiter);
app.use(ROUTES.wallet.withdraw, financialLimiter);
app.use(ROUTES.affiliate.withdraw, financialLimiter);
app.use(`/api/${API_PREFIX}/adm`, adminLimiter);
app.use("/api", globalLimiter);

declare module "http" {
  interface IncomingMessage {
    rawBody: unknown;
  }
}

app.use(
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);
app.use(express.urlencoded({ extended: false }));

// ✅ Log helper com cores para melhor debug
export function log(message: string, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
  console.log(`${formattedTime} [${source}] ${message}`);
}

// ✅ Middleware de logging com destaque para rotas da roleta
app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;

      // ✅ Log especial para spins (apenas se sucesso e tem prizeLabel)
      if (path === ROUTES.wheel.spin && res.statusCode === 200 && capturedJsonResponse?.prizeLabel) {
        const prize = capturedJsonResponse.prizeLabel;
        const angle = capturedJsonResponse.targetAngle;
        const isNada = prize === "NADA";
        logLine += ` :: ${isNada ? "NADA" : prize}`;
      }
      // Em produção: log mínimo (sem body para evitar vazamento de dados)
      // Em dev: log com body resumido (excluindo campos sensíveis)
      else if (process.env.NODE_ENV !== 'production' && capturedJsonResponse) {
        const sanitized = { ...capturedJsonResponse };
        delete sanitized.password;
        delete sanitized.passwordHash;
        const jsonStr = JSON.stringify(sanitized);
        logLine += ` :: ${jsonStr.length > 80 ? jsonStr.substring(0, 80) + "..." : jsonStr}`;
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  // ✅ Registrar rotas (inclui rotas da roleta)
  await registerRoutes(httpServer, app);

  // ✅ Error handler
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    log(`❌ Error: ${message}`, "error");

    res.status(status).json({ message });
    throw err;
  });

  // Setup Vite in development or serve static in production
  if (process.env.NODE_ENV === "production") {
    serveStatic(app);
  } else {
    const { setupVite } = await import("./vite");
    await setupVite(httpServer, app);
  }

  // Start server
  const port = parseInt(process.env.PORT || "5000", 10);

  httpServer.listen(
    {
      port,
      host: "0.0.0.0",
      reusePort: true,
    },
    () => {
      log(`🚀 Servidor rodando na porta ${port}`);
      log(`📊 Roleta com NADA configurada e pronta!`);
      log(`🔍 Acesse: http://localhost:${port}`);
      log(`🧪 Debug: http://localhost:${port}${ROUTES.wheel.testSync}`);
    },
  );
})();
