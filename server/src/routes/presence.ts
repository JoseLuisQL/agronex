// server/src/routes/presence.ts
// Presencia Colaborativa y Latidos en Memoria RAM

import { Hono } from 'hono';
import { authenticateToken } from './auth';

export const presenceRouter = new Hono();

// Almacén volátil de presencia en memoria RAM
const activePresence: Map<
  string,
  {
    userId: string;
    userName: string;
    role: string;
    currentLotId?: string;
    lastSeenISO: string;
  }
> = new Map();

presenceRouter.post('/', async (c) => {
  const token =
    c.req.header('X-AGRO-Token') ||
    c.req.header('Authorization')?.replace('Bearer ', '');
  const user = await authenticateToken(token);
  if (!user) {
    return c.json({ ok: false, error: 'No autorizado' }, 401);
  }

  const body = await c.req.json().catch(() => ({}));
  const currentLotId = body.currentLotId;

  activePresence.set(user.id, {
    userId: user.id,
    userName: user.name,
    role: user.role,
    currentLotId,
    lastSeenISO: new Date().toISOString(),
  });

  // Limpiar usuarios inactivos por más de 5 minutos
  const fiveMinAgo = Date.now() - 5 * 60 * 1000;
  for (const [uid, pres] of activePresence.entries()) {
    if (new Date(pres.lastSeenISO).getTime() < fiveMinAgo) {
      activePresence.delete(uid);
    }
  }

  return c.json({
    ok: true,
    activeUsersCount: activePresence.size,
    presence: Object.fromEntries(activePresence.entries()),
  });
});

presenceRouter.get('/', async (c) => {
  return c.json({
    ok: true,
    activeUsersCount: activePresence.size,
    presence: Object.fromEntries(activePresence.entries()),
  });
});
