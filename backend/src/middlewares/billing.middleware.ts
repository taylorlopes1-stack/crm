import { Request, Response, NextFunction } from 'express';
import { SubscriptionStatus } from '@prisma/client';
import { AppError } from './errorHandler.middleware';

/**
 * Ensures the authenticated user/clinic does not have a PAST_DUE subscription
 * when trying to perform write operations (POST, PUT, PATCH, DELETE).
 * Must be used AFTER authMiddleware.
 */
export const ensureBillingActive = (req: Request, res: Response, next: NextFunction) => {
  if (!req.user) {
    throw new AppError('Usuário não autenticado', 401);
  }

  const { subscriptionStatus } = req.user;

  // Allow GET requests (read-only) regardless of billing status
  if (req.method === 'GET') {
    return next();
  }

  // Block write operations if subscription is past due
  if (subscriptionStatus === SubscriptionStatus.PAST_DUE) {
    throw new AppError(
      'Acesso bloqueado: Sua assinatura consta como pendente. Regularize para habilitar a edição de dados.',
      402 // Payment Required
    );
  }

  next();
};
