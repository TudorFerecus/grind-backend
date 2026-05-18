/**
 * Auth Service
 * Business logic pentru autentificare și gestionarea utilizatorilor.
 */

import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { OAuth2Client } from 'google-auth-library';
import { prisma } from '../../config/database';
import { env } from '../../config/env';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../../utils/jwt';
import { AppError } from '../../middleware/error.middleware';
import { mailService } from './mail.service';
import type { RegisterDto, LoginDto } from './auth.schemas';

const BCRYPT_ROUNDS = 12;

const sanitizeUser = (user: { id: string; email: string; name: string; role: string; avatarUrl?: string | null; isVerified: boolean; createdAt: Date }) => ({
  id: user.id,
  email: user.email,
  name: user.name,
  role: user.role,
  avatarUrl: user.avatarUrl || null,
  isVerified: user.isVerified,
  createdAt: user.createdAt,
});

export const authService = {
  async register(dto: RegisterDto) {
    const existing = await prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) {
      throw new AppError(409, 'Un cont cu această adresă de email există deja.', 'EMAIL_IN_USE');
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    const verificationToken = crypto.randomBytes(32).toString('hex');

    const user = await prisma.user.create({
      data: {
        name: dto.name,
        email: dto.email,
        passwordHash,
        role: 'CUSTOMER',
        isVerified: false,
        verificationToken,
      },
    });

    // Send email using Resend Service
    await mailService.sendVerificationEmail(user.email, user.name, verificationToken);

    return { user: sanitizeUser(user), verified: false };
  },

  async login(dto: LoginDto) {
    const user = await prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) {
      // Timing-safe: nu dezvăluim dacă emailul există
      await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
      throw new AppError(401, 'Email sau parolă incorectă.', 'INVALID_CREDENTIALS');
    }

    if (!user.passwordHash) {
      throw new AppError(400, 'Acest cont folosește autentificarea cu Google. Conectează-te cu Google.', 'USE_GOOGLE_LOGIN');
    }

    const isValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isValid) {
      throw new AppError(401, 'Email sau parolă incorectă.', 'INVALID_CREDENTIALS');
    }

    // Check email verification
    if (!user.isVerified) {
      throw new AppError(403, 'Te rugăm să îți activezi contul. Ți-am trimis un link de confirmare pe email.', 'EMAIL_NOT_VERIFIED');
    }

    const accessToken = signAccessToken({ userId: user.id, role: user.role });
    const refreshToken = signRefreshToken({ userId: user.id });

    return { user: sanitizeUser(user), accessToken, refreshToken };
  },

  async verifyEmail(token: string) {
    if (!token) {
      throw new AppError(400, 'Token-ul de verificare lipsește.', 'TOKEN_MISSING');
    }

    const user = await prisma.user.findUnique({ where: { verificationToken: token } });
    if (!user) {
      throw new AppError(400, 'Link-ul de verificare este invalid sau a expirat.', 'TOKEN_INVALID');
    }

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        isVerified: true,
        verificationToken: null,
      },
    });

    const accessToken = signAccessToken({ userId: updatedUser.id, role: updatedUser.role });
    const refreshToken = signRefreshToken({ userId: updatedUser.id });

    return { user: sanitizeUser(updatedUser), accessToken, refreshToken };
  },

  async resendVerification(email: string) {
    if (!email) {
      throw new AppError(400, 'Adresa de email este obligatorie.', 'EMAIL_MISSING');
    }

    const user = await prisma.user.findUnique({ where: { email } });
    
    // Privacy and timing safe: nu confirmăm dacă emailul există sau nu
    if (!user) {
      return { success: true };
    }

    if (user.isVerified) {
      throw new AppError(400, 'Acest cont este deja verificat. Te poți conecta.', 'ALREADY_VERIFIED');
    }

    const verificationToken = crypto.randomBytes(32).toString('hex');
    await prisma.user.update({
      where: { id: user.id },
      data: { verificationToken },
    });

    await mailService.sendVerificationEmail(user.email, user.name, verificationToken);

    return { success: true };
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

  async googleLogin(token: string) {
    if (!env.GOOGLE_CLIENT_ID) {
      throw new AppError(500, 'Autentificarea cu Google nu este configurată pe server.', 'GOOGLE_OAUTH_NOT_CONFIGURED');
    }

    const client = new OAuth2Client(env.GOOGLE_CLIENT_ID);
    
    let payload;
    try {
      const ticket = await client.verifyIdToken({
        idToken: token,
        audience: env.GOOGLE_CLIENT_ID,
      });
      payload = ticket.getPayload();
    } catch (err) {
      throw new AppError(401, 'Token Google invalid sau expirat.', 'GOOGLE_TOKEN_INVALID');
    }

    if (!payload || !payload.email || !payload.sub) {
      throw new AppError(400, 'Date incomplete de la Google.', 'GOOGLE_DATA_INCOMPLETE');
    }

    const { sub: googleId, email, name, picture: avatarUrl } = payload;

    // Căutăm după googleId
    let user = await prisma.user.findUnique({ where: { googleId } });

    if (!user) {
      // Căutăm după email (utilizator existent cu cont local sau altă metodă)
      const existingByEmail = await prisma.user.findUnique({ where: { email } });

      if (existingByEmail) {
        // Asociem contul de Google cu cel existent
        user = await prisma.user.update({
          where: { email },
          data: {
            googleId,
            avatarUrl: existingByEmail.avatarUrl || avatarUrl,
            isVerified: true, // Google accounts are verified!
          },
        });
      } else {
        // Înregistrăm utilizator nou
        user = await prisma.user.create({
          data: {
            name: name || 'Google User',
            email,
            googleId,
            avatarUrl,
            role: 'CUSTOMER',
            isVerified: true, // Auto-verify Google OAuth accounts
          },
        });
      }
    } else {
      // Actualizăm avatarul dacă s-a schimbat
      if (avatarUrl && user.avatarUrl !== avatarUrl) {
        user = await prisma.user.update({
          where: { id: user.id },
          data: { avatarUrl },
        });
      }
    }

    const accessToken = signAccessToken({ userId: user.id, role: user.role });
    const refreshToken = signRefreshToken({ userId: user.id });

    return { user: sanitizeUser(user), accessToken, refreshToken };
  },

  async getAllUsers() {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return users.map(sanitizeUser);
  },

  async updateUserRole(targetUserId: string, newRole: 'CUSTOMER' | 'EDITOR' | 'ADMIN', requestingUserId: string) {
    if (targetUserId === requestingUserId) {
      throw new AppError(400, 'Nu îți poți schimba propriul rol.', 'SELF_ROLE_CHANGE_FORBIDDEN');
    }

    const targetUser = await prisma.user.findUnique({ where: { id: targetUserId } });
    if (!targetUser) {
      throw new AppError(404, 'Utilizatorul nu există.', 'USER_NOT_FOUND');
    }

    const updated = await prisma.user.update({
      where: { id: targetUserId },
      data: { role: newRole },
    });

    return sanitizeUser(updated);
  },
};
