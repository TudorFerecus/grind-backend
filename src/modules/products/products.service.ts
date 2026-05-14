/**
 * Products Service
 */

import { prisma } from '../../config/database';
import { AppError } from '../../middleware/error.middleware';
import { Prisma } from '@prisma/client';

export interface ProductFilters {
  categoryId?: string;
  inStock?: boolean;
  isCustomizable?: boolean;
}

export const productsService = {
  async getAll(filters: ProductFilters = {}) {
    const where: Prisma.ProductWhereInput = {};
    if (filters.categoryId) where.categoryId = filters.categoryId;
    if (filters.inStock !== undefined) where.inStock = filters.inStock;
    if (filters.isCustomizable !== undefined) where.isCustomizable = filters.isCustomizable;

    return prisma.product.findMany({
      where,
      include: { category: { select: { id: true, name: true, slug: true } } },
      orderBy: [{ categoryId: 'asc' }, { sortOrder: 'asc' }],
    });
  },

  async getBySlug(slug: string) {
    const product = await prisma.product.findUnique({
      where: { slug },
      include: { category: true },
    });

    if (!product) {
      throw new AppError(404, `Produsul "${slug}" nu a fost găsit.`, 'PRODUCT_NOT_FOUND');
    }

    return product;
  },

  async create(data: {
    id: string;
    name: string;
    slug: string;
    categoryId: string;
    price: number;
    description: string;
    specs: Record<string, unknown>;
    inStock?: boolean;
    isCustomizable?: boolean;
    imageUrl: string;
    sortOrder?: number;
  }) {
    return prisma.product.create({ data: { ...data, specs: data.specs as Prisma.InputJsonValue } });
  },

  async update(id: string, data: Partial<{
    name: string;
    price: number;
    description: string;
    specs: Record<string, unknown>;
    inStock: boolean;
    isCustomizable: boolean;
    imageUrl: string;
    sortOrder: number;
  }>) {
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, 'Produsul nu a fost găsit.', 'PRODUCT_NOT_FOUND');
    }
    const { specs, ...rest } = data;
    return prisma.product.update({
      where: { id },
      data: {
        ...rest,
        ...(specs !== undefined && { specs: specs as Prisma.InputJsonValue }),
      },
    });
  },

  async delete(id: string) {
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, 'Produsul nu a fost găsit.', 'PRODUCT_NOT_FOUND');
    }

    const ordersCount = await prisma.orderItem.count({ where: { productId: id } });
    if (ordersCount > 0) {
      // Soft delete — doar marchăm ca out of stock
      return prisma.product.update({ where: { id }, data: { inStock: false } });
    }

    return prisma.product.delete({ where: { id } });
  },
};
