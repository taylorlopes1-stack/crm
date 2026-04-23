import Redis from 'ioredis';
import dotenv from 'dotenv';

dotenv.config();

const redisHost = process.env.REDIS_HOST || 'localhost';
const redisPort = parseInt(process.env.REDIS_PORT || '6379', 10);

export const redisClient = new Redis({
  host: redisHost,
  port: redisPort,
  maxRetriesPerRequest: null,
  retryStrategy(times) {
    console.warn(`Redis disconnected. Retrying in ${Math.min(times * 50, 2000)} ms...`);
    return Math.min(times * 50, 2000);
  }
});

redisClient.on('connect', () => {
  console.log(`✅ Connected to Redis (Memurai) at ${redisHost}:${redisPort}`);
});

redisClient.on('error', (err) => {
  console.error('❌ Redis Connection Error:', err.message);
});
