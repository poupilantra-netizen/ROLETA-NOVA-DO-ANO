import { Request, Response, NextFunction } from "express";
import { z, ZodSchema } from "zod";

export function validateBody<T extends ZodSchema>(schema: T) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    
    if (!result.success) {
      return res.status(400).json({
        message: "Dados inválidos",
        errors: result.error.flatten().fieldErrors,
      });
    }

    req.body = result.data;
    next();
  };
}

export function validateParams<T extends ZodSchema>(schema: T) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.params);
    
    if (!result.success) {
      return res.status(400).json({
        message: "Parâmetros inválidos",
        errors: result.error.flatten().fieldErrors,
      });
    }

    req.params = result.data;
    next();
  };
}

export function validateQuery<T extends ZodSchema>(schema: T) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.query);
    
    if (!result.success) {
      return res.status(400).json({
        message: "Query inválida",
        errors: result.error.flatten().fieldErrors,
      });
    }

    req.query = result.data;
    next();
  };
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.isAuthenticated()) {
    return res.sendStatus(401);
  }
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.isAuthenticated()) {
    return res.sendStatus(401);
  }
  
  const user = req.user as any;
  if (!user.isAdmin && user.role !== "admin") {
    return res.sendStatus(403);
  }
  next();
}

export function requireAffiliate(req: Request, res: Response, next: NextFunction) {
  if (!req.isAuthenticated()) {
    return res.sendStatus(401);
  }
  
  const user = req.user as any;
  if (user.role !== "affiliate" && user.role !== "manager" && user.role !== "admin") {
    return res.sendStatus(403);
  }
  next();
}

const idParamSchema = z.object({
  id: z.string().regex(/^\d+$/, "ID deve ser um número").transform(Number),
});

export const validateIdParam = validateParams(idParamSchema);

export function sanitizeInput(input: string): string {
  if (typeof input !== "string") return input;
  return input
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, 1000);
}

export function rateLimitKey(req: Request): string {
  const ip = req.ip || req.socket.remoteAddress || "unknown";
  const userId = (req.user as any)?.id || "anonymous";
  return `${ip}:${userId}`;
}
