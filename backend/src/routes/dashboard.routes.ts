import { Router } from 'express';
import { dashboardController } from '../controllers/DashboardController';
import { authMiddleware } from '../middlewares/auth.middleware';
import { ensureBillingActive } from '../middlewares/billing.middleware';

const routes = Router();

routes.use(authMiddleware);
routes.use(ensureBillingActive);

routes.get('/metrics', dashboardController.getMetrics);

export default routes;
