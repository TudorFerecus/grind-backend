/**
 * Auth Router
 */

import { Router, Request, Response, NextFunction } from 'express';
import { authService } from './auth.service';
import { registerSchema, loginSchema, refreshSchema, googleLoginSchema, verifyEmailSchema, resendVerificationSchema, updateUserRoleSchema } from './auth.schemas';
import { requireAuth } from '../../middleware/auth.middleware';
import { requirePermission } from '../../middleware/rbac.middleware';
import { Permission } from '../../config/roles';

const router = Router();

// POST /api/auth/register
router.post('/register', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { body } = registerSchema.parse({ body: req.body });
    const result = await authService.register(body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login
router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { body } = loginSchema.parse({ body: req.body });
    const result = await authService.login(body);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/refresh
router.post('/refresh', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { body } = refreshSchema.parse({ body: req.body });
    const result = await authService.refresh(body.refreshToken);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/google
router.post('/google', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { body } = googleLoginSchema.parse({ body: req.body });
    const result = await authService.googleLogin(body.token);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/verify-email
router.post('/verify-email', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { body } = verifyEmailSchema.parse({ body: req.body });
    const result = await authService.verifyEmail(body.token);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/resend-verification
router.post('/resend-verification', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { body } = resendVerificationSchema.parse({ body: req.body });
    const result = await authService.resendVerification(body.email);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await authService.getMe(req.user!.userId);
    res.json(user);
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/users (Admin only)
router.get('/users', requireAuth, requirePermission(Permission.MANAGE_USERS), async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const users = await authService.getAllUsers();
    res.json(users);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/auth/users/:id/role (Admin only)
router.patch('/users/:id/role', requireAuth, requirePermission(Permission.MANAGE_USERS), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { body } = updateUserRoleSchema.parse({ body: req.body });
    const result = await authService.updateUserRole(req.params.id as string, body.role, req.user!.userId);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
