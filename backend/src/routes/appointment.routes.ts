import { Router } from 'express';
import { appointmentController } from '../controllers/AppointmentController';
import { authMiddleware } from '../middlewares/auth.middleware';
import { ensureBillingActive } from '../middlewares/billing.middleware';

const routes = Router();

// Require authentication for all appointment routes
routes.use(authMiddleware);
routes.use(ensureBillingActive);

routes.post('/', appointmentController.create);
routes.get('/', appointmentController.list);
routes.patch('/:id/no-show', appointmentController.markNoShow);

export default routes;
