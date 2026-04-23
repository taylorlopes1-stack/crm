import { Request, Response } from 'express';
import { migrationService } from '../services/MigrationService';
import { AppError } from '../middlewares/errorHandler.middleware';

export class MigrationController {
  public async importPatients(req: Request, res: Response) {
    const userId = req.user!.userId;
    
    if (!req.file) {
      throw new AppError('Nenhum arquivo CSV enviado', 400);
    }

    const result = await migrationService.processCsvImport(userId, req.file.path);
    res.json(result);
  }
}

export const migrationController = new MigrationController();
