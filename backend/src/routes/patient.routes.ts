import { Router } from 'express';
import { patientController } from '../controllers/PatientController';
import { authMiddleware } from '../middlewares/auth.middleware';
import { ensureBillingActive } from '../middlewares/billing.middleware';
import { auditMiddleware } from '../middlewares/audit.middleware';

const routes = Router();

// Webhook SDR Virtual (Unprotected or API Key protected)
// Neste momento, aberto recebendo clinicId no payload para facilitar a integração
routes.post('/webhook', patientController.webhookCreate);

// Require authentication for all patient routes
routes.use(authMiddleware);
routes.use(ensureBillingActive);

routes.post('/', auditMiddleware('CREATE_PATIENT', 'Patient'), patientController.create);
routes.get('/', patientController.list);
routes.get('/:id', patientController.getById);
routes.patch('/:id/status', auditMiddleware('UPDATE_PATIENT_STATUS', 'Patient'), patientController.updateStatus);

export default routes;
