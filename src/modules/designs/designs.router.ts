/**
 * Designs Router
 */

import { Router, Request, Response, NextFunction } from 'express';
import { designsService } from './designs.service';
import { requireAuth, optionalAuth } from '../../middleware/auth.middleware';
import { z } from 'zod';

const router = Router();

const createDesignSchema = z.object({
  engineId: z.enum(['lamp', 'lithophane']),
  config: z.record(z.unknown()),
});

const recalculateSchema = z.object({
  engineId: z.enum(['lamp', 'lithophane']),
  config: z.record(z.unknown()),
});

// POST /api/designs — Salvează design + calculează prețul server-side
router.post('/', optionalAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { engineId, config } = createDesignSchema.parse(req.body);
    const design = await designsService.create({
      engineId,
      config,
      userId: req.user?.userId,
    });
    res.status(201).json(design);
  } catch (err) {
    next(err);
  }
});

// POST /api/designs/calculate — Calculează prețul fără a salva (live preview)
router.post('/calculate', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { engineId, config } = recalculateSchema.parse(req.body);
    const result = await designsService.recalculatePrice(engineId, config);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// GET /api/designs — Lista designurilor utilizatorului autentificat
router.get('/', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const designs = await designsService.getByUser(req.user!.userId);
    res.json(designs);
  } catch (err) {
    next(err);
  }
});

// GET /api/designs/:id — Preia un design specific
router.get('/:id', optionalAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const design = await designsService.getById(req.params.id as string, req.user?.userId);
    res.json(design);
  } catch (err) {
    next(err);
  }
});

export default router;
