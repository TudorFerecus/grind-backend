/**
 * Auth Schemas — Zod validators
 */

import { z } from 'zod';

export const registerSchema = z.object({
  body: z.object({
    name: z.string().min(2, 'Numele trebuie să aibă cel puțin 2 caractere'),
    email: z.string().email('Email invalid'),
    password: z
      .string()
      .min(8, 'Parola trebuie să aibă cel puțin 8 caractere')
      .regex(/[A-Z]/, 'Parola trebuie să conțină cel puțin o literă mare')
      .regex(/[0-9]/, 'Parola trebuie să conțină cel puțin o cifră'),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email('Email invalid'),
    password: z.string().min(1, 'Parola este obligatorie'),
  }),
});

export const refreshSchema = z.object({
  body: z.object({
    refreshToken: z.string().min(1, 'Refresh token este obligatoriu'),
  }),
});

export type RegisterDto = z.infer<typeof registerSchema>['body'];
export type LoginDto = z.infer<typeof loginSchema>['body'];
