// server/src/routes/system.ts
// Rutas de administración para gestión de modo (PRUEBAS / PRODUCCION),
// sembrado dinámico, restablecimiento de datos e historial de auditoría en tiempo real.

import { Hono } from 'hono';
import { withTx, getSystemSettings, updateSystemSettings } from '../db';
import { authenticateToken } from './auth';
import { seedProductionDatabase } from '../seedProduction';
import { seedDatabase } from '../seedAll';
import { buildSnapshot } from '../sync/snapshot';
import type {
  SystemMode,
  SystemConfigState,
  SystemAuditLog,
  SwitchModeRequest,
  ResetDataRequest,
  MaintenanceModeRequest,
} from '../../../packages/contracts/src';

export const systemRouter = new Hono();

// Helper para asegurar la existencia de la tabla system_audit_logs
export async function ensureAuditLogsTable(client: any) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS system_audit_logs (
      id VARCHAR(64) PRIMARY KEY,
      action VARCHAR(64) NOT NULL,
      previous_mode VARCHAR(32),
      new_mode VARCHAR(32) NOT NULL,
      executed_by VARCHAR(128) NOT NULL,
      reason TEXT,
      details TEXT,
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

// Helper para extraer y validar usuario admin
async function requireAdminUser(c: any) {
  const token =
    c.req.header('X-AGRO-Token') ||
    c.req.header('Authorization')?.replace(/^Bearer\s+/i, '');

  const user = await authenticateToken(token);
  if (!user || user.role !== 'admin') {
    return null;
  }
  return user;
}

// 1. Obtener estado de configuración del sistema e historial de auditoría
systemRouter.get('/config', async (c) => {
  const user = await requireAdminUser(c);
  if (!user) {
    return c.json({ ok: false, error: 'Acceso restringido a administradores' }, 403);
  }

  return withTx(async (client) => {
    // Asegurar tabla de auditoría
    await ensureAuditLogsTable(client);

    // Consultar historial
    const logsRes = await client.query(
      `SELECT id, action, previous_mode as "previousMode", new_mode as "newMode",
              created_at as "timestamp", executed_by as "executedBy", reason, details
       FROM system_audit_logs
       ORDER BY created_at DESC
       LIMIT 50`
    );

    // Determinar modo actual a partir del último log o conteo de productores
    let currentMode: SystemMode = 'PRUEBAS';
    if (logsRes.rows.length > 0) {
      currentMode = logsRes.rows[0].newMode as SystemMode;
    } else {
      const prodCountRes = await client.query('SELECT COUNT(*) as count FROM producers');
      const count = Number(prodCountRes.rows[0]?.count || 0);
      currentMode = count > 0 ? 'PRUEBAS' : 'PRODUCCION';
    }

    const lastResetLog = logsRes.rows.find(
      (r: any) => r.action === 'RESET_DATA' || r.action === 'SEED_EXECUTED'
    );

    const settings = await getSystemSettings(client);

    const configState: SystemConfigState = {
      mode: currentMode,
      isMaintenanceMode: settings.maintenance_mode,
      maintenanceMessage: settings.maintenance_message,
      lastResetAt: lastResetLog ? new Date(lastResetLog.timestamp).toISOString() : undefined,
      lastResetBy: lastResetLog ? lastResetLog.executedBy : undefined,
      auditHistory: logsRes.rows.map((r: any) => ({
        id: r.id,
        action: r.action,
        previousMode: r.previousMode,
        newMode: r.newMode,
        timestamp: new Date(r.timestamp).toISOString(),
        executedBy: r.executedBy,
        reason: r.reason || undefined,
        details: r.details || undefined,
      })),
    };

    return c.json({ ok: true, data: configState });
  });
});

// 2. Cambiar modo de sistema (PRUEBAS <-> PRODUCCION)
systemRouter.post('/mode', async (c) => {
  const user = await requireAdminUser(c);
  if (!user) {
    return c.json({ ok: false, error: 'Acceso restringido a administradores' }, 403);
  }

  const body = (await c.req.json().catch(() => null)) as SwitchModeRequest | null;
  const targetMode = body?.mode;
  const reason = body?.reason?.trim() || 'Cambio manual desde panel administrativo';

  if (targetMode !== 'PRUEBAS' && targetMode !== 'PRODUCCION') {
    return c.json(
      { ok: false, error: 'Modo inválido. Valores permitidos: PRUEBAS o PRODUCCION.' },
      400
    );
  }

  if (targetMode === 'PRODUCCION' && body?.confirmToken !== 'PRODUCCION_CONFIRM') {
    return c.json(
      {
        ok: false,
        error: 'Debe enviar confirmToken: "PRODUCCION_CONFIRM" para activar Producción Limpia.',
      },
      400
    );
  }

  if (
    body?.adminPassword !== undefined &&
    (typeof body.adminPassword !== 'string' ||
      body.adminPassword.length < 8 ||
      body.adminPassword.trim().length === 0)
  ) {
    return c.json(
      {
        ok: false,
        error: 'La nueva contraseña de administrador debe tener al menos 8 caracteres no vacíos.',
      },
      400
    );
  }

  return withTx(async (client) => {
    await ensureAuditLogsTable(client);

    // Determinar modo previo
    const lastLogRes = await client.query(
      `SELECT new_mode FROM system_audit_logs ORDER BY created_at DESC LIMIT 1`
    );
    let previousMode: SystemMode;
    if (lastLogRes.rows.length > 0) {
      previousMode =
        lastLogRes.rows[0]?.new_mode === 'PRODUCCION' ? 'PRODUCCION' : 'PRUEBAS';
    } else {
      const prodCountRes = await client.query('SELECT COUNT(*) as count FROM producers');
      const count = Number(prodCountRes.rows[0]?.count || 0);
      previousMode = count > 0 ? 'PRUEBAS' : 'PRODUCCION';
    }

    let generatedProducerPassword: string | undefined;

    if (targetMode === 'PRODUCCION') {
      await seedProductionDatabase({
        customClient: client,
        adminDni: user.dni,
        adminName: user.name,
        adminPassword: body?.adminPassword,
      });

      const auditId = crypto.randomUUID();
      await client.query(
        `INSERT INTO system_audit_logs (id, action, previous_mode, new_mode, executed_by, reason, details)
         VALUES ($1, $2, $3, $4, $5, $6, $7);`,
        [
          auditId,
          'SWITCH_MODE',
          previousMode,
          'PRODUCCION',
          user.name || user.dni,
          reason,
          'Activado Modo Producción Limpia. Base de datos reseteada únicamente con usuario administrador.',
        ]
      );
    } else {
      const seedResult = await seedDatabase({
        customClient: client,
      });
      generatedProducerPassword = seedResult.generatedProducerPassword;

      const auditId = crypto.randomUUID();
      await client.query(
        `INSERT INTO system_audit_logs (id, action, previous_mode, new_mode, executed_by, reason, details)
         VALUES ($1, $2, $3, $4, $5, $6, $7);`,
        [
          auditId,
          'SWITCH_MODE',
          previousMode,
          'PRUEBAS',
          user.name || user.dni,
          reason,
          'Activado Modo Desarrollador / Pruebas. Sembrados N=14 productores con parcelas y datos de prueba.',
        ]
      );
    }

    const snapshot = await buildSnapshot(client, user);

    return c.json({
      ok: true,
      mode: targetMode,
      snapshot,
      generatedProducerPassword,
      message: `Modo cambiado exitosamente a ${targetMode}.`,
    });
  });
});

// 3. Resetear todos los datos al estado inicial del modo actual
systemRouter.post('/reset', async (c) => {
  const user = await requireAdminUser(c);
  if (!user) {
    return c.json({ ok: false, error: 'Acceso restringido a administradores' }, 403);
  }

  const body = (await c.req.json().catch(() => null)) as ResetDataRequest | null;
  if (body?.confirmToken !== 'RESET_CONFIRM') {
    return c.json(
      {
        ok: false,
        error: 'Debe enviar confirmToken: "RESET_CONFIRM" para confirmar el restablecimiento total.',
      },
      400
    );
  }

  const reason = body?.reason?.trim() || 'Restablecimiento de datos ejecutado por el administrador';

  return withTx(async (client) => {
    await ensureAuditLogsTable(client);

    const lastLogRes = await client.query(
      `SELECT new_mode FROM system_audit_logs ORDER BY created_at DESC LIMIT 1`
    );
    let currentMode: SystemMode;
    if (lastLogRes.rows.length > 0) {
      currentMode =
        lastLogRes.rows[0]?.new_mode === 'PRODUCCION' ? 'PRODUCCION' : 'PRUEBAS';
    } else {
      const prodCountRes = await client.query('SELECT COUNT(*) as count FROM producers');
      const count = Number(prodCountRes.rows[0]?.count || 0);
      currentMode = count > 0 ? 'PRUEBAS' : 'PRODUCCION';
    }

    let generatedProducerPassword: string | undefined;

    if (currentMode === 'PRODUCCION') {
      await seedProductionDatabase({
        customClient: client,
        adminDni: user.dni,
        adminName: user.name,
      });

      const auditId = crypto.randomUUID();
      await client.query(
        `INSERT INTO system_audit_logs (id, action, previous_mode, new_mode, executed_by, reason, details)
         VALUES ($1, $2, $3, $4, $5, $6, $7);`,
        [
          auditId,
          'RESET_DATA',
          'PRODUCCION',
          'PRODUCCION',
          user.name || user.dni,
          reason,
          'Restablecimiento de datos iniciales en Producción: eliminadas labores y registros temporales.',
        ]
      );
    } else {
      const seedResult = await seedDatabase({
        customClient: client,
      });
      generatedProducerPassword = seedResult.generatedProducerPassword;

      const auditId = crypto.randomUUID();
      await client.query(
        `INSERT INTO system_audit_logs (id, action, previous_mode, new_mode, executed_by, reason, details)
         VALUES ($1, $2, $3, $4, $5, $6, $7);`,
        [
          auditId,
          'RESET_DATA',
          'PRUEBAS',
          'PRUEBAS',
          user.name || user.dni,
          reason,
          'Restablecimiento de datos iniciales en Modo Pruebas: recargados N=14 productores y evaluaciones base.',
        ]
      );
    }

    const snapshot = await buildSnapshot(client, user);

    return c.json({
      ok: true,
      mode: currentMode,
      snapshot,
      generatedProducerPassword,
      message: `Datos restablecidos exitosamente al estado inicial de ${currentMode}.`,
    });
  });
});

// 4. Conmutar modo de mantenimiento (POST /api/system/maintenance)
systemRouter.post('/maintenance', async (c) => {
  const user = await requireAdminUser(c);
  if (!user) {
    return c.json({ ok: false, error: 'Acceso restringido a administradores' }, 403);
  }

  const body = (await c.req.json().catch(() => null)) as MaintenanceModeRequest | null;
  let isMaintenanceMode: boolean;
  if (body?.isMaintenanceMode !== undefined) {
    isMaintenanceMode = Boolean(body.isMaintenanceMode);
  } else if (body?.enabled !== undefined) {
    isMaintenanceMode = Boolean(body.enabled);
  } else {
    isMaintenanceMode = true;
  }

  const maintenanceMessage = body?.message?.trim() || '';
  const reason =
    body?.reason?.trim() ||
    (isMaintenanceMode
      ? 'Modo de mantenimiento activado por administrador'
      : 'Modo de mantenimiento desactivado por administrador');

  return withTx(async (client) => {
    await ensureAuditLogsTable(client);

    const updatedSettings = await updateSystemSettings(
      {
        maintenance_mode: isMaintenanceMode,
        maintenance_message: maintenanceMessage,
        updated_by: user.name || user.dni,
      },
      client
    );

    // Obtener modo actual para el log de auditoría
    const lastLogRes = await client.query(
      `SELECT new_mode FROM system_audit_logs ORDER BY created_at DESC LIMIT 1`
    );
    let currentMode: SystemMode;
    if (lastLogRes.rows.length > 0) {
      currentMode = (lastLogRes.rows[0]?.new_mode as SystemMode) || 'PRUEBAS';
    } else {
      const prodCountRes = await client.query('SELECT COUNT(*) as count FROM producers');
      const count = Number(prodCountRes.rows[0]?.count || 0);
      currentMode = count > 0 ? 'PRUEBAS' : 'PRODUCCION';
    }

    const auditId = crypto.randomUUID();
    await client.query(
      `INSERT INTO system_audit_logs (id, action, previous_mode, new_mode, executed_by, reason, details)
       VALUES ($1, $2, $3, $4, $5, $6, $7);`,
      [
        auditId,
        'MAINTENANCE_TOGGLE',
        currentMode,
        currentMode,
        user.name || user.dni,
        reason,
        isMaintenanceMode
          ? `Modo de mantenimiento ACTIVADO. Mensaje preventivo: "${maintenanceMessage || 'Sin mensaje'}"`
          : 'Modo de mantenimiento DESACTIVADO.',
      ]
    );

    return c.json({
      ok: true,
      isMaintenanceMode: updatedSettings.maintenance_mode,
      maintenanceMessage: updatedSettings.maintenance_message,
      message: `Modo de mantenimiento ${isMaintenanceMode ? 'activado' : 'desactivado'} exitosamente.`,
    });
  });
});

// 5. Consultar estado del modo de mantenimiento y entorno (GET /api/system/maintenance)
systemRouter.get('/maintenance', async (c) => {
  const settings = await getSystemSettings();
  return c.json({
    ok: true,
    systemMode: settings.system_mode,
    isMaintenanceMode: settings.maintenance_mode,
    maintenanceMessage: settings.maintenance_message,
  });
});
