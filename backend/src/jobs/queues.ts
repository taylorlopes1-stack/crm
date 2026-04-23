import { Queue } from 'bullmq';
import Redis from 'ioredis';
import dotenv from 'dotenv';

dotenv.config();

const connection = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379', 10),
  maxRetriesPerRequest: null,
});

export const notificationQueue = new Queue('notificationQueue', { connection });
export const importQueue = new Queue('importQueue', { connection });
export const watchdogQueue = new Queue('watchdogQueue', { connection });

// Setup repeatable job for Watchdog (Runs every hour)
export const setupCronJobs = async () => {
  await watchdogQueue.add('check-stagnant-leads', {}, {
    repeat: { pattern: '0 * * * *' } // Every hour
  });
  console.log('✅ Cron Jobs Scheduled');
};
