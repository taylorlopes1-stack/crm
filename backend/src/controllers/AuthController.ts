import { Request, Response } from 'express';
import { authService } from '../services/AuthService';

export class AuthController {
  public async register(req: Request, res: Response) {
    const { email, name, password, role } = req.body;
    const result = await authService.register(email, name, password, role);
    res.status(201).json(result);
  }

  public async login(req: Request, res: Response) {
    const { email, password } = req.body;
    const result = await authService.loginWithEmail(email, password);
    res.json(result);
  }

  public async ssoLogin(req: Request, res: Response) {
    // In a real scenario, the token would be verified here (e.g. Google OAuth Verify)
    // For this mock, we assume the frontend already authenticated and passed the claims
    const { email, name, provider, providerId } = req.body;
    
    if (!['google', 'apple'].includes(provider)) {
      return res.status(400).json({ error: 'Provider must be google or apple' });
    }

    const result = await authService.loginWithSSO(email, name, provider, providerId);
    res.json(result);
  }
  public async generate2FA(req: Request, res: Response) {
    const userId = req.user!.userId;
    const result = await authService.generate2FASecret(userId);
    res.json(result);
  }

  public async enable2FA(req: Request, res: Response) {
    const userId = req.user!.userId;
    const { token } = req.body;
    const result = await authService.enable2FA(userId, token);
    res.json(result);
  }

  public async verify2FA(req: Request, res: Response) {
    const { tempToken, token } = req.body;
    const result = await authService.verify2FALogin(tempToken, token);
    res.json(result);
  }

  public async impersonate(req: Request, res: Response) {
    const consultantId = req.user!.userId;
    const { targetUserId } = req.body;
    const result = await authService.impersonateUser(consultantId, targetUserId);
    res.json(result);
  }
}

export const authController = new AuthController();
