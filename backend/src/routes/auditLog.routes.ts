import { Router } from 'express';
import { auditLogController } from '../controllers/AuditLogController';
import { authMiddleware } from '../middlewares/auth.middleware';
import { ensureBillingActive } from '../middlewares/billing.middleware';
import { requireRole } from '../middlewares/rbac.middleware';
import { Role } from '@prisma/client';

const routes = Router();

// Only ADMIN and STRATEGIST can view audit logs
routes.use(authMiddleware);
routes.use(ensureBillingActive);
routes.use(requireRole([Role.ADMIN, Role.STRATEGIST]));

routes.get('/', auditLogController.list);

export default routes;
