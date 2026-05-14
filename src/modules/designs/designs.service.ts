/**
 * Designs Service
 * Gestionează configurațiile custom salvate și calculul prețului server-side.
 */

import { prisma } from '../../config/database';
import { AppError } from '../../middleware/error.middleware';
import { Prisma } from '@prisma/client';
import { calculateLampPrice, LampConfig } from './price-calculators/lamp.calculator';
import { calculateLithophanePrice, LithophaneConfig } from './price-calculators/lithophane.calculator';

export type EngineId = 'lamp' | 'lithophane';

const calculatePrice = (engineId: EngineId, config: Record<string, unknown>) => {
  switch (engineId) {
    case 'lamp':
      return calculateLampPrice(config as unknown as LampConfig);
    case 'lithophane':
      return calculateLithophanePrice(config as unknown as LithophaneConfig);
    default:
      throw new AppError(400, `Engine necunoscut: ${engineId}`, 'UNKNOWN_ENGINE');
  }
};

export const designsService = {
  async create(dto: {
    engineId: EngineId;
    config: Record<string, unknown>;
    userId?: string;
  }) {
    const { price, weight, volume } = calculatePrice(dto.engineId, dto.config);

    // Eliminăm imaginea base64 din config înainte de stocare (poate fi uriașă)
    const sanitizedConfig = { ...dto.config };
    if ('uploadedImage' in sanitizedConfig) {
      delete sanitizedConfig['uploadedImage'];
    }

    const design = await prisma.customDesign.create({
      data: {
        engineId: dto.engineId,
        config: sanitizedConfig as Prisma.InputJsonValue,
        calculatedPrice: price,
        userId: dto.userId ?? null,
      },
    });

    return { ...design, calculatedPrice: Number(design.calculatedPrice), weight, volume };
  },

  async getById(id: string, userId?: string) {
    const design = await prisma.customDesign.findUnique({ where: { id } });

    if (!design) {
      throw new AppError(404, 'Design-ul nu a fost găsit.', 'DESIGN_NOT_FOUND');
    }

    // Designurile guest nu au userId — oricine cu ID-ul îl poate accesa
    // Designurile utilizatorilor autentificați sunt private
    if (design.userId && design.userId !== userId) {
      throw new AppError(403, 'Nu ai acces la acest design.', 'FORBIDDEN');
    }

    return { ...design, calculatedPrice: Number(design.calculatedPrice) };
  },

  async getByUser(userId: string) {
    const designs = await prisma.customDesign.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    return designs.map((d) => ({ ...d, calculatedPrice: Number(d.calculatedPrice) }));
  },

  async recalculatePrice(engineId: EngineId, config: Record<string, unknown>) {
    return calculatePrice(engineId, config);
  },
};
