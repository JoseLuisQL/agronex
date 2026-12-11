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
import { getMediaSigningSecret, verifySignedMediaPath } from './security/mediaAccess';
import { canServePublicLotEvidence } from './security/evidenceAccess';
import { logWithMediaRedaction } from './security/logRedaction';

export const app = new Hono();

// Migración preventiva e idempotente de esquema en arranque (agrega audit_status, etc.)
ensureSchemaMigrated().catch((err) => {
  console.warn('[AGRONEX] Aviso en migración preventiva de esquema:', err);
});

// En producción el secreto de firma es obligatorio y se valida al arrancar.
// Si el operador define uno en desarrollo, también se valida de inmediato para
// evitar un servicio aparentemente sano que luego rechaza toda evidencia.
if (process.env.NODE_ENV === 'production' || process.env.MEDIA_SIGNING_SECRET !== undefined) {
  getMediaSigningSecret();
}

// Middlewares globales. Las URLs firmadas de evidencias son credenciales temporales;
// el logger redacta su query para no persistirlas en archivos de log.
app.use('*', logger(logWithMediaRedaction));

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

  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const certificationPrefix = 'cert-';
  const isCertificationDirectory =
    lotId.startsWith(certificationPrefix) && uuidRegex.test(lotId.slice(certificationPrefix.length));
  const isLotDirectory = !isCertificationDirectory && uuidRegex.test(lotId);
  const fileMatch = file.match(/^([0-9a-f-]{36})\.(jpg|jpeg|png|pdf|txt)$/i);
  const fileExtension = fileMatch?.[2]?.toLowerCase();
  const isValidExtension = isCertificationDirectory
    ? Boolean(fileExtension)
    : fileExtension === 'jpg' || fileExtension === 'jpeg' || fileExtension === 'png';
  if (
    (!isLotDirectory && !isCertificationDirectory) ||
    !fileMatch ||
    !uuidRegex.test(fileMatch[1]) ||
    !isValidExtension
  ) {
    return c.text('Ruta de archivo no válida', 400);
  }

  const canonicalPath = `/uploads/${lotId}/${file}`;
  const accessQuery = {
    maud: c.req.query('maud'),
    mexp: c.req.query('mexp'),
    msig: c.req.query('msig'),
  };
  const hasValidSignature = await verifySignedMediaPath(canonicalPath, accessQuery);
  if (!hasValidSignature) {
    return c.text('Evidencia no encontrada', 404);
  }

  const audience = c.req.query('maud');
  if (isCertificationDirectory && audience !== 'app') {
    return c.text('Evidencia no encontrada', 404);
  }

  if (!isCertificationDirectory && audience === 'public') {
    const evidenceId = fileMatch[1];
    const canServePublic = await canServePublicLotEvidence(lotId, evidenceId, canonicalPath);
    if (!canServePublic) {
      return c.text('Evidencia no encontrada', 404);
    }
  }

  const resolvedBase = path.resolve(UPLOADS_BASE_DIR);
  const resolvedPath = path.resolve(resolvedBase, lotId, file);

  const relativePath = path.relative(resolvedBase, resolvedPath);
  if (relativePath.startsWith('..') || path.isAbsolute(relativePath)) {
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
  const cacheControl = isCertificationDirectory
    ? 'private, max-age=3600'
    : audience === 'public'
    ? 'no-store'
    : 'private, max-age=3600';

  return new Response(fileBytes, {
    headers: {
      'Content-Type': contentType,
      'Cache-Control': cacheControl,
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

  const canonicalPath = `/uploads/${file}`;
  const hasValidSignature = await verifySignedMediaPath(canonicalPath, {
    maud: c.req.query('maud'),
    mexp: c.req.query('mexp'),
    msig: c.req.query('msig'),
  });
  if (!hasValidSignature || c.req.query('maud') !== 'app') {
    return c.text('Evidencia no encontrada', 404);
  }

  const resolvedBase = path.resolve(UPLOADS_BASE_DIR);
  const resolvedPath = path.resolve(resolvedBase, file);

  const relativePath = path.relative(resolvedBase, resolvedPath);
  if (relativePath.startsWith('..') || path.isAbsolute(relativePath)) {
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
      'Cache-Control': 'private, max-age=3600',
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

