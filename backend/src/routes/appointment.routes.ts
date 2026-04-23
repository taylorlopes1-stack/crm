import { Router } from 'express';
import { appointmentController } from '../controllers/AppointmentController';
import { authMiddleware } from '../middlewares/auth.middleware';
import { ensureBillingActive } from '../middlewares/billing.middleware';
import { auditMiddleware } from '../middlewares/audit.middleware';

const routes = Router();

// Require authentication for all appointment routes
routes.use(authMiddleware);
routes.use(ensureBillingActive);

routes.post('/', auditMiddleware('CREATE_APPOINTMENT', 'Appointment'), appointmentController.create);
routes.get('/', appointmentController.list);
routes.patch('/:id/no-show', auditMiddleware('MARK_NO_SHOW', 'Appointment'), appointmentController.markNoShow);

export default routes;
