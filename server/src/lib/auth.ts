import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from './prisma';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  permissions: string[];
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

const JWT_SECRET = process.env.JWT_SECRET || 'amigao-pet-dev-secret-2026';

export function signToken(userId: string): string {
  return jwt.sign({ sub: userId }, JWT_SECRET, { expiresIn: '7d' });
}

async function resolveUserFromHeader(authHeader?: string): Promise<AuthUser | undefined> {
  if (!authHeader?.startsWith('Bearer ')) return undefined;
  const token = authHeader.slice(7).trim();
  if (!token) return undefined;

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { sub?: string };
    if (!decoded.sub) return undefined;
    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: { id: true, name: true, email: true, phone: true, role: true, permissions: true, isActive: true },
    });
    if (!user || !user.isActive) return undefined;
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      permissions: user.permissions,
    };
  } catch {
    return undefined;
  }
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  req.user = await resolveUserFromHeader(req.headers.authorization);
  next();
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const user = await resolveUserFromHeader(req.headers.authorization);
  if (!user) {
    return res.status(401).json({ error: 'Sessão inválida ou expirada. Faça login novamente.' });
  }
  req.user = user;
  next();
}

export function requirePermission(permission: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Autenticação necessária.' });
    }
    if (req.user.role === 'ADMIN_MASTER' || req.user.permissions.includes(permission)) {
      return next();
    }
    return res.status(403).json({
      error: `Acesso negado. Permissão necessária: ${permission}.`,
    });
  };
}

export function requireAdminMaster(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: 'Autenticação necessária.' });
  }
  if (req.user.role !== 'ADMIN_MASTER') {
    return res.status(403).json({
      error: 'Ação restrita ao Administrador Master para segurança do sistema.',
    });
  }
  next();
}
