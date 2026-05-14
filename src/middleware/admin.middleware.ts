/**
 * Admin Middleware
 * Verifică că utilizatorul autentificat are rolul ADMIN.
 * Trebuie folosit DUPĂ requireAuth.
 */

import { Request, Response, NextFunction } from 'express';
import { AppError } from './error.middleware';

export const requireAdmin = (req: Request, _res: Response, next: NextFunction): void => {
  if (!req.user) {
    return next(new AppError(401, 'Neautentificat.', 'UNAUTHORIZED'));
  }

  if (req.user.role !== 'ADMIN') {
    return next(new AppError(403, 'Acces interzis. Necesită rol ADMIN.', 'FORBIDDEN'));
  }

  next();
};
