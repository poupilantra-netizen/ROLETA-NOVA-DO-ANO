import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Express, Request, Response, NextFunction } from "express";
import session from "express-session";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { storage } from "./storage";
import { User } from "@shared/schema";
import { ROUTES } from "@shared/routes";
import {
  generateTwoFactorSecret,
  verifyTwoFactorCode,
  generateBackupCodes,
  hashBackupCode,
  verifyBackupCode,
} from "./services/twoFactor";
import { encryptId } from "./utils/crypto";

const PROTECTED_ADMIN_ID = process.env.PROTECTED_ADMIN_ID ? parseInt(process.env.PROTECTED_ADMIN_ID, 10) : null;
const ADMIN_2FA_SECRET = process.env.ADMIN_2FA_SECRET || null;

function isProtectedAdmin(userId: number): boolean {
  return PROTECTED_ADMIN_ID !== null && userId === PROTECTED_ADMIN_ID;
}

function getAdmin2FASecret(userId: number): string | null {
  if (isProtectedAdmin(userId) && ADMIN_2FA_SECRET) {
    return ADMIN_2FA_SECRET;
  }
  return null;
}

function isAdmin2FAEnabled(userId: number): boolean {
  return isProtectedAdmin(userId) && ADMIN_2FA_SECRET !== null;
}

declare module "express-session" {
  interface SessionData {
    userRole?: string;
    pending2FAUserId?: number;
  }
}

const scryptAsync = promisify(scrypt);

type SanitizedUser = Omit<User, 'password' | 'twoFactorSecret' | 'twoFactorBackupCodes' | 'id'> & { id: string };

function sanitizeUser(user: User): SanitizedUser {
  const { password, twoFactorSecret, twoFactorBackupCodes, id, ...safeUser } = user;
  return {
    ...safeUser,
    id: encryptId(id),
  };
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

export async function comparePasswords(supplied: string, stored: string) {
  const [hashed, salt] = stored.split(".");
  const hashedBuf = Buffer.from(hashed, "hex");
  const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
  return timingSafeEqual(hashedBuf, suppliedBuf);
}

export function setupAuth(app: Express) {
  // CRITICAL: Require SESSION_SECRET in production
  const sessionSecret = process.env.SESSION_SECRET;
  if (!sessionSecret || sessionSecret.length < 32) {
    throw new Error(
      "SESSION_SECRET environment variable is required and must be at least 32 characters. " +
      "Generate one with: openssl rand -hex 32"
    );
  }

  const sessionSettings: session.SessionOptions = {
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    store: storage.sessionStore,
    rolling: true,
    name: "__Host-session", // Secure cookie name prefix
    cookie: {
      secure: app.get("env") === "production",
      httpOnly: true,
      sameSite: "strict",
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
      path: "/",
    },
  };

  app.set("trust proxy", 1);
  app.use(session(sessionSettings));
  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(
    new LocalStrategy(async (username, password, done) => {
      try {
        const user = await storage.getUserByUsername(username);
        if (!user || !(await comparePasswords(password, user.password))) {
          return done(null, false);
        } else {
          return done(null, user);
        }
      } catch (err) {
        return done(err);
      }
    }),
  );

  passport.serializeUser((user, done) => done(null, (user as User).id));
  passport.deserializeUser(async (id, done) => {
    try {
      const user = await storage.getUser(id as number);
      done(null, user);
    } catch (err) {
      done(err);
    }
  });

  app.post(ROUTES.auth.register, async (req, res, next) => {
    try {
      const { username, password, referredBy } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ message: "Usuário e senha obrigatórios" });
      }
      
      if (typeof username !== 'string' || typeof password !== 'string') {
        return res.status(400).json({ message: "Dados inválidos" });
      }

      const trimmedUsername = username.trim();
      
      if (trimmedUsername.includes(' ')) {
        return res.status(400).json({ message: "Nome de usuário não pode conter espaços" });
      }
      
      if (trimmedUsername.length < 3) {
        return res.status(400).json({ message: "Nome de usuário deve ter pelo menos 3 caracteres" });
      }
      
      if (trimmedUsername.length > 30) {
        return res.status(400).json({ message: "Nome de usuário deve ter no máximo 30 caracteres" });
      }
      
      if (!/^[a-zA-Z0-9_]+$/.test(trimmedUsername)) {
        return res.status(400).json({ message: "Nome de usuário só pode conter letras, números e _" });
      }
      
      const existingUser = await storage.getUserByUsername(trimmedUsername);
      if (existingUser) {
        return res.status(400).json({ message: "Este nome de usuário já existe" });
      }

      const hashedPassword = await hashPassword(password);
      
      const user = await storage.createUser({
        username: trimmedUsername,
        password: hashedPassword,
        referredBy: typeof referredBy === 'string' ? referredBy.trim() : undefined,
      });

      req.login(user, (err) => {
        if (err) return next(err);
        res.status(201).json(sanitizeUser(user));
      });
    } catch (err) {
      next(err);
    }
  });

  app.post(ROUTES.auth.login, (req, res, next) => {
    passport.authenticate("local", (err: any, user: User | false) => {
      if (err) return next(err);
      if (!user) {
        // Log de tentativa de login falha
        const failedLog = {
          evento: "LOGIN_FALHA",
          username: req.body.username || 'unknown',
          ip: req.ip || req.headers['x-forwarded-for'] || 'unknown',
          userAgent: (req.headers['user-agent'] || 'unknown').substring(0, 100),
          timestamp: new Date().toISOString(),
        };
        console.log("⚠️ Tentativa de login falha:", JSON.stringify(failedLog));
        return res.status(401).json({ message: "Credenciais inválidas" });
      }

      if (user.twoFactorEnabled) {
        req.session.pending2FAUserId = user.id;
        return res.status(200).json({
          requires2FA: true,
          message: "Digite o código do autenticador",
        });
      }

      // SEGURANÇA: Regenerar sessão após login para prevenir session fixation
      const oldSession = req.session;
      req.session.regenerate((regenerateErr) => {
        if (regenerateErr) return next(regenerateErr);
        
        // Restaurar dados essenciais da sessão antiga
        if (oldSession.csrfToken) {
          req.session.csrfToken = oldSession.csrfToken;
        }
        
        // Armazenar versão de sessão para validação futura
        req.session.sessionVersion = user.sessionVersion;
        
        req.login(user, (loginErr) => {
          if (loginErr) return next(loginErr);
          
          // Log de login com IP
          const loginLog = {
            evento: "LOGIN",
            usuario: user.username,
            userId: user.id,
            role: user.role,
            isAdmin: user.isAdmin,
            ip: req.ip || req.headers['x-forwarded-for'] || 'unknown',
            userAgent: (req.headers['user-agent'] || 'unknown').substring(0, 100),
            timestamp: new Date().toISOString(),
          };
          console.log("🔐 Login realizado:", JSON.stringify(loginLog));
          
          res.status(200).json(sanitizeUser(user));
        });
      });
    })(req, res, next);
  });

  app.post(ROUTES.auth.verify2FA, async (req, res) => {
    const { code } = req.body;
    const pending2FAUserId = req.session.pending2FAUserId;

    if (!pending2FAUserId) {
      return res.status(400).json({ message: "Nenhum login pendente de 2FA" });
    }

    if (!code || typeof code !== "string") {
      return res.status(400).json({ message: "Código obrigatório" });
    }

    try {
      let user = await storage.getUser(pending2FAUserId);
      if (!user) {
        delete req.session.pending2FAUserId;
        return res.status(401).json({ message: "Usuário não encontrado" });
      }

      const secret = user.twoFactorSecret;
      const backupCodes = user.twoFactorBackupCodes;

      if (!secret) {
        delete req.session.pending2FAUserId;
        return res.status(401).json({ message: "2FA não configurado" });
      }

      let isValid = verifyTwoFactorCode(secret, code);

      if (!isValid && backupCodes) {
        const backupResult = verifyBackupCode(code, backupCodes);
        if (backupResult.valid) {
          isValid = true;
          const updatedCodes = [...backupCodes];
          updatedCodes.splice(backupResult.usedIndex, 1);
          await storage.updateUser(user.id, { twoFactorBackupCodes: updatedCodes });
        }
      }

      if (!isValid) {
        return res.status(401).json({ message: "Código inválido" });
      }

      // SEGURANÇA: Regenerar sessão após 2FA para prevenir session fixation
      const oldCsrfToken = req.session.csrfToken;
      req.session.regenerate((regenerateErr) => {
        if (regenerateErr) {
          console.error("[2FA] Erro ao regenerar sessão:", regenerateErr);
          return res.status(500).json({ message: "Erro interno" });
        }
        
        // Restaurar CSRF token
        if (oldCsrfToken) {
          req.session.csrfToken = oldCsrfToken;
        }
        
        // Armazenar versão de sessão para validação futura
        req.session.sessionVersion = user.sessionVersion;
        
        req.login(user, (loginErr) => {
          if (loginErr) {
            return res.status(500).json({ message: "Erro ao fazer login" });
          }
          
          // Log de login 2FA com IP
          const loginLog = {
            evento: "LOGIN_2FA",
            usuario: user.username,
            userId: user.id,
            role: user.role,
            isAdmin: user.isAdmin,
            ip: req.ip || req.headers['x-forwarded-for'] || 'unknown',
            userAgent: (req.headers['user-agent'] || 'unknown').substring(0, 100),
            timestamp: new Date().toISOString(),
          };
          console.log("🔐 Login 2FA realizado:", JSON.stringify(loginLog));
          
          res.status(200).json(sanitizeUser(user));
        });
      });
    } catch (error) {
      console.error("[2FA] Erro ao verificar login:", error);
      res.status(500).json({ message: "Erro interno" });
    }
  });

  app.post(ROUTES.auth.setup2FA, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const user = req.user as User;

    if (user.twoFactorEnabled) {
      return res.status(400).json({ message: "2FA já está ativado" });
    }

    try {
      const { secret, otpauthUrl } = generateTwoFactorSecret(user.username);
      
      await storage.updateUser(user.id, {
        twoFactorSecret: secret,
        twoFactorEnabled: false,
      });

      res.json({
        secret,
        otpauthUrl,
        message: "Escaneie o QR code com seu autenticador",
      });
    } catch (error) {
      console.error("[2FA] Erro ao gerar secret:", error);
      res.status(500).json({ message: "Erro ao configurar 2FA" });
    }
  });

  app.post(`${ROUTES.auth.setup2FA}/enable`, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const user = req.user as User;
    const { code } = req.body;

    if (!code || typeof code !== "string") {
      return res.status(400).json({ message: "Código obrigatório" });
    }

    if (!user.twoFactorSecret) {
      return res.status(400).json({ message: "Configure o 2FA primeiro" });
    }

    if (user.twoFactorEnabled) {
      return res.status(400).json({ message: "2FA já está ativado" });
    }

    try {
      const isValid = verifyTwoFactorCode(user.twoFactorSecret, code);
      if (!isValid) {
        return res.status(401).json({ message: "Código inválido" });
      }

      const backupCodes = generateBackupCodes(8);
      const hashedBackupCodes = backupCodes.map(hashBackupCode);

      await storage.updateUser(user.id, {
        twoFactorEnabled: true,
        twoFactorBackupCodes: hashedBackupCodes,
      });

      res.json({
        message: "2FA ativado com sucesso",
        backupCodes,
      });
    } catch (error) {
      console.error("[2FA] Erro ao ativar:", error);
      res.status(500).json({ message: "Erro ao ativar 2FA" });
    }
  });

  app.post(ROUTES.auth.disable2FA, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const user = req.user as User;
    const { code, password } = req.body;

    if (!password || typeof password !== "string") {
      return res.status(400).json({ message: "Senha obrigatória" });
    }

    if (!code || typeof code !== "string") {
      return res.status(400).json({ message: "Código do autenticador obrigatório" });
    }

    if (!user.twoFactorEnabled || !user.twoFactorSecret) {
      return res.status(400).json({ message: "2FA não está ativado" });
    }

    try {
      const passwordValid = await comparePasswords(password, user.password);
      if (!passwordValid) {
        return res.status(401).json({ message: "Senha incorreta" });
      }

      const codeValid = verifyTwoFactorCode(user.twoFactorSecret, code);
      if (!codeValid) {
        return res.status(401).json({ message: "Código do autenticador inválido. Use o código do app, não código de backup." });
      }

      await storage.updateUser(user.id, {
        twoFactorEnabled: false,
        twoFactorSecret: null,
        twoFactorBackupCodes: null,
      });

      res.json({ message: "2FA desativado com sucesso" });
    } catch (error) {
      console.error("[2FA] Erro ao desativar:", error);
      res.status(500).json({ message: "Erro ao desativar 2FA" });
    }
  });

  app.get(`${ROUTES.auth.setup2FA}/status`, (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const user = req.user as User;
    
    res.json({
      enabled: user.twoFactorEnabled,
      hasBackupCodes: !!(user.twoFactorBackupCodes && user.twoFactorBackupCodes.length > 0),
    });
  });

  app.post(ROUTES.auth.logout, (req, res, next) => {
    req.logout((err) => {
      if (err) return next(err);
      res.sendStatus(200);
    });
  });

  app.get(ROUTES.auth.me, (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    res.json(sanitizeUser(req.user as User));
  });
}

export async function regenerateSession(req: Request): Promise<void> {
  return new Promise((resolve, reject) => {
    const user = req.user;
    req.session.regenerate((err) => {
      if (err) return reject(err);
      req.login(user as User, (loginErr) => {
        if (loginErr) return reject(loginErr);
        resolve();
      });
    });
  });
}

export function requireFreshUser(
  req: Request,
  res: Response,
  next: NextFunction
) {
  if (!req.isAuthenticated()) return res.sendStatus(401);
  
  const sessionUser = req.user as User;
  storage.getUser(sessionUser.id).then((freshUser) => {
    if (!freshUser) {
      req.logout(() => {});
      return res.sendStatus(401);
    }
    req.user = freshUser;
    next();
  }).catch(() => {
    res.sendStatus(500);
  });
}
