import { prisma } from '../utils/prisma';
import { redisClient } from '../utils/cache';

export class AuditLogService {
  public async createLog(data: { userId: string; action: string; entityId?: string; entityType?: string; details?: any; performedByConsultant?: boolean }) {
    const log = await prisma.auditLog.create({
      data: {
        userId: data.userId,
        action: data.action,
        entityId: data.entityId,
        entityType: data.entityType,
        details: data.details,
        performedByConsultant: data.performedByConsultant ?? false
      }
    });

    // Invalidate list caches
    await this.invalidateCache(data.userId);
    return log;
  }

  public async getLogs(userId: string, skip: number, take: number) {
    const cacheKey = `auditlogs:${userId}:skip:${skip}:take:${take}`;
    
    const cachedData = await redisClient.get(cacheKey);
    if (cachedData) return JSON.parse(cachedData);

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where: { userId },
        skip,
        take,
        orderBy: { createdAt: 'desc' }
      }),
      prisma.auditLog.count({ where: { userId } })
    ]);

    const result = { logs, total, skip, take };
    await redisClient.setex(cacheKey, 1800, JSON.stringify(result));

    return result;
  }

  private async invalidateCache(userId: string) {
    const keys = await redisClient.keys(`auditlogs:${userId}:*`);
    if (keys.length > 0) {
      await redisClient.del(...keys);
    }
  }
}

export const auditLogService = new AuditLogService();
