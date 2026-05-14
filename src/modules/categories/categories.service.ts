/**
 * Categories Service
 */

import { prisma } from '../../config/database';
import { AppError } from '../../middleware/error.middleware';

export const categoriesService = {
  async getAll() {
    return prisma.category.findMany({
      orderBy: { sortOrder: 'asc' },
      include: {
        _count: { select: { products: true } },
      },
    });
  },

  async getBySlug(slug: string) {
    const category = await prisma.category.findUnique({
      where: { slug },
      include: {
        products: {
          where: { inStock: true },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });

    if (!category) {
      throw new AppError(404, `Categoria "${slug}" nu a fost găsită.`, 'CATEGORY_NOT_FOUND');
    }

    return category;
  },

  async create(data: {
    id: string;
    name: string;
    slug: string;
    description: string;
    imageUrl: string;
    hasCustomizer?: boolean;
    sortOrder?: number;
  }) {
    return prisma.category.create({ data });
  },

  async update(id: string, data: Partial<{
    name: string;
    description: string;
    imageUrl: string;
    hasCustomizer: boolean;
    sortOrder: number;
  }>) {
    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, 'Categoria nu a fost găsită.', 'CATEGORY_NOT_FOUND');
    }
    return prisma.category.update({ where: { id }, data });
  },

  async delete(id: string) {
    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, 'Categoria nu a fost găsită.', 'CATEGORY_NOT_FOUND');
    }

    const productsCount = await prisma.product.count({ where: { categoryId: id } });
    if (productsCount > 0) {
      throw new AppError(409, 'Nu poți șterge o categorie care conține produse.', 'CATEGORY_HAS_PRODUCTS');
    }

    return prisma.category.delete({ where: { id } });
  },
};
