import { prisma } from '../utils/prisma';
import { redisClient } from '../utils/cache';

export class DashboardService {
  public async getDashboardMetrics(userId: string) {
    const cacheKey = `dashboard:${userId}`;
    const cachedData = await redisClient.get(cacheKey);
    if (cachedData) return JSON.parse(cachedData);

    const [funnelCounts, totalLossResult, recentLeads] = await Promise.all([
      prisma.patient.groupBy({
        by: ['status'],
        where: { userId },
        _count: {
          id: true
        }
      }),
      prisma.appointment.aggregate({
        where: { patient: { userId }, isNoShow: true },
        _sum: {
          lucroCessante: true
        }
      }),
      prisma.patient.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 5
      })
    ]);

    const metrics = {
      funnel: funnelCounts.reduce((acc, curr) => {
        acc[curr.status] = curr._count.id;
        return acc;
      }, {} as Record<string, number>),
      totalLucroCessante: totalLossResult._sum.lucroCessante || 0,
      recentLeads
    };

    await redisClient.setex(cacheKey, 1800, JSON.stringify(metrics)); // 30 mins
    return metrics;
  }
}

export const dashboardService = new DashboardService();
