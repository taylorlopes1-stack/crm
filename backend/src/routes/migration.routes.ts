import { Router } from 'express';
import multer from 'multer';
import { migrationController } from '../controllers/MigrationController';
import { authMiddleware } from '../middlewares/auth.middleware';
import { ensureBillingActive } from '../middlewares/billing.middleware';
import os from 'os';

const upload = multer({ dest: os.tmpdir() }); // Salva temporariamente
const routes = Router();

routes.use(authMiddleware);
routes.use(ensureBillingActive);

routes.post('/import-patients', upload.single('file'), migrationController.importPatients);

export default routes;
