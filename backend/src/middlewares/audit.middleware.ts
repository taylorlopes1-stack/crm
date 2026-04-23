import { Request, Response, NextFunction } from 'express';
import { auditLogService } from '../services/AuditLogService';

export const auditMiddleware = (actionName: string, entityType: string) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    // Capture original json to log after execution
    const originalJson = res.json;
    res.json = function (body) {
      res.locals.responseBody = body;
      return originalJson.call(this, body);
    };

    res.on('finish', async () => {
      // Only log successful modifications
      if (res.statusCode >= 200 && res.statusCode < 300) {
        if (req.user && req.method !== 'GET') {
          const entityId = res.locals.responseBody?.id || req.params.id;
          
          await auditLogService.createLog({
            userId: req.user.userId, // The clinic owner
            action: actionName,
            entityId: entityId,
            entityType: entityType,
            details: { method: req.method, path: req.originalUrl, body: req.body },
            performedByConsultant: req.user.isImpersonated === true
          });
        }
      }
    });

    next();
  };
};
