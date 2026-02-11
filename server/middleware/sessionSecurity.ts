import { Request, Response, NextFunction } from "express";
import { db } from "../db";
import { users } from "@shared/schema";
import { eq, sql } from "drizzle-orm";

declare module "express-session" {
  interface SessionData {
    sessionVersion?: number;
    ipAddress?: string;
    userAgent?: string;
    createdAt?: number;
  }
}

function getClientIP(req: Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string") {
    return forwarded.split(",")[0].trim();
  }
  return req.ip || req.socket.remoteAddress || "unknown";
}

function getUserAgent(req: Request): string {
  return (req.headers["user-agent"] || "unknown").substring(0, 200);
}

export function bindSessionMetadata(req: Request, res: Response, next: NextFunction) {
  if (req.session && req.user && !req.session.ipAddress) {
    req.session.ipAddress = getClientIP(req);
    req.session.userAgent = getUserAgent(req);
    req.session.createdAt = Date.now();
  }
  next();
}

export async function validateSessionSecurity(req: Request, res: Response, next: NextFunction) {
  if (!req.user || !req.session) {
    return next();
  }

  const user = req.user as any;
  const sessionVersion = req.session.sessionVersion;

  try {
    const [dbUser] = await db
      .select({ sessionVersion: users.sessionVersion })
      .from(users)
      .where(eq(users.id, user.id))
      .limit(1);

    if (!dbUser) {
      console.log("🚨 SESSÃO INVÁLIDA: Usuário não encontrado", {
        userId: user.id,
        ip: getClientIP(req),
      });
      req.logout(() => {});
      return res.status(401).json({ message: "Sessão inválida. Faça login novamente." });
    }

    // CRÍTICO: Se sessão não tem sessionVersion, inicializar com valor do banco
    // Isso permite sessões antigas continuar até próxima troca de senha
    if (sessionVersion === undefined) {
      req.session.sessionVersion = dbUser.sessionVersion;
      console.log("📝 SessionVersion inicializado para sessão existente:", {
        userId: user.id,
        version: dbUser.sessionVersion,
      });
    } else if (sessionVersion !== dbUser.sessionVersion) {
      // Versão diferente = sessão inválida (senha foi alterada)
      console.log("🚨 SESSÃO EXPIRADA: Versão de sessão inválida", {
        userId: user.id,
        sessionVersion,
        expectedVersion: dbUser.sessionVersion,
        ip: getClientIP(req),
        userAgent: getUserAgent(req),
      });
      req.logout(() => {});
      return res.status(401).json({ 
        message: "Sua sessão expirou por motivos de segurança. Faça login novamente.",
        code: "SESSION_VERSION_MISMATCH" 
      });
    }

    const currentIP = getClientIP(req);
    const sessionIP = req.session.ipAddress;
    if (sessionIP && sessionIP !== currentIP) {
      req.session.ipAddress = currentIP;

      const isAdminRoute = req.path.includes("/a/") || req.path.includes("/admin");
      if (isAdminRoute) {
        console.log("⚠️ ALERTA: IP admin diferente na sessão", {
          userId: user.id,
          username: user.username,
          sessionIP,
          currentIP,
          timestamp: new Date().toISOString(),
        });
      }
    }

    next();
  } catch (error) {
    console.error("Erro na validação de sessão:", error);
    next();
  }
}

export async function incrementSessionVersion(userId: number): Promise<void> {
  await db
    .update(users)
    .set({ 
      sessionVersion: sql`${users.sessionVersion} + 1`,
      passwordChangedAt: new Date(),
    })
    .where(eq(users.id, userId));
  
  console.log("🔐 Versão de sessão incrementada para usuário:", userId);
}

export function storeSessionVersion(req: Request, version: number) {
  if (req.session) {
    req.session.sessionVersion = version;
  }
}
