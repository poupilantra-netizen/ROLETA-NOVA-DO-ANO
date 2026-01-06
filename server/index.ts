import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { serveStatic } from "./static";
import { createServer } from "http";

const app = express();
const httpServer = createServer(app);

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
      if (path === "/api/wheel/spin" && res.statusCode === 200 && capturedJsonResponse?.prizeLabel) {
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
      log(`🧪 Debug: http://localhost:${port}/api/wheel/test-sync`);
    },
  );
})();
