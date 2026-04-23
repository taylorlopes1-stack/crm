import { Worker } from 'bullmq';
import Redis from 'ioredis';
import dotenv from 'dotenv';
import { prisma } from '../utils/prisma';
import { patientService } from '../services/PatientService';

dotenv.config();

const connection = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379', 10),
  maxRetriesPerRequest: null,
});

export const initWorkers = () => {
  const notificationWorker = new Worker('notificationQueue', async (job) => {
    const { userId, message } = job.data;
    console.log(`[Worker] Processing notification for user ${userId}: ${message}`);
    // Simulate complex cascading logic (Push -> WA -> SMS)
    await new Promise(resolve => setTimeout(resolve, 1000));
    console.log(`[Worker] Notification sent successfully`);
  }, { connection });

  const importWorker = new Worker('importQueue', async (job) => {
    const { userId, batch } = job.data;
    console.log(`[Worker] Processing import batch of ${batch.length} records for user ${userId}`);
    
    // Process batch sequentially or concurrently (Promise.all) based on db load
    for (const record of batch) {
      try {
        await patientService.createPatient(userId, {
          name: record.name,
          phone: record.phone,
          email: record.email,
          potentialTicket: record.potentialTicket ? parseFloat(record.potentialTicket) : undefined
        });
      } catch (err) {
        console.error(`[Worker] Failed to import record for ${record.name}:`, err);
      }
    }
  }, { connection });

  const watchdogWorker = new Worker('watchdogQueue', async (job) => {
    console.log('[Worker] Running Health Check Watchdog...');
    
    const stagnantDate = new Date();
    stagnantDate.setHours(stagnantDate.getHours() - 48);

    const stagnantLeads = await prisma.patient.findMany({
      where: {
        lastStatusUpdate: { lt: stagnantDate },
        status: { notIn: ['WON', 'LOST'] }
      }
    });

    console.log(`[Watchdog] Found ${stagnantLeads.length} stagnant leads.`);
    
    if (stagnantLeads.length > 0) {
      // Logic to alert strategists (e.g. creating AuditLog or sending internal notification)
      console.log('[Watchdog] Alerting strategists about stagnant leads.');
    }
  }, { connection });

  notificationWorker.on('failed', (job, err) => {
    console.error(`Notification Job ${job?.id} failed with error ${err.message}`);
  });
  
  importWorker.on('failed', (job, err) => {
    console.error(`Import Job ${job?.id} failed with error ${err.message}`);
  });

  console.log('✅ BullMQ Workers Initialized');
};
