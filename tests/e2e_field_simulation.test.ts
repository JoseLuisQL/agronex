// tests/e2e_field_simulation.test.ts
// Prueba End-to-End del Ciclo de Campo Completo en Andarapa (Simulación Offline-First Radical)

import { describe, expect, it, beforeEach } from 'bun:test';
import { app } from '../server/src/index';
import { setCustomWithTx, type IDbClient } from '../server/src/db';
import {
  enqueueAction,
  loadOutbox,
  purgeConfirmedActions,
  applyOutbox,
  saveCachedSnapshot,
  loadCachedSnapshot,
  setCustomStorage,
} from '../expo/src/sync/outbox';
import type {
  User,
  Snapshot,
  ClientAction,
  SyncResponse,
  ActionResult,
} from '../packages/contracts/src';
import { getTodayLimaKey } from '../packages/contracts/src';
import { expectSignedMediaUrl } from '../server/tests/helpers/mediaAssertions';

// Almacén en memoria emulando AsyncStorage de Expo
class MockAsyncStorage {
  private store = new Map<string, string>();
  async getItem(key: string) { return this.store.get(key) || null; }
  async setItem(key: string, val: string) { this.store.set(key, val); }
  async removeItem(key: string) { this.store.delete(key); }
  clear() { this.store.clear(); }
}

// Base de datos en memoria emulando PostgreSQL 17
class MockE2EDatabase implements IDbClient {
  appliedActions = new Set<string>();
  users: any[] = [];
  sessions: any[] = [];
  producers: any[] = [];
  parcels: any[] = [];
  lots: any[] = [];
  activities: any[] = [];
  evidences: any[] = [];

  async query(queryText: string, values: any[] = []): Promise<any> {
    const q = queryText.replace(/\s+/g, ' ').trim().toUpperCase();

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

    if (q.includes('SELECT 1 FROM APPLIED_ACTIONS WHERE ID = $1')) {
      const exists = this.appliedActions.has(values[0]);
      return { rowCount: exists ? 1 : 0, rows: exists ? [{ '?column?': 1 }] : [] };
    }
    if (q.includes('INSERT INTO APPLIED_ACTIONS')) {
      this.appliedActions.add(values[0]);
      return { rowCount: 1, rows: [] };
    }

    if (q.includes('SELECT U.ID, U.DNI, U.NAME, U.PHONE, U.ROLE')) {
      const token = values[0];
      const sess = this.sessions.find((s) => s.token === token);
      if (!sess) return { rowCount: 0, rows: [] };
      const u = this.users.find((user) => user.id === sess.user_id);
      return { rowCount: 1, rows: [u] };
    }
    if (q.includes('INSERT INTO SESSIONS')) {
      this.sessions.push({ token: values[0], user_id: values[1], expires_at: values[2] });
      return { rowCount: 1, rows: [] };
    }

    if (q.includes('SELECT ID FROM PRODUCERS WHERE USER_ID = $1')) {
      const prod = this.producers.find((p) => p.user_id === values[0]);
      return { rowCount: prod ? 1 : 0, rows: prod ? [prod] : [] };
    }
    if (q.includes('FROM PRODUCERS P') && q.includes('WHERE P.USER_ID = $1')) {
      const prod = this.producers.find((p) => p.user_id === values[0]);
      const u = this.users.find((user) => user.id === prod?.user_id);
      return {
        rowCount: 1,
        rows: [
          {
            id: prod.id,
            userId: prod.user_id,
            dni: u.dni,
            fullName: u.name,
            phone: u.phone || '',
            community: prod.community,
            sector: prod.sector,
            totalParcels: 1,
            status: prod.status,
            createdAt: prod.created_at,
          },
        ],
      };
    }

    if (q.includes('SELECT PRODUCER_ID FROM LOTS WHERE ID = $1')) {
      const lot = this.lots.find((l) => l.id === values[0]);
      return { rowCount: lot ? 1 : 0, rows: lot ? [{ producer_id: lot.producer_id }] : [] };
    }

    if (q.includes('FROM PARCELS WHERE PRODUCER_ID = $1')) {
      return { rowCount: this.parcels.length, rows: this.parcels };
    }
    if (q.includes('FROM LOTS WHERE PRODUCER_ID = $1')) {
      return { rowCount: this.lots.length, rows: this.lots };
    }

    if (q.includes('INSERT INTO ACTIVITIES')) {
      this.activities.push({
        id: values[0],
        lot_id: values[1],
        producer_id: values[2],
        type: values[3],
        date: values[4],
        description: values[5],
        specific_data: JSON.parse(values[6]),
        created_at: new Date().toISOString(),
      });
      return { rowCount: 1, rows: [] };
    }

    if (q.includes('INSERT INTO EVIDENCES')) {
      if (q.includes("'PENDING'")) {
        this.evidences.push({
          id: values[0],
          activity_id: values[1],
          lot_id: values[2],
          remote_url: null,
          upload_status: 'PENDING',
          caption: values[3] || null,
          captured_at: values[4] || new Date().toISOString(),
          uploaded_at: null,
        });
      } else if (q.includes('UPLOAD_STATUS')) {
        this.evidences.push({
          id: values[0],
          activity_id: values[1],
          lot_id: values[2],
          remote_url: values[3] || null,
          upload_status: values[4] || (values[3] ? 'UPLOADED' : 'PENDING'),
          caption: values[5] || null,
          captured_at: values[6] || new Date().toISOString(),
          uploaded_at: values[3] ? new Date().toISOString() : null,
        });
      } else {
        this.evidences.push({
          id: values[0],
          activity_id: values[1],
          lot_id: values[2],
          remote_url: values[3] || null,
          upload_status: values[3] ? 'UPLOADED' : 'PENDING',
          caption: values[4] || null,
          captured_at: new Date().toISOString(),
          uploaded_at: values[3] ? new Date().toISOString() : null,
        });
      }
      return { rowCount: 1, rows: [] };
    }
    if (
      q.includes('FROM EVIDENCES E') &&
      q.includes('JOIN ACTIVITIES A') &&
      q.includes('JOIN LOTS L') &&
      q.includes('WHERE E.ID = $1')
    ) {
      const ev = this.evidences.find((e) => e.id === values[0]);
      if (!ev) return { rowCount: 0, rows: [] };
      const act = this.activities.find((a) => a.id === ev.activity_id);
      const lot = this.lots.find((l) => l.id === ev.lot_id);
      return {
        rowCount: 1,
        rows: [
          {
            id: ev.id,
            activity_id: ev.activity_id,
            lot_id: ev.lot_id,
            remote_url: ev.remote_url,
            upload_status: ev.upload_status || (ev.remote_url ? 'UPLOADED' : 'PENDING'),
            activityProducerId: act?.producer_id,
            lotProducerId: lot?.producer_id,
          },
        ],
      };
    }
    if (q.includes('UPDATE EVIDENCES') && q.includes('SET REMOTE_URL = $1, UPLOAD_STATUS = \'UPLOADED\'')) {
      const ev = this.evidences.find((e) => e.id === values[1]);
      if (ev) {
        ev.remote_url = values[0];
        ev.upload_status = 'UPLOADED';
        ev.uploaded_at = new Date().toISOString();
        return { rowCount: 1, rows: [] };
      }
      return { rowCount: 0, rows: [] };
    }

    if (q.includes('FROM ACTIVITIES A') && q.includes('WHERE A.PRODUCER_ID = $1')) {
      const rows = this.activities.map((a) => ({
        id: a.id,
        lotId: a.lot_id,
        producerId: a.producer_id,
        type: a.type,
        date: a.date,
        description: a.description,
        specificData: a.specific_data,
        evidenceCount: this.evidences.filter((e) => e.activity_id === a.id).length,
        isAudited: false,
        createdAt: a.created_at,
      }));
      return { rowCount: rows.length, rows };
    }

    if (q.includes('FROM EVIDENCES E') && q.includes('WHERE A.PRODUCER_ID = $1')) {
      return { rowCount: this.evidences.length, rows: this.evidences };
    }

    if (q.includes('WHERE L.QR_TOKEN = $1')) {
      const lot = this.lots.find((l) => l.qr_token === values[0]);
      if (!lot) return { rowCount: 0, rows: [] };
      const parc = this.parcels[0];
      const prod = this.producers[0];
      const u = this.users[0];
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
            parcelName: parc?.name,
            latitude: parc?.latitude,
            longitude: parc?.longitude,
            altitudeMsnm: parc?.altitude_msnm,
            irrigationType: parc?.irrigation_type,
            community: prod?.community,
            sector: prod?.sector,
            producerName: u?.name,
          },
        ],
      };
    }

    if (q.includes('FROM ACTIVITIES') && q.includes('LOT_ID = $1')) {
      const rows = this.activities
        .filter((a) => !q.includes('DELETED_AT IS NULL') || !a.deleted_at)
        .map((a) => ({
          id: a.id,
          type: a.type,
          date: a.date,
          description: a.description,
          specificData: a.specific_data,
          isAudited: false,
          createdAt: a.created_at,
        }));
      return { rowCount: rows.length, rows };
    }

    if (q.includes('SPLIT_PART(E.REMOTE_URL')) {
      const [lotId, evidenceId, canonicalPath] = values;
      const ev = this.evidences.find((item) => item.id === evidenceId && item.lot_id === lotId);
      const activity = this.activities.find((item) => item.id === ev?.activity_id);
      const lot = this.lots.find((item) => item.id === lotId);
      const allowed = Boolean(
        ev &&
          activity &&
          !activity.deleted_at &&
          lot?.is_public_trace_active &&
          ev.upload_status === 'UPLOADED' &&
          ev.audit_status === 'APROBADO' &&
          String(ev.remote_url || '').split('?')[0] === canonicalPath
      );
      return { rowCount: allowed ? 1 : 0, rows: allowed ? [{ id: ev!.id }] : [] };
    }

    if (q.includes('FROM EVIDENCES') && q.includes('LOT_ID = $1')) {
      const rows = this.evidences
        .filter((e) => {
          if (q.includes('A.DELETED_AT IS NULL')) {
            const act = this.activities.find((a) => a.id === e.activity_id);
            if (!act || act.deleted_at) return false;
          }
          if (q.includes("UPLOAD_STATUS = 'UPLOADED'")) {
            if (!(e.upload_status === 'UPLOADED' && Boolean(e.remote_url))) return false;
          }
          if (q.includes("AUDIT_STATUS = 'APROBADO'") && e.audit_status !== 'APROBADO') {
            return false;
          }
          return true;
        })
        .map((e) => ({
          id: e.id,
          activityId: e.activity_id,
          remoteUrl: e.remote_url,
          uploadStatus: e.upload_status || (e.remote_url ? 'UPLOADED' : 'PENDING'),
          caption: e.caption,
          capturedAt: e.captured_at,
          uploadedAt: e.uploaded_at,
        }));
      return { rowCount: rows.length, rows };
    }

    return { rowCount: 0, rows: [] };
  }
}

describe('FASE 6: Simulación End-to-End de Campo (Andarapa)', () => {
  let mockDb: MockE2EDatabase;
  let mockStorage: MockAsyncStorage;

  const producerUserId = '11111111-1111-4111-8111-111111111111';
  const producerEntityId = '22222222-2222-4222-8222-222222222222';
  const parcelEntityId = '33333333-3333-4333-8333-333333333333';
  const lotEntityId = '44444444-4444-4444-8444-444444444444';
  const qrTokenField = '55555555-5555-4555-8555-555555555555';
  const sessionToken = '66666666-6666-4666-8666-666666666666';

  const producerUser: User = {
    id: producerUserId,
    dni: '20000002',
    name: 'Don Fortunato Quispe',
    phone: '984112233',
    role: 'productor',
    isActive: true,
    createdAt: new Date().toISOString(),
  };

  const producerEntity = {
    id: producerEntityId,
    user_id: producerUserId,
    community: 'Huancas',
    sector: 'Chuspi',
    status: 'ACTIVO',
    created_at: new Date().toISOString(),
  };

  const parcelEntity = {
    id: parcelEntityId,
    producer_id: producerEntityId,
    name: 'Parcela Chuspi Alta',
    latitude: -13.5823,
    longitude: -73.3456,
    altitude_msnm: 2920,
    total_area_m2: 8500,
    irrigation_type: 'GOTEO',
    status: 'ACTIVA',
    created_at: new Date().toISOString(),
  };

  const lotEntity = {
    id: lotEntityId,
    parcel_id: parcelEntityId,
    producer_id: producerEntityId,
    code: 'LOTE-AND-001',
    variety: 'HASS',
    rootstock: 'Topa Topa',
    tree_count: 180,
    year_planted: 2020,
    area_m2: 4500,
    qr_token: qrTokenField,
    is_public_trace_active: true,
    status: 'ACTIVO',
    created_at: new Date().toISOString(),
  };

  beforeEach(() => {
    mockDb = new MockE2EDatabase();
    setCustomWithTx(async (cb) => cb(mockDb));

    mockStorage = new MockAsyncStorage();
    setCustomStorage(mockStorage);

    // Inicializar base de datos con datos maestros
    mockDb.users.push(producerUser);
    mockDb.producers.push(producerEntity);
    mockDb.parcels.push(parcelEntity);
    mockDb.lots.push(lotEntity);
    mockDb.sessions.push({
      token: sessionToken,
      user_id: producerUser.id,
      expires_at: new Date(Date.now() + 10000000).toISOString(),
    });
  });

  it('ejecuta el ciclo de vida completo: desconexión en campo -> outbox -> 0 ms -> reconexión -> sync -> PostgreSQL -> trazabilidad QR pública', async () => {
    // -------------------------------------------------------------
    // PASO 1: Estado Inicial del Productor con Snapshot en Caché
    // -------------------------------------------------------------
    const initialSnapshot: Snapshot = {
      serverTimeISO: new Date().toISOString(),
      todayKey: getTodayLimaKey(),
      me: producerUser,
      producers: [
        {
          id: producerEntity.id,
          userId: producerUser.id,
          dni: producerUser.dni,
          fullName: producerUser.name,
          phone: producerUser.phone || '',
          community: producerEntity.community,
          sector: producerEntity.sector,
          totalParcels: 1,
          status: 'ACTIVO',
          createdAt: producerEntity.created_at,
        },
      ],
      parcels: [
        {
          id: parcelEntity.id,
          producerId: producerEntity.id,
          name: parcelEntity.name,
          latitude: parcelEntity.latitude,
          longitude: parcelEntity.longitude,
          altitudeMsnm: parcelEntity.altitude_msnm,
          totalAreaM2: parcelEntity.total_area_m2,
          irrigationType: 'GOTEO',
          status: 'ACTIVA',
          createdAt: parcelEntity.created_at,
        },
      ],
      lots: [
        {
          id: lotEntity.id,
          parcelId: parcelEntity.id,
          producerId: producerEntity.id,
          code: lotEntity.code,
          variety: 'HASS',
          rootstock: lotEntity.rootstock,
          treeCount: lotEntity.tree_count,
          yearPlanted: lotEntity.year_planted,
          areaM2: lotEntity.area_m2,
          qrToken: lotEntity.qr_token,
          isPublicTraceActive: true,
          status: 'ACTIVO',
          createdAt: lotEntity.created_at,
        },
      ],
      activities: [],
      evidences: [],
      config: {
        minDryMatterHass: 21.5,
        publicTraceUrlBase: 'https://agronex.pe/trace/',
        spssExportVersion: '28.0',
      },
    };

    await saveCachedSnapshot(producerUser.dni, initialSnapshot);

    // -------------------------------------------------------------
    // PASO 2: Desconexión de Red en el Campo y Registro de 3 Labores en Outbox
    // -------------------------------------------------------------
    // Labor 1: RIEGO
    const action1: ClientAction = {
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      type: 'ACTIVITY_CREATE',
      payload: {
        lotId: lotEntity.id,
        producerId: producerEntity.id,
        type: 'RIEGO',
        date: getTodayLimaKey(),
        description: 'Riego por goteo programado 4 horas',
        specificData: {
          method: 'GOTEO',
          durationHours: 4,
          volumeM3: 40,
        },
      },
    };
    await enqueueAction(producerUser.dni, action1);

    // Labor 2: PODA
    const action2: ClientAction = {
      id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      type: 'ACTIVITY_CREATE',
      payload: {
        lotId: lotEntity.id,
        producerId: producerEntity.id,
        type: 'PODA',
        date: getTodayLimaKey(),
        description: 'Poda sanitaria y desinfección',
        specificData: {
          pruningType: 'SANITARIA',
          toolsDisinfected: true,
          wasteTreated: true,
        },
      },
    };
    await enqueueAction(producerUser.dni, action2);

    // Labor 3: COSECHA (Materia seca = 23.4% >= 21.5%) con Fotografía de Campo
    const photoId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
    const action3: ClientAction = {
      id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
      type: 'ACTIVITY_CREATE',
      payload: {
        lotId: lotEntity.id,
        producerId: producerEntity.id,
        type: 'COSECHA',
        date: getTodayLimaKey(),
        description: 'Cosecha de exportación primer corte',
        specificData: {
          totalKg: 2800,
          boxCount: 280,
          dryMatterPercentage: 23.4, // RN-03 cumplido
          destiny: 'EXPORTACION',
        },
      },
      localEvidence: [
        {
          id: photoId,
          base64OrUri: 'file:///cache/cosecha_andarapa_01.jpg',
          caption: 'Cajas cosechadas calibre 14 y 16 en campo',
        },
      ],
    };
    await enqueueAction(producerUser.dni, action3);

    // Verificar que la outbox tenga exactamente 3 acciones
    const outboxInField = await loadOutbox(producerUser.dni);
    expect(outboxInField.length).toBe(3);

    // -------------------------------------------------------------
    // PASO 3: Proyección Optimista Visual Inmediata (0 ms de Latencia)
    // -------------------------------------------------------------
    const optimisticView = applyOutbox(initialSnapshot, outboxInField, producerUser);
    expect(optimisticView.activities.length).toBe(3);
    expect(optimisticView.evidences.length).toBe(1);
    expect(optimisticView.evidences[0].caption).toContain('Cajas cosechadas');

    // La base de datos del servidor sigue vacía (estábamos sin conexión)
    expect(mockDb.activities.length).toBe(0);

    // -------------------------------------------------------------
    // PASO 4: Reconexión de Red y Sincronización en POST /api/sync
    // -------------------------------------------------------------
    const syncReqBody = {
      actions: outboxInField,
      presence: { currentLotId: lotEntity.id },
    };

    const syncResponse = await app.request('/api/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-AGRO-Token': sessionToken,
      },
      body: JSON.stringify(syncReqBody),
    });

    expect(syncResponse.status).toBe(200);
    const syncJson = (await syncResponse.json()) as SyncResponse;

    expect(syncJson.ok).toBe(true);
    expect(syncJson.results.length).toBe(3);
    expect(syncJson.results.every((r: ActionResult) => r.ok)).toBe(true);

    // -------------------------------------------------------------
    // PASO 5: Verificación de Persistencia Atómica en PostgreSQL
    // -------------------------------------------------------------
    expect(mockDb.activities.length).toBe(3);
    expect(mockDb.evidences.length).toBe(1);
    expect(mockDb.evidences[0].upload_status).toBe('PENDING');
    expect(mockDb.evidences[0].remote_url).toBeNull();
    expect(mockDb.appliedActions.size).toBe(3);

    // -------------------------------------------------------------
    // PASO 6: Reconciliación en Cliente Móvil y Purga de Outbox
    // -------------------------------------------------------------
    const remainingOutbox = await purgeConfirmedActions(
      producerUser.dni,
      syncJson.results
    );
    expect(remainingOutbox.length).toBe(0);

    // Guardar nuevo Snapshot canónico
    await saveCachedSnapshot(producerUser.dni, syncJson.snapshot);
    const updatedLocalSnap = await loadCachedSnapshot(producerUser.dni);
    expect(updatedLocalSnap?.activities.length).toBe(3);

    // -------------------------------------------------------------
    // PASO 7: Consulta Pública de Trazabilidad por Código QR (Sin Auth) - Fase A (PENDING)
    // -------------------------------------------------------------
    // La evidencia aún no se ha subido por POST /api/upload/:id, por lo que NO se expone en trazabilidad pública
    const traceResponse = await app.request(`/api/trace/${qrTokenField}`);
    expect(traceResponse.status).toBe(200);

    const traceJson = await traceResponse.json();
    expect(traceJson.ok).toBe(true);
    expect(traceJson.traceData.lot.code).toBe('LOTE-AND-001');
    expect(traceJson.traceData.metrics.meetsExportStandard).toBe(true);
    expect(traceJson.traceData.metrics.maxDryMatterPercentage).toBe(23.4);
    expect(traceJson.traceData.activities.length).toBe(3);
    expect(traceJson.traceData.evidences.length).toBe(0);

    // -------------------------------------------------------------
    // PASO 7.1: Fase B - Carga Binaria Multipart Independiente vía POST /api/upload/:evidenceId
    // -------------------------------------------------------------
    const formData = new FormData();
    formData.append(
      'file',
      new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10])], 'cosecha_andarapa.jpg', {
        type: 'image/jpeg',
      })
    );

    const uploadResponse = await app.request(`/api/upload/${photoId}`, {
      method: 'POST',
      headers: {
        'X-AGRO-Token': sessionToken,
      },
      body: formData,
    });

    expect(uploadResponse.status).toBe(200);
    const uploadJson = await uploadResponse.json();
    expect(uploadJson.ok).toBe(true);
    expect(uploadJson.evidenceId).toBe(photoId);
    const canonicalUploadUrl = `/uploads/${lotEntity.id}/${photoId}.jpg`;
    expectSignedMediaUrl(uploadJson.remoteUrl, canonicalUploadUrl, 'app');

    expect(mockDb.evidences[0].upload_status).toBe('UPLOADED');
    expect(mockDb.evidences[0].remote_url).toBe(canonicalUploadUrl);

    const unsignedMediaRes = await app.request(canonicalUploadUrl);
    expect(unsignedMediaRes.status).toBe(404);
    const appMediaRes = await app.request(uploadJson.remoteUrl);
    expect(appMediaRes.status).toBe(200);
    expect(appMediaRes.headers.get('Cache-Control')).toBe('private, max-age=3600');

    // La subida binaria por sí sola no publica la evidencia: primero debe aprobarla un auditor.
    const traceBeforeAuditRes = await app.request(`/api/trace/${qrTokenField}`);
    expect(traceBeforeAuditRes.status).toBe(200);
    const traceBeforeAudit = await traceBeforeAuditRes.json();
    expect(traceBeforeAudit.traceData.evidences.length).toBe(0);

    mockDb.evidences[0].audit_status = 'APROBADO';

    // Al consultar nuevamente la trazabilidad pública por QR, la evidencia aprobada se expone
    // solo con datos públicos y una credencial firmada de audiencia pública.
    const traceResponseUploaded = await app.request(`/api/trace/${qrTokenField}`);
    expect(traceResponseUploaded.status).toBe(200);
    expect(traceResponseUploaded.headers.get('Cache-Control')).toBe('no-store');
    const traceJsonUploaded = await traceResponseUploaded.json();
    expect(traceJsonUploaded.ok).toBe(true);
    expect(traceJsonUploaded.traceData.evidences.length).toBe(1);
    expectSignedMediaUrl(
      traceJsonUploaded.traceData.evidences[0].remoteUrl,
      canonicalUploadUrl,
      'public'
    );
    expect(traceJsonUploaded.traceData.evidences[0].uploadStatus).toBeUndefined();
    expect(traceJsonUploaded.traceData.evidences[0].auditStatus).toBeUndefined();
    expect(traceJsonUploaded.traceData.evidences[0].id).toBeUndefined();
    expect(Object.keys(traceJsonUploaded.traceData.evidences[0]).sort()).toEqual([
      'caption',
      'capturedAt',
      'remoteUrl',
    ]);

    const publicMediaRes = await app.request(traceJsonUploaded.traceData.evidences[0].remoteUrl);
    expect(publicMediaRes.status).toBe(200);
    expect(publicMediaRes.headers.get('Cache-Control')).toBe('no-store');

    // -------------------------------------------------------------
    // PASO 8: Idempotencia Ante Reintento de Sincronización
    // -------------------------------------------------------------
    // Si la outbox anterior se reenviara por error, applied_actions previene duplicados
    const duplicateSyncResponse = await app.request('/api/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-AGRO-Token': sessionToken,
      },
      body: JSON.stringify({ actions: outboxInField }),
    });

    expect(duplicateSyncResponse.status).toBe(200);
    const dupJson = (await duplicateSyncResponse.json()) as SyncResponse;
    expect(dupJson.results.every((r: ActionResult) => r.ok)).toBe(true);

    // La cantidad de actividades en base de datos debe seguir siendo exactamente 3
    expect(mockDb.activities.length).toBe(3);
  });
});
