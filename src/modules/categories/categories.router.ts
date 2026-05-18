/**
 * Categories Router
 */

import { Router, Request, Response, NextFunction } from 'express';
import { categoriesService } from './categories.service';
import { requireAuth } from '../../middleware/auth.middleware';
import { requirePermission } from '../../middleware/rbac.middleware';
import { Permission } from '../../config/roles';
import { z } from 'zod';

const router = Router();

const createCategorySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  slug: z.string().min(1),
  description: z.string().min(1),
  imageUrl: z.string().url(),
  hasCustomizer: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

const updateCategorySchema = createCategorySchema.omit({ id: true, slug: true }).partial();

// GET /api/categories
router.get('/', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const categories = await categoriesService.getAll();
    res.json(categories);
  } catch (err) {
    next(err);
  }
});

// GET /api/categories/:slug
router.get('/:slug', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const category = await categoriesService.getBySlug(req.params.slug as string);
    res.json(category);
  } catch (err) {
    next(err);
  }
});

// POST /api/categories (Admin/Editor)
router.post('/', requireAuth, requirePermission(Permission.CREATE_CATEGORY), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = createCategorySchema.parse(req.body);
    const category = await categoriesService.create(data);
    res.status(201).json(category);
  } catch (err) {
    next(err);
  }
});

// PUT /api/categories/:id (Admin/Editor)
router.put('/:id', requireAuth, requirePermission(Permission.UPDATE_CATEGORY), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = updateCategorySchema.parse(req.body);
    const category = await categoriesService.update(req.params.id as string, data);
    res.json(category);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/categories/:id (Admin only)
router.delete('/:id', requireAuth, requirePermission(Permission.DELETE_CATEGORY), async (req: Request, res: Response, next: NextFunction) => {
  try {
    await categoriesService.delete(req.params.id as string);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
