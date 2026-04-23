import { prisma } from '../utils/prisma';
import { AppError } from '../middlewares/errorHandler.middleware';
import { redisClient } from '../utils/cache';
import { notificationQueue } from '../jobs/queues';

export class AppointmentService {
  public async createAppointment(userId: string, data: { patientId: string; scheduledAt: string | Date }) {
    // Verify if patient belongs to user
    const patient = await prisma.patient.findFirst({
      where: { id: data.patientId, userId }
    });

    if (!patient) throw new AppError('Paciente não encontrado ou não pertence a este usuário.', 403);

    const appointment = await prisma.appointment.create({
      data: {
        patientId: data.patientId,
        scheduledAt: new Date(data.scheduledAt),
      }
    });

    await this.invalidateCache(userId, data.patientId);

    return appointment;
  }

  public async getAppointments(userId: string, skip: number, take: number, startDate?: string, endDate?: string) {
    const cacheKey = `appointments:${userId}:skip:${skip}:take:${take}:start:${startDate || 'none'}:end:${endDate || 'none'}`;
    
    const cachedData = await redisClient.get(cacheKey);
    if (cachedData) return JSON.parse(cachedData);

    const where: any = {
      patient: { userId }
    };

    if (startDate || endDate) {
      where.scheduledAt = {};
      if (startDate) where.scheduledAt.gte = new Date(startDate);
      if (endDate) where.scheduledAt.lte = new Date(endDate);
    }

    const [appointments, total] = await Promise.all([
      prisma.appointment.findMany({
        where,
        skip,
        take,
        include: { patient: { select: { id: true, name: true, phone: true } } },
        orderBy: { scheduledAt: 'asc' }
      }),
      prisma.appointment.count({ where })
    ]);

    const result = { appointments, total, skip, take };
    await redisClient.setex(cacheKey, 1800, JSON.stringify(result)); // 30 minutes cache

    return result;
  }

  public async markAsNoShow(userId: string, appointmentId: string, lucroCessante?: number) {
    const appointment = await prisma.appointment.findFirst({
      where: { id: appointmentId, patient: { userId } },
      include: { patient: true }
    });

    if (!appointment) throw new AppError('Agendamento não encontrado.', 404);

    const updatedAppointment = await prisma.appointment.update({
      where: { id: appointmentId },
      data: { 
        isNoShow: true,
        lucroCessante: lucroCessante 
      }
    });

    // Also update patient status
    await prisma.patient.update({
      where: { id: appointment.patientId },
      data: { status: 'NO_SHOW', lastStatusUpdate: new Date() }
    });

    // Automação de Resgate
    await notificationQueue.add('sendNotification', {
      userId: appointment.patientId, // Patient ID used for the notification worker logic (which targets patients)
      message: `Olá ${appointment.patient.name}, notamos que você não pôde comparecer à sua consulta. Vamos reagendar?`
    }, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 2000 }
    });

    await this.invalidateCache(userId, appointment.patientId);

    return updatedAppointment;
  }

  private async invalidateCache(userId: string, patientId: string) {
    const keys = await redisClient.keys(`appointments:${userId}:*`);
    if (keys.length > 0) {
      await redisClient.del(...keys);
    }
    
    // Also invalidate patient cache as appointment history/status might change
    const patientKeys = await redisClient.keys(`patients:${userId}:*`);
    if (patientKeys.length > 0) {
      await redisClient.del(...patientKeys);
    }

    // Invalidate dashboard metrics due to lucroCessante and NoShow counts changing
    await redisClient.del(`dashboard:${userId}`);
  }
}

export const appointmentService = new AppointmentService();
