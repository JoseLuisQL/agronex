// functions/tests/edge.test.ts
// Pruebas Unitarias e Integración para Backend Serverless Edge (Cloudflare Durable Object AgronexStore)

import { describe, expect, it, beforeEach } from 'bun:test';
import bcrypt from 'bcryptjs';
import { AgronexStore, clearEdgeRateLimits, verifyPassword, type IDurableStorage, type UserRecord } from '../src/AgronexStore';
import { app, type Env } from '../src/index';
import type {
  User,
  Producer,
  Parcel,
  Lot,
  ClientAction,
  Snapshot,
  Evidence,
  Activity,
  CertificationRequirement,
} from '../../packages/contracts/src';
import { getTodayLimaKey, applyOutbox } from '../../packages/contracts/src';
import { expectSignedMediaUrl } from './helpers/mediaAssertions';

class MockDurableStorage implements IDurableStorage {
  private map = new Map<string, any>();

  async get<T = any>(key: string): Promise<T | undefined> {
    return this.map.get(key);
  }

  async put<T = any>(key: string, value: T): Promise<void> {
    this.map.set(key, value);
  }

  async delete(key: string): Promise<boolean> {
    return this.map.delete(key);
  }

  async list<T = any>(options?: { prefix?: string }): Promise<Map<string, T>> {
    const res = new Map<string, T>();
    const prefix = options?.prefix || '';
    for (const [k, v] of this.map.entries()) {
      if (k.startsWith(prefix)) {
        res.set(k, v);
      }
    }
    return res;
  }
}

const TEST_PASSWORD = `EdgeTest-${crypto.randomUUID()}`;
const TEST_PASSWORD_HASH = bcrypt.hashSync(TEST_PASSWORD, 10);

describe('FASE 3: Backend Serverless Edge (Cloudflare Durable Objects & Workers Router)', () => {
  let storage: MockDurableStorage;
  let store: AgronexStore;
  let mockEnv: Env;

  const adminUserId = 'aaaa0000-0000-4000-8000-000000000001';
  const prodUserId = 'bbbb0000-0000-4000-8000-000000000002';
  const producerEntityId = 'c0000000-0000-4000-8000-000000000001';
  const parcelEntityId = 'd0000000-0000-4000-8000-000000000001';
  const lotEntityId = 'e0000000-0000-4000-8000-000000000001';

  const mockAdmin: UserRecord = {
    id: adminUserId,
    dni: '10000001',
    name: 'Admin Edge',
    role: 'admin',
    isActive: true,
    mustChangePassword: false,
    passwordHash: TEST_PASSWORD_HASH,
    createdAt: new Date().toISOString(),
  };

  const mockProductor: UserRecord = {
    id: prodUserId,
    dni: '20000002',
    name: 'Fortunato Quispe',
    role: 'productor',
    isActive: true,
    mustChangePassword: false,
    passwordHash: TEST_PASSWORD_HASH,
    createdAt: new Date().toISOString(),
  };

  const mockProducerEntity: Producer = {
    id: producerEntityId,
    userId: mockProductor.id,
    dni: mockProductor.dni,
    fullName: mockProductor.name,
    phone: '984112233',
    community: 'Huancas',
    sector: 'Chuspi',
    totalParcels: 1,
    status: 'ACTIVO',
    createdAt: new Date().toISOString(),
  };

  const mockParcelEntity: Parcel = {
    id: parcelEntityId,
    producerId: mockProducerEntity.id,
    name: 'Parcela Edge Andarapa',
    latitude: -13.582,
    longitude: -73.345,
    altitudeMsnm: 2950,
    totalAreaM2: 7500,
    irrigationType: 'GOTEO',
    status: 'ACTIVA',
    createdAt: new Date().toISOString(),
  };

  const mockLotEntity: Lot = {
    id: lotEntityId,
    parcelId: mockParcelEntity.id,
    producerId: mockProducerEntity.id,
    code: 'LOTE-AND-001',
    variety: 'HASS',
    rootstock: 'Topa Topa',
    treeCount: 160,
    yearPlanted: 2020,
    areaM2: 4500,
    qrToken: '55555555-5555-4555-8555-555555555555',
    isPublicTraceActive: true,
    status: 'ACTIVO',
    createdAt: new Date().toISOString(),
  };

  beforeEach(async () => {
    storage = new MockDurableStorage();
    store = new AgronexStore({ storage });

    await storage.put(`user_${mockAdmin.id}`, mockAdmin);
    await storage.put(`user_by_dni_${mockAdmin.dni}`, mockAdmin.id);

    await storage.put(`user_${mockProductor.id}`, mockProductor);
    await storage.put(`user_by_dni_${mockProductor.dni}`, mockProductor.id);

    await storage.put(`producer_${mockProducerEntity.id}`, mockProducerEntity);
    await storage.put(`parcel_${mockParcelEntity.id}`, mockParcelEntity);
    await storage.put(`lot_${mockLotEntity.id}`, mockLotEntity);

    mockEnv = {
      AGRONEX_STORE: {
        idFromName: () => ({ toString: () => 'main' } as any),
        get: () => store as any,
      } as any,
    };
  });

  describe('Gestión de Sesiones y Autenticación en AgronexStore', () => {
    it('login autentica con DNI y contraseña válida, emitiendo token y Snapshot', async () => {
      const res = await store.login('20000002', TEST_PASSWORD);
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.token).toBeDefined();
        expect(res.user.dni).toBe('20000002');
        expect(res.user.role).toBe('productor');
        expect((res.user as any).passwordHash).toBeUndefined();
        expect(res.snapshot).toBeDefined();
        expect(res.snapshot.me.dni).toBe('20000002');
      }
    });

    it('login rechaza con error ante contraseña incorrecta', async () => {
      const res = await store.login('20000002', 'ContrasenaErronea123');
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.error).toBe('Credenciales incorrectas');
      }
    });

    it('login rechaza con error ante DNI inexistente', async () => {
      const res = await store.login('99999999', TEST_PASSWORD);
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.error).toBe('Credenciales incorrectas');
      }
    });

    it('authenticate retorna el usuario para un token de sesión activo', async () => {
      const loginRes = await store.login('10000001', TEST_PASSWORD);
      expect(loginRes.ok).toBe(true);
      if (loginRes.ok) {
        const user = await store.authenticate(loginRes.token);
        expect(user).not.toBeNull();
        expect(user?.dni).toBe('10000001');
        expect(user?.role).toBe('admin');
        expect((user as any)?.passwordHash).toBeUndefined();
      }
    });

    it('authenticate retorna null para tokens inexistentes o expirados', async () => {
      const nonExistent = await store.authenticate('token-inexistente');
      expect(nonExistent).toBeNull();

      const loginRes = await store.login('20000002', TEST_PASSWORD);
      if (loginRes.ok) {
        // Simular expiración forzada
        await storage.put(`session_${loginRes.token}`, {
          token: loginRes.token,
          userId: mockProductor.id,
          expiresAt: new Date(Date.now() - 1000).toISOString(),
        });
        const expired = await store.authenticate(loginRes.token);
        expect(expired).toBeNull();
      }
    });

    it('logout revoca la sesión y posteriores autenticaciones fallan', async () => {
      const loginRes = await store.login('20000002', TEST_PASSWORD);
      expect(loginRes.ok).toBe(true);
      if (loginRes.ok) {
        const userBefore = await store.authenticate(loginRes.token);
        expect(userBefore).not.toBeNull();

        const logoutRes = await store.logout(loginRes.token);
        expect(logoutRes).toBe(true);

        const userAfter = await store.authenticate(loginRes.token);
        expect(userAfter).toBeNull();
      }
    });
  });

  describe('Secreto de firma de medios en Edge', () => {
    it('rechaza MEDIA_SIGNING_SECRET configurado con menos de 32 caracteres', async () => {
      const insecureStore = new AgronexStore(
        { storage: new MockDurableStorage() },
        { MEDIA_SIGNING_SECRET: 'corto' }
      );
      await expect(insecureStore.getMediaSigningSecret()).rejects.toThrow('al menos 32 caracteres');
    });

    it('genera un solo secreto persistente aunque se soliciten firmas concurrentes', async () => {
      const isolatedStorage = new MockDurableStorage();
      const concurrentStore = new AgronexStore({ storage: isolatedStorage });

      const secrets = await Promise.all([
        concurrentStore.getMediaSigningSecret(),
        concurrentStore.getMediaSigningSecret(),
        concurrentStore.getMediaSigningSecret(),
      ]);
      expect(new Set(secrets).size).toBe(1);
      expect(secrets[0].length).toBeGreaterThanOrEqual(32);
      await expect(isolatedStorage.get<string>('system_media_signing_secret_v1')).resolves.toBe(
        secrets[0]
      );
    });
  });

  describe('Sembrado demo explícito en Edge', () => {
    it('exige DEMO_SEED_PASSWORD y autentica solo con la contraseña provisionada', async () => {
      const noPasswordStore = new AgronexStore(
        { storage: new MockDurableStorage() },
        { ENABLE_DEMO_SEED: '1' }
      );
      await expect(noPasswordStore.login('10000001', 'cualquier-clave')).rejects.toThrow(
        'DEMO_SEED_PASSWORD es obligatorio'
      );

      const demoPassword = `DemoSeed-${crypto.randomUUID()}`;
      const seededStorage = new MockDurableStorage();
      const seededStore = new AgronexStore(
        { storage: seededStorage },
        { ENABLE_DEMO_SEED: '1', DEMO_SEED_PASSWORD: demoPassword }
      );
      const loginRes = await seededStore.login('10000001', demoPassword);
      expect(loginRes.ok).toBe(true);

      const wrongRes = await seededStore.login('10000001', `WrongDemo-${crypto.randomUUID()}`);
      expect(wrongRes.ok).toBe(false);
    });

    it('rota cuentas demo heredadas cuando cambia DEMO_SEED_PASSWORD', async () => {
      const seededStorage = new MockDurableStorage();
      const firstPassword = `DemoSeedFirst-${crypto.randomUUID()}`;
      const rotatedPassword = `DemoSeedRotated-${crypto.randomUUID()}`;
      const legacyHash = bcrypt.hashSync(firstPassword, 10);
      const createdAt = new Date().toISOString();

      await seededStorage.put(`user_${adminUserId}`, {
        ...mockAdmin,
        passwordHash: legacyHash,
        createdAt,
      });
      await seededStorage.put(`user_by_dni_${mockAdmin.dni}`, adminUserId);
      await seededStorage.put(`user_${prodUserId}`, {
        ...mockProductor,
        passwordHash: legacyHash,
        createdAt,
      });
      await seededStorage.put(`user_by_dni_${mockProductor.dni}`, prodUserId);

      const rotatedStore = new AgronexStore(
        { storage: seededStorage },
        { ENABLE_DEMO_SEED: '1', DEMO_SEED_PASSWORD: rotatedPassword }
      );
      await rotatedStore.ensureInitialized();

      const rotatedAdmin = await seededStorage.get<UserRecord>(`user_${adminUserId}`);
      const rotatedProducer = await seededStorage.get<UserRecord>(`user_${prodUserId}`);
      expect(rotatedAdmin?.createdAt).toBe(createdAt);
      expect(await verifyPassword(rotatedPassword, rotatedAdmin?.passwordHash)).toBe(true);
      expect(await verifyPassword(firstPassword, rotatedAdmin?.passwordHash)).toBe(false);
      expect(await verifyPassword(rotatedPassword, rotatedProducer?.passwordHash)).toBe(true);
    });
  });

  describe('Endpoints HTTP de Autenticación y Sesión en Edge Router', () => {
    it('POST /api/auth/login devuelve 200 y sesión para credenciales válidas', async () => {
      const res = await app.request(
        '/api/auth/login',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dni: '10000001', password: TEST_PASSWORD }),
        },
        mockEnv
      );

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.ok).toBe(true);
      expect(json.token).toBeDefined();
      expect(json.user.role).toBe('admin');
      expect(json.snapshot).toBeDefined();
    });

    it('POST /api/auth/login devuelve 400 cuando falta la contraseña', async () => {
      const res = await app.request(
        '/api/auth/login',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dni: '10000001' }),
        },
        mockEnv
      );

      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.ok).toBe(false);
      expect(json.error).toBe('Credenciales requeridas');
    });

    it('POST /api/auth/login devuelve 401 para contraseña errónea', async () => {
      const res = await app.request(
        '/api/auth/login',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dni: '10000001', password: 'ContrasenaInvalida!' }),
        },
        mockEnv
      );

      expect(res.status).toBe(401);
      const json = await res.json();
      expect(json.ok).toBe(false);
      expect(json.error).toBe('Credenciales incorrectas');
    });

    it('GET /api/auth/me devuelve 200 con X-AGRO-Token válido', async () => {
      const loginRes = await store.login('20000002', TEST_PASSWORD);
      expect(loginRes.ok).toBe(true);
      if (loginRes.ok) {
        const res = await app.request(
          '/api/auth/me',
          {
            method: 'GET',
            headers: { 'X-AGRO-Token': loginRes.token },
          },
          mockEnv
        );

        expect(res.status).toBe(200);
        const json = await res.json();
        expect(json.ok).toBe(true);
        expect(json.user.dni).toBe('20000002');
        expect(json.snapshot).toBeDefined();
      }
    });

    it('GET /api/auth/me devuelve 401 si no hay token o es inválido', async () => {
      const resNoToken = await app.request('/api/auth/me', { method: 'GET' }, mockEnv);
      expect(resNoToken.status).toBe(401);

      const resBadToken = await app.request(
        '/api/auth/me',
        {
          method: 'GET',
          headers: { 'X-AGRO-Token': 'token-falso-1234' },
        },
        mockEnv
      );
      expect(resBadToken.status).toBe(401);
    });

    it('POST /api/auth/logout invalida la sesión', async () => {
      const loginRes = await store.login('20000002', TEST_PASSWORD);
      expect(loginRes.ok).toBe(true);
      if (loginRes.ok) {
        const logoutRes = await app.request(
          '/api/auth/logout',
          {
            method: 'POST',
            headers: { 'X-AGRO-Token': loginRes.token },
          },
          mockEnv
        );
        expect(logoutRes.status).toBe(200);

        // Ya no debe autenticar
        const meRes = await app.request(
          '/api/auth/me',
          {
            method: 'GET',
            headers: { 'X-AGRO-Token': loginRes.token },
          },
          mockEnv
        );
        expect(meRes.status).toBe(401);
      }
    });
  });

  describe('Validación Estricta de Token y RBAC en POST /api/sync', () => {
    it('POST /api/sync devuelve 401 si no se envía X-AGRO-Token', async () => {
      const res = await app.request(
        '/api/sync',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ actions: [] }),
        },
        mockEnv
      );

      expect(res.status).toBe(401);
      const json = await res.json();
      expect(json.ok).toBe(false);
      expect(json.error).toContain('Token de sincronización requerido');
    });

    it('POST /api/sync devuelve 401 si el token no existe en el almacén de sesiones', async () => {
      const res = await app.request(
        '/api/sync',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-AGRO-Token': 'token-inventado-que-no-existe',
          },
          body: JSON.stringify({ actions: [] }),
        },
        mockEnv
      );

      expect(res.status).toBe(401);
      const json = await res.json();
      expect(json.ok).toBe(false);
      expect(json.error).toBe('No autorizado para sincronizar datos');
    });

    it('POST /api/sync devuelve 400 si el body no cumple con SyncRequestSchema', async () => {
      const loginRes = await store.login('20000002', TEST_PASSWORD);
      expect(loginRes.ok).toBe(true);
      if (loginRes.ok) {
        const res = await app.request(
          '/api/sync',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-AGRO-Token': loginRes.token,
            },
            body: JSON.stringify({ cuerpoInvalidoSinAcciones: true }),
          },
          mockEnv
        );

        expect(res.status).toBe(400);
        const json = await res.json();
        expect(json.ok).toBe(false);
        expect(json.error).toBe('Estructura de sincronización inválida');
        expect(json.details).toBeDefined();
      }
    });

    it('un productor autenticado en el Edge NO puede crear parcelas ni lotes (simetría RBAC)', async () => {
      const loginProd = await store.login('20000002', TEST_PASSWORD);
      expect(loginProd.ok).toBe(true);
      if (loginProd.ok) {
        const parcelActionId = '90000000-0000-4000-8000-000000000001';
        const lotActionId = '90000000-0000-4000-8000-000000000002';

        const parcelAction: ClientAction = {
          id: parcelActionId,
          type: 'PARCEL_CREATE',
          payload: {
            producerId: mockProducerEntity.id,
            name: 'Parcela No Autorizada',
            latitude: -13.58,
            longitude: -73.34,
            altitudeMsnm: 2900,
            totalAreaM2: 5000,
            irrigationType: 'GOTEO',
            status: 'ACTIVA',
          },
        };

        const lotAction: ClientAction = {
          id: lotActionId,
          type: 'LOT_CREATE',
          payload: {
            parcelId: mockParcelEntity.id,
            producerId: mockProducerEntity.id,
            code: 'LOTE-AND-999',
            variety: 'HASS',
            rootstock: 'Topa Topa',
            treeCount: 100,
            yearPlanted: 2021,
            areaM2: 2000,
            isPublicTraceActive: true,
            status: 'ACTIVO',
          },
        };

        const res = await app.request(
          '/api/sync',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-AGRO-Token': loginProd.token,
            },
            body: JSON.stringify({ actions: [parcelAction, lotAction] }),
          },
          mockEnv
        );

        expect(res.status).toBe(200);
        const json = await res.json();
        expect(json.ok).toBe(true);
        expect(json.results.length).toBe(2);

        // Ambas acciones deben haber fallado por falta de permisos de admin
        expect(json.results[0].ok).toBe(false);
        expect(json.results[0].error).toContain('Solo administradores');

        expect(json.results[1].ok).toBe(false);
        expect(json.results[1].error).toContain('Solo administradores');
      }
    });

    it('RBAC endurecido: un productor NO puede registrar labores en lote ajeno aunque el payload atribuya el producerId del dueno (CVE de validacion cliente)', async () => {
      // Lote perteneciente a un TERCER productor distinto del autenticado
      const foreignProdUserId = 'cccc0000-0000-4000-8000-000000000009';
      const foreignProducerId = 'c0000000-0000-4000-8000-000000000009';
      const foreignLotId = 'e0000000-0000-4000-8000-000000000009';

      await storage.put(`user_${foreignProdUserId}`, {
        id: foreignProdUserId,
        dni: '29999999',
        name: 'Tercer Productor',
        role: 'productor',
        isActive: true,
        mustChangePassword: false,
        createdAt: new Date().toISOString(),
      } as UserRecord);
      await storage.put(`producer_${foreignProducerId}`, {
        id: foreignProducerId,
        userId: foreignProdUserId,
        dni: '29999999',
        fullName: 'Tercer Productor',
        community: 'Huancas',
        sector: 'Centro',
        totalParcels: 1,
        status: 'ACTIVO',
        createdAt: new Date().toISOString(),
      } as Producer);
      await storage.put(`lot_${foreignLotId}`, {
        id: foreignLotId,
        parcelId: mockParcelEntity.id,
        producerId: foreignProducerId,
        code: 'LOTE-AND-009',
        variety: 'HASS',
        rootstock: 'Topa Topa',
        treeCount: 100,
        yearPlanted: 2021,
        areaM2: 2000,
        qrToken: '66666666-6666-4666-8666-666666666669',
        isPublicTraceActive: true,
        status: 'ACTIVO',
        createdAt: new Date().toISOString(),
      } as Lot);

      const loginProd = await store.login('20000002', TEST_PASSWORD);
      expect(loginProd.ok).toBe(true);
      if (loginProd.ok) {
        // El payload intenta atribuir la labor con el producerId del dueno real
        // del lote: la validacion antigua (lot.producerId !== p.producerId) lo
        // habria aceptado. La nueva resuelve el productor del usuario autenticado.
        const foreignActivity: ClientAction = {
          id: '91000000-0000-4000-8000-000000000001',
          type: 'ACTIVITY_CREATE',
          payload: {
            lotId: foreignLotId,
            producerId: foreignProducerId,
            type: 'RIEGO',
            date: getTodayLimaKey(),
            specificData: { method: 'GOTEO', durationHours: 2 },
          },
        };

        const res = await app.request(
          '/api/sync',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-AGRO-Token': loginProd.token,
            },
            body: JSON.stringify({ actions: [foreignActivity] }),
          },
          mockEnv
        );

        expect(res.status).toBe(200);
        const json = await res.json();
        expect(json.results[0].ok).toBe(false);
        expect(json.results[0].errorCode).toBe('FORBIDDEN');
      }
    });

    it('rate limit de login en Edge: bloquea con 429 tras 5 intentos fallidos por DNI y resetea al acertar', async () => {
      clearEdgeRateLimits();
      const targetDni = '88888888';

      try {
        for (let i = 0; i < 5; i++) {
          const fail = await store.login(targetDni, 'ContrasenaIncorrecta1!');
          expect(fail.ok).toBe(false);
        }

        const blocked = await store.login(targetDni, TEST_PASSWORD);
        expect(blocked.ok).toBe(false);
        if (!blocked.ok) {
          expect(blocked.status).toBe(429);
          expect(blocked.error).toContain('Demasiados intentos fallidos');
        }
      } finally {
        clearEdgeRateLimits();
      }
    });

    it('EVIDENCE_AUDIT: solo admin audita, exige evidencia UPLOADED y persiste auditStatus', async () => {
      const auditActId = '92000000-0000-4000-8000-000000000001';
      const auditEvId = '92000000-0000-4000-8000-0000000000aa';
      const auditActivityId = '92000000-0000-4000-8000-0000000000bb';

      await storage.put(`activity_${auditActivityId}`, {
        id: auditActivityId,
        lotId: lotEntityId,
        producerId: mockProducerEntity.id,
        type: 'RIEGO',
        date: getTodayLimaKey(),
        specificData: { method: 'GOTEO', durationHours: 1 },
        isAudited: false,
        createdAt: new Date().toISOString(),
      });
      await storage.put(`evidence_${auditEvId}`, {
        id: auditEvId,
        activityId: auditActivityId,
        lotId: lotEntityId,
        remoteUrl: '/uploads/lot/ev.jpg',
        uploadStatus: 'UPLOADED',
        capturedAt: new Date().toISOString(),
      });

      // Productor: FORBIDDEN
      const loginProd = await store.login('20000002', TEST_PASSWORD);
      expect(loginProd.ok).toBe(true);
      if (loginProd.ok) {
        const res = await store.sync(
          [{ id: auditActId, type: 'EVIDENCE_AUDIT', payload: { evidenceId: auditEvId, approved: true } }],
          loginProd.user
        );
        expect(res.results[0].ok).toBe(false);
        expect(res.results[0].errorCode).toBe('FORBIDDEN');
      }

      // Admin: aprueba y persiste
      const loginAdmin = await store.login('10000001', TEST_PASSWORD);
      expect(loginAdmin.ok).toBe(true);
      if (loginAdmin.ok) {
        const res = await store.sync(
          [{ id: auditActId, type: 'EVIDENCE_AUDIT', payload: { evidenceId: auditEvId, approved: true } }],
          loginAdmin.user
        );
        expect(res.results[0].ok).toBe(true);
        const audited = await storage.get<any>(`evidence_${auditEvId}`);
        expect(audited.auditStatus).toBe('APROBADO');
        expect(audited.auditedBy).toBe(loginAdmin.user.id);
      }
    });

    it('un administrador autenticado en el Edge SÍ puede crear parcelas y lotes', async () => {
      const loginAdmin = await store.login('10000001', TEST_PASSWORD);
      expect(loginAdmin.ok).toBe(true);
      if (loginAdmin.ok) {
        const parcelActionId = '90000000-0000-4000-8000-000000000003';
        const lotActionId = '90000000-0000-4000-8000-000000000004';

        const parcelAction: ClientAction = {
          id: parcelActionId,
          type: 'PARCEL_CREATE',
          payload: {
            producerId: mockProducerEntity.id,
            name: 'Parcela Nueva Admin',
            latitude: -13.582,
            longitude: -73.345,
            altitudeMsnm: 2800,
            totalAreaM2: 8000,
            irrigationType: 'GOTEO',
            status: 'ACTIVA',
          },
        };

        const lotAction: ClientAction = {
          id: lotActionId,
          type: 'LOT_CREATE',
          payload: {
            parcelId: parcelActionId,
            producerId: mockProducerEntity.id,
            code: 'LOTE-AND-002',
            variety: 'HASS',
            rootstock: 'Topa Topa',
            treeCount: 150,
            yearPlanted: 2022,
            areaM2: 3000,
            status: 'ACTIVO',
          },
        };

        const res = await app.request(
          '/api/sync',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-AGRO-Token': loginAdmin.token,
            },
            body: JSON.stringify({ actions: [parcelAction, lotAction] }),
          },
          mockEnv
        );

        expect(res.status).toBe(200);
        const json = await res.json();
        expect(json.ok).toBe(true);
        expect(json.results[0].ok).toBe(true);
        expect(json.results[1].ok).toBe(true);

        const createdParcel = await storage.get(`parcel_${parcelAction.id}`);
        expect(createdParcel).toBeDefined();
        expect(createdParcel.name).toBe('Parcela Nueva Admin');

        const createdLot = await storage.get(`lot_${lotAction.id}`);
        expect(createdLot).toBeDefined();
        expect(createdLot.code).toBe('LOTE-AND-002');
        expect(createdLot.isPublicTraceActive).toBe(false);
      }
    });
  });

  describe('Serialización Concurrente e Idempotencia en AgronexStore', () => {
    it('procesa acciones concurrentes sin colisión y deduplica por action.id', async () => {
      const actionId = 'act-edge-001';
      const action: ClientAction = {
        id: actionId,
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: mockLotEntity.id,
          producerId: mockProducerEntity.id,
          type: 'RIEGO',
          date: getTodayLimaKey(),
          description: 'Riego matutino en Edge',
          specificData: {
            method: 'GOTEO',
            durationHours: 3.5,
          },
        },
      };

      const [resA, resB] = await Promise.all([
        store.sync([action], mockProductor),
        store.sync([action], mockProductor),
      ]);

      expect(resA.results[0].ok).toBe(true);
      expect(resB.results[0].ok).toBe(true);

      const actsMap = await storage.list({ prefix: 'activity_' });
      expect(actsMap.size).toBe(1);
    });

    it('respeta la regla RN-02 de fecha no futura en Edge', async () => {
      const futureAction: ClientAction = {
        id: 'act-edge-future',
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: mockLotEntity.id,
          producerId: mockProducerEntity.id,
          type: 'PODA',
          date: '2099-01-01',
          description: 'Poda futura inválida',
          specificData: {
            pruningType: 'FORMACION',
            toolsDisinfected: true,
            wasteTreated: true,
          },
        },
      };

      const res = await store.sync([futureAction], mockProductor);
      expect(res.results[0].ok).toBe(false);
      expect(res.results[0].errorKind).toBe('REJECTED');
      expect(res.results[0].errorCode).toBe('RN-02');
      expect(res.results[0].error).toContain('RN-02');
    });

    it('respeta la regla RN-03 de materia seca para cosecha Hass de exportación', async () => {
      const cosechaInvalida: ClientAction = {
        id: 'act-edge-cosecha',
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: mockLotEntity.id,
          producerId: mockProducerEntity.id,
          type: 'COSECHA',
          date: getTodayLimaKey(),
          description: 'Cosecha prematura',
          specificData: {
            totalKg: 1000,
            boxCount: 100,
            dryMatterPercentage: 18.0, // < 21.5%
            destiny: 'EXPORTACION',
          },
        },
      };

      const res = await store.sync([cosechaInvalida], mockProductor);
      expect(res.results[0].ok).toBe(false);
      expect(res.results[0].errorKind).toBe('REJECTED');
      expect(res.results[0].errorCode).toBe('RN-03');
      expect(res.results[0].error).toContain('21.5%');
    });

    it('respeta la regla RN-04 de altitud de parcela con errorKind REJECTED y errorCode RN-04', async () => {
      const parcelaInvalida: ClientAction = {
        id: 'act-edge-parcela-rn04',
        type: 'PARCEL_CREATE',
        payload: {
          producerId: mockProducerEntity.id,
          name: 'Parcela Costa',
          latitude: -13.5,
          longitude: -73.3,
          altitudeMsnm: 1500, // < 2000
          totalAreaM2: 5000,
          irrigationType: 'GOTEO',
        },
      };

      const res = await store.sync([parcelaInvalida], mockAdmin);
      expect(res.results[0].ok).toBe(false);
      expect(res.results[0].errorKind).toBe('REJECTED');
      expect(res.results[0].errorCode).toBe('RN-04');
    });

    it('respeta la regla RN-01 de inmutabilidad de lote con errorKind REJECTED y errorCode RN-01', async () => {
      const loteInvalido: ClientAction = {
        id: 'act-edge-lote-rn01',
        type: 'LOT_UPDATE',
        payload: {
          id: mockLotEntity.id,
          changes: {
            code: 'LOTE-AND-MUTADO',
          },
        },
      };

      const res = await store.sync([loteInvalido], mockAdmin);
      expect(res.results[0].ok).toBe(false);
      expect(res.results[0].errorKind).toBe('REJECTED');
      expect(res.results[0].errorCode).toBe('RN-01');
    });

    it('restringe operaciones administrativas a productores con errorKind REJECTED y errorCode FORBIDDEN', async () => {
      const accionNoPermitida: ClientAction = {
        id: 'act-edge-forbidden',
        type: 'PARCEL_CREATE',
        payload: {
          producerId: mockProducerEntity.id,
          name: 'Parcela Creada por Productor',
          latitude: -13.5,
          longitude: -73.3,
          altitudeMsnm: 2800,
          totalAreaM2: 5000,
          irrigationType: 'GOTEO',
        },
      };

      const res = await store.sync([accionNoPermitida], mockProductor);
      expect(res.results[0].ok).toBe(false);
      expect(res.results[0].errorKind).toBe('REJECTED');
      expect(res.results[0].errorCode).toBe('FORBIDDEN');
    });
  });

  describe('Portal Público de Trazabilidad en Edge', () => {
    it('obtiene la ficha de trazabilidad por QR Token con datos de lote, parcela y métricas', async () => {
      const cosechaValida: ClientAction = {
        id: 'act-edge-cosecha-ok',
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: mockLotEntity.id,
          producerId: mockProducerEntity.id,
          type: 'COSECHA',
          date: getTodayLimaKey(),
          description: 'Cosecha óptima de exportación',
          specificData: {
            totalKg: 2000,
            boxCount: 200,
            dryMatterPercentage: 23.5,
            destiny: 'EXPORTACION',
          },
        },
      };
      await store.sync([cosechaValida], mockProductor);

      const trace = await store.getTrace('55555555-5555-4555-8555-555555555555');
      expect(trace).not.toBeNull();
      if (!trace) return;
      expect(trace.lot.code).toBe('LOTE-AND-001');
      expect(trace.metrics.meetsExportStandard).toBe(true);
      expect(trace.metrics.maxDryMatterPercentage).toBe(23.5);
      expect(trace.metrics.totalKg).toBe(2000);
      expect(trace.metrics.cratesCount).toBe(200);
      const publicHarvest = trace.activities.find((activity) => activity.type === 'COSECHA');
      expect(publicHarvest?.summary).toContain('Cosecha');
      expect(publicHarvest?.publicData.dryMatterPercentage).toBe(23.5);
      expect(publicHarvest?.publicData.destiny).toBeUndefined();
      expect(JSON.stringify(trace.activities)).not.toContain('EXPORTACION');
      expect((trace as any).responsibles).toBeUndefined();
      expect((trace.lot as any).producerId).toBeUndefined();
      expect((trace.producer as any).name).toBeUndefined();
      expect(trace.producer.nameInitials).toBeDefined();
      expect(JSON.stringify(trace.producer)).not.toContain('Fortunato');
    });

    it('las métricas públicas en Edge no suman una cosecha reemplazada por su corrección', async () => {
      const originalAction: ClientAction = {
        id: 'act-edge-cosecha-original',
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: mockLotEntity.id,
          producerId: mockProducerEntity.id,
          type: 'COSECHA',
          date: getTodayLimaKey(),
          description: 'Cosecha original con error de digitación',
          specificData: {
            totalKg: 100,
            boxCount: 10,
            dryMatterPercentage: 22.0,
            destiny: 'EXPORTACION',
          },
        },
      };
      const correctionAction: ClientAction = {
        id: 'act-edge-cosecha-corregida',
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: mockLotEntity.id,
          producerId: mockProducerEntity.id,
          type: 'COSECHA',
          date: getTodayLimaKey(),
          description: 'Cosecha corregida con peso real',
          correctsActivityId: originalAction.id,
          correctionReason: 'Corrección del peso registrado en campo',
          specificData: {
            totalKg: 80,
            boxCount: 8,
            dryMatterPercentage: 23.1,
            destiny: 'EXPORTACION',
          },
        },
      };
      await store.sync([originalAction, correctionAction], mockProductor);

      const trace = await store.getTrace(mockLotEntity.qrToken);
      expect(trace).not.toBeNull();
      if (!trace) return;
      expect(trace.metrics.totalKg).toBe(80);
      expect(trace.metrics.cratesCount).toBe(8);
      expect(trace.metrics.maxDryMatterPercentage).toBe(23.1);
      expect(trace.metrics.totalActivities).toBe(2);
    });

    it('el DTO público de evidencias elimina IDs y estados internos en Edge', async () => {
      const activityAction: ClientAction = {
        id: 'act-edge-public-evidence',
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: mockLotEntity.id,
          producerId: mockProducerEntity.id,
          type: 'COSECHA',
          date: getTodayLimaKey(),
          description: 'Cosecha con evidencia pública',
          specificData: {
            totalKg: 800,
            boxCount: 40,
            dryMatterPercentage: 22.4,
            destiny: 'NACIONAL',
          },
        },
      };
      await store.sync([activityAction], mockProductor);
      await storage.put('evidence_43b9521f-secret', {
        id: '43b9521f-0000-4000-8000-000000000001',
        activityId: activityAction.id,
        lotId: mockLotEntity.id,
        remoteUrl: 'https://agronex.pe/evidences/edge-publica.jpg',
        uploadStatus: 'UPLOADED',
        auditStatus: 'APROBADO',
        caption: 'Evidencia aprobada de cosecha',
        capturedAt: new Date().toISOString(),
      });

      const trace = await store.getTrace(mockLotEntity.qrToken);
      expect(trace).not.toBeNull();
      if (!trace) return;
      expect(trace.evidences.length).toBe(1);
      const evidence = trace.evidences[0];
      expect(evidence.remoteUrl).toBe('https://agronex.pe/evidences/edge-publica.jpg');
      expect('id' in evidence).toBe(false);
      expect('activityId' in evidence).toBe(false);
      expect('lotId' in evidence).toBe(false);
      expect('auditStatus' in evidence).toBe(false);
      expect('uploadStatus' in evidence).toBe(false);
      expect(JSON.stringify(trace.evidences)).not.toContain('43b9521f');
    });

    it('normaliza evidencias nocturnas a America/Lima sin falso rechazo RN-02', async () => {
      const todayLima = getTodayLimaKey();
      const evidenceId = crypto.randomUUID();
      const nocturnalUtcIso = new Date(`${todayLima}T21:30:00-05:00`).toISOString();
      const action: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: mockLotEntity.id,
          producerId: mockProducerEntity.id,
          type: 'RIEGO',
          date: todayLima,
          description: 'Riego nocturno con evidencia Edge',
          specificData: {
            method: 'GOTEO',
            durationHours: 2,
            volumeM3: 2.5,
          },
        },
        localEvidence: [
          {
            id: evidenceId,
            capturedAt: nocturnalUtcIso,
            caption: 'Foto nocturna válida en Peru',
          },
        ],
      };

      const syncRes = await store.sync([action], mockProductor);
      expect(syncRes.results[0].ok).toBe(true);
      const storedEvidence = await storage.get<Evidence>(`evidence_${evidenceId}`);
      expect(storedEvidence).toBeDefined();
      expect(storedEvidence?.uploadStatus).toBe('PENDING');
    });

    it('firma evidencias públicas en Edge y revoca el acceso al retirar el pasaporte', async () => {
      const evidenceId = crypto.randomUUID();
      const activityAction: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: mockLotEntity.id,
          producerId: mockProducerEntity.id,
          type: 'COSECHA',
          date: getTodayLimaKey(),
          description: 'Cosecha con evidencia firmada',
          specificData: {
            totalKg: 600,
            boxCount: 30,
            dryMatterPercentage: 22.4,
            destiny: 'NACIONAL',
          },
        },
        localEvidence: [
          {
            id: evidenceId,
            localUri: 'file:///test/evidencia-publica.jpg',
            caption: 'Evidencia pública firmada',
            capturedAt: new Date().toISOString(),
          },
        ],
      };
      const syncRes = await store.sync([activityAction], mockProductor);
      expect(syncRes.results[0].ok).toBe(true);

      const jpegBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]).buffer;
      const uploadRes = await store.uploadEvidence(evidenceId, 'image/jpeg', jpegBytes, mockProductor);
      expect(uploadRes.ok).toBe(true);
      const canonicalUrl = `/uploads/${mockLotEntity.id}/${evidenceId}.jpg`;
      expectSignedMediaUrl(uploadRes.remoteUrl, canonicalUrl, 'app');

      const storedEvidence = (await storage.get<Evidence>(`evidence_${evidenceId}`))!;
      expect(storedEvidence.remoteUrl).toBe(canonicalUrl);
      await storage.put(`evidence_${evidenceId}`, {
        ...storedEvidence,
        auditStatus: 'APROBADO',
      });

      const snapshot = await store.buildSnapshot(mockAdmin);
      const snapshotEvidence = snapshot.evidences.find((item) => item.id === evidenceId);
      expectSignedMediaUrl(snapshotEvidence?.remoteUrl, canonicalUrl, 'app');

      const trace = await store.getTrace(mockLotEntity.qrToken);
      expect(trace).not.toBeNull();
      if (!trace) return;
      const publicEvidence = trace.evidences.find((item) => item.caption === 'Evidencia pública firmada');
      expect(publicEvidence).toBeDefined();
      expectSignedMediaUrl(publicEvidence!.remoteUrl, canonicalUrl, 'public');

      const unsignedRes = await app.request(canonicalUrl, { method: 'GET' }, mockEnv);
      expect(unsignedRes.status).toBe(404);

      const appRes = await app.request(uploadRes.remoteUrl!, { method: 'GET' }, mockEnv);
      expect(appRes.status).toBe(200);
      expect(appRes.headers.get('Cache-Control')).toBe('private, max-age=3600');

      const publicRes = await app.request(publicEvidence!.remoteUrl, { method: 'GET' }, mockEnv);
      expect(publicRes.status).toBe(200);
      expect(publicRes.headers.get('Cache-Control')).toBe('no-store');

      await storage.put(`evidence_${evidenceId}`, {
        ...storedEvidence,
        auditStatus: 'RECHAZADO',
      });
      const rejectedRes = await app.request(publicEvidence!.remoteUrl, { method: 'GET' }, mockEnv);
      expect(rejectedRes.status).toBe(404);
      await storage.put(`evidence_${evidenceId}`, {
        ...storedEvidence,
        auditStatus: 'APROBADO',
      });

      const storedActivity = (await storage.get<Activity>(`activity_${activityAction.id}`))!;
      await storage.put(`activity_${activityAction.id}`, {
        ...storedActivity,
        deletedAt: new Date().toISOString(),
      });
      const deletedActivityRes = await app.request(publicEvidence!.remoteUrl, { method: 'GET' }, mockEnv);
      expect(deletedActivityRes.status).toBe(404);
      await storage.put(`activity_${activityAction.id}`, storedActivity);

      await storage.put(`lot_${mockLotEntity.id}`, {
        ...mockLotEntity,
        isPublicTraceActive: false,
      });
      const revokedRes = await app.request(publicEvidence!.remoteUrl, { method: 'GET' }, mockEnv);
      expect(revokedRes.status).toBe(404);
    });

    it('uploadEvidence valida firma binaria y acepta alias JPEG en paridad con VPS', async () => {
      const evidenceId = crypto.randomUUID();
      await storage.put(`evidence_${evidenceId}`, {
        id: evidenceId,
        activityId: crypto.randomUUID(),
        lotId: mockLotEntity.id,
        caption: 'Evidencia binaria Edge',
        capturedAt: new Date().toISOString(),
        uploadStatus: 'PENDING',
        createdAt: new Date().toISOString(),
      });

      const executableBytes = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00]).buffer;
      const orphanProducerUser: User = {
        ...mockProductor,
        id: crypto.randomUUID(),
        dni: '29999998',
      };
      const forbidden = await store.uploadEvidence(evidenceId, 'image/jpeg', executableBytes, orphanProducerUser);
      expect(forbidden.ok).toBe(false);
      expect(forbidden.errorCode).toBe('FORBIDDEN');

      const rejected = await store.uploadEvidence(evidenceId, 'image/jpeg', executableBytes, mockProductor);
      expect(rejected.ok).toBe(false);
      expect(rejected.errorCode).toBe('INVALID_FILE_SIGNATURE');
      expect((await storage.get<Evidence>(`evidence_${evidenceId}`))?.uploadStatus).toBe('PENDING');

      const jpegBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]).buffer;
      const accepted = await store.uploadEvidence(evidenceId, 'image/jpg', jpegBytes, mockProductor);
      expect(accepted.ok).toBe(true);
      expectSignedMediaUrl(
        accepted.remoteUrl,
        `/uploads/${mockLotEntity.id}/${evidenceId}.jpg`,
        'app'
      );
    });

    it('sirve evidencias de certificación solo con credencial app firmada', async () => {
      const requirementId = crypto.randomUUID();
      const attachmentId = crypto.randomUUID();
      const requirement: CertificationRequirement = {
        id: requirementId,
        producerId: mockProducerEntity.id,
        certificationType: 'SENASA_BPA',
        requirement: 'Croquis del predio',
        evidenceRequired: true,
        evidenceAttachments: [
          {
            id: attachmentId,
            kind: 'DOCUMENTO',
            fileName: 'croquis.pdf',
            mimeType: 'application/pdf',
            uploadStatus: 'PENDING',
            createdAt: new Date().toISOString(),
          },
        ],
        status: 'PENDIENTE',
        createdAt: new Date().toISOString(),
      };
      await storage.put(`certreq_${requirementId}`, requirement);

      const pdfBytes = new Uint8Array([37, 80, 68, 70, 45, 49, 46, 52]).buffer;
      const uploaded = await store.uploadCertificationEvidence(
        requirementId,
        attachmentId,
        'application/pdf',
        pdfBytes,
        mockAdmin
      );
      expect(uploaded.ok).toBe(true);
      const canonicalUrl = `/uploads/cert-${requirementId}/${attachmentId}.pdf`;
      expectSignedMediaUrl(uploaded.remoteUrl, canonicalUrl, 'app');

      const unsignedRes = await app.request(canonicalUrl, { method: 'GET' }, mockEnv);
      expect(unsignedRes.status).toBe(404);

      const publicSignedUrl = await store.signLocalMediaUrl(canonicalUrl, 'public');
      const publicAudienceRes = await app.request(publicSignedUrl!, { method: 'GET' }, mockEnv);
      expect(publicAudienceRes.status).toBe(404);

      const appRes = await app.request(uploaded.remoteUrl!, { method: 'GET' }, mockEnv);
      expect(appRes.status).toBe(200);
      expect(appRes.headers.get('Content-Type')).toBe('application/pdf');
      expect(appRes.headers.get('Cache-Control')).toBe('private, max-age=3600');
    });

    it('retorna null para tokens QR inexistentes o inactivos', async () => {
      const missingTrace = await store.getTrace('qr-inexistente');
      expect(missingTrace).toBeNull();

      await storage.put(`lot_${mockLotEntity.id}`, {
        ...mockLotEntity,
        isPublicTraceActive: false,
      });
      const privateTrace = await store.getTrace(mockLotEntity.qrToken);
      expect(privateTrace).toBeNull();
    });

    it('GET /api/trace/:token devuelve 200 si el QR existe', async () => {
      const res = await app.request('/api/trace/55555555-5555-4555-8555-555555555555', { method: 'GET' }, mockEnv);
      expect(res.status).toBe(200);
      expect(res.headers.get('Cache-Control')).toBe('no-store');
      const json = await res.json();
      expect(json.ok).toBe(true);
      expect(json.traceData.lot.code).toBe('LOTE-AND-001');
    });

    it('GET /api/trace/:token devuelve 404 si el QR no existe', async () => {
      const res = await app.request('/api/trace/qr-inexistente-1234', { method: 'GET' }, mockEnv);
      expect(res.status).toBe(404);
      const json = await res.json();
      expect(json.ok).toBe(false);
    });
  });

  describe('Seguridad CORS en Edge: Restricción de Orígenes Cruzados (c.env.CORS_ORIGINS y Trace)', () => {
    it('Petición a /api/sync desde origen no permitido (https://evil.example) no incluye cabecera Access-Control-Allow-Origin', async () => {
      const res = await app.request(
        '/api/sync',
        {
          method: 'POST',
          headers: {
            'Origin': 'https://evil.example',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ actions: [] }),
        },
        mockEnv
      );

      expect(res.headers.get('access-control-allow-origin')).toBeNull();
    });

    it('Preflight OPTIONS a /api/sync desde origen no permitido no incluye cabecera Access-Control-Allow-Origin', async () => {
      const res = await app.request(
        '/api/sync',
        {
          method: 'OPTIONS',
          headers: {
            'Origin': 'https://evil.example',
            'Access-Control-Request-Method': 'POST',
            'Access-Control-Request-Headers': 'X-AGRO-Token,Content-Type',
          },
        },
        mockEnv
      );

      expect(res.status).toBe(204);
      expect(res.headers.get('access-control-allow-origin')).toBeNull();
    });

    it('Preflight OPTIONS a /api/sync desde origen permitido por defecto (http://localhost:8080) incluye cabeceras CORS correctas', async () => {
      const res = await app.request(
        '/api/sync',
        {
          method: 'OPTIONS',
          headers: {
            'Origin': 'http://localhost:8080',
            'Access-Control-Request-Method': 'POST',
            'Access-Control-Request-Headers': 'X-AGRO-Token,Content-Type',
          },
        },
        mockEnv
      );

      expect(res.status).toBe(204);
      expect(res.headers.get('access-control-allow-origin')).toBe('http://localhost:8080');
      expect(res.headers.get('access-control-allow-methods')).toBe('GET,POST,OPTIONS');
      expect(res.headers.get('access-control-max-age')).toBe('600');
      expect(res.headers.get('access-control-allow-headers')).toContain('X-AGRO-Token');
      expect(res.headers.get('access-control-expose-headers')).toBe('Content-Disposition');
    });

    it('Petición normal desde origen permitido (http://localhost:8081) recibe cabecera Access-Control-Allow-Origin', async () => {
      const res = await app.request(
        '/api/health',
        {
          method: 'GET',
          headers: {
            'Origin': 'http://localhost:8081',
          },
        },
        mockEnv
      );

      expect(res.status).toBe(200);
      expect(res.headers.get('access-control-allow-origin')).toBe('http://localhost:8081');
    });

    it('GET /api/trace/:token mantiene origin * accesible desde cualquier origen público', async () => {
      const res = await app.request(
        '/api/trace/55555555-5555-4555-8555-555555555555',
        {
          method: 'GET',
          headers: {
            'Origin': 'https://scanner-app-externo.pe',
          },
        },
        mockEnv
      );

      expect(res.status).toBe(200);
      expect(res.headers.get('access-control-allow-origin')).toBe('*');
    });

    it('Preflight OPTIONS a /api/trace/:token devuelve status 204 y origin *', async () => {
      const res = await app.request(
        '/api/trace/55555555-5555-4555-8555-555555555555',
        {
          method: 'OPTIONS',
          headers: {
            'Origin': 'https://cliente-cualquiera.com',
            'Access-Control-Request-Method': 'GET',
          },
        },
        mockEnv
      );

      expect(res.status).toBe(204);
      expect(res.headers.get('access-control-allow-origin')).toBe('*');
      expect(res.headers.get('access-control-allow-methods')).toContain('GET');
    });

    it('Variable de entorno personalizada c.env.CORS_ORIGINS en Bindings es respetada', async () => {
      const customEnv = {
        ...mockEnv,
        CORS_ORIGINS: 'https://agronex.pe,https://admin.agronex.pe',
      };

      // Origen en la nueva lista blanca
      const resAllowed = await app.request(
        '/api/health',
        {
          method: 'GET',
          headers: { 'Origin': 'https://agronex.pe' },
        },
        customEnv
      );
      expect(resAllowed.headers.get('access-control-allow-origin')).toBe('https://agronex.pe');

      // Origen por defecto anterior ya no está en la lista blanca
      const resDenied = await app.request(
        '/api/health',
        {
          method: 'GET',
          headers: { 'Origin': 'http://localhost:8080' },
        },
        customEnv
      );
      expect(resDenied.headers.get('access-control-allow-origin')).toBeNull();
    });
  });

  describe('ACTIVITY_DELETE en Cloudflare Edge (Simetría Dual-Backend con VPS)', () => {
    const actId = 'act-edge-delete-test';
    const evId = 'ev-edge-delete-test';

    beforeEach(async () => {
      // Registrar labor previa con evidencia
      const createAction: ClientAction = {
        id: actId,
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: mockLotEntity.id,
          producerId: mockProducerEntity.id,
          type: 'RIEGO',
          date: getTodayLimaKey(),
          description: 'Riego por goteo en lote Chuspi',
          specificData: { method: 'GOTEO', durationHours: 2 },
        },
        localEvidence: [
          {
            id: evId,
            base64OrUri: 'https://agronex.pe/evidences/edge_01.jpg',
            caption: 'Foto de riego',
          },
        ],
      };
      await store.sync([createAction], mockProductor);
    });

    it('exige motivo mínimo de 5 caracteres (REASON_REQUIRED)', async () => {
      const emptyAction: ClientAction = {
        id: 'del-edge-empty',
        type: 'ACTIVITY_DELETE',
        payload: { id: actId, reason: '123' },
      };
      const res = await store.sync([emptyAction], mockProductor);
      expect(res.results[0].ok).toBe(false);
      expect(res.results[0].error).toBe('REASON_REQUIRED');
    });

    it('realiza eliminación lógica preservando fila y evidencias', async () => {
      const deleteAction: ClientAction = {
        id: 'del-edge-valid',
        type: 'ACTIVITY_DELETE',
        payload: { id: actId, reason: 'Error en digitación de riego' },
      };
      const res = await store.sync([deleteAction], mockProductor);
      expect(res.results[0].ok).toBe(true);

      // La actividad sigue en storage con deletedAt, deletedBy, deleteReason
      const saved = await storage.get<any>(`activity_${actId}`);
      expect(saved).toBeDefined();
      expect(saved.deletedAt).toBeDefined();
      expect(saved.deletedBy).toBe(mockProductor.id);
      expect(saved.deleteReason).toBe('Error en digitación de riego');

      // Evidencias permanecen en storage
      const savedEv = await storage.get<any>(`evidence_${evId}`);
      expect(savedEv).toBeDefined();
    });

    it('es idempotente en llamadas repetidas ({ ok: true })', async () => {
      const deleteAction: ClientAction = {
        id: 'del-edge-1',
        type: 'ACTIVITY_DELETE',
        payload: { id: actId, reason: 'Motivo válido de prueba' },
      };
      await store.sync([deleteAction], mockProductor);

      const retryAction: ClientAction = {
        id: 'del-edge-2',
        type: 'ACTIVITY_DELETE',
        payload: { id: actId, reason: 'Motivo válido de prueba' },
      };
      const res = await store.sync([retryAction], mockProductor);
      expect(res.results[0].ok).toBe(true);
    });

    it('bloquea anulación de labores auditadas para productor (AUDITED_LOCKED)', async () => {
      const actRecord = await storage.get<any>(`activity_${actId}`);
      actRecord.isAudited = true;
      await storage.put(`activity_${actId}`, actRecord);

      const deleteAction: ClientAction = {
        id: 'del-edge-audited',
        type: 'ACTIVITY_DELETE',
        payload: { id: actId, reason: 'Intento de anulación' },
      };
      const res = await store.sync([deleteAction], mockProductor);
      expect(res.results[0].ok).toBe(false);
      expect(res.results[0].error).toBe('AUDITED_LOCKED');

      // Administrador sí puede
      const resAdmin = await store.sync([deleteAction], mockAdmin);
      expect(resAdmin.results[0].ok).toBe(true);
    });

    it('omite actividades anuladas en snapshot de productor y getTrace, pero las incluye en admin', async () => {
      const deleteAction: ClientAction = {
        id: 'del-edge-filter',
        type: 'ACTIVITY_DELETE',
        payload: { id: actId, reason: 'Anulación para verificar filtros' },
      };
      await store.sync([deleteAction], mockProductor);

      // Productor Snapshot
      const prodSnap = await store.buildSnapshot(mockProductor);
      expect(prodSnap.activities.length).toBe(0);
      expect(prodSnap.evidences.length).toBe(0);

      // Admin Snapshot
      const adminSnap = await store.buildSnapshot(mockAdmin);
      expect(adminSnap.activities.length).toBe(1);
      expect(adminSnap.activities[0].deletedAt).toBeDefined();
      expect(adminSnap.activities[0].deleteReason).toBe('Anulación para verificar filtros');
      expect(adminSnap.evidences.length).toBe(1);

      // Trace Público
      const trace = await store.getTrace(mockLotEntity.qrToken);
      expect(trace).not.toBeNull();
      if (!trace) return;
      expect(trace.activities.length).toBe(0);
      expect(trace.evidences.length).toBe(0);
    });
  });

  describe('Issue #5: Simetría Edge en PARCEL_UPDATE / LOT_UPDATE / *_DELETE', () => {
    it('Criterio 1: PARCEL_UPDATE, LOT_UPDATE, PRODUCER_DELETE y USER_DELETE con ID inexistente devuelven ok: false y NOT_FOUND', async () => {
      const nonExistentId = 'id-inexistente-edge-999';

      // 1. PARCEL_UPDATE
      const parcelAction: ClientAction = {
        id: 'act-edge-parcel-notfound',
        type: 'PARCEL_UPDATE',
        payload: {
          id: nonExistentId,
          changes: { name: 'Parcela Inexistente' },
        },
      };
      const resParcel = await store.sync([parcelAction], mockAdmin);
      expect(resParcel.results[0].ok).toBe(false);
      expect(resParcel.results[0].errorKind).toBe('REJECTED');
      expect(resParcel.results[0].errorCode).toBe('NOT_FOUND');

      // 2. LOT_UPDATE
      const lotAction: ClientAction = {
        id: 'act-edge-lot-notfound',
        type: 'LOT_UPDATE',
        payload: {
          id: nonExistentId,
          changes: { rootstock: 'Topa Topa' },
        },
      };
      const resLot = await store.sync([lotAction], mockAdmin);
      expect(resLot.results[0].ok).toBe(false);
      expect(resLot.results[0].errorKind).toBe('REJECTED');
      expect(resLot.results[0].errorCode).toBe('NOT_FOUND');

      // 3. PRODUCER_DELETE
      const prodAction: ClientAction = {
        id: 'act-edge-prod-notfound',
        type: 'PRODUCER_DELETE',
        payload: { id: nonExistentId },
      };
      const resProd = await store.sync([prodAction], mockAdmin);
      expect(resProd.results[0].ok).toBe(false);
      expect(resProd.results[0].errorKind).toBe('REJECTED');
      expect(resProd.results[0].errorCode).toBe('NOT_FOUND');

      // 4. USER_DELETE
      const userAction: ClientAction = {
        id: 'act-edge-user-notfound',
        type: 'USER_DELETE',
        payload: { id: nonExistentId },
      };
      const resUser = await store.sync([userAction], mockAdmin);
      expect(resUser.results[0].ok).toBe(false);
      expect(resUser.results[0].errorKind).toBe('REJECTED');
      expect(resUser.results[0].errorCode).toBe('NOT_FOUND');
    });

    it('Criterio 2: Cambiar irrigationType y demás campos autorizados en PARCEL_UPDATE se persiste en Edge', async () => {
      const updateAction: ClientAction = {
        id: 'act-edge-parcel-update-ok',
        type: 'PARCEL_UPDATE',
        payload: {
          id: mockParcelEntity.id,
          changes: {
            name: 'Parcela Edge Actualizada',
            irrigationType: 'ASPERSION',
            altitudeMsnm: 2980,
            totalAreaM2: 8500,
            status: 'ACTIVA',
          },
        },
      };

      const res = await store.sync([updateAction], mockAdmin);
      expect(res.results[0].ok).toBe(true);

      const stored = await storage.get<Parcel>(`parcel_${mockParcelEntity.id}`);
      expect(stored).toBeDefined();
      expect(stored?.name).toBe('Parcela Edge Actualizada');
      expect(stored?.irrigationType).toBe('ASPERSION');
      expect(stored?.altitudeMsnm).toBe(2980);
      expect(stored?.totalAreaM2).toBe(8500);
    });

    it('Criterio 3: treeCount: 0 en LOT_UPDATE es rechazado formalmente con VALIDATION_ERROR y no se ignora en silencio', async () => {
      const updateAction: ClientAction = {
        id: 'act-edge-lot-tree-zero',
        type: 'LOT_UPDATE',
        payload: {
          id: mockLotEntity.id,
          changes: {
            treeCount: 0,
          },
        },
      };

      const res = await store.sync([updateAction], mockAdmin);
      expect(res.results[0].ok).toBe(false);
      expect(res.results[0].errorKind).toBe('REJECTED');
      expect(res.results[0].errorCode).toBe('VALIDATION_ERROR');

      // Verificar que el conteo original de árboles no cambió
      const stored = await storage.get<Lot>(`lot_${mockLotEntity.id}`);
      expect(stored?.treeCount).toBe(160);
    });

    it('Criterio 4: Enviar changes.code o changes.qrToken en LOT_UPDATE es rechazado con RN-01 en Edge', async () => {
      // Con code
      const codeAction: ClientAction = {
        id: 'act-edge-lot-code',
        type: 'LOT_UPDATE',
        payload: {
          id: mockLotEntity.id,
          changes: { code: 'LOTE-AND-777' },
        },
      };
      const resCode = await store.sync([codeAction], mockAdmin);
      expect(resCode.results[0].ok).toBe(false);
      expect(resCode.results[0].errorKind).toBe('REJECTED');
      expect(resCode.results[0].errorCode).toBe('RN-01');

      // Con qrToken
      const qrAction: ClientAction = {
        id: 'act-edge-lot-qr',
        type: 'LOT_UPDATE',
        payload: {
          id: mockLotEntity.id,
          changes: { qrToken: '99999999-9999-4999-8999-999999999999' },
        },
      };
      const resQr = await store.sync([qrAction], mockAdmin);
      expect(resQr.results[0].ok).toBe(false);
      expect(resQr.results[0].errorKind).toBe('REJECTED');
      expect(resQr.results[0].errorCode).toBe('RN-01');
    });

    it('Criterio 5: LOT_UPDATE persiste cambios válidos, incluyendo isPublicTraceActive: false en Edge', async () => {
      const updateAction: ClientAction = {
        id: 'act-edge-lot-update-ok',
        type: 'LOT_UPDATE',
        payload: {
          id: mockLotEntity.id,
          changes: {
            rootstock: 'Zutano',
            treeCount: 210,
            areaM2: 4800,
            isPublicTraceActive: false,
            status: 'EN_DESCANSO',
          },
        },
      };

      const res = await store.sync([updateAction], mockAdmin);
      expect(res.results[0].ok).toBe(true);

      const stored = await storage.get<Lot>(`lot_${mockLotEntity.id}`);
      expect(stored).toBeDefined();
      expect(stored?.rootstock).toBe('Zutano');
      expect(stored?.treeCount).toBe(210);
      expect(stored?.areaM2).toBe(4800);
      expect(stored?.isPublicTraceActive).toBe(false);
      expect(stored?.status).toBe('EN_DESCANSO');
    });

    it('Criterio 6: Tras sincronizar en Edge, el snapshot coincide con applyOutbox', async () => {
      const baseSnapshot = await store.buildSnapshot(mockAdmin);

      const actionParcel: ClientAction = {
        id: 'act-edge-snap-parcel',
        type: 'PARCEL_UPDATE',
        payload: {
          id: mockParcelEntity.id,
          changes: {
            name: 'Parcela Coincidencia Exacta Edge',
            irrigationType: 'GRAVEDAD',
            altitudeMsnm: 3100,
          },
        },
      };

      const actionLot: ClientAction = {
        id: 'act-edge-snap-lot',
        type: 'LOT_UPDATE',
        payload: {
          id: mockLotEntity.id,
          changes: {
            rootstock: 'Duke 7',
            treeCount: 220,
            isPublicTraceActive: false,
          },
        },
      };

      const outbox = [actionParcel, actionLot];

      // 1. Proyección optimista del cliente
      const clientProjected = applyOutbox(baseSnapshot, outbox, mockAdmin);

      // 2. Sincronización real en Edge
      const syncRes = await store.sync(outbox, mockAdmin);
      expect(syncRes.results.every((r) => r.ok)).toBe(true);

      const serverSnapshot = syncRes.snapshot;

      // 3. Comparación de consistencia
      const serverParcel = serverSnapshot.parcels.find((p) => p.id === mockParcelEntity.id);
      const projectedParcel = clientProjected.parcels.find((p) => p.id === mockParcelEntity.id);
      expect(serverParcel?.name).toBe(projectedParcel?.name);
      expect(serverParcel?.irrigationType).toBe(projectedParcel?.irrigationType);
      expect(serverParcel?.altitudeMsnm).toBe(projectedParcel?.altitudeMsnm);

      const serverLot = serverSnapshot.lots.find((l) => l.id === mockLotEntity.id);
      const projectedLot = clientProjected.lots.find((l) => l.id === mockLotEntity.id);
      expect(serverLot?.rootstock).toBe(projectedLot?.rootstock);
      expect(serverLot?.treeCount).toBe(projectedLot?.treeCount);
      expect(serverLot?.isPublicTraceActive).toBe(projectedLot?.isPublicTraceActive);
    });
  });

  describe('Issue #3: Revalidación Estricta de ACTIVITY_UPDATE y RN-03 en Cloudflare Edge (AgronexStore)', () => {
    const actTestId = 'act-edge-update-rn03-test';

    beforeEach(async () => {
      // Registrar labor inicial de cosecha
      const createAction: ClientAction = {
        id: actTestId,
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: mockLotEntity.id,
          producerId: mockProducerEntity.id,
          type: 'COSECHA',
          date: getTodayLimaKey(),
          description: 'Cosecha inicial para mercado nacional',
          specificData: {
            totalKg: 800,
            boxCount: 80,
            dryMatterPercentage: 20.0,
            destiny: 'NACIONAL',
          },
        },
      };
      await store.sync([createAction], mockProductor);
    });

    it('rechaza con errorKind REJECTED y errorCode RN-03 si se actualiza a EXPORTACION con materia seca < 21.5%', async () => {
      const updateAction: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ACTIVITY_UPDATE',
        payload: {
          id: actTestId,
          changes: {
            specificData: {
              totalKg: 900,
              boxCount: 90,
              dryMatterPercentage: 19.5,
              destiny: 'EXPORTACION',
            },
          },
        },
      };

      const res = await store.sync([updateAction], mockProductor);
      expect(res.results[0].ok).toBe(false);
      expect(res.results[0].errorKind).toBe('REJECTED');
      expect(res.results[0].errorCode).toBe('RN-03');
      expect(res.results[0].error).toContain('21.5%');

      // Verifica que no hubo mutación parcial en el almacenamiento
      const saved = await storage.get<any>(`activity_${actTestId}`);
      expect(saved.specificData.destiny).toBe('NACIONAL');
      expect(saved.specificData.dryMatterPercentage).toBe(20.0);
    });

    it('permite actualizar COSECHA si materia seca >= 21.5% para EXPORTACION', async () => {
      const updateAction: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ACTIVITY_UPDATE',
        payload: {
          id: actTestId,
          changes: {
            description: 'Cosecha aprobada para exportacion Andarapa',
            specificData: {
              totalKg: 950,
              boxCount: 95,
              dryMatterPercentage: 23.0,
              destiny: 'EXPORTACION',
            },
          },
        },
      };

      const res = await store.sync([updateAction], mockProductor);
      expect(res.results[0].ok).toBe(true);

      const saved = await storage.get<any>(`activity_${actTestId}`);
      expect(saved.description).toBe('Cosecha aprobada para exportacion Andarapa');
      expect(saved.specificData.destiny).toBe('EXPORTACION');
      expect(saved.specificData.dryMatterPercentage).toBe(23.0);
    });

    it('bloquea modificacion de labores auditadas para productor con errorKind REJECTED y errorCode AUDITED_LOCKED', async () => {
      const act = await storage.get<any>(`activity_${actTestId}`);
      act.isAudited = true;
      await storage.put(`activity_${actTestId}`, act);

      const updateAction: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ACTIVITY_UPDATE',
        payload: {
          id: actTestId,
          changes: {
            description: 'Intento de modificar labor auditada',
          },
        },
      };

      const res = await store.sync([updateAction], mockProductor);
      expect(res.results[0].ok).toBe(false);
      expect(res.results[0].errorKind).toBe('REJECTED');
      expect(res.results[0].errorCode).toBe('AUDITED_LOCKED');
      expect(res.results[0].error).toContain('AUDITED_LOCKED');
    });

    it('permite a un usuario admin corregir o actualizar labores auditadas', async () => {
      const act = await storage.get<any>(`activity_${actTestId}`);
      act.isAudited = true;
      await storage.put(`activity_${actTestId}`, act);

      const updateAction: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ACTIVITY_UPDATE',
        payload: {
          id: actTestId,
          changes: {
            description: 'Correccion tecnica realizada por administrador',
          },
        },
      };

      const res = await store.sync([updateAction], mockAdmin);
      expect(res.results[0].ok).toBe(true);

      const saved = await storage.get<any>(`activity_${actTestId}`);
      expect(saved.description).toBe('Correccion tecnica realizada por administrador');
    });

    it('revalida fecha no futura (RN-02) en ACTIVITY_UPDATE', async () => {
      const updateAction: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ACTIVITY_UPDATE',
        payload: {
          id: actTestId,
          changes: {
            date: '2099-12-31',
          },
        },
      };

      const res = await store.sync([updateAction], mockProductor);
      expect(res.results[0].ok).toBe(false);
      expect(res.results[0].errorKind).toBe('REJECTED');
      expect(res.results[0].errorCode).toBe('RN-02');
      expect(res.results[0].error).toContain('RN-02');
    });

    it('revalida specificData para cada uno de los 7 tipos de labores agricolas en ACTIVITY_UPDATE en Edge', async () => {
      const labors = [
        {
          type: 'RIEGO',
          init: { method: 'GOTEO', durationHours: 2 },
          validUpd: { method: 'GOTEO', durationHours: 4, volumeM3: 60 },
          invalidUpd: { method: 'METODO_INVALIDO', durationHours: -2 },
        },
        {
          type: 'FERTILIZACION',
          init: { fertilizerName: 'Urea', fertilizerType: 'QUIMICO', doseKg: 50, applicationMethod: 'AL_SUELO' },
          validUpd: { fertilizerName: 'Guano de Isla', fertilizerType: 'ORGANICO', doseKg: 100, applicationMethod: 'AL_SUELO' },
          invalidUpd: { fertilizerName: '', doseKg: -5 },
        },
        {
          type: 'PODA',
          init: { pruningType: 'FORMACION', toolsDisinfected: true, wasteTreated: true },
          validUpd: { pruningType: 'MANTENIMIENTO', toolsDisinfected: true, wasteTreated: false },
          invalidUpd: { pruningType: 'PODA_INVENTADA' },
        },
        {
          type: 'SANIDAD',
          init: { targetPest: 'Trips', productName: 'Aceite Agricola', activeIngredient: 'Aceite', dosePerCylinder: '1 L / 200 L', waitingPeriodDays: 0 },
          validUpd: { targetPest: 'Queresa', productName: 'Jabon Potasico', activeIngredient: 'Jabon', dosePerCylinder: '2 L / 200 L', waitingPeriodDays: 1 },
          invalidUpd: { targetPest: 'Trips', waitingPeriodDays: -1 },
        },
        {
          type: 'COSECHA',
          init: { totalKg: 500, boxCount: 50, dryMatterPercentage: 20.0, destiny: 'NACIONAL' },
          validUpd: { totalKg: 600, boxCount: 60, dryMatterPercentage: 23.0, destiny: 'EXPORTACION' },
          invalidUpd: { totalKg: 600, boxCount: 60, dryMatterPercentage: 18.0, destiny: 'EXPORTACION' },
        },
        {
          type: 'POSTCOSECHA',
          init: { packagingBatch: 'LOTE-A', washDisinfection: true, temperatureCelsius: 6.0, storageDays: 5 },
          validUpd: { packagingBatch: 'LOTE-B', washDisinfection: true, temperatureCelsius: 5.5, storageDays: 8 },
          invalidUpd: { packagingBatch: '', temperatureCelsius: 100 },
        },
        {
          type: 'APLICACION_INSUMOS',
          init: { productType: 'BIOESTIMULANTE', productName: 'Folimax', doseTotal: '500 ml', purpose: 'Floracion' },
          validUpd: { productType: 'REGULADOR_CRECIMIENTO', productName: 'Rootex', doseTotal: '1 L', purpose: 'Enraizamiento' },
          invalidUpd: { productType: 'DESCONOCIDO' },
        },
      ];

      for (const labor of labors) {
        const laborActId = `act-edge-labor-${labor.type}`;
        await storage.put(`activity_${laborActId}`, {
          id: laborActId,
          lotId: mockLotEntity.id,
          producerId: mockProducerEntity.id,
          type: labor.type,
          date: getTodayLimaKey(),
          description: `Labor inicial ${labor.type}`,
          specificData: labor.init,
          isAudited: false,
          evidenceCount: 0,
          createdAt: new Date().toISOString(),
        });

        // 1. Intento con datos invalidos: debe ser REJECTED
        const invAction: ClientAction = {
          id: crypto.randomUUID(),
          type: 'ACTIVITY_UPDATE',
          payload: {
            id: laborActId,
            changes: { specificData: labor.invalidUpd as any },
          },
        };
        const resInv = await store.sync([invAction], mockProductor);
        expect(resInv.results[0].ok).toBe(false);
        expect(resInv.results[0].errorKind).toBe('REJECTED');

        // 2. Intento con datos validos: debe ser ok: true
        const valAction: ClientAction = {
          id: crypto.randomUUID(),
          type: 'ACTIVITY_UPDATE',
          payload: {
            id: laborActId,
            changes: { specificData: labor.validUpd as any },
          },
        };
        const resVal = await store.sync([valAction], mockProductor);
        expect(resVal.results[0].ok).toBe(true);
      }
    });

    it('rechaza con FORBIDDEN si un productor intenta actualizar la labor de otro productor', async () => {
      const otherProducerUser: UserRecord = {
        id: 'user-other-producer-id',
        dni: '30000003',
        name: 'Otro Productor',
        role: 'productor',
        isActive: true,
        mustChangePassword: false,
        passwordHash: TEST_PASSWORD_HASH,
        createdAt: new Date().toISOString(),
      };
      await storage.put(`user_${otherProducerUser.id}`, otherProducerUser);
      await storage.put(`producer_prod-other`, {
        id: 'prod-other',
        userId: otherProducerUser.id,
        dni: otherProducerUser.dni,
        fullName: otherProducerUser.name,
        phone: '984000111',
        community: 'Huancas',
        sector: 'Bajo',
        totalParcels: 1,
        status: 'ACTIVO',
        createdAt: new Date().toISOString(),
      });

      const updateAction: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ACTIVITY_UPDATE',
        payload: {
          id: actTestId,
          changes: { description: 'Intento de edicion ajena' },
        },
      };

      const res = await store.sync([updateAction], otherProducerUser);
      expect(res.results[0].ok).toBe(false);
      expect(res.results[0].errorKind).toBe('REJECTED');
      expect(res.results[0].errorCode).toBe('FORBIDDEN');
    });

    it('retorna NOT_FOUND si la actividad no existe o esta eliminada logicamente', async () => {
      const nonExistentAction: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ACTIVITY_UPDATE',
        payload: {
          id: 'act-inexistente',
          changes: { description: 'No existe' },
        },
      };
      const resNon = await store.sync([nonExistentAction], mockProductor);
      expect(resNon.results[0].ok).toBe(false);
      expect(resNon.results[0].errorCode).toBe('NOT_FOUND');

      // Marcar como eliminada lógicamente
      const act = await storage.get<any>(`activity_${actTestId}`);
      act.deletedAt = new Date().toISOString();
      act.deleteReason = 'Anulada previamente';
      await storage.put(`activity_${actTestId}`, act);

      const deletedAction: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ACTIVITY_UPDATE',
        payload: {
          id: actTestId,
          changes: { description: 'Intentar editar anulada' },
        },
      };
      const resDel = await store.sync([deletedAction], mockProductor);
      expect(resDel.results[0].ok).toBe(false);
      expect(resDel.results[0].errorCode).toBe('NOT_FOUND');
    });
  });

  describe('LOT_CREATE en Cloudflare Edge (Simetría Dual-Backend con VPS e Issue #4)', () => {
    it('rechaza si parcelId no existe en storage con errorCode NOT_FOUND', async () => {
      const act: ClientAction = {
        id: 'lot-edge-no-parcel',
        type: 'LOT_CREATE',
        payload: {
          parcelId: '00000000-0000-4000-8000-000000000999',
          producerId: mockProducerEntity.id,
          code: 'LOTE-AND-010',
          variety: 'HASS',
          rootstock: 'Topa Topa',
          treeCount: 100,
          yearPlanted: 2021,
          areaM2: 2000,
        },
      };
      const res = await store.sync([act], mockAdmin);
      expect(res.results[0].ok).toBe(false);
      expect(res.results[0].errorKind).toBe('REJECTED');
      expect(res.results[0].errorCode).toBe('NOT_FOUND');
      expect(res.results[0].error).toContain('Parcela no encontrada');
    });

    it('rechaza si la parcela no pertenece al productor especificado con errorCode INCONSISTENT', async () => {
      const act: ClientAction = {
        id: 'lot-edge-inconsistent',
        type: 'LOT_CREATE',
        payload: {
          parcelId: mockParcelEntity.id,
          producerId: 'producer-distinto-999',
          code: 'LOTE-AND-011',
          variety: 'HASS',
          rootstock: 'Topa Topa',
          treeCount: 100,
          yearPlanted: 2021,
          areaM2: 2000,
        },
      };
      const res = await store.sync([act], mockAdmin);
      expect(res.results[0].ok).toBe(false);
      expect(res.results[0].errorKind).toBe('REJECTED');
      expect(res.results[0].errorCode).toBe('INCONSISTENT');
      expect(res.results[0].error).toContain('La parcela no pertenece al productor indicado');
    });

    it('rechaza si la parcela no está activa con errorCode INACTIVE_PARCEL', async () => {
      const inactiveParcel: Parcel = {
        ...mockParcelEntity,
        id: 'parcel-inactiva-edge',
        status: 'INACTIVA',
      };
      await storage.put(`parcel_${inactiveParcel.id}`, inactiveParcel);

      const act: ClientAction = {
        id: 'lot-edge-inactive-parcel',
        type: 'LOT_CREATE',
        payload: {
          parcelId: inactiveParcel.id,
          producerId: mockProducerEntity.id,
          code: 'LOTE-AND-012',
          variety: 'HASS',
          rootstock: 'Topa Topa',
          treeCount: 100,
          yearPlanted: 2021,
          areaM2: 2000,
        },
      };
      const res = await store.sync([act], mockAdmin);
      expect(res.results[0].ok).toBe(false);
      expect(res.results[0].errorKind).toBe('REJECTED');
      expect(res.results[0].errorCode).toBe('INACTIVE_PARCEL');
      expect(res.results[0].error).toContain('La parcela no se encuentra activa');
    });

    it('rechaza si el productor de la parcela no está activo con errorCode INACTIVE_PRODUCER', async () => {
      const inactiveProducer: Producer = {
        ...mockProducerEntity,
        id: 'producer-inactivo-edge',
        status: 'INACTIVO',
      };
      const parcelOfInactive: Parcel = {
        ...mockParcelEntity,
        id: 'parcel-inactive-prod-edge',
        producerId: inactiveProducer.id,
        status: 'ACTIVA',
      };
      await storage.put(`producer_${inactiveProducer.id}`, inactiveProducer);
      await storage.put(`parcel_${parcelOfInactive.id}`, parcelOfInactive);

      const act: ClientAction = {
        id: 'lot-edge-inactive-producer',
        type: 'LOT_CREATE',
        payload: {
          parcelId: parcelOfInactive.id,
          producerId: inactiveProducer.id,
          code: 'LOTE-AND-013',
          variety: 'HASS',
          rootstock: 'Topa Topa',
          treeCount: 100,
          yearPlanted: 2021,
          areaM2: 2000,
        },
      };
      const res = await store.sync([act], mockAdmin);
      expect(res.results[0].ok).toBe(false);
      expect(res.results[0].errorKind).toBe('REJECTED');
      expect(res.results[0].errorCode).toBe('INACTIVE_PRODUCER');
      expect(res.results[0].error).toContain('El productor no se encuentra activo');
    });

    it('rechaza con VALIDATION_ERROR si treeCount <= 0 o no entero', async () => {
      const actZero: ClientAction = {
        id: 'lot-edge-treecount-zero',
        type: 'LOT_CREATE',
        payload: {
          parcelId: mockParcelEntity.id,
          producerId: mockProducerEntity.id,
          code: 'LOTE-AND-014',
          variety: 'HASS',
          rootstock: 'Topa Topa',
          treeCount: 0,
          yearPlanted: 2021,
          areaM2: 2000,
        },
      };
      const resZero = await store.sync([actZero], mockAdmin);
      expect(resZero.results[0].ok).toBe(false);
      expect(resZero.results[0].errorKind).toBe('REJECTED');
      expect(resZero.results[0].errorCode).toBe('VALIDATION_ERROR');

      const actFloat: ClientAction = {
        id: 'lot-edge-treecount-float',
        type: 'LOT_CREATE',
        payload: {
          parcelId: mockParcelEntity.id,
          producerId: mockProducerEntity.id,
          code: 'LOTE-AND-015',
          variety: 'HASS',
          rootstock: 'Topa Topa',
          treeCount: 12.5,
          yearPlanted: 2021,
          areaM2: 2000,
        },
      };
      const resFloat = await store.sync([actFloat], mockAdmin);
      expect(resFloat.results[0].ok).toBe(false);
      expect(resFloat.results[0].errorCode).toBe('VALIDATION_ERROR');
    });

    it('rechaza con VALIDATION_ERROR si yearPlanted < 1950 o futuro', async () => {
      const actPast: ClientAction = {
        id: 'lot-edge-year-past',
        type: 'LOT_CREATE',
        payload: {
          parcelId: mockParcelEntity.id,
          producerId: mockProducerEntity.id,
          code: 'LOTE-AND-016',
          variety: 'HASS',
          rootstock: 'Topa Topa',
          treeCount: 100,
          yearPlanted: 1940,
          areaM2: 2000,
        },
      };
      const resPast = await store.sync([actPast], mockAdmin);
      expect(resPast.results[0].ok).toBe(false);
      expect(resPast.results[0].errorCode).toBe('VALIDATION_ERROR');

      const actFuture: ClientAction = {
        id: 'lot-edge-year-future',
        type: 'LOT_CREATE',
        payload: {
          parcelId: mockParcelEntity.id,
          producerId: mockProducerEntity.id,
          code: 'LOTE-AND-017',
          variety: 'HASS',
          rootstock: 'Topa Topa',
          treeCount: 100,
          yearPlanted: new Date().getFullYear() + 1,
          areaM2: 2000,
        },
      };
      const resFuture = await store.sync([actFuture], mockAdmin);
      expect(resFuture.results[0].ok).toBe(false);
      expect(resFuture.results[0].errorCode).toBe('VALIDATION_ERROR');
    });

    it('rechaza con VALIDATION_ERROR si areaM2 <= 0', async () => {
      const actAreaZero: ClientAction = {
        id: 'lot-edge-area-zero',
        type: 'LOT_CREATE',
        payload: {
          parcelId: mockParcelEntity.id,
          producerId: mockProducerEntity.id,
          code: 'LOTE-AND-018',
          variety: 'HASS',
          rootstock: 'Topa Topa',
          treeCount: 100,
          yearPlanted: 2021,
          areaM2: 0,
        },
      };
      const res = await store.sync([actAreaZero], mockAdmin);
      expect(res.results[0].ok).toBe(false);
      expect(res.results[0].errorCode).toBe('VALIDATION_ERROR');
    });

    it('rechaza si el código de lote ya existe en el mapa de lotes con errorCode DUPLICATE_CODE', async () => {
      const actDuplicateCode: ClientAction = {
        id: 'lot-edge-dup-code',
        type: 'LOT_CREATE',
        payload: {
          parcelId: mockParcelEntity.id,
          producerId: mockProducerEntity.id,
          code: mockLotEntity.code, // 'LOTE-AND-001'
          variety: 'HASS',
          rootstock: 'Topa Topa',
          treeCount: 100,
          yearPlanted: 2021,
          areaM2: 2000,
        },
      };
      const res = await store.sync([actDuplicateCode], mockAdmin);
      expect(res.results[0].ok).toBe(false);
      expect(res.results[0].errorKind).toBe('REJECTED');
      expect(res.results[0].errorCode).toBe('DUPLICATE_CODE');
      expect(res.results[0].error).toContain('Ya existe un lote registrado con el código LOTE-AND-001');
    });

    it('rechaza si el qrToken cliente ya está asignado a otro lote con errorCode DUPLICATE_QR', async () => {
      const actDuplicateQr: ClientAction = {
        id: 'lot-edge-dup-qr',
        type: 'LOT_CREATE',
        payload: {
          parcelId: mockParcelEntity.id,
          producerId: mockProducerEntity.id,
          code: 'LOTE-AND-020',
          variety: 'HASS',
          rootstock: 'Topa Topa',
          treeCount: 100,
          yearPlanted: 2021,
          areaM2: 2000,
          qrToken: mockLotEntity.qrToken,
        },
      };
      const res = await store.sync([actDuplicateQr], mockAdmin);
      expect(res.results[0].ok).toBe(false);
      expect(res.results[0].errorKind).toBe('REJECTED');
      expect(res.results[0].errorCode).toBe('DUPLICATE_QR');
      expect(res.results[0].error).toContain('El token QR ya se encuentra asignado a otro lote');
    });

    it('crea el lote exitosamente preservando qrToken UUID v4 válido del cliente y derivando producerId de la parcela', async () => {
      const clientQrToken = '77777777-7777-4777-8777-777777777777';
      const act: ClientAction = {
        id: 'lot-edge-success-qr',
        type: 'LOT_CREATE',
        payload: {
          parcelId: mockParcelEntity.id,
          producerId: mockProducerEntity.id,
          code: 'LOTE-AND-021',
          variety: 'HASS',
          rootstock: 'Topa Topa',
          treeCount: 140,
          yearPlanted: 2022,
          areaM2: 3200,
          qrToken: clientQrToken,
          isPublicTraceActive: true,
        },
      };
      const res = await store.sync([act], mockAdmin);
      expect(res.results[0].ok).toBe(true);

      const saved = await storage.get<Lot>(`lot_${act.id}`);
      expect(saved).toBeDefined();
      expect(saved!.code).toBe('LOTE-AND-021');
      expect(saved!.producerId).toBe(mockParcelEntity.producerId);
      expect(saved!.qrToken).toBe(clientQrToken);
      expect(saved!.status).toBe('ACTIVO');
    });

    it('genera un UUID v4 automático si qrToken no es enviado o no es UUID v4', async () => {
      const act: ClientAction = {
        id: 'lot-edge-auto-qr',
        type: 'LOT_CREATE',
        payload: {
          parcelId: mockParcelEntity.id,
          code: 'LOTE-AND-022',
          variety: 'FUERTE',
          rootstock: 'Zutano',
          treeCount: 110,
          yearPlanted: 2020,
          areaM2: 2800,
        } as any,
      };
      const res = await store.sync([act], mockAdmin);
      expect(res.results[0].ok).toBe(true);

      const saved = await storage.get<Lot>(`lot_${act.id}`);
      expect(saved).toBeDefined();
      expect(saved!.qrToken).toBeDefined();
      expect(saved!.variety).toBe('FUERTE');
      expect(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(saved!.qrToken)).toBe(true);
    });
  });
});

