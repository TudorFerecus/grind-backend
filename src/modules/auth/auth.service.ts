/**
 * Auth Service
 * Business logic pentru autentificare și gestionarea utilizatorilor.
 */

import bcrypt from 'bcryptjs';
import { prisma } from '../../config/database';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../../utils/jwt';
import { AppError } from '../../middleware/error.middleware';
import type { RegisterDto, LoginDto } from './auth.schemas';

const BCRYPT_ROUNDS = 12;

const sanitizeUser = (user: { id: string; email: string; name: string; role: string; createdAt: Date }) => ({
  id: user.id,
  email: user.email,
  name: user.name,
  role: user.role,
  createdAt: user.createdAt,
});

export const authService = {
  async register(dto: RegisterDto) {
    const existing = await prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) {
      throw new AppError(409, 'Un cont cu această adresă de email există deja.', 'EMAIL_IN_USE');
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    const user = await prisma.user.create({
      data: {
        name: dto.name,
        email: dto.email,
        passwordHash,
        role: 'CUSTOMER',
      },
    });

    const accessToken = signAccessToken({ userId: user.id, role: user.role });
    const refreshToken = signRefreshToken({ userId: user.id });

    return { user: sanitizeUser(user), accessToken, refreshToken };
  },

  async login(dto: LoginDto) {
    const user = await prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) {
      // Timing-safe: nu dezvăluim dacă emailul există
      await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
      throw new AppError(401, 'Email sau parolă incorectă.', 'INVALID_CREDENTIALS');
    }

    const isValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isValid) {
      throw new AppError(401, 'Email sau parolă incorectă.', 'INVALID_CREDENTIALS');
    }

    const accessToken = signAccessToken({ userId: user.id, role: user.role });
    const refreshToken = signRefreshToken({ userId: user.id });

    return { user: sanitizeUser(user), accessToken, refreshToken };
  },

  async refresh(token: string) {
    let payload: { userId: string };
    try {
      payload = verifyRefreshToken(token);
    } catch {
      throw new AppError(401, 'Refresh token invalid sau expirat.', 'TOKEN_INVALID');
    }

    const user = await prisma.user.findUnique({ where: { id: payload.userId } });
    if (!user) {
      throw new AppError(401, 'Utilizatorul nu mai există.', 'USER_NOT_FOUND');
    }

    const accessToken = signAccessToken({ userId: user.id, role: user.role });
    return { accessToken };
  },

  async getMe(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new AppError(404, 'Utilizatorul nu a fost găsit.', 'USER_NOT_FOUND');
    }
    return sanitizeUser(user);
  },
};
