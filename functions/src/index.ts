// functions/src/index.ts
// Router Hono en Cloudflare Worker Edge con Durable Object AgronexStore

import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { AgronexStore } from './AgronexStore';
import type { User, SyncRequest } from '../../packages/contracts/src';

export interface Env {
  AGRONEX_STORE: DurableObjectNamespace<AgronexStore>;
}

export { AgronexStore };

export const app = new Hono<{ Bindings: Env }>();

app.use(
  '*',
  cors({
    origin: '*',
    allowHeaders: ['Content-Type', 'Authorization', 'X-AGRO-Token'],
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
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
function getStore(env: Env): DurableObjectStub<AgronexStore> {
  const id = env.AGRONEX_STORE.idFromName('main');
  return env.AGRONEX_STORE.get(id);
}

// POST /api/sync en el Edge
app.post('/api/sync', async (c) => {
  const token = c.req.header('X-AGRO-Token');
  if (!token) {
    return c.json({ ok: false, error: 'Token de sesión requerido' }, 401);
  }

  const body = (await c.req.json()) as SyncRequest;
  if (!body || !body.actions) {
    return c.json({ ok: false, error: 'Cuerpo de sync inválido' }, 400);
  }

  // En un entorno de producción, el token se valida contra el estado de la sesión
  const mockUser: User = {
    id: 'user-edge-demo',
    dni: '20000002',
    name: 'Productor Edge',
    role: 'productor',
    isActive: true,
    createdAt: new Date().toISOString(),
  };

  const store = getStore(c.env);
  const syncResult = await store.sync(body.actions, mockUser);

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
