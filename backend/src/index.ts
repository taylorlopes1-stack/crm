import 'express-async-errors';
import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { errorHandlerMiddleware } from './middlewares/errorHandler.middleware';
import { paginationMiddleware } from './middlewares/pagination.middleware';
import { notificationService } from './services/NotificationService';
import routes from './routes';
import './utils/cache'; // Initializes Redis connection
import { initWorkers } from './jobs/workers';
import { setupCronJobs } from './jobs/queues';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Apply global pagination to all GET requests
app.use((req, res, next) => {
  if (req.method === 'GET') {
    paginationMiddleware(req, res, next);
  } else {
    next();
  }
});

// Routes
app.use('/api', routes);

app.get('/health', (req: Request, res: Response) => {
  res.json({
    status: 'ok',
    message: 'Farol Digital Backend Otimizado is running',
    pagination_applied: res.locals.pagination
  });
});

app.post('/test-notification', async (req: Request, res: Response) => {
  const { userId, message } = req.body;
  if (!userId || !message) {
    return res.status(400).json({ error: 'Missing userId or message' });
  }

  const success = await notificationService.sendNotification(userId, message);
  res.json({ success, message: 'Notification workflow triggered' });
});

// Global error handler MUST be the last middleware
app.use(errorHandlerMiddleware);

app.listen(PORT, async () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  initWorkers();
  await setupCronJobs();
});
