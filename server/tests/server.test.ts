// server/tests/server.test.ts
// Pruebas Unitarias e Integración para Backend VPS (Bun + Hono + PostgreSQL 17)

import { describe, expect, it, beforeEach } from 'bun:test';
import { app } from '../src/index';
import { setCustomWithTx, type IDbClient } from '../src/db';
import { processClientAction } from '../src/sync/actions';
import { buildSnapshot } from '../src/sync/snapshot';
import { SPSS_SYNTAX_CONTENT } from '../src/routes/export';
import type { User, ClientAction } from '../../packages/contracts/src';
import { getTodayLimaKey } from '../../packages/contracts/src';

// ====================================================================
// Mock In-Memory Database Client Emulating PostgreSQL 17 Tables
// ====================================================================
class MockPgDatabase implements IDbClient {
  appliedActions = new Set<string>();
  users: any[] = [];
  sessions: any[] = [];
  producers: any[] = [];
  parcels: any[] = [];
  lots: any[] = [];
  activities: any[] = [];
  evidences: any[] = [];
  researchAssessments: any[] = [];

  async query(queryText: string, values: any[] = []): Promise<any> {
    const q = queryText.replace(/\s+/g, ' ').trim().toUpperCase();

    // 1. Transaction markers
    if (q === 'BEGIN' || q === 'COMMIT' || q === 'ROLLBACK') {
      return { rowCount: 0, rows: [] };
    }

    // 2. APPLIED_ACTIONS
    if (q.includes('SELECT 1 FROM APPLIED_ACTIONS WHERE ID = $1')) {
      const exists = this.appliedActions.has(values[0]);
      return { rowCount: exists ? 1 : 0, rows: exists ? [{ '?column?': 1 }] : [] };
    }
    if (q.includes('INSERT INTO APPLIED_ACTIONS')) {
      this.appliedActions.add(values[0]);
      return { rowCount: 1, rows: [] };
    }

    // 3. SESSIONS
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
            createdAt: u.created_at,
          },
        ],
      };
    }
    if (q.includes('INSERT INTO SESSIONS')) {
      this.sessions.push({
        token: values[0],
        user_id: values[1],
        expires_at: values[2],
      });
      return { rowCount: 1, rows: [] };
    }

    // 4. USERS
    if (q.includes('SELECT ID, DNI, PASSWORD_HASH')) {
      const dni = values[0];
      const u = this.users.find((user) => user.dni === dni && user.is_active);
      if (!u) return { rowCount: 0, rows: [] };
      return {
        rowCount: 1,
        rows: [
          {
            id: u.id,
            dni: u.dni,
            password_hash: u.password_hash,
            name: u.name,
            phone: u.phone,
            role: u.role,
            isActive: u.is_active,
            createdAt: u.created_at,
          },
        ],
      };
    }

    // 5. PRODUCERS
    if (q.includes('SELECT ID FROM PRODUCERS WHERE USER_ID = $1')) {
      const prod = this.producers.find((p) => p.user_id === values[0]);
      return { rowCount: prod ? 1 : 0, rows: prod ? [prod] : [] };
    }
    if (q.includes('FROM PRODUCERS P') && q.includes('WHERE P.USER_ID = $1')) {
      const prod = this.producers.find((p) => p.user_id === values[0]);
      if (!prod) return { rowCount: 0, rows: [] };
      const u = this.users.find((user) => user.id === prod.user_id);
      return {
        rowCount: 1,
        rows: [
          {
            id: prod.id,
            userId: prod.user_id,
            dni: u?.dni,
            fullName: u?.name,
            phone: u?.phone || '',
            community: prod.community,
            sector: prod.sector,
            totalParcels: this.parcels.filter((p) => p.producer_id === prod.id).length,
            status: prod.status,
            createdAt: prod.created_at,
          },
        ],
      };
    }
    if (q.includes('FROM PRODUCERS P') && q.includes('JOIN USERS U')) {
      const rows = this.producers.map((prod) => {
        const u = this.users.find((user) => user.id === prod.user_id);
        return {
          id: prod.id,
          userId: prod.user_id,
          dni: u?.dni,
          fullName: u?.name,
          phone: u?.phone || '',
          community: prod.community,
          sector: prod.sector,
          totalParcels: this.parcels.filter((p) => p.producer_id === prod.id).length,
          status: prod.status,
          createdAt: prod.created_at,
        };
      });
      return { rowCount: rows.length, rows };
    }

    // 6. PARCELS
    if (q.includes('INSERT INTO PARCELS')) {
      this.parcels.push({
        id: values[0],
        producer_id: values[1],
        name: values[2],
        latitude: values[3],
        longitude: values[4],
        altitude_msnm: values[5],
        total_area_m2: values[6],
        irrigation_type: values[7],
        status: values[8],
        created_at: new Date().toISOString(),
      });
      return { rowCount: 1, rows: [] };
    }
    if (q.includes('FROM PARCELS WHERE PRODUCER_ID = $1')) {
      const rows = this.parcels
        .filter((p) => p.producer_id === values[0])
        .map((p) => ({
          id: p.id,
          producerId: p.producer_id,
          name: p.name,
          latitude: p.latitude,
          longitude: p.longitude,
          altitudeMsnm: p.altitude_msnm,
          totalAreaM2: p.total_area_m2,
          irrigationType: p.irrigation_type,
          status: p.status,
          createdAt: p.created_at,
        }));
      return { rowCount: rows.length, rows };
    }
    if (q.includes('FROM PARCELS')) {
      const rows = this.parcels.map((p) => ({
        id: p.id,
        producerId: p.producer_id,
        name: p.name,
        latitude: p.latitude,
        longitude: p.longitude,
        altitudeMsnm: p.altitude_msnm,
        totalAreaM2: p.total_area_m2,
        irrigationType: p.irrigation_type,
        status: p.status,
        createdAt: p.created_at,
      }));
      return { rowCount: rows.length, rows };
    }

    // 7. LOTS
    if (q.includes('SELECT PRODUCER_ID FROM LOTS WHERE ID = $1')) {
      const lot = this.lots.find((l) => l.id === values[0]);
      return { rowCount: lot ? 1 : 0, rows: lot ? [{ producer_id: lot.producer_id }] : [] };
    }
    if (q.includes('INSERT INTO LOTS')) {
      this.lots.push({
        id: values[0],
        parcel_id: values[1],
        producer_id: values[2],
        code: values[3],
        variety: values[4],
        rootstock: values[5],
        tree_count: values[6],
        year_planted: values[7],
        area_m2: values[8],
        qr_token: values[9],
        is_public_trace_active: values[10],
        status: values[11],
        created_at: new Date().toISOString(),
      });
      return { rowCount: 1, rows: [] };
    }
    if (q.includes('UPDATE LOTS SET STATUS = $1 WHERE ID = $2')) {
      const lot = this.lots.find((l) => l.id === values[1]);
      if (lot) lot.status = values[0];
      return { rowCount: lot ? 1 : 0, rows: [] };
    }
    if (q.includes('FROM LOTS WHERE PRODUCER_ID = $1')) {
      const rows = this.lots
        .filter((l) => l.producer_id === values[0])
        .map((l) => ({
          id: l.id,
          parcelId: l.parcel_id,
          producerId: l.producer_id,
          code: l.code,
          variety: l.variety,
          rootstock: l.rootstock,
          treeCount: l.tree_count,
          yearPlanted: l.year_planted,
          areaM2: l.area_m2,
          qrToken: l.qr_token,
          isPublicTraceActive: l.is_public_trace_active,
          status: l.status,
          createdAt: l.created_at,
        }));
      return { rowCount: rows.length, rows };
    }
    if (q.includes('WHERE L.QR_TOKEN = $1')) {
      const lot = this.lots.find((l) => l.qr_token === values[0] && l.is_public_trace_active);
      if (!lot) return { rowCount: 0, rows: [] };
      const parc = this.parcels.find((p) => p.id === lot.parcel_id);
      const prod = this.producers.find((p) => p.id === lot.producer_id);
      const u = this.users.find((user) => user.id === prod?.user_id);
      return {
        rowCount: 1,
        rows: [
          {
            id: lot.id,
            code: lot.code,
            variety: lot.variety,
            rootstock: lot.rootstock,
            treeCount: lot.tree_count,
            yearPlanted: lot.year_planted,
            areaM2: lot.area_m2,
            status: lot.status,
            createdAt: lot.created_at,
            parcelId: parc?.id,
            parcelName: parc?.name,
            latitude: parc?.latitude,
            longitude: parc?.longitude,
            altitudeMsnm: parc?.altitude_msnm,
            irrigationType: parc?.irrigation_type,
            producerId: prod?.id,
            community: prod?.community,
            sector: prod?.sector,
            producerName: u?.name,
          },
        ],
      };
    }
    if (q.includes('FROM LOTS')) {
      const rows = this.lots.map((l) => ({
        id: l.id,
        parcelId: l.parcel_id,
        producerId: l.producer_id,
        code: l.code,
        variety: l.variety,
        rootstock: l.rootstock,
        treeCount: l.tree_count,
        yearPlanted: l.year_planted,
        areaM2: l.area_m2,
        qrToken: l.qr_token,
        isPublicTraceActive: l.is_public_trace_active,
        status: l.status,
        createdAt: l.created_at,
      }));
      return { rowCount: rows.length, rows };
    }

    // 8. ACTIVITIES
    if (q.includes('INSERT INTO ACTIVITIES')) {
      this.activities.push({
        id: values[0],
        lot_id: values[1],
        producer_id: values[2],
        type: values[3],
        date: values[4],
        description: values[5],
        specific_data: JSON.parse(values[6]),
        is_audited: false,
        created_at: new Date().toISOString(),
        deleted_at: null,
        deleted_by: null,
        delete_reason: null,
      });
      return { rowCount: 1, rows: [] };
    }
    if (q.includes('UPDATE ACTIVITIES SET DELETED_AT = NOW()')) {
      const act = this.activities.find((a) => a.id === values[0]);
      if (act) {
        act.deleted_at = new Date().toISOString();
        act.deleted_by = values[1];
        act.delete_reason = values[2];
        return { rowCount: 1, rows: [act] };
      }
      return { rowCount: 0, rows: [] };
    }
    if (q.includes('SELECT ID, PRODUCER_ID, IS_AUDITED, DELETED_AT FROM ACTIVITIES WHERE ID = $1')) {
      const act = this.activities.find((a) => a.id === values[0]);
      if (!act) return { rowCount: 0, rows: [] };
      return {
        rowCount: 1,
        rows: [
          {
            id: act.id,
            producer_id: act.producer_id,
            is_audited: act.is_audited,
            deleted_at: act.deleted_at,
          },
        ],
      };
    }
    if (q.includes('FROM ACTIVITIES') && q.includes('LOT_ID = $1') && q.includes('DELETED_AT IS NULL')) {
      const rows = this.activities
        .filter((a) => a.lot_id === values[0] && !a.deleted_at)
        .map((a) => ({
          id: a.id,
          type: a.type,
          date: a.date,
          description: a.description,
          specificData: a.specific_data,
          isAudited: a.is_audited,
          createdAt: a.created_at,
        }));
      return { rowCount: rows.length, rows };
    }
    if (q.includes('FROM ACTIVITIES WHERE LOT_ID = $1')) {
      const rows = this.activities
        .filter((a) => a.lot_id === values[0])
        .map((a) => ({
          id: a.id,
          type: a.type,
          date: a.date,
          description: a.description,
          specificData: a.specific_data,
          isAudited: a.is_audited,
          createdAt: a.created_at,
        }));
      return { rowCount: rows.length, rows };
    }
    if (q.includes('FROM ACTIVITIES A') && q.includes('WHERE A.PRODUCER_ID = $1')) {
      const rows = this.activities
        .filter((a) => a.producer_id === values[0] && !a.deleted_at)
        .map((a) => ({
          id: a.id,
          lotId: a.lot_id,
          producerId: a.producer_id,
          type: a.type,
          date: a.date,
          description: a.description,
          specificData: a.specific_data,
          evidenceCount: this.evidences.filter((e) => e.activity_id === a.id).length,
          isAudited: a.is_audited,
          createdAt: a.created_at,
        }));
      return { rowCount: rows.length, rows };
    }
    if (q.includes('FROM ACTIVITIES')) {
      const rows = this.activities.map((a) => ({
        id: a.id,
        lotId: a.lot_id,
        producerId: a.producer_id,
        type: a.type,
        date: a.date,
        description: a.description,
        specificData: a.specific_data,
        evidenceCount: this.evidences.filter((e) => e.activity_id === a.id).length,
        isAudited: a.is_audited,
        createdAt: a.created_at,
        deletedAt: a.deleted_at || undefined,
        deletedBy: a.deleted_by || undefined,
        deleteReason: a.delete_reason || undefined,
      }));
      return { rowCount: rows.length, rows };
    }

    // 9. EVIDENCES
    if (q.includes('INSERT INTO EVIDENCES')) {
      this.evidences.push({
        id: values[0],
        activity_id: values[1],
        lot_id: values[2],
        remote_url: values[3],
        caption: values[4],
        captured_at: new Date().toISOString(),
      });
      return { rowCount: 1, rows: [] };
    }
    if (q.includes('FROM EVIDENCES') && q.includes('JOIN ACTIVITIES A')) {
      const rows = this.evidences
        .filter((e) => {
          const act = this.activities.find((a) => a.id === e.activity_id);
          const actActive = act && !act.deleted_at;
          const matchLot = q.includes('E.LOT_ID = $1') ? e.lot_id === values[0] : true;
          const matchProd = q.includes('A.PRODUCER_ID = $1') ? act?.producer_id === values[0] : true;
          return actActive && matchLot && matchProd;
        })
        .map((e) => ({
          id: e.id,
          activityId: e.activity_id,
          lotId: e.lot_id,
          remoteUrl: e.remote_url,
          caption: e.caption,
          capturedAt: e.captured_at,
        }));
      return { rowCount: rows.length, rows };
    }
    if (q.includes('FROM EVIDENCES') && q.includes('WHERE LOT_ID = $1')) {
      const rows = this.evidences
        .filter((e) => e.lot_id === values[0])
        .map((e) => ({
          id: e.id,
          activityId: e.activity_id,
          remoteUrl: e.remote_url,
          caption: e.caption,
          capturedAt: e.captured_at,
        }));
      return { rowCount: rows.length, rows };
    }
    if (q.includes('FROM EVIDENCES')) {
      return { rowCount: this.evidences.length, rows: this.evidences };
    }

    // 10. RESEARCH ASSESSMENTS
    if (q.includes('INSERT INTO RESEARCH_ASSESSMENTS')) {
      this.researchAssessments.push({
        id: values[0],
        producer_id: values[1],
        instrument_type: values[2],
        phase: values[3],
        responses: JSON.parse(values[4]),
        total_score: values[5],
        evaluated_by: values[6],
        evaluated_at: new Date().toISOString(),
      });
      return { rowCount: 1, rows: [] };
    }
    if (q.includes('FROM RESEARCH_ASSESSMENTS')) {
      return { rowCount: this.researchAssessments.length, rows: this.researchAssessments };
    }

    return { rowCount: 0, rows: [] };
  }
}

describe('FASE 2: Backend VPS y Base de Datos (Bun + Hono + PostgreSQL 17)', () => {
  let mockDb: MockPgDatabase;

  const adminUserId = 'aaaa0000-0000-4000-8000-000000000001';
  const prodUserId = 'bbbb0000-0000-4000-8000-000000000002';
  const otherProdUserId = 'cccc0000-0000-4000-8000-000000000003';

  const producer1Id = 'prod0000-0000-4000-8000-000000000001';
  const otherProducerId = 'prod0000-0000-4000-8000-000000000002';

  const parcel1Id = 'parc0000-0000-4000-8000-000000000001';
  const lot1Id = 'lot00000-0000-4000-8000-000000000001';
  const qrToken1 = 'qr000000-0000-4000-8000-000000000001';

  const adminUser: User = {
    id: adminUserId,
    dni: '10000001',
    name: 'Ing. Administrador Agrícola',
    role: 'admin',
    isActive: true,
    createdAt: new Date().toISOString(),
  };

  const productorUser: User = {
    id: prodUserId,
    dni: '20000002',
    name: 'Don Fortunato Quispe',
    role: 'productor',
    isActive: true,
    createdAt: new Date().toISOString(),
  };

  beforeEach(() => {
    mockDb = new MockPgDatabase();
    setCustomWithTx(async (cb) => cb(mockDb));

    // Seed Usuarios
    mockDb.users.push(
      {
        id: adminUserId,
        dni: '10000001',
        password_hash: 'agronex2026',
        name: 'Ing. Administrador Agrícola',
        phone: '987654321',
        role: 'admin',
        is_active: true,
        created_at: new Date().toISOString(),
      },
      {
        id: prodUserId,
        dni: '20000002',
        password_hash: 'agronex2026',
        name: 'Don Fortunato Quispe',
        phone: '984112233',
        role: 'productor',
        is_active: true,
        created_at: new Date().toISOString(),
      }
    );

    // Seed Padrón
    mockDb.producers.push({
      id: producer1Id,
      user_id: prodUserId,
      community: 'Huancas',
      sector: 'Chuspi',
      status: 'ACTIVO',
      created_at: new Date().toISOString(),
    });

    // Seed Parcela
    mockDb.parcels.push({
      id: parcel1Id,
      producer_id: producer1Id,
      name: 'Parcela Los Paltos',
      latitude: -13.582,
      longitude: -73.345,
      altitude_msnm: 2850,
      total_area_m2: 8000,
      irrigation_type: 'GOTEO',
      status: 'ACTIVA',
      created_at: new Date().toISOString(),
    });

    // Seed Lote
    mockDb.lots.push({
      id: lot1Id,
      parcel_id: parcel1Id,
      producer_id: producer1Id,
      code: 'LOTE-AND-001',
      variety: 'HASS',
      rootstock: 'Topa Topa',
      tree_count: 140,
      year_planted: 2020,
      area_m2: 4000,
      qr_token: qrToken1,
      is_public_trace_active: true,
      status: 'ACTIVO',
      created_at: new Date().toISOString(),
    });
  });

  describe('Deduplicación e Idempotencia Estricta (applied_actions)', () => {
    it('debe ejecutar una acción la primera vez y registrarla en applied_actions', async () => {
      const actionId = 'act00000-0000-4000-8000-000000000001';
      const action: ClientAction = {
        id: actionId,
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: lot1Id,
          producerId: producer1Id,
          type: 'RIEGO',
          date: getTodayLimaKey(),
          description: 'Riego por goteo 4 horas',
          specificData: {
            method: 'GOTEO',
            durationHours: 4,
          },
        },
      };

      const res = await processClientAction(mockDb, action, productorUser);
      expect(res.ok).toBe(true);
      expect(mockDb.appliedActions.has(actionId)).toBe(true);
      expect(mockDb.activities.length).toBe(1);
    });

    it('debe ser idempotente: si la acción ya fue aplicada, retorna ok sin re-insertar', async () => {
      const actionId = 'act00000-0000-4000-8000-000000000002';
      const action: ClientAction = {
        id: actionId,
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: lot1Id,
          producerId: producer1Id,
          type: 'FERTILIZACION',
          date: getTodayLimaKey(),
          description: 'Abonamiento orgánico',
          specificData: {
            fertilizerName: 'Compost + Guano',
            fertilizerType: 'ORGANICO',
            doseKg: 300,
            applicationMethod: 'AL_SUELO',
          },
        },
      };

      // Primera ejecución
      const res1 = await processClientAction(mockDb, action, productorUser);
      expect(res1.ok).toBe(true);
      expect(mockDb.activities.length).toBe(1);

      // Segunda ejecución (ej. reintento de sync por timeout)
      const res2 = await processClientAction(mockDb, action, productorUser);
      expect(res2.ok).toBe(true);
      // No debe duplicarse en base de datos
      expect(mockDb.activities.length).toBe(1);
    });
  });

  describe('Control de Acceso Basado en Roles (RBAC) en Mutaciones', () => {
    it('un productor NO puede registrar labores en un lote que no le pertenece', async () => {
      const otherLotId = 'lot00000-0000-4000-8000-999999999999';
      mockDb.lots.push({
        id: otherLotId,
        parcel_id: parcel1Id,
        producer_id: otherProducerId, // Lote de otro productor
        code: 'LOTE-AND-002',
        variety: 'HASS',
        rootstock: 'Zutano',
        tree_count: 50,
        year_planted: 2021,
        area_m2: 2000,
        qr_token: crypto.randomUUID(),
        is_public_trace_active: true,
        status: 'ACTIVO',
        created_at: new Date().toISOString(),
      });

      const action: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: otherLotId,
          producerId: otherProducerId,
          type: 'PODA',
          date: getTodayLimaKey(),
          description: 'Poda no autorizada',
          specificData: {
            pruningType: 'MANTENIMIENTO',
            toolsDisinfected: true,
            wasteTreated: true,
          },
        },
      };

      const res = await processClientAction(mockDb, action, productorUser);
      expect(res.ok).toBe(false);
      expect(res.error).toContain('No autorizado');
    });

    it('un productor NO puede crear parcelas ni lotes (reservado para admin)', async () => {
      const actionParcel: ClientAction = {
        id: crypto.randomUUID(),
        type: 'PARCEL_CREATE',
        payload: {
          producerId: producer1Id,
          name: 'Parcela Ilegal',
          latitude: -13.58,
          longitude: -73.34,
          altitudeMsnm: 2900,
          totalAreaM2: 5000,
          irrigationType: 'GRAVEDAD',
          status: 'ACTIVA',
        },
      };

      const res = await processClientAction(mockDb, actionParcel, productorUser);
      expect(res.ok).toBe(false);
      expect(res.error).toContain('Solo administradores');
    });
  });

  describe('ACTIVITY_DELETE: Eliminación Lógica y Trazabilidad Agronómica (Issue #1)', () => {
    const actId = 'act-test-0000-0000-0000-000000000001';
    const evidenceId = 'ev-test-0000-0000-0000-000000000001';

    beforeEach(() => {
      // Registrar una labor agronómica base con evidencia fotográfica
      mockDb.activities.push({
        id: actId,
        lot_id: lot1Id,
        producer_id: producer1Id,
        type: 'RIEGO',
        date: getTodayLimaKey(),
        description: 'Riego por goteo en sector Chuspi',
        specific_data: { method: 'GOTEO', durationHours: 3, volumeM3: 30 },
        is_audited: false,
        created_at: new Date().toISOString(),
        deleted_at: null,
        deleted_by: null,
        delete_reason: null,
      });

      mockDb.evidences.push({
        id: evidenceId,
        activity_id: actId,
        lot_id: lot1Id,
        remote_url: 'https://agronex.pe/evidences/riego_01.jpg',
        caption: 'Goteros operativos en bulbo húmedo',
        captured_at: new Date().toISOString(),
      });
    });

    it('Criterio 1: Motivo obligatorio (>= 5 caracteres, REASON_REQUIRED)', async () => {
      // Sin motivo
      const emptyAction: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ACTIVITY_DELETE',
        payload: { id: actId, reason: '' },
      };
      const resEmpty = await processClientAction(mockDb, emptyAction, productorUser);
      expect(resEmpty.ok).toBe(false);
      expect(resEmpty.error).toBe('REASON_REQUIRED');

      // Motivo menor a 5 caracteres
      const shortAction: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ACTIVITY_DELETE',
        payload: { id: actId, reason: 'abc' },
      };
      const resShort = await processClientAction(mockDb, shortAction, productorUser);
      expect(resShort.ok).toBe(false);
      expect(resShort.error).toBe('REASON_REQUIRED');

      // Motivo de solo espacios
      const whitespaceAction: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ACTIVITY_DELETE',
        payload: { id: actId, reason: '    ' },
      };
      const resWs = await processClientAction(mockDb, whitespaceAction, productorUser);
      expect(resWs.ok).toBe(false);
      expect(resWs.error).toBe('REASON_REQUIRED');
    });

    it('Criterio 2: Persistencia de fila en activities con deleted_at, deleted_by y delete_reason', async () => {
      const validReason = 'Error en digitación de horas de riego';
      const action: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ACTIVITY_DELETE',
        payload: { id: actId, reason: validReason },
      };

      const res = await processClientAction(mockDb, action, productorUser);
      expect(res.ok).toBe(true);

      // La labor NO se borra físicamente
      expect(mockDb.activities.length).toBe(1);
      const row = mockDb.activities.find((a) => a.id === actId);
      expect(row).toBeDefined();
      expect(row.deleted_at).toBeDefined();
      expect(row.deleted_at).not.toBeNull();
      expect(row.deleted_by).toBe(productorUser.id);
      expect(row.delete_reason).toBe(validReason);
    });

    it('Criterio 3: Respuesta idempotente en reintento ({ ok: true })', async () => {
      const action: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ACTIVITY_DELETE',
        payload: { id: actId, reason: 'Labor duplicada en campo' },
      };

      // Primera ejecución
      const res1 = await processClientAction(mockDb, action, productorUser);
      expect(res1.ok).toBe(true);

      // Segunda ejecución (idempotencia)
      const retryAction: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ACTIVITY_DELETE',
        payload: { id: actId, reason: 'Labor duplicada en campo' },
      };
      const res2 = await processClientAction(mockDb, retryAction, productorUser);
      expect(res2.ok).toBe(true);
    });

    it('Criterio 4: Retención de evidencias asociadas en tabla evidences (no ON DELETE CASCADE)', async () => {
      const action: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ACTIVITY_DELETE',
        payload: { id: actId, reason: 'Registro erróneo de riego' },
      };

      await processClientAction(mockDb, action, productorUser);

      // La evidencia fotográfica permanece intacta en la base de datos
      expect(mockDb.evidences.length).toBe(1);
      const ev = mockDb.evidences.find((e) => e.activity_id === actId);
      expect(ev).toBeDefined();
      expect(ev.remote_url).toBe('https://agronex.pe/evidences/riego_01.jpg');
    });

    it('Criterio 5: Bloqueo de eliminación de labores auditadas por productores (AUDITED_LOCKED)', async () => {
      // Marcar la actividad como auditada
      const act = mockDb.activities.find((a) => a.id === actId);
      act.is_audited = true;

      const action: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ACTIVITY_DELETE',
        payload: { id: actId, reason: 'Intento de anulación de labor auditada' },
      };

      // Productor debe ser bloqueado con AUDITED_LOCKED
      const resProd = await processClientAction(mockDb, action, productorUser);
      expect(resProd.ok).toBe(false);
      expect(resProd.error).toBe('AUDITED_LOCKED');
      expect(act.deleted_at).toBeNull();

      // Administrador sí tiene privilegios para anular labor auditada
      const resAdmin = await processClientAction(mockDb, action, adminUser);
      expect(resAdmin.ok).toBe(true);
      expect(act.deleted_at).not.toBeNull();
      expect(act.deleted_by).toBe(adminUser.id);
    });

    it('Criterio 6: Omisión en snapshots de productor y en ruta pública /api/trace/:token, e inclusión en snapshot de admin', async () => {
      // Anular lógicamente la labor
      const action: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ACTIVITY_DELETE',
        payload: { id: actId, reason: 'Anulación para verificación de filtrado' },
      };
      await processClientAction(mockDb, action, productorUser);

      // 6.1 Snapshot de Productor
      const prodSnapshot = await buildSnapshot(mockDb, productorUser);
      expect(prodSnapshot.activities.length).toBe(0); // Omitida de labores activas
      expect(prodSnapshot.evidences.length).toBe(0); // Evidencias de labores anuladas omitidas de vista activa

      // 6.2 Snapshot de Administrador
      const adminSnapshot = await buildSnapshot(mockDb, adminUser);
      expect(adminSnapshot.activities.length).toBe(1);
      const adminAct = adminSnapshot.activities.find((a) => a.id === actId);
      expect(adminAct).toBeDefined();
      expect(adminAct?.deletedAt).toBeDefined();
      expect(adminAct?.deletedBy).toBe(productorUser.id);
      expect(adminAct?.deleteReason).toBe('Anulación para verificación de filtrado');
      expect(adminSnapshot.evidences.length).toBe(1); // Evidencias accesibles para auditoría

      // 6.3 Ruta pública de trazabilidad /api/trace/:token
      const traceRes = await app.request(`/api/trace/${qrToken1}`);
      expect(traceRes.status).toBe(200);
      const traceJson = await traceRes.json();
      expect(traceJson.ok).toBe(true);
      expect(traceJson.traceData.activities.length).toBe(0); // Excluida de la ficha pública
      expect(traceJson.traceData.evidences.length).toBe(0); // Evidencias excluidas de la ficha pública
    });

    it('Casos límite: NOT_FOUND si la actividad no existe y FORBIDDEN si es de otro productor', async () => {
      // NOT_FOUND
      const notFoundAction: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ACTIVITY_DELETE',
        payload: { id: crypto.randomUUID(), reason: 'Motivo válido de prueba' },
      };
      const resNotFound = await processClientAction(mockDb, notFoundAction, productorUser);
      expect(resNotFound.ok).toBe(false);
      expect(resNotFound.error).toBe('NOT_FOUND');

      // FORBIDDEN (productor intentando borrar actividad de otro productor)
      const otherUser: User = {
        id: otherProdUserId,
        dni: '30000003',
        name: 'Otro Productor',
        role: 'productor',
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      mockDb.users.push({
        id: otherProdUserId,
        dni: '30000003',
        password_hash: 'hash',
        name: 'Otro Productor',
        phone: '987000111',
        role: 'productor',
        is_active: true,
        created_at: new Date().toISOString(),
      });
      mockDb.producers.push({
        id: otherProducerId,
        user_id: otherProdUserId,
        community: 'Huancas',
        sector: 'Bajo',
        status: 'ACTIVO',
        created_at: new Date().toISOString(),
      });

      const forbiddenAction: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ACTIVITY_DELETE',
        payload: { id: actId, reason: 'Intento de anulación no autorizada' },
      };
      const resForbidden = await processClientAction(mockDb, forbiddenAction, otherUser);
      expect(resForbidden.ok).toBe(false);
      expect(resForbidden.error).toBe('FORBIDDEN');
    });
  });

  describe('Generación de Snapshot Canónico por Rol', () => {
    it('el snapshot de Productor aísla estrictamente sus propios lotes y parcelas', async () => {
      // Agregar datos de otro productor en la base de datos
      const otherParcelId = 'parc-other-001';
      mockDb.parcels.push({
        id: otherParcelId,
        producer_id: otherProducerId,
        name: 'Parcela Vecina',
        latitude: -13.59,
        longitude: -73.35,
        altitude_msnm: 2700,
        total_area_m2: 6000,
        irrigation_type: 'ASPERSION',
        status: 'ACTIVA',
        created_at: new Date().toISOString(),
      });

      const snapshot = await buildSnapshot(mockDb, productorUser);
      expect(snapshot.me.role).toBe('productor');
      expect(snapshot.parcels.length).toBe(1);
      expect(snapshot.parcels[0].id).toBe(parcel1Id);
      expect(snapshot.lots.length).toBe(1);
      expect(snapshot.lots[0].id).toBe(lot1Id);
      expect(snapshot.assessments).toBeUndefined();
    });

    it('el snapshot de Administrador incluye visión global de todos los productores', async () => {
      const snapshot = await buildSnapshot(mockDb, adminUser);
      expect(snapshot.me.role).toBe('admin');
      expect(snapshot.producers.length).toBe(1);
      expect(snapshot.parcels.length).toBe(1);
      expect(snapshot.lots.length).toBe(1);
      expect(snapshot.config.minDryMatterHass).toBe(21.5);
    });
  });

  describe('Rutas HTTP Hono VPS', () => {
    it('GET /api/health debe responder 200 con información de Bun y Hono', async () => {
      const res = await app.request('/api/health');
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.status).toBe('online');
      expect(json.system).toContain('AGRONEX');
    });

    it('POST /api/auth/login debe autenticar con DNI y devolver Snapshot inicial', async () => {
      const res = await app.request('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dni: '20000002', password: 'agronex2026' }),
      });
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.ok).toBe(true);
      expect(json.token).toBeDefined();
      expect(json.user.role).toBe('productor');
      expect(json.snapshot).toBeDefined();
    });

    it('GET /api/trace/:token debe ser público y devolver trazabilidad completa con métricas', async () => {
      // Agregar labor de cosecha con materia seca = 22.8%
      mockDb.activities.push({
        id: crypto.randomUUID(),
        lot_id: lot1Id,
        producer_id: producer1Id,
        type: 'COSECHA',
        date: getTodayLimaKey(),
        description: 'Cosecha de exportación lote Hass',
        specific_data: {
          totalKg: 2500,
          boxCount: 250,
          dryMatterPercentage: 22.8,
          destiny: 'EXPORTACION',
        },
        is_audited: true,
        created_at: new Date().toISOString(),
      });

      const res = await app.request(`/api/trace/${qrToken1}`);
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.ok).toBe(true);
      expect(json.traceData.lot.code).toBe('LOTE-AND-001');
      expect(json.traceData.metrics.meetsExportStandard).toBe(true);
      expect(json.traceData.metrics.maxDryMatterPercentage).toBe(22.8);
      expect(json.traceData.parcel.valley).toContain('Andarapa');
    });

    it('GET /api/trace/:token debe responder 404 para tokens inexistentes', async () => {
      const res = await app.request(`/api/trace/${crypto.randomUUID()}`);
      expect(res.status).toBe(404);
    });

    it('GET /api/export/spss/syntax debe descargar sintaxis SPSS .sps correcta', async () => {
      const res = await app.request('/api/export/spss/syntax');
      expect(res.status).toBe(200);
      const text = await res.text();
      expect(text).toContain('VARIABLE LABELS');
      expect(text).toContain('T-TEST PAIRS=VI_PRE VD_PRE WITH VI_POST VD_POST');
      expect(text).toContain('Shapiro-Wilk');
    });

    it('POST /api/presence registra la presencia en memoria RAM', async () => {
      // Crear sesión válida
      const token = crypto.randomUUID();
      mockDb.sessions.push({
        token,
        user_id: prodUserId,
        expires_at: new Date(Date.now() + 100000).toISOString(),
      });

      const res = await app.request('/api/presence', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-AGRO-Token': token,
        },
        body: JSON.stringify({ currentLotId: lot1Id }),
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.ok).toBe(true);
      expect(json.activeUsersCount).toBeGreaterThanOrEqual(1);
    });
  });
});
