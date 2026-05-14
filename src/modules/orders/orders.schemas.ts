/**
 * Orders Schemas — Zod validators
 */

import { z } from 'zod';

export const shippingAddressSchema = z.object({
  name: z.string().min(2, 'Numele complet este obligatoriu'),
  street: z.string().min(5, 'Adresa stradală este obligatorie'),
  city: z.string().min(2, 'Orașul este obligatoriu'),
  county: z.string().min(2, 'Județul este obligatoriu'),
  postalCode: z.string().regex(/^\d{6}$/, 'Codul poștal trebuie să aibă 6 cifre'),
  phone: z.string().regex(/^(\+4|004)?07\d{8}$/, 'Număr de telefon invalid (format RO)'),
});

export const orderItemSchema = z.object({
  productId: z.string().min(1, 'productId este obligatoriu'),
  quantity: z.number().int().positive('Cantitatea trebuie să fie pozitivă'),
  customDesignId: z.string().uuid().optional().nullable(),
});

export const createOrderSchema = z.object({
  guestEmail: z.string().email().optional(),
  shippingAddress: shippingAddressSchema,
  items: z.array(orderItemSchema).min(1, 'Comanda trebuie să conțină cel puțin un produs'),
  notes: z.string().max(500).optional(),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(['PENDING', 'CONFIRMED', 'IN_PRODUCTION', 'SHIPPED', 'DELIVERED', 'CANCELLED']),
});

export type CreateOrderDto = z.infer<typeof createOrderSchema>;
