// server/src/routes/sync.ts
// Orquestador Central del Canal Único de Sincronización (POST /api/sync)

import { Hono } from 'hono';
import { withTx, getSystemSettings } from '../db';
import { authenticateToken } from './auth';
import { processClientAction, toSafeMessage } from '../sync/actions';
import { buildSnapshot } from '../sync/snapshot';
import {
  errorMessage,
  SyncRequestSchema,
  type SyncResponse,
  type ActionResult,
  type ClientAction,
} from '../../../packages/contracts/src';

export const syncRouter = new Hono();

syncRouter.post('/', async (c) => {
  const token =
    c.req.header('X-AGRO-Token') ||
    c.req.header('Authorization')?.replace('Bearer ', '');
  const user = await authenticateToken(token);
  if (!user) {
    return c.json(
      { ok: false, error: 'No autorizado para sincronizar datos' },
      401
    );
  }

  // Si el sistema está en modo de mantenimiento y el usuario es productor:
  // Responder con código de mantenimiento y pausar las mutaciones en campo de forma segura.
  // Los administradores conservan acceso total incluso durante mantenimiento (VAL-ADMIN-SETTINGS-002).
  if (user.role === 'productor') {
    const settings = await getSystemSettings();
    if (settings.maintenance_mode) {
      const rawMsg = (settings.maintenance_message || '').trim();
      const isMeaningfulMessage =
        rawMsg.length >= 10 && !/^(.)\1{2,}$/i.test(rawMsg);
      const safeMaintenanceMessage = isMeaningfulMessage
        ? rawMsg
        : 'El sistema se encuentra en mantenimiento preventivo. Sus registros permanecen seguros en el dispositivo.';
      return c.json(
        {
          ok: false,
          code: 'MAINTENANCE_MODE',
          errorCode: 'MAINTENANCE_MODE',
          error: safeMaintenanceMessage,
          isMaintenanceMode: true,
          maintenanceMessage: safeMaintenanceMessage,
        },
        503
      );
    }
  }

  try {
    const rawBody = await c.req.json();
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

    const { actions } = parseResult.data;

    return await withTx(async (client) => {
      const results: ActionResult[] = [];

      // Procesar cada acción aislada mediante SAVEPOINT para evitar abortar la transacción de lote
      for (const act of actions) {
        await client.query('SAVEPOINT sp_action');
        try {
          const actionResult = await processClientAction(client, act as unknown as ClientAction, user);
          if (actionResult.ok) {
            await client.query('RELEASE SAVEPOINT sp_action');
          } else {
            // Rechazo de negocio: deshacer mutaciones parciales de esta acción
            await client.query('ROLLBACK TO SAVEPOINT sp_action');
          }
          results.push(actionResult);
        } catch (err) {
          // Error SQL o excepción inesperada: deshacer y restaurar la transacción sana
          await client.query('ROLLBACK TO SAVEPOINT sp_action');
          results.push({
            id: act.id,
            ok: false,
            error: toSafeMessage(err),
            errorKind: 'RETRYABLE',
            errorCode: 'DB_ERROR',
          });
        }
      }

      // Reconstruir el Snapshot canónico consolidado para el rol del usuario con la transacción sana
      const snapshot = await buildSnapshot(client, user);

      const response: SyncResponse = {
        ok: true,
        serverTimeISO: new Date().toISOString(),
        results,
        snapshot,
      };

      return c.json(response, 200);
    });
  } catch (err) {
    return c.json({ ok: false, error: errorMessage(err) }, 500);
  }
});
