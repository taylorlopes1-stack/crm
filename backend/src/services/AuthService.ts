import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import speakeasy from 'speakeasy';
import qrcode from 'qrcode';
import { prisma } from '../utils/prisma';
import { AppError } from '../middlewares/errorHandler.middleware';
import { Role, User } from '@prisma/client';

export class AuthService {
  private generateToken(user: User): string {
    return jwt.sign(
      {
        userId: user.id,
        role: user.role,
        subscriptionStatus: user.subscriptionStatus,
      },
      process.env.JWT_SECRET as string,
      { expiresIn: '1d' }
    );
  }

  public async register(email: string, name: string, passwordHash: string, role: Role = Role.OPERATIONAL) {
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) throw new AppError('E-mail já está em uso.', 400);

    const hashed = await bcrypt.hash(passwordHash, 10);
    const user = await prisma.user.create({
      data: { email, name, passwordHash: hashed, role }
    });

    return { user, token: this.generateToken(user) };
  }

  public async loginWithEmail(email: string, passwordHash: string) {
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !user.passwordHash) {
      throw new AppError('Credenciais inválidas ou e-mail vinculado a provedor SSO.', 401);
    }

    const isValidPassword = await bcrypt.compare(passwordHash, user.passwordHash);
    if (!isValidPassword) {
      throw new AppError('Credenciais inválidas.', 401);
    }

    if (user.isTwoFactorEnabled) {
      const tempToken = jwt.sign({ userId: user.id, pending2FA: true }, process.env.JWT_SECRET as string, { expiresIn: '5m' });
      return { requires2FA: true, tempToken };
    }

    return { user, token: this.generateToken(user) };
  }

  public async verify2FALogin(tempToken: string, token: string) {
    try {
      const decoded = jwt.verify(tempToken, process.env.JWT_SECRET as string) as { userId: string, pending2FA: boolean };
      if (!decoded.pending2FA) throw new AppError('Token inválido para esta operação', 400);

      const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
      if (!user || !user.isTwoFactorEnabled || !user.twoFactorSecret) {
        throw new AppError('2FA não está ativo para este usuário', 400);
      }

      const isValid = speakeasy.totp.verify({
        secret: user.twoFactorSecret,
        encoding: 'base32',
        token,
      });
      if (!isValid) throw new AppError('Código 2FA inválido', 401);

      return { user, token: this.generateToken(user) };
    } catch (err) {
      throw new AppError('Sessão expirada ou inválida. Faça login novamente.', 401);
    }
  }

  public async generate2FASecret(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new AppError('Usuário não encontrado', 404);

    const secret = speakeasy.generateSecret({ length: 20, name: `Farol CRM (${user.email})` });

    await prisma.user.update({
      where: { id: userId },
      data: { twoFactorSecret: secret.base32, isTwoFactorEnabled: false }
    });

    const qrCodeUrl = await qrcode.toDataURL(secret.otpauth_url as string);
    return { secret: secret.base32, qrCodeUrl };
  }

  public async enable2FA(userId: string, token: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.twoFactorSecret) throw new AppError('2FA não configurado', 400);

    const isValid = speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: 'base32',
      token,
    });
    if (!isValid) throw new AppError('Token inválido', 400);

    await prisma.user.update({
      where: { id: userId },
      data: { isTwoFactorEnabled: true }
    });

    return { message: '2FA ativado com sucesso' };
  }

  public async loginWithSSO(email: string, name: string, provider: 'google' | 'apple', providerId: string) {
    let user = await prisma.user.findUnique({ where: { email } });

    if (user) {
      // Account Linking
      if (provider === 'google' && !user.googleId) {
        user = await prisma.user.update({ where: { id: user.id }, data: { googleId: providerId } });
      } else if (provider === 'apple' && !user.appleId) {
        user = await prisma.user.update({ where: { id: user.id }, data: { appleId: providerId } });
      }
    } else {
      // Create new user from SSO
      user = await prisma.user.create({
        data: {
          email,
          name,
          googleId: provider === 'google' ? providerId : null,
          appleId: provider === 'apple' ? providerId : null,
        }
      });
    }

    return { user, token: this.generateToken(user) };
  }

  public async impersonateUser(consultantId: string, targetUserId: string) {
    const consultant = await prisma.user.findUnique({ where: { id: consultantId } });
    if (!consultant || (consultant.role !== Role.ADMIN && consultant.role !== Role.STRATEGIST)) {
      throw new AppError('Acesso negado.', 403);
    }

    const targetUser = await prisma.user.findUnique({ where: { id: targetUserId } });
    if (!targetUser) throw new AppError('Usuário alvo não encontrado.', 404);

    const token = jwt.sign(
      {
        userId: targetUser.id,
        role: targetUser.role,
        subscriptionStatus: targetUser.subscriptionStatus,
        isImpersonated: true,
        consultantId: consultant.id
      },
      process.env.JWT_SECRET as string,
      { expiresIn: '1h' }
    );

    return { user: targetUser, token, message: `Logado como ${targetUser.name}` };
  }
}

export const authService = new AuthService();
