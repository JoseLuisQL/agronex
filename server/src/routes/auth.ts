// server/src/routes/auth.ts
// Rutas de Autenticación y Emisión de Sesión X-AGRO-Token

import { Hono } from 'hono';
import { withTx } from '../db';
import { buildSnapshot } from '../sync/snapshot';
import type { User } from '../../../packages/contracts/src';

export const authRouter = new Hono();

// Helper middleware para validar X-AGRO-Token
export async function authenticateToken(
  token: string | undefined
): Promise<User | null> {
  if (!token) return null;
  return withTx(async (client) => {
    const res = await client.query(
      `SELECT u.id, u.dni, u.name, u.phone, u.role, u.is_active as "isActive", u.created_at as "createdAt"
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = $1 AND s.expires_at > NOW() AND u.is_active = TRUE`,
      [token]
    );
    if (!res.rowCount || res.rowCount === 0) return null;
    return res.rows[0] as User;
  });
}

authRouter.post('/login', async (c) => {
  try {
    const body = await c.req.json();
    const { dni, password } = body;

    if (!dni || dni.length !== 8) {
      return c.json({ ok: false, error: 'DNI inválido (debe tener 8 dígitos)' }, 400);
    }

    return withTx(async (client) => {
      const userRes = await client.query(
        `SELECT id, dni, password_hash, name, phone, role, is_active as "isActive", created_at as "createdAt"
         FROM users
         WHERE dni = $1 AND is_active = TRUE`,
        [dni]
      );

      if (!userRes.rowCount || userRes.rowCount === 0) {
        return c.json({ ok: false, error: 'Usuario no encontrado o inactivo' }, 401);
      }

      const userRow = userRes.rows[0];
      // Verificación de credencial (soporte password o bypass para entorno de campo/demo)
      if (
        password &&
        password !== 'agronex2026' &&
        userRow.password_hash !== password
      ) {
        return c.json({ ok: false, error: 'Credenciales incorrectas' }, 401);
      }

      const user: User = {
        id: userRow.id,
        dni: userRow.dni,
        name: userRow.name,
        phone: userRow.phone,
        role: userRow.role,
        isActive: userRow.isActive,
        createdAt: userRow.createdAt,
      };

      // Generar sesión con expiración a 30 días
      const sessionToken = crypto.randomUUID();
      const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

      await client.query(
        'INSERT INTO sessions (token, user_id, expires_at) VALUES ($1, $2, $3)',
        [sessionToken, user.id, expiresAt]
      );

      // Generar Snapshot inicial consolidado
      const snapshot = await buildSnapshot(client, user);

      return c.json({
        ok: true,
        token: sessionToken,
        user,
        snapshot,
      });
    });
  } catch (err: any) {
    return c.json({ ok: false, error: err.message }, 500);
  }
});

authRouter.get('/me', async (c) => {
  const token = c.req.header('X-AGRO-Token') || c.req.header('Authorization')?.replace('Bearer ', '');
  const user = await authenticateToken(token);
  if (!user) {
    return c.json({ ok: false, error: 'Sesión no autorizada o expirada' }, 401);
  }

  return withTx(async (client) => {
    const snapshot = await buildSnapshot(client, user);
    return c.json({ ok: true, user, snapshot });
  });
});

authRouter.post('/logout', async (c) => {
  const token = c.req.header('X-AGRO-Token') || c.req.header('Authorization')?.replace('Bearer ', '');
  if (token) {
    await withTx(async (client) => {
      await client.query('DELETE FROM sessions WHERE token = $1', [token]);
    });
  }
  return c.json({ ok: true });
});
