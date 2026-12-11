// server/tests/evidencePipelineIntegration.test.ts
// Verificacion Integral del Pipeline Backend de Evidencias Fotograficas
// Andean Botanical Precision • Cero Emojis • Cero Em-Dashes

import { describe, expect, it, beforeEach } from 'bun:test';
import { app } from '../src/index';
import { setCustomWithTx, type IDbClient } from '../src/db';
import { processClientAction } from '../src/sync/actions';
import type { User, ClientAction } from '../../packages/contracts/src';
import { getTodayLimaKey } from '../../packages/contracts/src';

class SimpleMockDb implements IDbClient {
  appliedActions = new Set<string>();
  evidences: any[] = [];
  activities: any[] = [];
  lots: any[] = [];
  parcels: any[] = [];
  producers: any[] = [];
  users: any[] = [];
  sessions: any[] = [];

  async query<R extends any = any, I extends any[] = any[]>(sql: string, params: I = [] as any): Promise<any> {
    const s = sql.trim();

    if (s.startsWith('SELECT 1 FROM applied_actions WHERE id = $1')) {
      const exists = this.appliedActions.has(params[0]);
      return { rows: (exists ? [{ '1': 1 }] : []) as any[], rowCount: exists ? 1 : 0, command: 'SELECT', oid: 0, fields: [] };
    }

    if (s.startsWith('INSERT INTO applied_actions')) {
      this.appliedActions.add(params[0]);
      return { rows: [] as any[], rowCount: 1, command: 'INSERT', oid: 0, fields: [] };
    }

    if (s.startsWith('SELECT 1 FROM users WHERE id::text = $1')) {
      const exists = this.users.some((u) => u.id === params[0]);
      return { rows: (exists ? [{ '1': 1 }] : []) as any[], rowCount: exists ? 1 : 0, command: 'SELECT', oid: 0, fields: [] };
    }

    if (s.startsWith('SELECT 1 FROM parcels WHERE id::text = $1')) {
      const exists = this.parcels.some((p) => p.id === params[0]);
      return { rows: (exists ? [{ '1': 1 }] : []) as any[], rowCount: exists ? 1 : 0, command: 'SELECT', oid: 0, fields: [] };
    }

    if (s.startsWith('SELECT 1 FROM lots WHERE id::text = $1')) {
      const exists = this.lots.some((l) => l.id === params[0]);
      return { rows: (exists ? [{ '1': 1 }] : []) as any[], rowCount: exists ? 1 : 0, command: 'SELECT', oid: 0, fields: [] };
    }

    if (s.includes('FROM lots WHERE id = $1')) {
      const lot = this.lots.find((l) => l.id === params[0]);
      return { rows: (lot ? [lot] : []) as any[], rowCount: lot ? 1 : 0, command: 'SELECT', oid: 0, fields: [] };
    }

    if (s.includes('FROM parcels WHERE id = $1')) {
      const parcel = this.parcels.find((p) => p.id === params[0]);
      return { rows: (parcel ? [parcel] : []) as any[], rowCount: parcel ? 1 : 0, command: 'SELECT', oid: 0, fields: [] };
    }

    if (s.includes('FROM producers WHERE user_id = $1')) {
      const prod = this.producers.find((p) => p.user_id === params[0]);
      return { rows: (prod ? [prod] : []) as any[], rowCount: prod ? 1 : 0, command: 'SELECT', oid: 0, fields: [] };
    }

    if (s.includes('FROM sessions s') && s.includes('JOIN users u')) {
      const token = params[0];
      const session = this.sessions.find((sess) => sess.token === token);
      if (!session) return { rows: [], rowCount: 0, command: 'SELECT', oid: 0, fields: [] };
      const user = this.users.find((u) => u.id === session.user_id);
      if (!user) return { rows: [], rowCount: 0, command: 'SELECT', oid: 0, fields: [] };
      return {
        rows: [{
          id: user.id,
          dni: user.dni,
          name: user.name,
          phone: user.phone,
          role: user.role,
          isActive: user.is_active,
          createdAt: user.created_at,
        }] as any[],
        rowCount: 1,
        command: 'SELECT',
        oid: 0,
        fields: [],
      };
    }

    if (s.includes('INSERT INTO activities')) {
      this.activities.push({
        id: params[0],
        lot_id: params[1],
        producer_id: params[2],
        type: params[3],
        date: params[4],
        description: params[5],
        specific_data: JSON.parse(params[6]),
      });
      return { rows: [] as any[], rowCount: 1, command: 'INSERT', oid: 0, fields: [] };
    }

    if (s.includes('INSERT INTO evidences')) {
      this.evidences.push({
        id: params[0],
        activity_id: params[1],
        lot_id: params[2],
        remote_url: params[3] || null,
        upload_status: 'PENDING',
        caption: params[4] || null,
        captured_at: params[5],
      });
      return { rows: [] as any[], rowCount: 1, command: 'INSERT', oid: 0, fields: [] };
    }

    if (s.includes('FROM evidences e') && s.includes('JOIN activities a')) {
      const ev = this.evidences.find((e) => e.id === params[0]);
      if (!ev) return { rows: [], rowCount: 0, command: 'SELECT', oid: 0, fields: [] };
      const act = this.activities.find((a) => a.id === ev.activity_id);
      const lot = this.lots.find((l) => l.id === ev.lot_id);
      return {
        rows: [{
          id: ev.id,
          activity_id: ev.activity_id,
          lot_id: ev.lot_id,
          remote_url: ev.remote_url,
          upload_status: ev.upload_status,
          activityProducerId: act?.producer_id,
          lotProducerId: lot?.producer_id,
        }] as any[],
        rowCount: 1,
        command: 'SELECT',
        oid: 0,
        fields: [],
      };
    }

    if (s.includes('UPDATE evidences') && s.includes('upload_status')) {
      const remoteUrl = params[0];
      const evidenceId = params[1];
      const ev = this.evidences.find((e) => e.id === evidenceId);
      if (ev) {
        ev.remote_url = remoteUrl;
        ev.upload_status = 'UPLOADED';
      }
      return { rows: [] as any[], rowCount: 1, command: 'UPDATE', oid: 0, fields: [] };
    }

    return { rows: [], rowCount: 0, command: 'SELECT', oid: 0, fields: [] };
  }
}

describe('Pipeline Backend de Evidencias Fotograficas (VAL-EVID-001, VAL-EVID-002)', () => {
  let mockDb: SimpleMockDb;

  const testUserId = '11111111-1111-4111-8111-111111111111';
  const testProducerId = '22222222-2222-4222-8222-222222222222';
  const testParcelId = '33333333-3333-4333-8333-333333333333';
  const testLotId = '44444444-4444-4444-8444-444444444444';
  const testToken = 'test-token-uuid-1234';

  const testUser: User = {
    id: testUserId,
    dni: '20000002',
    name: 'Faustino Quispe',
    phone: '987654321',
    role: 'productor',
    isActive: true,
    createdAt: '2026-01-01T00:00:00Z',
  };

  beforeEach(() => {
    mockDb = new SimpleMockDb();
    setCustomWithTx(async (cb) => cb(mockDb));

    mockDb.users.push({
      id: testUserId,
      dni: '20000002',
      name: 'Faustino Quispe',
      phone: '987654321',
      role: 'productor',
      is_active: true,
      created_at: new Date().toISOString(),
    });

    mockDb.producers.push({
      id: testProducerId,
      user_id: testUserId,
      community: 'Andarapa',
      sector: 'Huancas',
      status: 'ACTIVO',
      created_at: new Date().toISOString(),
    });

    mockDb.parcels.push({
      id: testParcelId,
      producer_id: testProducerId,
      name: 'Parcela Choclococha',
      status: 'ACTIVA',
      created_at: new Date().toISOString(),
    });

    mockDb.lots.push({
      id: testLotId,
      parcel_id: testParcelId,
      producer_id: testProducerId,
      code: 'LOTE-AND-001',
      status: 'ACTIVO',
      created_at: new Date().toISOString(),
    });

    mockDb.sessions.push({
      token: testToken,
      user_id: testUserId,
      expires_at: new Date(Date.now() + 1000000).toISOString(),
    });
  });

  describe('1. Normalizacion UTC a America/Lima y Eliminacion de Falsos Positivos RN-02 (VAL-EVID-001)', () => {
    it('acepta evidencia registrada en horario nocturno (ej. 21:30 en Peru = dia siguiente en UTC)', async () => {
      const todayLima = getTodayLimaKey();
      const actionId = crypto.randomUUID();
      const evidenceId = crypto.randomUUID();

      // Construir una fecha que sea hoy a las 21:30 en America/Lima
      // En UTC (UTC-5), esto cae a las 02:30 del dia siguiente.
      const nocturnalLima = new Date(`${todayLima}T21:30:00-05:00`);
      const nocturnalUTCISO = nocturnalLima.toISOString();

      const action: ClientAction = {
        id: actionId,
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: testLotId,
          producerId: testProducerId,
          type: 'RIEGO',
          date: todayLima,
          description: 'Riego nocturno tecnificado por goteo',
          specificData: {
            method: 'GOTEO',
            durationHours: 3,
            volumeM3: 1.5,
          },
        },
        localEvidence: [
          {
            id: evidenceId,
            capturedAt: nocturnalUTCISO,
            caption: 'Foto de valvula en turno nocturno',
          },
        ],
      };

      const result = await processClientAction(mockDb, action, testUser);
      expect(result.ok).toBe(true);
      expect(result.errorCode).toBeUndefined();

      const savedEv = mockDb.evidences.find((e) => e.id === evidenceId);
      expect(savedEv).toBeDefined();
      expect(savedEv.activity_id).toBe(actionId);
      expect(savedEv.upload_status).toBe('PENDING');
    });

    it('rechaza evidencia cuya fecha en America/Lima sea genuinamente futura', async () => {
      const actionId = crypto.randomUUID();
      const evidenceId = crypto.randomUUID();

      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 3);
      const futureISO = futureDate.toISOString();
      const todayLima = getTodayLimaKey();

      const action: ClientAction = {
        id: actionId,
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: testLotId,
          producerId: testProducerId,
          type: 'RIEGO',
          date: todayLima,
          description: 'Labor con evidencia futura',
          specificData: {
            method: 'GOTEO',
            durationHours: 2,
            volumeM3: 1.0,
          },
        },
        localEvidence: [
          {
            id: evidenceId,
            capturedAt: futureISO,
            caption: 'Foto con timestamp futuro',
          },
        ],
      };

      const result = await processClientAction(mockDb, action, testUser);
      expect(result.ok).toBe(false);
      expect(result.errorCode).toBe('RN-02');
      expect(result.error).toContain('RN-02');
    });
  });

  describe('2. Flexibilizacion de Tipos MIME en /api/upload/:evidenceId (VAL-EVID-001, VAL-EVID-002)', () => {
    it('acepta subidas con image/jpeg, image/png, image/jpg e image/pjpeg', async () => {
      const jpegBytes = [0xff, 0xd8, 0xff, 0xe0];
      const pngBytes = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
      const mimeTypes = [
        { mime: 'image/jpeg', name: 'foto1.jpeg', bytes: jpegBytes },
        { mime: 'image/png', name: 'foto2.png', bytes: pngBytes },
        { mime: 'image/jpg', name: 'foto3.jpg', bytes: jpegBytes },
        { mime: 'image/pjpeg', name: 'foto4.pjpeg', bytes: jpegBytes },
      ];

      for (const item of mimeTypes) {
        const evidenceId = crypto.randomUUID();
        mockDb.evidences.push({
          id: evidenceId,
          activity_id: crypto.randomUUID(),
          lot_id: testLotId,
          remote_url: null,
          upload_status: 'PENDING',
        });

        const formData = new FormData();
        formData.append(
          'file',
          new File([new Uint8Array(item.bytes)], item.name, {
            type: item.mime,
          })
        );

        const res = await app.request(`/api/upload/${evidenceId}`, {
          method: 'POST',
          headers: { 'X-AGRO-Token': testToken },
          body: formData,
        });

        expect(res.status).toBe(200);
        const json = await res.json();
        expect(json.ok).toBe(true);
        expect(json.remoteUrl).toBeDefined();
        expect(json.remoteUrl).toContain(testLotId);
      }
    });

    it('rechaza tipos MIME no fotograficos (ej. text/plain o application/pdf)', async () => {
      const evidenceId = crypto.randomUUID();
      mockDb.evidences.push({
        id: evidenceId,
        activity_id: crypto.randomUUID(),
        lot_id: testLotId,
        remote_url: null,
        upload_status: 'PENDING',
      });

      const formData = new FormData();
      formData.append(
        'file',
        new File(['contenido de texto'], 'doc.txt', { type: 'text/plain' })
      );

      const res = await app.request(`/api/upload/${evidenceId}`, {
        method: 'POST',
        headers: { 'X-AGRO-Token': testToken },
        body: formData,
      });

      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.ok).toBe(false);
      expect(json.error).toContain('Tipo de archivo no permitido');
    });

    it('rechaza un ejecutable renombrado como JPEG por firma binaria inválida', async () => {
      const evidenceId = crypto.randomUUID();
      mockDb.evidences.push({
        id: evidenceId,
        activity_id: crypto.randomUUID(),
        lot_id: testLotId,
        remote_url: null,
        upload_status: 'PENDING',
      });

      const executableBytes = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00]);
      const formData = new FormData();
      formData.append(
        'file',
        new File([executableBytes], 'foto-falsa.jpg', { type: 'image/jpeg' })
      );

      const res = await app.request(`/api/upload/${evidenceId}`, {
        method: 'POST',
        headers: { 'X-AGRO-Token': testToken },
        body: formData,
      });

      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.ok).toBe(false);
      expect(json.error).toContain('no coincide con una imagen JPEG o PNG válida');
      const stored = mockDb.evidences.find((item) => item.id === evidenceId);
      expect(stored?.upload_status).toBe('PENDING');
    });
  });

  describe('3. Cabeceras CORS en Rutas de Upload y Archivos Estaticos (VAL-EVID-002)', () => {
    it('responde peticiones preflight OPTIONS en /api/upload con cabeceras CORS permisivas', async () => {
      const res = await app.request('/api/upload/test-uuid', {
        method: 'OPTIONS',
      });

      expect(res.status).toBe(204);
      expect(res.headers.get('access-control-allow-methods')).toContain('POST');
    });

    it('responde peticiones preflight OPTIONS en /uploads/:lotId/:file con Access-Control-Allow-Origin: *', async () => {
      const res = await app.request('/uploads/lot-123/foto.jpg', {
        method: 'OPTIONS',
      });

      expect(res.status).toBe(204);
      expect(res.headers.get('access-control-allow-origin')).toBe('*');
    });
  });
});
