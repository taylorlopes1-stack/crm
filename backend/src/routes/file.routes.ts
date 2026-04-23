import { Router } from 'express';
import { fileController } from '../controllers/FileController';
import { authMiddleware } from '../middlewares/auth.middleware';
import { ensureBillingActive } from '../middlewares/billing.middleware';

const routes = Router();

routes.use(authMiddleware);

// Viewing files is allowed even if PAST_DUE
routes.get('/:fileId/view', fileController.getViewUrl);

// Uploading requires active billing
routes.use(ensureBillingActive);
routes.post('/:patientId/upload-url', fileController.requestUpload);
routes.post('/:patientId/confirm', fileController.confirmUpload);

export default routes;
