import { Request, Response, NextFunction } from 'express';
import { Role } from '@prisma/client';
import { AppError } from './errorHandler.middleware';

/**
 * Ensures the authenticated user has one of the required roles.
 * Must be used AFTER authMiddleware.
 */
export const requireRole = (allowedRoles: Role[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new AppError('Usuário não autenticado', 401);
    }

    const userRole = req.user.role as Role;

    if (!allowedRoles.includes(userRole)) {
      throw new AppError('Acesso negado: Nível de permissão insuficiente', 403);
    }

    next();
  };
};
