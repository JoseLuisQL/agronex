// functions/src/index.ts
// Router Hono en Cloudflare Worker Edge con Durable Object AgronexStore

import { Hono } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { cors } from 'hono/cors';
import { AgronexStore, type R2BucketLike } from './AgronexStore';
import {
  LoginRequestSchema,
  SyncRequestSchema,
  errorMessage,
  verifyMediaAccess,
  type ClientAction,
} from '../../packages/contracts/src';

export interface DurableObjectIdLike {
  toString(): string;
}

export interface DurableObjectNamespaceLike<T> {
  idFromName(name: string): DurableObjectIdLike;
  get(id: DurableObjectIdLike): T;
}

export interface Env {
  AGRONEX_STORE: DurableObjectNamespaceLike<AgronexStore>;
  CORS_ORIGINS?: string;
  ENABLE_DEMO_SEED?: string;
  DEMO_SEED_PASSWORD?: string;
  MEDIA_SIGNING_SECRET?: string;
  EVIDENCE_BUCKET?: R2BucketLike;
}

export { AgronexStore };

export const app = new Hono<{ Bindings: Env }>();

// CORS permisivo específico para el endpoint público de trazabilidad por QR
app.use(
  '/api/trace/*',
  cors({
    origin: '*',
    allowMethods: ['GET', 'POST', 'OPTIONS'],
    maxAge: 600,
  })
);

// CORS permisivo para evidencias binarias servidas desde R2 o almacenamiento del actor
app.use(
  '/uploads/*',
  cors({
    origin: '*',
    allowMethods: ['GET', 'HEAD', 'OPTIONS'],
    maxAge: 86400,
  })
);

// CORS restringido por lista blanca para el resto de la API
app.use(
  '*',
  cors({
    origin: (origin, c) => {
      if (c.req.path.startsWith('/api/trace')) {
        return null;
      }
      const originsStr =
        ((c.env as Env)?.CORS_ORIGINS) ?? 'http://localhost:8080,http://localhost:8081';
      const allowed = (originsStr as string)
        .split(',')
        .map((s: string) => s.trim())
        .filter(Boolean);
      return origin && allowed.includes(origin) ? origin : null;
    },
    allowHeaders: ['Content-Type', 'Authorization', 'X-AGRO-Token'],
    allowMethods: ['GET', 'POST', 'OPTIONS'],
    exposeHeaders: ['Content-Disposition'],
    maxAge: 600,
  })
);

app.get('/api/health', (c) => {
  return c.json({
    status: 'online',
    system: 'AGRONEX Serverless Edge',
    platform: 'Cloudflare Workers + Durable Objects',
    timestamp: new Date().toISOString(),
  });
});

// Helper para obtener el Actor singleton 'main' de AgronexStore
export function getStore(env: Env): AgronexStore {
  const id = env.AGRONEX_STORE.idFromName('main');
  return env.AGRONEX_STORE.get(id);
}

// POST /api/auth/login en el Edge
app.post('/api/auth/login', async (c) => {
  try {
    const rawBody = await c.req.json().catch(() => null);
    const parsed = LoginRequestSchema.safeParse(rawBody);

    if (!parsed.success) {
      return c.json({ ok: false, error: 'Credenciales requeridas' }, 400);
    }

    const { dni, password } = parsed.data;
    const store = getStore(c.env);
    const loginResult = await store.login(dni, password);

    if (!loginResult.ok) {
      return c.json(
        { ok: false, error: loginResult.error },
        (loginResult.status ?? 401) as ContentfulStatusCode
      );
    }

    return c.json({
      ok: true,
      token: loginResult.token,
      user: loginResult.user,
      mustChangePassword: loginResult.mustChangePassword,
      snapshot: loginResult.snapshot,
    });
  } catch (err) {
    // Sanitizacion: nunca se propaga el mensaje crudo del runtime al cliente
    void err;
    return c.json({ ok: false, error: 'EDGE_ERROR' }, 500);
  }
});

// GET /api/auth/me en el Edge
app.get('/api/auth/me', async (c) => {
  const token =
    c.req.header('X-AGRO-Token') ||
    c.req.header('Authorization')?.replace('Bearer ', '');

  if (!token) {
    return c.json({ ok: false, error: 'Sesión no autorizada o expirada' }, 401);
  }

  const store = getStore(c.env);
  const user = await store.authenticate(token);

  if (!user) {
    return c.json({ ok: false, error: 'Sesión no autorizada o expirada' }, 401);
  }

  const snapshot = await store.buildSnapshot(user);
  return c.json({ ok: true, user, snapshot });
});

// POST /api/auth/logout en el Edge
app.post('/api/auth/logout', async (c) => {
  const token =
    c.req.header('X-AGRO-Token') ||
    c.req.header('Authorization')?.replace('Bearer ', '');

  if (token) {
    const store = getStore(c.env);
    await store.logout(token);
  }

  return c.json({ ok: true });
});

// POST /api/sync en el Edge con autenticación real de sesión
app.post('/api/sync', async (c) => {
  const token =
    c.req.header('X-AGRO-Token') ||
    c.req.header('Authorization')?.replace('Bearer ', '');

  if (!token) {
    return c.json(
      { ok: false, error: 'Token de sincronización requerido (X-AGRO-Token)' },
      401
    );
  }

  const store = getStore(c.env);
  const user = await store.authenticate(token);

  if (!user) {
    return c.json(
      { ok: false, error: 'No autorizado para sincronizar datos' },
      401
    );
  }

  const rawBody = await c.req.json().catch(() => null);
  const parseResult = SyncRequestSchema.safeParse(rawBody);

  if (!parseResult.success) {
    return c.json(
      {
        ok: false,
        error: 'Estructura de sincronización inválida',
        details: parseResult.error.issues,
      },
      400
    );
  }

  const syncResult = await store.sync(parseResult.data.actions as unknown as ClientAction[], user);

  return c.json({
    ok: true,
    serverTimeISO: new Date().toISOString(),
    results: syncResult.results,
    snapshot: syncResult.snapshot,
  });
});

// GET /api/trace/:token en el Edge (Acceso 100% público)
app.get('/api/trace/:token', async (c) => {
  // La ficha pública y sus credenciales de evidencia son estado revocable.
  c.header('Cache-Control', 'no-store');
  const token = c.req.param('token');
  const store = getStore(c.env);
  const trace = await store.getTrace(token);

  if (!trace) {
    return c.json({ ok: false, error: 'Ficha de trazabilidad no encontrada' }, 404);
  }

  return c.json({
    ok: true,
    traceData: trace,
  });
});

// GET /uploads/:directory/:file en el Edge. Requiere URL firmada de corta duración;
// la audiencia pública además se revalida contra el estado actual de publicación.
app.get('/uploads/:directory/:file', async (c) => {
  const directory = c.req.param('directory');
  const file = c.req.param('file');
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const certificationPrefix = 'cert-';

  let objectKey: string | null = null;
  let objectFileId: string | null = null;
  if (directory.startsWith(certificationPrefix)) {
    const requirementId = directory.slice(certificationPrefix.length);
    const fileMatch = file.match(/^([0-9a-f-]{36})\.(jpg|jpeg|png|pdf|txt)$/i);
    if (uuidRegex.test(requirementId) && fileMatch && uuidRegex.test(fileMatch[1])) {
      const extension = fileMatch[2].toLowerCase() === 'jpeg' ? 'jpg' : fileMatch[2].toLowerCase();
      objectKey = `certification/${requirementId}/${fileMatch[1]}.${extension}`;
      objectFileId = fileMatch[1];
    }
  } else if (uuidRegex.test(directory)) {
    const fileMatch = file.match(/^([0-9a-f-]{36})\.(jpg|jpeg|png)$/i);
    if (fileMatch && uuidRegex.test(fileMatch[1])) {
      const extension = fileMatch[2].toLowerCase() === 'jpeg' ? 'jpg' : fileMatch[2].toLowerCase();
      objectKey = `activities/${directory}/${fileMatch[1]}.${extension}`;
      objectFileId = fileMatch[1];
    }
  }

  if (!objectKey || !objectFileId) {
    return c.text('Ruta de archivo no válida', 400);
  }

  const canonicalPath = `/uploads/${directory}/${file}`;
  const store = getStore(c.env);
  const hasValidSignature = await verifyMediaAccess({
    path: canonicalPath,
    audience: c.req.query('maud'),
    expiresAtEpochSeconds: c.req.query('mexp'),
    signature: c.req.query('msig'),
    secret: await store.getMediaSigningSecret(),
  });
  if (!hasValidSignature) {
    return c.text('Evidencia no encontrada', 404);
  }

  const audience = c.req.query('maud');
  const isCertificationFile = objectKey.startsWith('certification/');
  if (isCertificationFile && audience !== 'app') {
    return c.text('Evidencia no encontrada', 404);
  }

  if (!isCertificationFile && audience === 'public') {
    const canServePublic = await store.canServePublicLotEvidence(
      directory,
      objectFileId,
      canonicalPath
    );
    if (!canServePublic) {
      return c.text('Evidencia no encontrada', 404);
    }
  }

  const storedFile = await store.readBinaryFile(objectKey);
  if (!storedFile) {
    return c.text('Evidencia no encontrada', 404);
  }

  const cacheControl = isCertificationFile
    ? 'private, max-age=3600'
    : audience === 'public'
    ? 'no-store'
    : 'private, max-age=3600';
  return new Response(storedFile.body, {
    headers: {
      'Content-Type': storedFile.mimeType,
      'Content-Length': String(storedFile.sizeBytes),
      'Cache-Control': cacheControl,
      'X-Content-Type-Options': 'nosniff',
      'Access-Control-Allow-Origin': '*',
    },
  });
});

// POST /api/upload/certification/:requirementId/:attachmentId en el Edge
app.post('/api/upload/certification/:requirementId/:attachmentId', async (c) => {
  const token =
    c.req.header('X-AGRO-Token') ||
    c.req.header('Authorization')?.replace('Bearer ', '');

  const store = getStore(c.env);
  const user = await store.authenticateToken(token);
  if (!user) {
    return c.json({ ok: false, error: 'No autorizado para subir archivos' }, 401);
  }

  const requirementId = c.req.param('requirementId');
  const attachmentId = c.req.param('attachmentId');
  if (!requirementId || !attachmentId) {
    return c.json({ ok: false, error: 'Identificadores de evidencia de certificación requeridos' }, 400);
  }

  try {
    const body = await c.req.parseBody();
    const rawFile = body['file'] || body['document'] || body['photo'];
    const file =
      rawFile && typeof rawFile === 'object' && 'arrayBuffer' in rawFile
        ? (rawFile as File)
        : null;
    if (!file) {
      return c.json({ ok: false, error: 'Archivo requerido en el campo "file"' }, 400);
    }

    const mimeType = file.type || 'application/octet-stream';
    const buffer = await file.arrayBuffer();

    const uploadRes = await store.uploadCertificationEvidence(
      requirementId,
      attachmentId,
      mimeType,
      buffer,
      user
    );
    if (!uploadRes.ok) {
      const status: ContentfulStatusCode =
        uploadRes.errorCode === 'NOT_FOUND'
          ? 404
          : uploadRes.errorCode === 'FORBIDDEN'
          ? 403
          : uploadRes.errorCode === 'FILE_TOO_LARGE'
          ? 413
          : 400;
      return c.json({ ok: false, error: uploadRes.error }, status);
    }

    return c.json({
      ok: true,
      requirementId,
      attachmentId,
      remoteUrl: uploadRes.remoteUrl,
    });
  } catch (err) {
    void err;
    return c.json({ ok: false, error: 'EDGE_ERROR' }, 500);
  }
});

// POST /api/upload/:evidenceId en el Edge
app.post('/api/upload/:evidenceId', async (c) => {
  const token =
    c.req.header('X-AGRO-Token') ||
    c.req.header('Authorization')?.replace('Bearer ', '');

  const store = getStore(c.env);
  const user = await store.authenticateToken(token);
  if (!user) {
    return c.json({ ok: false, error: 'No autorizado para subir archivos' }, 401);
  }

  const evidenceId = c.req.param('evidenceId');
  if (!evidenceId) {
    return c.json({ ok: false, error: 'Identificador de evidencia requerido' }, 400);
  }

  try {
    const body = await c.req.parseBody();
    const rawFile = body['file'] || body['photo'];
    const file =
      rawFile && typeof rawFile === 'object' && 'arrayBuffer' in rawFile
        ? (rawFile as File)
        : null;
    if (!file) {
      return c.json({ ok: false, error: 'Archivo requerido en el campo "file"' }, 400);
    }

    const mimeType = file.type || 'image/jpeg';
    const buffer = await file.arrayBuffer();

    const uploadRes = await store.uploadEvidence(evidenceId, mimeType, buffer, user);
    if (!uploadRes.ok) {
      const status: ContentfulStatusCode =
        uploadRes.errorCode === 'NOT_FOUND'
          ? 404
          : uploadRes.errorCode === 'FORBIDDEN'
          ? 403
          : uploadRes.errorCode === 'FILE_TOO_LARGE'
          ? 413
          : 400;
      return c.json({ ok: false, error: uploadRes.error }, status);
    }

    return c.json({ ok: true, evidenceId, remoteUrl: uploadRes.remoteUrl });
  } catch (err) {
    // Sanitizacion: nunca se propaga el mensaje crudo del runtime al cliente
    void err;
    return c.json({ ok: false, error: 'EDGE_ERROR' }, 500);
  }
});

export default app;
