// server/tests/maintenance.test.ts
// Pruebas unitarias e integración para contratos de sistema, persistencia y modo de mantenimiento

import { describe, expect, it, beforeEach, afterAll } from 'bun:test';
import { app } from '../src/index';
import {
  setCustomWithTx,
  getSystemSettings,
  updateSystemSettings,
  type IDbClient,
} from '../src/db';
import type {
  SystemMode,
  SystemConfigState,
  SystemAuditLog,
  MaintenanceModeRequest,
  SwitchModeRequest,
  ResetDataRequest,
  SnapshotConfig,
  User,
} from '../../packages/contracts/src';

class MockMaintenanceDb implements IDbClient {
  systemSettings = {
    id: 'default',
    maintenance_mode: false,
    maintenance_message: '',
    updated_at: new Date().toISOString(),
    updated_by: 'system',
  };
  systemAuditLogs: any[] = [];
  users: any[] = [];
  sessions: any[] = [];
  producers: any[] = [];
  parcels: any[] = [];
  lots: any[] = [];
  activities: any[] = [];
  evidences: any[] = [];
  appliedActions = new Set<string>();

  async query(queryText: string, values: any[] = []): Promise<any> {
    const q = queryText.replace(/\s+/g, ' ').trim().toUpperCase();

    // Transacciones
    if (
      q === 'BEGIN' ||
      q === 'COMMIT' ||
      q === 'ROLLBACK' ||
      q.startsWith('SAVEPOINT') ||
      q.startsWith('RELEASE SAVEPOINT') ||
      q.startsWith('ROLLBACK TO SAVEPOINT')
    ) {
      return { rowCount: 0, rows: [] };
    }

    // DDL
    if (
      q.includes('CREATE TABLE IF NOT EXISTS SYSTEM_SETTINGS') ||
      q.includes('CREATE TABLE IF NOT EXISTS SYSTEM_AUDIT_LOGS')
    ) {
      return { rowCount: 0, rows: [] };
    }
    if (q.includes('INSERT INTO SYSTEM_SETTINGS')) {
      return { rowCount: 1, rows: [] };
    }

    // SESIONES Y AUTENTICACION
    if (q.includes('SELECT U.ID, U.DNI, U.NAME, U.PHONE, U.ROLE')) {
      const token = values[0];
      const sess = this.sessions.find((s) => s.token === token);
      if (!sess) return { rowCount: 0, rows: [] };
      const u = this.users.find((user) => user.id === sess.user_id && user.is_active);
      if (!u) return { rowCount: 0, rows: [] };
      return {
        rowCount: 1,
        rows: [
          {
            id: u.id,
            dni: u.dni,
            name: u.name,
            phone: u.phone,
            role: u.role,
            isActive: u.is_active,
            mustChangePassword: false,
            createdAt: u.created_at,
          },
        ],
      };
    }

    // SYSTEM_SETTINGS
    if (
      q.includes("FROM SYSTEM_SETTINGS WHERE ID = 'DEFAULT'") ||
      (q.includes('FROM SYSTEM_SETTINGS') && q.includes('MAINTENANCE_MODE'))
    ) {
      return {
        rowCount: 1,
        rows: [
          {
            id: this.systemSettings.id,
            maintenance_mode: this.systemSettings.maintenance_mode,
            maintenance_message: this.systemSettings.maintenance_message,
            updated_at: this.systemSettings.updated_at,
            updated_by: this.systemSettings.updated_by,
          },
        ],
      };
    }
    if (q.includes('UPDATE SYSTEM_SETTINGS')) {
      this.systemSettings.maintenance_mode = Boolean(values[0]);
      this.systemSettings.maintenance_message = String(values[1] || '');
      this.systemSettings.updated_by = values[2] || 'test-admin';
      this.systemSettings.updated_at = new Date().toISOString();
      return { rowCount: 1, rows: [] };
    }

    // SYSTEM_AUDIT_LOGS
    if (q.includes('INSERT INTO SYSTEM_AUDIT_LOGS')) {
      this.systemAuditLogs.unshift({
        id: values[0],
        action: values[1],
        previous_mode: values[2],
        new_mode: values[3],
        executed_by: values[4],
        reason: values[5],
        details: values[6],
        created_at: new Date().toISOString(),
      });
      return { rowCount: 1, rows: [] };
    }
    if (q.includes('FROM SYSTEM_AUDIT_LOGS') && q.includes('ORDER BY CREATED_AT DESC LIMIT 1')) {
      return {
        rowCount: this.systemAuditLogs.length > 0 ? 1 : 0,
        rows: this.systemAuditLogs.length > 0 ? [this.systemAuditLogs[0]] : [],
      };
    }
    if (q.includes('FROM SYSTEM_AUDIT_LOGS')) {
      const rows = this.systemAuditLogs.map((l) => ({
        id: l.id,
        action: l.action,
        previousMode: l.previous_mode,
        newMode: l.new_mode,
        timestamp: l.created_at,
        executedBy: l.executed_by,
        reason: l.reason,
        details: l.details,
      }));
      return { rowCount: rows.length, rows };
    }

    // CONTEOS Y PRODUCERS
    if (q.includes('SELECT COUNT(*) AS COUNT FROM PRODUCERS')) {
      return { rowCount: 1, rows: [{ count: this.producers.length }] };
    }
    if (q.includes('FROM PRODUCERS WHERE USER_ID = $1')) {
      const p = this.producers.find((pr) => pr.user_id === values[0]);
      return { rowCount: p ? 1 : 0, rows: p ? [p] : [] };
    }
    if (q.includes('FROM PRODUCERS')) {
      return { rowCount: this.producers.length, rows: this.producers };
    }
    if (q.includes('FROM PARCELS')) {
      return { rowCount: this.parcels.length, rows: this.parcels };
    }
    if (q.includes('FROM LOTS')) {
      return { rowCount: this.lots.length, rows: this.lots };
    }
    if (q.includes('FROM ACTIVITIES')) {
      return { rowCount: this.activities.length, rows: this.activities };
    }
    if (q.includes('FROM EVIDENCES')) {
      return { rowCount: this.evidences.length, rows: this.evidences };
    }
    if (q.includes('FROM USERS')) {
      return { rowCount: this.users.length, rows: this.users };
    }

    return { rowCount: 0, rows: [] };
  }
}

describe('Contratos de Sistema y Modo de Mantenimiento', () => {
  let mockDb: MockMaintenanceDb;

  const adminToken = 'admin-auth-token-12345';
  const prodToken = 'producer-auth-token-67890';

  const adminUser: User = {
    id: 'aaaa0000-0000-4000-8000-000000000001',
    dni: '10000001',
    name: 'Ing. Administrador Agrícola',
    role: 'admin',
    isActive: true,
    createdAt: new Date().toISOString(),
  };

  const prodUser: User = {
    id: 'bbbb0000-0000-4000-8000-000000000002',
    dni: '20000002',
    name: 'Don Fortunato Quispe',
    role: 'productor',
    isActive: true,
    createdAt: new Date().toISOString(),
  };

  beforeEach(() => {
    mockDb = new MockMaintenanceDb();
    setCustomWithTx(async (cb) => cb(mockDb));

    // Seed users
    mockDb.users.push(
      {
        id: adminUser.id,
        dni: adminUser.dni,
        name: adminUser.name,
        phone: '987654321',
        role: adminUser.role,
        is_active: true,
        created_at: new Date().toISOString(),
      },
      {
        id: prodUser.id,
        dni: prodUser.dni,
        name: prodUser.name,
        phone: '984112233',
        role: prodUser.role,
        is_active: true,
        created_at: new Date().toISOString(),
      }
    );

    // Seed sessions
    mockDb.sessions.push(
      {
        token: adminToken,
        user_id: adminUser.id,
        expires_at: new Date(Date.now() + 86400000).toISOString(),
      },
      {
        token: prodToken,
        user_id: prodUser.id,
        expires_at: new Date(Date.now() + 86400000).toISOString(),
      }
    );

    // Seed producer entity
    mockDb.producers.push({
      id: '11110000-0000-4000-8000-000000000001',
      user_id: prodUser.id,
      community: 'Huancas',
      sector: 'Chuspi',
      status: 'ACTIVO',
      created_at: new Date().toISOString(),
    });
  });

  describe('1. Exportaciones de @agronex/contracts/src/index.ts y system.ts', () => {
    it('debe exportar todos los contratos de system.ts desde index.ts (evitando TS2305)', () => {
      const mode: SystemMode = 'PRUEBAS';
      expect(mode).toBe('PRUEBAS');

      const req: MaintenanceModeRequest = {
        enabled: true,
        isMaintenanceMode: true,
        message: 'Mantenimiento preventivo por actualización del sistema',
        reason: 'Parche de seguridad',
      };
      expect(req.enabled).toBe(true);
      expect(req.isMaintenanceMode).toBe(true);
      expect(req.message).toBeDefined();

      const switchReq: SwitchModeRequest = {
        mode: 'PRODUCCION',
        reason: 'Pase a producción limpia',
      };
      expect(switchReq.mode).toBe('PRODUCCION');

      const resetReq: ResetDataRequest = {
        confirmToken: 'RESET_CONFIRM',
      };
      expect(resetReq.confirmToken).toBe('RESET_CONFIRM');
    });

    it('SnapshotConfig debe soportar isMaintenanceMode, maintenanceMessage y systemMode', () => {
      const cfg: SnapshotConfig = {
        minDryMatterHass: 21.5,
        publicTraceUrlBase: 'https://agronex.pe/trace/',
        spssExportVersion: '28.0',
        isMaintenanceMode: true,
        maintenanceMessage: 'Servicio en mantenimiento temporal',
        systemMode: 'PRUEBAS',
      };

      expect(cfg.isMaintenanceMode).toBe(true);
      expect(cfg.maintenanceMessage).toBe('Servicio en mantenimiento temporal');
      expect(cfg.systemMode).toBe('PRUEBAS');
    });
  });

  describe('2. Persistencia en Base de Datos (server/src/db.ts)', () => {
    it('getSystemSettings retorna valores por defecto cuando no hay registros', async () => {
      const settings = await getSystemSettings(mockDb);
      expect(settings.maintenance_mode).toBe(false);
      expect(settings.maintenance_message).toBe('');
    });

    it('updateSystemSettings persiste maintenance_mode y maintenance_message', async () => {
      const updated = await updateSystemSettings(
        {
          maintenance_mode: true,
          maintenance_message: 'Mantenimiento programado para las 20:00 UTC',
          updated_by: 'Administrador',
        },
        mockDb
      );

      expect(updated.maintenance_mode).toBe(true);
      expect(updated.maintenance_message).toBe('Mantenimiento programado para las 20:00 UTC');

      const fetched = await getSystemSettings(mockDb);
      expect(fetched.maintenance_mode).toBe(true);
      expect(fetched.maintenance_message).toBe('Mantenimiento programado para las 20:00 UTC');
    });

    it('updateSystemSettings permite desactivar el modo de mantenimiento', async () => {
      await updateSystemSettings(
        {
          maintenance_mode: true,
          maintenance_message: 'En mantenimiento',
        },
        mockDb
      );

      const turnedOff = await updateSystemSettings(
        {
          maintenance_mode: false,
          maintenance_message: '',
        },
        mockDb
      );

      expect(turnedOff.maintenance_mode).toBe(false);
      const fetched = await getSystemSettings(mockDb);
      expect(fetched.maintenance_mode).toBe(false);
    });
  });

  describe('3. Endpoints de Sistema (server/src/routes/system.ts)', () => {
    it('POST /api/system/maintenance rechaza solicitudes sin token o con rol productor (403)', async () => {
      // Sin token
      const noAuthRes = await app.request('/api/system/maintenance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: true }),
      });
      expect(noAuthRes.status).toBe(403);

      // Con token de productor
      const prodRes = await app.request('/api/system/maintenance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-AGRO-Token': prodToken,
        },
        body: JSON.stringify({ enabled: true }),
      });
      expect(prodRes.status).toBe(403);
    });

    it('POST /api/system/maintenance permite a un admin activar el modo de mantenimiento y genera log de auditoría', async () => {
      const res = await app.request('/api/system/maintenance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-AGRO-Token': adminToken,
        },
        body: JSON.stringify({
          enabled: true,
          message: 'Actualización técnica de servidores en curso',
          reason: 'Mantenimiento preventivo de base de datos',
        }),
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.ok).toBe(true);
      expect(json.isMaintenanceMode).toBe(true);
      expect(json.maintenanceMessage).toBe('Actualización técnica de servidores en curso');

      // Verifica log de auditoría
      expect(mockDb.systemAuditLogs.length).toBeGreaterThan(0);
      const lastAudit = mockDb.systemAuditLogs[0];
      expect(lastAudit.action).toBe('MAINTENANCE_TOGGLE');
      expect(lastAudit.details).toContain('ACTIVADO');
    });

    it('POST /api/system/maintenance permite desactivar el modo de mantenimiento', async () => {
      // Primero activar
      mockDb.systemSettings.maintenance_mode = true;
      mockDb.systemSettings.maintenance_message = 'Aviso activo';

      const res = await app.request('/api/system/maintenance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-AGRO-Token': adminToken,
        },
        body: JSON.stringify({
          enabled: false,
          isMaintenanceMode: false,
          message: '',
          reason: 'Mantenimiento finalizado con éxito',
        }),
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.ok).toBe(true);
      expect(json.isMaintenanceMode).toBe(false);

      const lastAudit = mockDb.systemAuditLogs[0];
      expect(lastAudit.details).toContain('DESACTIVADO');
    });

    it('GET /api/system/maintenance expone el estado actual del modo de mantenimiento', async () => {
      mockDb.systemSettings.maintenance_mode = true;
      mockDb.systemSettings.maintenance_message = 'Mantenimiento en curso';

      const res = await app.request('/api/system/maintenance');
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.ok).toBe(true);
      expect(json.isMaintenanceMode).toBe(true);
      expect(json.maintenanceMessage).toBe('Mantenimiento en curso');
    });

    it('GET /api/system/config incluye isMaintenanceMode y maintenanceMessage', async () => {
      mockDb.systemSettings.maintenance_mode = true;
      mockDb.systemSettings.maintenance_message = 'Servidores en mantenimiento';

      const res = await app.request('/api/system/config', {
        headers: {
          'X-AGRO-Token': adminToken,
        },
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.ok).toBe(true);
      expect(json.data.isMaintenanceMode).toBe(true);
      expect(json.data.maintenanceMessage).toBe('Servidores en mantenimiento');
    });
  });

  describe('4. Sincronización Segura durante Mantenimiento (server/src/routes/sync.ts - VAL-ADMIN-SETTINGS-002)', () => {
    it('responde con código 503 y MAINTENANCE_MODE cuando un productor intenta sincronizar en mantenimiento', async () => {
      // Activar mantenimiento
      mockDb.systemSettings.maintenance_mode = true;
      mockDb.systemSettings.maintenance_message = 'Mantenimiento en progreso. Mutaciones pausadas.';

      const res = await app.request('/api/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-AGRO-Token': prodToken,
        },
        body: JSON.stringify({
          actions: [],
        }),
      });

      expect(res.status).toBe(503);
      const json = await res.json();
      expect(json.ok).toBe(false);
      expect(json.code).toBe('MAINTENANCE_MODE');
      expect(json.errorCode).toBe('MAINTENANCE_MODE');
      expect(json.isMaintenanceMode).toBe(true);
      expect(json.error).toContain('Mantenimiento en progreso');
    });

    it('un administrador puede sincronizar exitosamente incluso durante modo de mantenimiento', async () => {
      // Activar mantenimiento
      mockDb.systemSettings.maintenance_mode = true;
      mockDb.systemSettings.maintenance_message = 'Mantenimiento preventivo.';

      const res = await app.request('/api/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-AGRO-Token': adminToken,
        },
        body: JSON.stringify({
          actions: [],
        }),
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.ok).toBe(true);
      expect(json.snapshot).toBeDefined();
      expect(json.snapshot.config.isMaintenanceMode).toBe(true);
      expect(json.snapshot.config.maintenanceMessage).toBe('Mantenimiento preventivo.');
    });

    it('cuando el modo de mantenimiento está desactivado, el productor sincroniza normalmente con 200', async () => {
      mockDb.systemSettings.maintenance_mode = false;
      mockDb.systemSettings.maintenance_message = '';

      const res = await app.request('/api/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-AGRO-Token': prodToken,
        },
        body: JSON.stringify({
          actions: [],
        }),
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.ok).toBe(true);
      expect(json.snapshot).toBeDefined();
      expect(json.snapshot.config.isMaintenanceMode).toBe(false);
    });
  });

  afterAll(() => {
    setCustomWithTx(null);
  });
});

