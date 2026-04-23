import { Router } from 'express';
import { patientController } from '../controllers/PatientController';
import { authMiddleware } from '../middlewares/auth.middleware';
import { ensureBillingActive } from '../middlewares/billing.middleware';

const routes = Router();

// Require authentication for all patient routes
routes.use(authMiddleware);
routes.use(ensureBillingActive);

routes.post('/', patientController.create);
routes.get('/', patientController.list);
routes.get('/:id', patientController.getById);
routes.patch('/:id/status', patientController.updateStatus);

export default routes;
