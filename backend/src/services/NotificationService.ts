import { notificationQueue } from '../jobs/queues';
import { prisma } from '../utils/prisma';

export class NotificationService {
  /**
   * Enqueues a notification job in BullMQ to be processed by workers.
   * Includes LGPD barrier to ensure consent is given for marketing.
   */
  public async sendNotification(patientId: string, message: string): Promise<boolean> {
    try {
      const patient = await prisma.patient.findUnique({ where: { id: patientId } });
      if (!patient) {
        console.error(`[NotificationService] Patient ${patientId} not found`);
        return false;
      }

      if (!patient.consentAccepted) {
        console.warn(`[LGPD] Bloqueado: Tentativa de envio para paciente ${patientId} sem consentimento.`);
        return false;
      }

      await notificationQueue.add('sendNotification', { userId: patientId, message }, {
        attempts: 3,
        backoff: { type: 'exponential', delay: 2000 }
      });
      return true;
    } catch (error) {
      console.error(`[NotificationService] Error queuing notification:`, error);
      return false;
    }
  }

  private async sendPush(userId: string, message: string): Promise<boolean> {
    // Simulate API call to Push Provider (e.g., Firebase)
    return new Promise((resolve) => setTimeout(() => {
      // Simulating a 50% chance of user not reading the push
      resolve(Math.random() > 0.5);
    }, 500));
  }

  private async sendWhatsApp(userId: string, message: string): Promise<boolean> {
    // Simulate API call to WhatsApp Provider (e.g., Z-API)
    return new Promise((resolve) => setTimeout(() => resolve(true), 500));
  }

  private async sendSMS(userId: string, message: string): Promise<boolean> {
    // Simulate API call to SMS Provider (e.g., Twilio)
    return new Promise((resolve) => setTimeout(() => resolve(true), 500));
  }
}

export const notificationService = new NotificationService();
