/**
 * TypeScript augmentation for Express Request
 * Adaugă proprietatea `user` pe Request după autentificare.
 */

declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string;
        role: string;
      };
    }
  }
}

export {};
