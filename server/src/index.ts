// server/src/index.ts
// Servidor Principal Backend VPS de AGRONEX (Bun v1.2+ & Hono v4)

import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import path from 'path';
import fs from 'fs';

import { authRouter } from './routes/auth';
import { syncRouter } from './routes/sync';
import { traceRouter } from './routes/trace';
import { uploadRouter, UPLOADS_BASE_DIR } from './routes/upload';
import { exportRouter } from './routes/export';
import { presenceRouter } from './routes/presence';
import { systemRouter } from './routes/system';
import { ensureSchemaMigrated, pool } from './db';

export const app = new Hono();

// Migración preventiva e idempotente de esquema en arranque (agrega audit_status, etc.)
ensureSchemaMigrated().catch((err) => {
  console.warn('[AGRONEX] Aviso en migración preventiva de esquema:', err);
});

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

// CORS permisivo para evidencias fotográficas y archivos estáticos
app.use(
  '/uploads/*',
  cors({
    origin: '*',
    allowMethods: ['GET', 'HEAD', 'OPTIONS'],
    maxAge: 86400,
  })
);

// CORS restringido por lista blanca para el resto de la API
export const isLanOrigin = (origin: string): boolean => {
  try {
    const url = new URL(origin);
    const host = url.hostname;
    if (host.endsWith('.local')) {
      return true;
    }
    return (
      /^192\.168\.\d{1,3}\.\d{1,3}$/.test(host) ||
      /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/.test(host)
    );
  } catch {
    return false;
  }
};

const getAllowedOrigins = () =>
  (process.env.CORS_ORIGINS ?? 'http://localhost:8080,http://localhost:8081')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

app.use(
  '*',
  cors({
    origin: (origin, c) => {
      if (!origin) return null;
      if (c.req.path.startsWith('/api/trace') || c.req.path.startsWith('/uploads')) {
        return null;
      }
      const allowed = getAllowedOrigins();
      if (allowed.includes(origin)) {
        return origin;
      }
      // Permitir origenes LAN en desarrollo (VAL-OFFLINE-SYNC-001)
      const isDev = process.env.NODE_ENV !== 'production';
      if (isDev && isLanOrigin(origin)) {
        return origin;
      }
      return null;
    },
    allowHeaders: ['Content-Type', 'Authorization', 'X-AGRO-Token'],
    allowMethods: ['GET', 'POST', 'OPTIONS'],
    exposeHeaders: ['Content-Disposition'],
    maxAge: 600,
  })
);

// Verificación de Salud del Sistema
app.get('/api/health', async (c) => {
  let databaseStatus: 'online' | 'unavailable' = 'unavailable';
  let databaseVersion: string | null = null;

  try {
    const versionRes = await pool.query('SHOW server_version');
    databaseVersion = String(versionRes.rows[0]?.server_version || '') || null;
    databaseStatus = databaseVersion ? 'online' : 'unavailable';
  } catch {
    databaseStatus = 'unavailable';
  }

  return c.json({
    status: databaseStatus === 'online' ? 'online' : 'degraded',
    system: 'AGRONEX V2 Backend VPS',
    runtime: 'Bun ' + Bun.version,
    framework: 'Hono v4',
    databaseStatus,
    databaseVersion,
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
app.route('/api/system', systemRouter);

// Servir evidencias fotográficas de campo con protección anti directory-traversal y CORS
app.get('/uploads/:lotId/:file', async (c) => {
  const lotId = c.req.param('lotId');
  const file = c.req.param('file');

  const isLotDirectory = /^[0-9a-fA-F-]+$/.test(lotId);
  const isCertificationDirectory = /^cert-[0-9a-fA-F-]+$/.test(lotId);
  if (
    (!isLotDirectory && !isCertificationDirectory) ||
    !/^[0-9a-fA-F-]+\.(jpg|jpeg|png|pdf|txt)$/i.test(file)
  ) {
    return c.text('Ruta de archivo no válida', 400);
  }

  const resolvedBase = path.resolve(UPLOADS_BASE_DIR);
  const resolvedPath = path.resolve(resolvedBase, lotId, file);

  if (!resolvedPath.startsWith(resolvedBase)) {
    return c.text('Acceso no permitido', 403);
  }

  if (!fs.existsSync(resolvedPath)) {
    return c.text('Evidencia no encontrada', 404);
  }

  const ext = path.extname(file).toLowerCase();
  const contentType =
    ext === '.png'
      ? 'image/png'
      : ext === '.pdf'
      ? 'application/pdf'
      : ext === '.txt'
      ? 'text/plain; charset=utf-8'
      : 'image/jpeg';
  const fileBytes = await Bun.file(resolvedPath).arrayBuffer();

  return new Response(fileBytes, {
    headers: {
      'Content-Type': contentType,
      'Cache-Control': isCertificationDirectory ? 'private, max-age=3600' : 'public, max-age=86400',
      'X-Content-Type-Options': 'nosniff',
      'Access-Control-Allow-Origin': '*',
    },
  });
});

// Servir evidencias de un solo segmento (/uploads/:file) con protección anti directory-traversal y CORS
app.get('/uploads/:file', async (c) => {
  const file = c.req.param('file');

  if (!/^[0-9a-zA-Z._-]+\.(jpg|jpeg|png)$/i.test(file)) {
    return c.text('Ruta de archivo no válida', 400);
  }

  const resolvedBase = path.resolve(UPLOADS_BASE_DIR);
  const resolvedPath = path.resolve(resolvedBase, file);

  if (!resolvedPath.startsWith(resolvedBase)) {
    return c.text('Acceso no permitido', 403);
  }

  if (!fs.existsSync(resolvedPath)) {
    return c.text('Evidencia no encontrada', 404);
  }

  const ext = path.extname(file).toLowerCase();
  const contentType = ext === '.png' ? 'image/png' : 'image/jpeg';
  const fileBytes = await Bun.file(resolvedPath).arrayBuffer();

  return new Response(fileBytes, {
    headers: {
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=86400',
      'X-Content-Type-Options': 'nosniff',
      'Access-Control-Allow-Origin': '*',
    },
  });
});

const PORT = Number(process.env.PORT || 3000);

console.log(`[AGRONEX] Backend VPS escuchando en puerto ${PORT}`);

export default {
  port: PORT,
  fetch: app.fetch,
};

