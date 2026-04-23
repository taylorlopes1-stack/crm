import { prisma } from '../utils/prisma';
import { AppError } from '../middlewares/errorHandler.middleware';
import { redisClient } from '../utils/cache';
import { LeadStatus } from '@prisma/client';

export class PatientService {
  public async createPatient(userId: string, data: { name: string; phone?: string; email?: string; potentialTicket?: number; consentAccepted?: boolean }) {
    const patient = await prisma.patient.create({
      data: {
        userId,
        name: data.name,
        phone: data.phone,
        email: data.email,
        potentialTicket: data.potentialTicket,
        consentAccepted: data.consentAccepted ?? false
      }
    });

    // Invalidate cache
    await this.invalidateCache(userId);

    return patient;
  }

  public async getPatients(userId: string, skip: number, take: number, status?: LeadStatus) {
    const cacheKey = `patients:${userId}:skip:${skip}:take:${take}:status:${status || 'ALL'}`;
    
    // Try to get from cache
    const cachedData = await redisClient.get(cacheKey);
    if (cachedData) {
      return JSON.parse(cachedData);
    }

    const where = { userId, ...(status && { status }) };

    const [patients, total] = await Promise.all([
      prisma.patient.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' }
      }),
      prisma.patient.count({ where })
    ]);

    const result = { patients, total, skip, take };

    // Cache the result for 1 hour
    await redisClient.setex(cacheKey, 3600, JSON.stringify(result));

    return result;
  }

  public async getPatientById(userId: string, patientId: string) {
    const patient = await prisma.patient.findFirst({
      where: { id: patientId, userId },
      include: { appointments: true }
    });

    if (!patient) throw new AppError('Paciente não encontrado.', 404);

    return patient;
  }

  public async updatePatientStatus(userId: string, patientId: string, status: LeadStatus) {
    const patient = await prisma.patient.findFirst({ where: { id: patientId, userId } });
    if (!patient) throw new AppError('Paciente não encontrado.', 404);

    const updatedPatient = await prisma.patient.update({
      where: { id: patientId },
      data: { status, lastStatusUpdate: new Date() }
    });

    await this.invalidateCache(userId);

    return updatedPatient;
  }

  private async invalidateCache(userId: string) {
    const keys = await redisClient.keys(`patients:${userId}:*`);
    if (keys.length > 0) {
      await redisClient.del(...keys);
    }
    
    // Invalidate dashboard metrics as funnel/counts may have changed
    await redisClient.del(`dashboard:${userId}`);
  }
}

export const patientService = new PatientService();
