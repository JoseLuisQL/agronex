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
app.use(
  '*',
  cors({
    origin: '*',
    allowHeaders: ['Content-Type', 'Authorization', 'X-AGRO-Token'],
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    exposeHeaders: ['Content-Disposition'],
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

// Iniciar servidor Bun si se ejecuta como script principal
if (import.meta.main) {
  console.log(`🚀 AGRONEX Backend VPS escuchando en http://localhost:${PORT}`);
  Bun.serve({
    fetch: app.fetch,
    port: PORT,
  });
}

export default app;
