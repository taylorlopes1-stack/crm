import { Router } from 'express';
import authRoutes from './auth.routes';
import patientRoutes from './patient.routes';
import appointmentRoutes from './appointment.routes';
import auditLogRoutes from './auditLog.routes';
import migrationRoutes from './migration.routes';
import fileRoutes from './file.routes';
import dashboardRoutes from './dashboard.routes';

const routes = Router();

routes.use('/auth', authRoutes);
routes.use('/patients', patientRoutes);
routes.use('/appointments', appointmentRoutes);
routes.use('/audit-logs', auditLogRoutes);
routes.use('/migrations', migrationRoutes);
routes.use('/files', fileRoutes);
routes.use('/dashboard', dashboardRoutes);

export default routes;
