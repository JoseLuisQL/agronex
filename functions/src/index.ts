// functions/src/index.ts
// Router Hono en Cloudflare Worker Edge con Durable Object AgronexStore

import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { AgronexStore } from './AgronexStore';
import {
  LoginRequestSchema,
  SyncRequestSchema,
} from '../../packages/contracts/src';

export interface Env {
  AGRONEX_STORE: DurableObjectNamespace<AgronexStore>;
  CORS_ORIGINS?: string;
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

// CORS restringido por lista blanca para el resto de la API
app.use(
  '*',
  cors({
    origin: (origin, c) => {
      if (c.req.path.startsWith('/api/trace')) {
        return null;
      }
      const originsStr =
        c.env?.CORS_ORIGINS ?? 'http://localhost:8080,http://localhost:8081';
      const allowed = originsStr
        .split(',')
        .map((s) => s.trim())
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
export function getStore(env: Env): DurableObjectStub<AgronexStore> {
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
      return c.json({ ok: false, error: loginResult.error }, 401);
    }

    return c.json({
      ok: true,
      token: loginResult.token,
      user: loginResult.user,
      mustChangePassword: loginResult.mustChangePassword,
      snapshot: loginResult.snapshot,
    });
  } catch (err: any) {
    return c.json({ ok: false, error: err.message }, 500);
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

  const syncResult = await store.sync(parseResult.data.actions, user);

  return c.json({
    ok: true,
    serverTimeISO: new Date().toISOString(),
    results: syncResult.results,
    snapshot: syncResult.snapshot,
  });
});

// GET /api/trace/:token en el Edge (Acceso 100% público)
app.get('/api/trace/:token', async (c) => {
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

export default app;
