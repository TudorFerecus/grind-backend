/**
 * Orders Router
 */

import { Router, Request, Response, NextFunction } from 'express';
import { ordersService } from './orders.service';
import { createOrderSchema, updateOrderStatusSchema } from './orders.schemas';
import { requireAuth, optionalAuth } from '../../middleware/auth.middleware';
import { requireAdmin } from '../../middleware/admin.middleware';

const router = Router();

// POST /api/orders — Plasare comandă (guest sau autentificat)
router.post('/', optionalAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const dto = createOrderSchema.parse(req.body);
    const order = await ordersService.create(dto, req.user?.userId);
    res.status(201).json(order);
  } catch (err) {
    next(err);
  }
});

// GET /api/orders — Lista comenzilor utilizatorului autentificat
router.get('/', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const orders = await ordersService.getByUser(req.user!.userId);
    res.json(orders);
  } catch (err) {
    next(err);
  }
});

// GET /api/orders/:id — Detalii comandă
router.get('/:id', optionalAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const isAdmin = req.user?.role === 'ADMIN';
    const order = await ordersService.getById(req.params.id as string, req.user?.userId, isAdmin);
    res.json(order);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/orders/:id/status — Actualizare status (Admin only)
router.patch('/:id/status', requireAuth, requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { status } = updateOrderStatusSchema.parse(req.body);
    const order = await ordersService.updateStatus(req.params.id as string, status);
    res.json(order);
  } catch (err) {
    next(err);
  }
});

// GET /api/orders/admin/dashboard — Dashboard Admin
router.get('/admin/dashboard', requireAuth, requireAdmin, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const dashboard = await ordersService.getAdminDashboard();
    res.json(dashboard);
  } catch (err) {
    next(err);
  }
});

export default router;
