import { Request, Response } from 'express';
import { auditLogService } from '../services/AuditLogService';

export class AuditLogController {
  public async list(req: Request, res: Response) {
    const userId = req.user!.userId;
    const { skip, take } = res.locals.pagination;

    const data = await auditLogService.getLogs(userId, skip, take);
    res.json(data);
  }
}

export const auditLogController = new AuditLogController();
