/**
 * Products Router
 */

import { Router, Request, Response, NextFunction } from 'express';
import { productsService } from './products.service';
import { requireAuth } from '../../middleware/auth.middleware';
import { requirePermission } from '../../middleware/rbac.middleware';
import { Permission } from '../../config/roles';
import { z } from 'zod';

const router = Router();

const createProductSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  slug: z.string().min(1),
  categoryId: z.string().min(1),
  price: z.number().positive(),
  description: z.string().min(1),
  specs: z.record(z.unknown()),
  inStock: z.boolean().optional(),
  isCustomizable: z.boolean().optional(),
  imageUrl: z.string().min(1),
  sortOrder: z.number().int().optional(),
});

const updateProductSchema = createProductSchema.omit({ id: true, slug: true, categoryId: true }).partial();

// GET /api/products
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { categoryId, inStock, isCustomizable } = req.query;
    const products = await productsService.getAll({
      categoryId: categoryId as string | undefined,
      inStock: inStock !== undefined ? inStock === 'true' : undefined,
      isCustomizable: isCustomizable !== undefined ? isCustomizable === 'true' : undefined,
    });
    res.json(products);
  } catch (err) {
    next(err);
  }
});

// GET /api/products/:slug
router.get('/:slug', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const product = await productsService.getBySlug(req.params.slug as string);
    res.json(product);
  } catch (err) {
    next(err);
  }
});

// POST /api/products (Admin/Editor)
router.post('/', requireAuth, requirePermission(Permission.CREATE_PRODUCT), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = createProductSchema.parse(req.body);
    const product = await productsService.create(data);
    res.status(201).json(product);
  } catch (err) {
    next(err);
  }
});

// PUT /api/products/:id (Admin/Editor)
router.put('/:id', requireAuth, requirePermission(Permission.UPDATE_PRODUCT), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = updateProductSchema.parse(req.body);
    const product = await productsService.update(req.params.id as string, data);
    res.json(product);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/products/:id (Admin only)
router.delete('/:id', requireAuth, requirePermission(Permission.DELETE_PRODUCT), async (req: Request, res: Response, next: NextFunction) => {
  try {
    await productsService.delete(req.params.id as string);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
