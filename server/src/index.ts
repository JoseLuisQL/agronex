// server/src/index.ts
// Servidor Principal Backend VPS de AGRONEX (Bun v1.2+ & Hono v4)

import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';

import { authRouter } from './routes/auth';
import { syncRouter } from './routes/sync';
import { traceRouter } from './routes/trace';
import { uploadRouter } from './routes/upload';
import { exportRouter } from './routes/export';
import { presenceRouter } from './routes/presence';

export const app = new Hono();

// Middlewares globales
app.use('*', logger());

// CORS permisivo específico para el portal público de trazabilidad por QR
app.use(
  '/api/trace/*',
  cors({
    origin: '*',
    allowMethods: ['GET', 'POST', 'OPTIONS'],
    maxAge: 600,
  })
);

// CORS restringido por lista blanca para el resto de la API
const getAllowedOrigins = () =>
  (process.env.CORS_ORIGINS ?? 'http://localhost:8080,http://localhost:8081')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

app.use(
  '*',
  cors({
    origin: (origin, c) => {
      if (c.req.path.startsWith('/api/trace')) {
        return null;
      }
      const allowed = getAllowedOrigins();
      return origin && allowed.includes(origin) ? origin : null;
    },
    allowHeaders: ['Content-Type', 'Authorization', 'X-AGRO-Token'],
    allowMethods: ['GET', 'POST', 'OPTIONS'],
    exposeHeaders: ['Content-Disposition'],
    maxAge: 600,
  })
);

// Verificación de Salud del Sistema
app.get('/api/health', (c) => {
  return c.json({
    status: 'online',
    system: 'AGRONEX V2 Backend VPS',
    runtime: 'Bun ' + Bun.version,
    framework: 'Hono v4',
    timestamp: new Date().toISOString(),
  });
});

// Montaje de Módulos de Rutas
app.route('/api/auth', authRouter);
app.route('/api/sync', syncRouter);
app.route('/api/trace', traceRouter);
app.route('/api/upload', uploadRouter);
app.route('/api/export', exportRouter);
app.route('/api/presence', presenceRouter);

const PORT = Number(process.env.PORT || 3000);

console.log(`[AGRONEX] Backend VPS configurado en puerto ${PORT}`);

export default {
  port: PORT,
  fetch: app.fetch,
};

