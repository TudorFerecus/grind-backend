/**
 * Orders Service
 * Gestionează plasarea și urmărirea comenzilor.
 */

import { prisma } from '../../config/database';
import { AppError } from '../../middleware/error.middleware';
import type { CreateOrderDto } from './orders.schemas';

const DELIVERY_FEE = 20.00; // RON — cost fix livrare

export const ordersService = {
  async create(dto: CreateOrderDto, userId?: string) {
    // Verificăm că toate produsele există și sunt în stoc
    const productIds = dto.items.map((item) => item.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
    });

    const productMap = new Map(products.map((p) => [p.id, p]));

    for (const item of dto.items) {
      const product = productMap.get(item.productId);
      if (!product) {
        throw new AppError(404, `Produsul "${item.productId}" nu există.`, 'PRODUCT_NOT_FOUND');
      }
      if (!product.inStock) {
        throw new AppError(409, `Produsul "${product.name}" nu este disponibil în stoc.`, 'OUT_OF_STOCK');
      }
    }

    // Verificăm că customDesignIds sunt valide (dacă există)
    const designIds = dto.items
      .filter((item) => item.customDesignId)
      .map((item) => item.customDesignId as string);

    if (designIds.length > 0) {
      const designs = await prisma.customDesign.findMany({
        where: { id: { in: designIds } },
      });
      if (designs.length !== designIds.length) {
        throw new AppError(404, 'Unul sau mai multe design-uri personalizate nu au fost găsite.', 'DESIGN_NOT_FOUND');
      }
    }

    // Calculăm prețul fiecărui item
    const itemsWithPrice = await Promise.all(
      dto.items.map(async (item) => {
        let unitPrice: number;

        if (item.customDesignId) {
          const design = await prisma.customDesign.findUnique({
            where: { id: item.customDesignId },
          });
          unitPrice = Number(design!.calculatedPrice);
        } else {
          const product = productMap.get(item.productId)!;
          unitPrice = Number(product.price);
        }

        return {
          productId: item.productId,
          customDesignId: item.customDesignId ?? null,
          quantity: item.quantity,
          unitPrice,
          subtotal: unitPrice * item.quantity,
        };
      })
    );

    const totalAmount = itemsWithPrice.reduce((sum, item) => sum + item.subtotal, 0);

    // Validare guest vs. utilizator autentificat
    if (!userId && !dto.guestEmail) {
      throw new AppError(400, 'Emailul este obligatoriu pentru comenzile fără cont.', 'GUEST_EMAIL_REQUIRED');
    }

    const order = await prisma.order.create({
      data: {
        userId: userId ?? null,
        guestEmail: userId ? null : (dto.guestEmail ?? null),
        shippingAddress: dto.shippingAddress,
        notes: dto.notes ?? null,
        totalAmount,
        deliveryFee: DELIVERY_FEE,
        items: {
          create: itemsWithPrice,
        },
      },
      include: {
        items: {
          include: {
            product: { select: { id: true, name: true, imageUrl: true } },
            customDesign: { select: { id: true, engineId: true, calculatedPrice: true } },
          },
        },
      },
    });

    return {
      ...order,
      totalAmount: Number(order.totalAmount),
      deliveryFee: Number(order.deliveryFee),
    };
  },

  async getByUser(userId: string) {
    const orders = await prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        items: {
          include: {
            product: { select: { id: true, name: true, imageUrl: true } },
          },
        },
      },
    });

    return orders.map((o) => ({
      ...o,
      totalAmount: Number(o.totalAmount),
      deliveryFee: Number(o.deliveryFee),
    }));
  },

  async getById(id: string, userId?: string, isAdmin = false) {
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            product: true,
            customDesign: true,
          },
        },
      },
    });

    if (!order) {
      throw new AppError(404, 'Comanda nu a fost găsită.', 'ORDER_NOT_FOUND');
    }

    // Admin poate vedea orice comandă
    // Utilizatorul autentificat poate vedea doar comenzile lui
    // Guest nu poate accesa comenzile după autentificare
    if (!isAdmin && order.userId && order.userId !== userId) {
      throw new AppError(403, 'Acces interzis.', 'FORBIDDEN');
    }

    return {
      ...order,
      totalAmount: Number(order.totalAmount),
      deliveryFee: Number(order.deliveryFee),
    };
  },

  async updateStatus(id: string, status: string) {
    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) {
      throw new AppError(404, 'Comanda nu a fost găsită.', 'ORDER_NOT_FOUND');
    }

    return prisma.order.update({
      where: { id },
      data: { status: status as any },
    });
  },

  async getAdminDashboard() {
    const [totalOrders, pendingOrders, totalRevenue, recentOrders] = await Promise.all([
      prisma.order.count(),
      prisma.order.count({ where: { status: 'PENDING' } }),
      prisma.order.aggregate({
        _sum: { totalAmount: true },
        where: { status: { in: ['CONFIRMED', 'IN_PRODUCTION', 'SHIPPED', 'DELIVERED'] } },
      }),
      prisma.order.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          items: { include: { product: { select: { name: true } } } },
        },
      }),
    ]);

    return {
      totalOrders,
      pendingOrders,
      totalRevenue: Number(totalRevenue._sum.totalAmount ?? 0),
      recentOrders: recentOrders.map((o) => ({
        ...o,
        totalAmount: Number(o.totalAmount),
      })),
    };
  },
};
