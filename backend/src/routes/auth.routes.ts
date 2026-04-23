import { Router } from 'express';
import { authController } from '../controllers/AuthController';
import { authMiddleware } from '../middlewares/auth.middleware';
import { requireRole } from '../middlewares/rbac.middleware';
import { ensureBillingActive } from '../middlewares/billing.middleware';

const router = Router();

// Public Routes
router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/sso', authController.ssoLogin);

router.post('/login/verify-2fa', authController.verify2FA);

// Protected 2FA setup routes
router.get('/2fa/generate', authMiddleware, authController.generate2FA);
router.post('/2fa/enable', authMiddleware, authController.enable2FA);

// Protected Impersonation route
router.post('/impersonate', authMiddleware, requireRole(['ADMIN', 'STRATEGIST']), authController.impersonate);

// Protected Test Route (Testing RBAC and Billing)
router.post('/test-protected', authMiddleware, requireRole(['ADMIN', 'STRATEGIST']), ensureBillingActive, (req, res) => {
  res.json({
    message: 'Acesso concedido! Você é um Admin/Estrategista com faturamento em dia.',
    user: req.user
  });
});

export default router;
