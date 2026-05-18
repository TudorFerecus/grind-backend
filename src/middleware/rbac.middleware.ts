/**
 * Role-Based Access Control (RBAC) Middleware
 * Verifică în timp real permisiunile utilizatorului interogând baza de date.
 */

import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import { Permission, ROLE_PERMISSIONS } from '../config/roles';
import { AppError } from './error.middleware';

export const requirePermission = (requiredPermission: Permission) => {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    if (!req.user) {
      return next(new AppError(401, 'Neautentificat.', 'UNAUTHORIZED'));
    }

    try {
      // Interogare în timp real din baza de date pentru securitate maximă
      const user = await prisma.user.findUnique({
        where: { id: req.user.userId },
        select: { role: true, isVerified: true },
      });

      if (!user) {
        return next(new AppError(401, 'Utilizatorul nu mai există.', 'USER_NOT_FOUND'));
      }

      // Utilizatorul trebuie să fie verificat
      if (!user.isVerified) {
        return next(new AppError(403, 'Contul nu este verificat.', 'EMAIL_NOT_VERIFIED'));
      }

      const permissions = ROLE_PERMISSIONS[user.role] || [];

      if (!permissions.includes(requiredPermission)) {
        return next(new AppError(403, 'Acces interzis. Permisiuni insuficiente.', 'FORBIDDEN'));
      }

      next();
    } catch (err) {
      next(err);
    }
  };
};
