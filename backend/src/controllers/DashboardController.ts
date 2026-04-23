import { Request, Response } from 'express';
import { dashboardService } from '../services/DashboardService';

export class DashboardController {
  public async getMetrics(req: Request, res: Response) {
    const userId = req.user!.userId;
    const metrics = await dashboardService.getDashboardMetrics(userId);
    res.json(metrics);
  }
}

export const dashboardController = new DashboardController();
