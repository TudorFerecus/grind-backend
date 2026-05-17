/**
 * Forge3D — Express App
 * Entry point pentru serverul REST API.
 */

import './config/env'; // Validare env la startup
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import path from 'path';

import { env } from './config/env';
import { errorMiddleware } from './middleware/error.middleware';

// Routers
import authRouter from './modules/auth/auth.router';
import categoriesRouter from './modules/categories/categories.router';
import productsRouter from './modules/products/products.router';
import designsRouter from './modules/designs/designs.router';
import ordersRouter from './modules/orders/orders.router';
import uploadsRouter from './modules/uploads/uploads.router';

const app = express();

// Trust proxy is required for express-rate-limit to work behind Nginx
if (env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// ─── Security & Utility Middleware ───────────────────────────────────────────

app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }, // Permite servirea imaginilor uploaded
}));

app.use(cors({
  origin: env.CORS_ORIGIN,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(morgan(env.NODE_ENV === 'development' ? 'dev' : 'combined'));

app.use(express.json({ limit: '1mb' })); // Limită generală JSON body
app.use(express.urlencoded({ extended: true }));

// Rate limiting global — 100 req/min per IP
app.use(
  '/api',
  rateLimit({
    windowMs: 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'RATE_LIMIT', message: 'Prea multe cereri. Încearcă din nou mai târziu.' },
  })
);

// Rate limiting strict pentru auth — 10 req/min
app.use(
  '/api/auth',
  rateLimit({
    windowMs: 60 * 1000,
    max: 10,
    message: { error: 'RATE_LIMIT', message: 'Prea multe încercări de autentificare.' },
  })
);

// ─── Static Files (imagini uploadate) ────────────────────────────────────────
app.use('/uploads', express.static(path.resolve(env.UPLOAD_DIR)));

// ─── Health Check ─────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'forge3d-api',
    timestamp: new Date().toISOString(),
    env: env.NODE_ENV,
  });
});

// ─── API Routes ───────────────────────────────────────────────────────────────
app.use('/api/auth', authRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/products', productsRouter);
app.use('/api/designs', designsRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/uploads', uploadsRouter);

// 404 fallback
app.use((_req, res) => {
  res.status(404).json({ error: 'NOT_FOUND', message: 'Ruta nu există.' });
});

// ─── Global Error Handler ────────────────────────────────────────────────────
app.use(errorMiddleware);

// ─── Start Server ─────────────────────────────────────────────────────────────
const PORT = env.PORT;

app.listen(PORT, () => {
  console.log(`\n🚀 Forge3D API running on http://localhost:${PORT}`);
  console.log(`   Environment: ${env.NODE_ENV}`);
  console.log(`   CORS Origin: ${env.CORS_ORIGIN}`);
  console.log(`   Health: http://localhost:${PORT}/health\n`);
});

export default app;
