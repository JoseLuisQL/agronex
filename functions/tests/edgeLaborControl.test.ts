// functions/tests/edgeLaborControl.test.ts
// Pruebas Unitarias de Paridad Edge (Durable Object): Programación y Control de Labores,
// Certificaciones de Acceso a Mercados y Compradores con Atribución QR.
// Verifica la simetría dual-backend exigida por AGENTS.md sección 3 y 6.

import { describe, expect, it, beforeEach } from 'bun:test';
import bcrypt from 'bcryptjs';
import { AgronexStore, type IDurableStorage, type UserRecord } from '../src/AgronexStore';
import type {
  User,
  Producer,
  Parcel,
  Lot,
  ClientAction,
  LaborSchedule,
  CertificationRequirement,
  BuyerContact,
} from '../../packages/contracts/src';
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

const TEST_PASSWORD_HASH = bcrypt.hashSync(`EdgeLabor-${crypto.randomUUID()}`, 10);

describe('Paridad Edge: Control de Labores y Acceso a Mercados (AgronexStore Durable Object)', () => {
  let storage: MockDurableStorage;
  let store: AgronexStore;

  const adminUserId = 'aaaa0000-0000-4000-8000-000000000001';
  const prodUserId = 'bbbb0000-0000-4000-8000-000000000002';
  const otherProdUserId = 'cccc0000-0000-4000-8000-000000000003';
  const producerEntityId = 'c0000000-0000-4000-8000-000000000001';
  const otherProducerEntityId = 'c0000000-0000-4000-8000-000000000002';
  const parcelEntityId = 'd0000000-0000-4000-8000-000000000001';
  const lotEntityId = 'e0000000-0000-4000-8000-000000000001';
  const foreignLotId = 'e0000000-0000-4000-8000-000000000009';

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
  });

  const scheduleCreateAction = (id: string, overrides: Record<string, unknown> = {}): ClientAction =>
    ({
      id,
      type: 'SCHEDULE_CREATE',
      payload: {
        lotId: lotEntityId,
        activityType: 'RIEGO',
        plannedDate: '2026-06-15',
        responsibleName: 'Fortunato Quispe',
        ...overrides,
      },
    } as ClientAction);

  const certCreateAction = (id: string, overrides: Record<string, unknown> = {}): ClientAction =>
    ({
      id,
      type: 'CERT_REQUIREMENT_CREATE',
      payload: {
        producerId: producerEntityId,
        certificationType: 'GLOBALGAP',
        requirement: 'Registro de aplicaciones con periodo de carencia LMR',
        ...overrides,
      },
    } as ClientAction);

  const buyerCreateAction = (id: string, overrides: Record<string, unknown> = {}): ClientAction =>
    ({
      id,
      type: 'BUYER_CONTACT_CREATE',
      payload: {
        producerId: producerEntityId,
        companyName: 'Exportadora Andina S.A.C.',
        origin: 'QR_PUBLICO',
        contactDate: '2026-06-10',
        country: 'Chile',
        channel: 'WhatsApp',
        ...overrides,
      },
    } as ClientAction);

  async function seedForeignProducerAndLot() {
    const otherUser: UserRecord = {
      id: otherProdUserId,
      dni: '20000003',
      name: 'Otro Productor',
      role: 'productor',
      isActive: true,
      mustChangePassword: false,
      passwordHash: TEST_PASSWORD_HASH,
      createdAt: new Date().toISOString(),
    };
    const otherProducer: Producer = {
      id: otherProducerEntityId,
      userId: otherProdUserId,
      dni: '20000003',
      fullName: 'Otro Productor',
      phone: '984000000',
      community: 'Pacucha',
      sector: 'Centro',
      totalParcels: 1,
      status: 'ACTIVO',
      createdAt: new Date().toISOString(),
    };
    const foreignLot: Lot = {
      ...mockLotEntity,
      id: foreignLotId,
      producerId: otherProducerEntityId,
      code: 'LOTE-AND-002',
      qrToken: '66666666-6666-4666-8666-666666666666',
    };
    await storage.put(`user_${otherUser.id}`, otherUser);
    await storage.put(`producer_${otherProducer.id}`, otherProducer);
    await storage.put(`lot_${foreignLot.id}`, foreignLot);
  }

  // ---------------------------------------------------------------
  // SCHEDULE_CREATE en Edge
  // ---------------------------------------------------------------
  describe('SCHEDULE_CREATE en Edge', () => {
    it('el administrador programa una labor y persiste como PENDIENTE en schedule_', async () => {
      const action = scheduleCreateAction('aaaa0000-0000-4000-8000-000000000001');
      const res = await store.sync([action], mockAdmin);
      expect(res.results[0].ok).toBe(true);

      const stored = await storage.get<LaborSchedule>('schedule_aaaa0000-0000-4000-8000-000000000001');
      expect(stored).toBeDefined();
      expect(stored!.status).toBe('PENDIENTE');
      expect(stored!.activityType).toBe('RIEGO');
      expect(stored!.plannedDate).toBe('2026-06-15');
      expect(stored!.producerId).toBe(producerEntityId);
      expect(stored!.createdBy).toBe(adminUserId);
    });

    it('deduplica por action.id: reintentos concurrentes no duplican la programación', async () => {
      const action = scheduleCreateAction('aaaa0000-0000-4000-8000-000000000002');
      const [resA, resB] = await Promise.all([
        store.sync([action], mockAdmin),
        store.sync([action], mockAdmin),
      ]);
      expect(resA.results[0].ok).toBe(true);
      expect(resB.results[0].ok).toBe(true);

      const schedulesMap = await storage.list({ prefix: 'schedule_' });
      expect(schedulesMap.size).toBe(1);
    });

    it('el productor programa labores en su propio lote', async () => {
      const action = scheduleCreateAction('aaaa0000-0000-4000-8000-000000000003');
      const res = await store.sync([action], mockProductor);
      expect(res.results[0].ok).toBe(true);
    });

    it('el productor NO programa labores en lote ajeno (RBAC simétrico al VPS)', async () => {
      await seedForeignProducerAndLot();
      const action = scheduleCreateAction('aaaa0000-0000-4000-8000-000000000004', {
        lotId: foreignLotId,
      });
      const res = await store.sync([action], mockProductor);
      expect(res.results[0].ok).toBe(false);
      expect(res.results[0].errorKind).toBe('REJECTED');
      expect(res.results[0].errorCode).toBe('FORBIDDEN');

      const schedulesMap = await storage.list({ prefix: 'schedule_' });
      expect(schedulesMap.size).toBe(0);
    });

    it('rechaza con NOT_FOUND cuando el lote no existe en el almacén', async () => {
      const action = scheduleCreateAction('aaaa0000-0000-4000-8000-000000000005', {
        lotId: '00000000-0000-4000-8000-000000000000',
      });
      const res = await store.sync([action], mockAdmin);
      expect(res.results[0].ok).toBe(false);
      expect(res.results[0].errorCode).toBe('NOT_FOUND');
    });

    it('la reprogramación cancela la original retrasada en la misma acción', async () => {
      const original = scheduleCreateAction('aaaa0000-0000-4000-8000-000000000006', {
        plannedDate: '2026-06-01',
      });
      await store.sync([original], mockAdmin);

      const reprogrammed = scheduleCreateAction('aaaa0000-0000-4000-8000-000000000007', {
        plannedDate: '2026-06-20',
        reprogrammedFromId: 'aaaa0000-0000-4000-8000-000000000006',
      });
      const res = await store.sync([reprogrammed], mockAdmin);
      expect(res.results[0].ok).toBe(true);

      const orig = await storage.get<LaborSchedule>('schedule_aaaa0000-0000-4000-8000-000000000006');
      expect(orig!.status).toBe('CANCELADA');
      expect(orig!.cancelReason).toBe('Reprogramada por retraso');

      const repro = await storage.get<LaborSchedule>('schedule_aaaa0000-0000-4000-8000-000000000007');
      expect(repro!.status).toBe('PENDIENTE');
      expect(repro!.reprogrammedFromId).toBe('aaaa0000-0000-4000-8000-000000000006');
    });

    it('la reprogramación de una programación al día usa motivo de ajuste y no retraso', async () => {
      const futureDate = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
      const original = scheduleCreateAction('aaaa0000-0000-4000-8000-000000000016', {
        plannedDate: futureDate,
      });
      await store.sync([original], mockAdmin);

      const reprogrammed = scheduleCreateAction('aaaa0000-0000-4000-8000-000000000017', {
        plannedDate: futureDate,
        reprogrammedFromId: 'aaaa0000-0000-4000-8000-000000000016',
      });
      const res = await store.sync([reprogrammed], mockAdmin);
      expect(res.results[0].ok).toBe(true);

      const orig = await storage.get<LaborSchedule>('schedule_aaaa0000-0000-4000-8000-000000000016');
      expect(orig!.status).toBe('CANCELADA');
      expect(orig!.cancelReason).toBe('Reprogramada por ajuste de planificación');
    });

    it('preserva repetitionOfScheduleId para control de repeticiones', async () => {
      const action = scheduleCreateAction('aaaa0000-0000-4000-8000-000000000008', {
        repetitionOfScheduleId: 'aaaa0000-0000-4000-8000-000000000006',
      });
      const res = await store.sync([action], mockAdmin);
      expect(res.results[0].ok).toBe(true);
      const stored = await storage.get<LaborSchedule>('schedule_aaaa0000-0000-4000-8000-000000000008');
      expect(stored!.repetitionOfScheduleId).toBe('aaaa0000-0000-4000-8000-000000000006');
    });
  });

  // ---------------------------------------------------------------
  // SCHEDULE_UPDATE / SCHEDULE_DELETE en Edge
  // ---------------------------------------------------------------
  describe('SCHEDULE_UPDATE y SCHEDULE_DELETE en Edge', () => {
    it('rechaza cancelación sin motivo con REASON_REQUIRED', async () => {
      await store.sync([scheduleCreateAction('aaaa0000-0000-4000-8000-000000000009')], mockAdmin);

      const cancel: ClientAction = {
        id: 'aaaa0000-0000-4000-8000-00000000000a',
        type: 'SCHEDULE_UPDATE',
        payload: {
          id: 'aaaa0000-0000-4000-8000-000000000009',
          changes: { status: 'CANCELADA' },
        },
      };
      const res = await store.sync([cancel], mockAdmin);
      expect(res.results[0].ok).toBe(false);
      expect(res.results[0].errorCode).toBe('REASON_REQUIRED');

      const stored = await storage.get<LaborSchedule>('schedule_aaaa0000-0000-4000-8000-000000000009');
      expect(stored!.status).toBe('PENDIENTE');
    });

    it('rechaza motivo de solo espacios con REASON_REQUIRED', async () => {
      await store.sync([scheduleCreateAction('aaaa0000-0000-4000-8000-000000000015')], mockAdmin);
      const cancel: ClientAction = {
        id: 'aaaa0000-0000-4000-8000-000000000016',
        type: 'SCHEDULE_UPDATE',
        payload: {
          id: 'aaaa0000-0000-4000-8000-000000000015',
          changes: { status: 'CANCELADA', cancelReason: '      ' },
        },
      };
      const res = await store.sync([cancel], mockAdmin);
      expect(res.results[0].ok).toBe(false);
      expect(res.results[0].errorCode).toBe('REASON_REQUIRED');
    });

    it('cancela correctamente con motivo válido', async () => {
      await store.sync([scheduleCreateAction('aaaa0000-0000-4000-8000-00000000000b')], mockAdmin);
      const cancel: ClientAction = {
        id: 'aaaa0000-0000-4000-8000-00000000000c',
        type: 'SCHEDULE_UPDATE',
        payload: {
          id: 'aaaa0000-0000-4000-8000-00000000000b',
          changes: { status: 'CANCELADA', cancelReason: 'Lluvias intensas en el sector' },
        },
      };
      const res = await store.sync([cancel], mockAdmin);
      expect(res.results[0].ok).toBe(true);

      const stored = await storage.get<LaborSchedule>('schedule_aaaa0000-0000-4000-8000-00000000000b');
      expect(stored!.status).toBe('CANCELADA');
      expect(stored!.cancelReason).toBe('Lluvias intensas en el sector');
      expect(stored!.updatedAt).toBeDefined();
    });

    it('retorna NOT_FOUND para programación inexistente', async () => {
      const update: ClientAction = {
        id: 'aaaa0000-0000-4000-8000-00000000000d',
        type: 'SCHEDULE_UPDATE',
        payload: {
          id: '00000000-0000-4000-8000-000000000000',
          changes: { plannedDate: '2026-07-01' },
        },
      };
      const res = await store.sync([update], mockAdmin);
      expect(res.results[0].ok).toBe(false);
      expect(res.results[0].errorCode).toBe('NOT_FOUND');
    });

    it('rechaza changes con claves desconocidas con VALIDATION_ERROR', async () => {
      await store.sync([scheduleCreateAction('aaaa0000-0000-4000-8000-00000000000e')], mockAdmin);
      const malicious = {
        id: 'aaaa0000-0000-4000-8000-00000000000f',
        type: 'SCHEDULE_UPDATE',
        payload: {
          id: 'aaaa0000-0000-4000-8000-00000000000e',
          changes: { status: 'PENDIENTE', claveInyectada: 'x' },
        },
      } as unknown as ClientAction;
      const res = await store.sync([malicious], mockAdmin);
      expect(res.results[0].ok).toBe(false);
      expect(res.results[0].errorCode).toBe('VALIDATION_ERROR');
    });

    it('permite reprogramar la fecha planificada', async () => {
      await store.sync([scheduleCreateAction('aaaa0000-0000-4000-8000-000000000010')], mockAdmin);
      const update: ClientAction = {
        id: 'aaaa0000-0000-4000-8000-000000000011',
        type: 'SCHEDULE_UPDATE',
        payload: {
          id: 'aaaa0000-0000-4000-8000-000000000010',
          changes: { plannedDate: '2026-07-15' },
        },
      };
      const res = await store.sync([update], mockAdmin);
      expect(res.results[0].ok).toBe(true);

      const stored = await storage.get<LaborSchedule>('schedule_aaaa0000-0000-4000-8000-000000000010');
      expect(stored!.plannedDate).toBe('2026-07-15');
    });

    it('SCHEDULE_DELETE: el productor recibe FORBIDDEN (simetría RBAC)', async () => {
      const del: ClientAction = {
        id: 'aaaa0000-0000-4000-8000-000000000012',
        type: 'SCHEDULE_DELETE',
        payload: { id: 'aaaa0000-0000-4000-8000-000000000009' },
      };
      const res = await store.sync([del], mockProductor);
      expect(res.results[0].ok).toBe(false);
      expect(res.results[0].errorCode).toBe('FORBIDDEN');
    });

    it('SCHEDULE_DELETE: el administrador elimina programaciones no ejecutadas', async () => {
      await store.sync([scheduleCreateAction('aaaa0000-0000-4000-8000-000000000013')], mockAdmin);
      const del: ClientAction = {
        id: 'aaaa0000-0000-4000-8000-000000000014',
        type: 'SCHEDULE_DELETE',
        payload: { id: 'aaaa0000-0000-4000-8000-000000000013' },
      };
      const res = await store.sync([del], mockAdmin);
      expect(res.results[0].ok).toBe(true);

      const stored = await storage.get<LaborSchedule>('schedule_aaaa0000-0000-4000-8000-000000000013');
      expect(stored).toBeUndefined();
    });
  });

  // ---------------------------------------------------------------
  // CERT_REQUIREMENT_* en Edge
  // ---------------------------------------------------------------
  describe('CERT_REQUIREMENT_CREATE/UPDATE/DELETE en Edge', () => {
    it('el productor autoevalúa requisitos propios pero recibe FORBIDDEN en registros ajenos', async () => {
      const own = await store.sync([certCreateAction('cccc0000-0000-4000-8000-000000000001')], mockProductor);
      expect(own.results[0].ok).toBe(true);

      await seedForeignProducerAndLot();
      const foreign = await store.sync(
        [certCreateAction('cccc0000-0000-4000-8000-00000000001f', { producerId: otherProducerEntityId })],
        mockProductor
      );
      expect(foreign.results[0].ok).toBe(false);
      expect(foreign.results[0].errorCode).toBe('FORBIDDEN');

      const reqsMap = await storage.list({ prefix: 'certreq_' });
      expect(reqsMap.size).toBe(1);
    });

    it('el administrador registra el requisito con estado PENDIENTE por defecto', async () => {
      const res = await store.sync([certCreateAction('cccc0000-0000-4000-8000-000000000002')], mockAdmin);
      expect(res.results[0].ok).toBe(true);

      const stored = await storage.get<CertificationRequirement>('certreq_cccc0000-0000-4000-8000-000000000002');
      expect(stored).toBeDefined();
      expect(stored!.status).toBe('PENDIENTE');
      expect(stored!.certificationType).toBe('GLOBALGAP');
    });

    it('rechaza con NOT_FOUND cuando el productor no existe', async () => {
      const res = await store.sync(
        [certCreateAction('cccc0000-0000-4000-8000-000000000003', { producerId: '00000000-0000-4000-8000-000000000000' })],
        mockAdmin
      );
      expect(res.results[0].ok).toBe(false);
      expect(res.results[0].errorCode).toBe('NOT_FOUND');
    });

    it('deduplica ante reintentos de sincronización', async () => {
      const action = certCreateAction('cccc0000-0000-4000-8000-000000000004');
      await store.sync([action], mockAdmin);
      const res2 = await store.sync([action], mockAdmin);
      expect(res2.results[0].ok).toBe(true);

      const reqsMap = await storage.list({ prefix: 'certreq_' });
      expect(reqsMap.size).toBe(1);
    });

    it('CERT_REQUIREMENT_UPDATE a CUMPLIDO sella completedAt en la entidad', async () => {
      await store.sync([certCreateAction('cccc0000-0000-4000-8000-000000000005')], mockAdmin);
      const update: ClientAction = {
        id: 'cccc0000-0000-4000-8000-000000000006',
        type: 'CERT_REQUIREMENT_UPDATE',
        payload: {
          id: 'cccc0000-0000-4000-8000-000000000005',
          changes: { status: 'CUMPLIDO' },
        },
      };
      const res = await store.sync([update], mockAdmin);
      expect(res.results[0].ok).toBe(true);

      const stored = await storage.get<CertificationRequirement>('certreq_cccc0000-0000-4000-8000-000000000005');
      expect(stored!.status).toBe('CUMPLIDO');
      expect(stored!.completedAt).toBeDefined();
    });

    it('CERT_REQUIREMENT_UPDATE retorna NOT_FOUND para requisito inexistente', async () => {
      const update: ClientAction = {
        id: 'cccc0000-0000-4000-8000-000000000007',
        type: 'CERT_REQUIREMENT_UPDATE',
        payload: {
          id: '00000000-0000-4000-8000-000000000000',
          changes: { status: 'CUMPLIDO' },
        },
      };
      const res = await store.sync([update], mockAdmin);
      expect(res.results[0].ok).toBe(false);
      expect(res.results[0].errorCode).toBe('NOT_FOUND');
    });

    it('CERT_REQUIREMENT_DELETE permite al propietario y bloquea requisitos ajenos', async () => {
      await store.sync([certCreateAction('cccc0000-0000-4000-8000-000000000008')], mockAdmin);

      const ownDelete: ClientAction = {
        id: 'cccc0000-0000-4000-8000-000000000009',
        type: 'CERT_REQUIREMENT_DELETE',
        payload: { id: 'cccc0000-0000-4000-8000-000000000008' },
      };
      const resOwn = await store.sync([ownDelete], mockProductor);
      expect(resOwn.results[0].ok).toBe(true);

      await seedForeignProducerAndLot();
      await store.sync(
        [certCreateAction('cccc0000-0000-4000-8000-00000000000b', { producerId: otherProducerEntityId })],
        mockAdmin
      );
      const foreignDelete: ClientAction = {
        id: 'cccc0000-0000-4000-8000-00000000000c',
        type: 'CERT_REQUIREMENT_DELETE',
        payload: { id: 'cccc0000-0000-4000-8000-00000000000b' },
      };
      const resForeign = await store.sync([foreignDelete], mockProductor);
      expect(resForeign.results[0].ok).toBe(false);
      expect(resForeign.results[0].errorCode).toBe('FORBIDDEN');

      const del: ClientAction = {
        id: 'cccc0000-0000-4000-8000-00000000000a',
        type: 'CERT_REQUIREMENT_DELETE',
        payload: { id: 'cccc0000-0000-4000-8000-00000000000b' },
      };
      const res = await store.sync([del], mockAdmin);
      expect(res.results[0].ok).toBe(true);

      const stored = await storage.get<CertificationRequirement>('certreq_cccc0000-0000-4000-8000-00000000000b');
      expect(stored).toBeUndefined();
    });

    it('persiste metadatos de catálogo e institución para evaluación inteligente', async () => {
      const action = certCreateAction('cccc0000-0000-4000-8000-00000000000b', {
        certificationType: 'SENASA_BPA',
        certificationProduct: 'PALTA_HASS',
        institution: 'SENASA',
        catalogItemId: 'senasa-bpa-palta-001',
        catalogVersion: '2025.11-senasa-bpa-pro-siag-22',
        requirementCode: 'BPA-01',
        requirement: 'Identificación del predio, titularidad y croquis de unidades productivas',
        evidenceRequired: true,
      });
      const res = await store.sync([action], mockAdmin);
      expect(res.results[0].ok).toBe(true);

      const stored = await storage.get<CertificationRequirement>(
        'certreq_cccc0000-0000-4000-8000-00000000000b'
      );
      expect(stored?.institution).toBe('SENASA');
      expect(stored?.catalogItemId).toBe('senasa-bpa-palta-001');
      expect(stored?.catalogVersion).toBe('2025.11-senasa-bpa-pro-siag-22');
      expect(stored?.requirementCode).toBe('BPA-01');
      expect(stored?.evidenceRequired).toBe(true);
    });

    it('deduplica requisitos del mismo item de catálogo aunque lleguen con action.id distinto', async () => {
      const payload = {
        certificationType: 'SENASA_BPA' as const,
        catalogItemId: 'senasa-bpa-palta-002',
        requirement: 'Plan de implementación de BPA documentado y aprobado',
      };
      const first = await store.sync(
        [certCreateAction('cccc0000-0000-4000-8000-00000000000c', payload)],
        mockAdmin
      );
      const second = await store.sync(
        [certCreateAction('cccc0000-0000-4000-8000-00000000000d', payload)],
        mockAdmin
      );
      expect(first.results[0].ok).toBe(true);
      expect(second.results[0].ok).toBe(true);
      expect(second.results[0].affectedId).toBe('cccc0000-0000-4000-8000-00000000000c');

      const reqsMap = await storage.list({ prefix: 'certreq_' });
      expect(reqsMap.size).toBe(1);
    });

    it('permite evaluar el mismo item de catálogo en productos diferentes sin colisionar', async () => {
      const basePayload = {
        certificationType: 'SENASA_BPA' as const,
        catalogItemId: 'senasa-bpa-palta-producto-001',
        requirement: 'Plan de implementación de BPA documentado y aprobado',
      };
      const first = await store.sync(
        [
          certCreateAction('cccc0000-0000-4000-8000-000000000020', {
            ...basePayload,
            certificationProduct: 'PALTA_HASS',
          }),
        ],
        mockAdmin
      );
      const second = await store.sync(
        [
          certCreateAction('cccc0000-0000-4000-8000-000000000021', {
            ...basePayload,
            certificationProduct: 'PALTA',
          }),
        ],
        mockAdmin
      );

      expect(first.results[0].ok).toBe(true);
      expect(second.results[0].ok).toBe(true);
      const reqsMap = await storage.list({ prefix: 'certreq_' });
      expect(reqsMap.size).toBe(2);
      expect(
        Array.from(reqsMap.values()).map((req) => req.certificationProduct).sort()
      ).toEqual(['PALTA', 'PALTA_HASS']);
    });

    it('sanea localUri de adjuntos antes de persistir el canon en Durable Object', async () => {
      const attachmentId = 'cccc0000-0000-4000-8000-00000000000e';
      const action = certCreateAction('cccc0000-0000-4000-8000-00000000000f', {
        certificationType: 'GLOBALGAP',
        evidenceRequired: true,
        evidenceAttachments: [
          {
            id: attachmentId,
            kind: 'DOCUMENTO',
            fileName: 'plan-globalgap.pdf',
            mimeType: 'application/pdf',
            localUri: 'data:application/pdf;base64,JVBERi0xLjQ=',
            uploadStatus: 'PENDING',
            createdAt: new Date().toISOString(),
          },
          {
            id: 'cccc0000-0000-4000-8000-000000000031',
            kind: 'DOCUMENTO',
            fileName: 'plan-globalgap-firmado.pdf',
            mimeType: 'application/pdf',
            remoteUrl:
              '/uploads/cert-cccc0000-0000-4000-8000-00000000000f/cccc0000-0000-4000-8000-000000000031.pdf?maud=app&mexp=1999999999&msig=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
            uploadStatus: 'UPLOADED',
            createdAt: new Date().toISOString(),
          },
        ],
      });
      const res = await store.sync([action], mockAdmin);
      expect(res.results[0].ok).toBe(true);

      const stored = await storage.get<CertificationRequirement>(
        'certreq_cccc0000-0000-4000-8000-00000000000f'
      );
      expect(stored?.evidenceAttachments?.[0].localUri).toBeUndefined();
      expect(stored?.evidenceAttachments?.[0].uploadStatus).toBe('PENDING');
      expect(stored?.evidenceAttachments?.[1].remoteUrl).toBe(
        '/uploads/cert-cccc0000-0000-4000-8000-00000000000f/cccc0000-0000-4000-8000-000000000031.pdf'
      );
      expect(stored?.evidenceAttachments?.[1].remoteUrl).not.toContain('msig=');
      expect(stored?.evidenceAttachments?.[1].uploadStatus).toBe('UPLOADED');
    });

    it('uploadCertificationEvidence materializa PDF remoto y responde idempotentemente', async () => {
      const requirementId = 'cccc0000-0000-4000-8000-000000000010';
      const attachmentId = 'cccc0000-0000-4000-8000-000000000011';
      await store.sync(
        [
          certCreateAction(requirementId, {
            certificationType: 'SENASA_BPA',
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
          }),
        ],
        mockAdmin
      );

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

      const stored = await storage.get<CertificationRequirement>(`certreq_${requirementId}`);
      expect(stored?.evidenceAttachments?.[0].remoteUrl).toBe(canonicalUrl);
      expect(stored?.evidenceAttachments?.[0].uploadStatus).toBe('UPLOADED');

      const snapshot = await store.buildSnapshot(mockAdmin as unknown as User);
      const snapshotAttachment = snapshot.certificationRequirements
        ?.find((item) => item.id === requirementId)
        ?.evidenceAttachments?.find((item) => item.id === attachmentId);
      expectSignedMediaUrl(snapshotAttachment?.remoteUrl, canonicalUrl, 'app');

      const downloaded = await store.readBinaryFile(`certification/${requirementId}/${attachmentId}.pdf`);
      expect(downloaded).not.toBeNull();
      expect(new Uint8Array(downloaded!.body)).toEqual(new Uint8Array(pdfBytes));

      const repeated = await store.uploadCertificationEvidence(
        requirementId,
        attachmentId,
        'application/pdf',
        pdfBytes,
        mockAdmin
      );
      expect(repeated.ok).toBe(true);
      expectSignedMediaUrl(repeated.remoteUrl, canonicalUrl, 'app');
    });

    it('uploadCertificationEvidence rechaza MIME no permitido con error estructurado', async () => {
      const requirementId = 'cccc0000-0000-4000-8000-000000000012';
      const attachmentId = 'cccc0000-0000-4000-8000-000000000013';
      await store.sync(
        [
          certCreateAction(requirementId, {
            certificationType: 'ORGANICO',
            evidenceRequired: true,
            evidenceAttachments: [
              {
                id: attachmentId,
                kind: 'DOCUMENTO',
                fileName: 'script.exe',
                mimeType: 'application/x-msdownload',
                uploadStatus: 'PENDING',
                createdAt: new Date().toISOString(),
              },
            ],
          }),
        ],
        mockAdmin
      );

      const result = await store.uploadCertificationEvidence(
        requirementId,
        attachmentId,
        'application/x-msdownload',
        new Uint8Array([77, 90]).buffer,
        mockAdmin
      );
      expect(result.ok).toBe(false);
      expect(result.errorCode).toBe('INVALID_MIME');
    });

    it('uploadCertificationEvidence rechaza contenido ejecutable disfrazado de PDF', async () => {
      const requirementId = 'cccc0000-0000-4000-8000-000000000014';
      const attachmentId = 'cccc0000-0000-4000-8000-000000000015';
      await store.sync(
        [
          certCreateAction(requirementId, {
            certificationType: 'ORGANICO',
            evidenceRequired: true,
            evidenceAttachments: [
              {
                id: attachmentId,
                kind: 'DOCUMENTO',
                fileName: 'documento.pdf',
                mimeType: 'application/pdf',
                uploadStatus: 'PENDING',
                createdAt: new Date().toISOString(),
              },
            ],
          }),
        ],
        mockAdmin
      );

      const result = await store.uploadCertificationEvidence(
        requirementId,
        attachmentId,
        'application/pdf',
        new TextEncoder().encode('MZexecutable').buffer,
        mockAdmin
      );
      expect(result.ok).toBe(false);
      expect(result.errorCode).toBe('INVALID_FILE_SIGNATURE');

      const stored = await storage.get<CertificationRequirement>(`certreq_${requirementId}`);
      expect(stored?.evidenceAttachments?.[0].uploadStatus).toBe('PENDING');
    });

    it('persiste binarios fragmentados y los reconstruye byte a byte sin depender de R2', async () => {
      const key = 'certification/test-requirement/test-attachment.pdf';
      const bytes = new Uint8Array(150_000);
      for (let index = 0; index < bytes.length; index += 1) {
        bytes[index] = index % 251;
      }

      await store.storeBinaryFile(key, 'application/pdf', bytes.buffer);
      const downloaded = await store.readBinaryFile(key);

      expect(downloaded).not.toBeNull();
      expect(downloaded!.sizeBytes).toBe(bytes.length);
      expect(downloaded!.mimeType).toBe('application/pdf');
      expect(new Uint8Array(downloaded!.body)).toEqual(bytes);
    });

    it('usa Cloudflare R2 cuando el binding EVIDENCE_BUCKET está configurado', async () => {
      const writes: Array<{ key: string; size: number; contentType?: string }> = [];
      const objects = new Map<string, ArrayBuffer>();
      const bucket = {
        async put(key: string, value: ArrayBuffer, options?: { httpMetadata?: { contentType?: string } }) {
          objects.set(key, value);
          writes.push({ key, size: value.byteLength, contentType: options?.httpMetadata?.contentType });
        },
        async get(key: string) {
          const value = objects.get(key);
          return value ? { arrayBuffer: async () => value } : null;
        },
      };
      const r2Store = new AgronexStore({ storage: new MockDurableStorage() }, { EVIDENCE_BUCKET: bucket });
      const bytes = new Uint8Array([1, 2, 3, 4, 5]).buffer;

      await r2Store.storeBinaryFile('certification/r2/test.pdf', 'application/pdf', bytes);
      const downloaded = await r2Store.readBinaryFile('certification/r2/test.pdf');

      expect(writes).toEqual([
        { key: 'certification/r2/test.pdf', size: 5, contentType: 'application/pdf' },
      ]);
      expect(new Uint8Array(downloaded!.body)).toEqual(new Uint8Array(bytes));
    });
  });

  // ---------------------------------------------------------------
  // BUYER_CONTACT_* en Edge
  // ---------------------------------------------------------------
  describe('BUYER_CONTACT_CREATE/UPDATE/DELETE en Edge', () => {
    it('el productor registra compradores propios con atribución QR íntegra', async () => {
      const res = await store.sync([buyerCreateAction('dddd0000-0000-4000-8000-000000000001')], mockProductor);
      expect(res.results[0].ok).toBe(true);

      const stored = await storage.get<BuyerContact>('buyer_dddd0000-0000-4000-8000-000000000001');
      expect(stored).toBeDefined();
      expect(stored!.origin).toBe('QR_PUBLICO');
      expect(stored!.status).toBe('CONTACTADO');
      expect(stored!.companyName).toBe('Exportadora Andina S.A.C.');
    });

    it('el productor NO registra compradores de otro productor (RBAC simétrico)', async () => {
      await seedForeignProducerAndLot();
      const res = await store.sync(
        [buyerCreateAction('dddd0000-0000-4000-8000-000000000002', { producerId: otherProducerEntityId })],
        mockProductor
      );
      expect(res.results[0].ok).toBe(false);
      expect(res.results[0].errorCode).toBe('FORBIDDEN');

      const buyersMap = await storage.list({ prefix: 'buyer_' });
      expect(buyersMap.size).toBe(0);
    });

    it('el administrador registra compradores para cualquier productor', async () => {
      const res = await store.sync([buyerCreateAction('dddd0000-0000-4000-8000-000000000003')], mockAdmin);
      expect(res.results[0].ok).toBe(true);
    });

    it('rechaza con NOT_FOUND cuando el productor no existe', async () => {
      const res = await store.sync(
        [buyerCreateAction('dddd0000-0000-4000-8000-000000000004', { producerId: '00000000-0000-4000-8000-000000000000' })],
        mockAdmin
      );
      expect(res.results[0].ok).toBe(false);
      expect(res.results[0].errorCode).toBe('NOT_FOUND');
    });

    it('deduplica ante reintentos de sincronización offline', async () => {
      const action = buyerCreateAction('dddd0000-0000-4000-8000-000000000005');
      await store.sync([action], mockProductor);
      const res2 = await store.sync([action], mockProductor);
      expect(res2.results[0].ok).toBe(true);

      const buyersMap = await storage.list({ prefix: 'buyer_' });
      expect(buyersMap.size).toBe(1);
    });

    it('BUYER_CONTACT_UPDATE avanza el pipeline preservando la atribución QR', async () => {
      await store.sync([buyerCreateAction('dddd0000-0000-4000-8000-000000000006')], mockProductor);
      const update: ClientAction = {
        id: 'dddd0000-0000-4000-8000-000000000007',
        type: 'BUYER_CONTACT_UPDATE',
        payload: {
          id: 'dddd0000-0000-4000-8000-000000000006',
          changes: { status: 'NEGOCIACION' },
        },
      };
      const res = await store.sync([update], mockProductor);
      expect(res.results[0].ok).toBe(true);

      const stored = await storage.get<BuyerContact>('buyer_dddd0000-0000-4000-8000-000000000006');
      expect(stored!.status).toBe('NEGOCIACION');
      expect(stored!.origin).toBe('QR_PUBLICO');
    });

    it('BUYER_CONTACT_UPDATE retorna NOT_FOUND para contacto inexistente', async () => {
      const update: ClientAction = {
        id: 'dddd0000-0000-4000-8000-000000000008',
        type: 'BUYER_CONTACT_UPDATE',
        payload: {
          id: '00000000-0000-4000-8000-000000000000',
          changes: { status: 'CERRADO' },
        },
      };
      const res = await store.sync([update], mockAdmin);
      expect(res.results[0].ok).toBe(false);
      expect(res.results[0].errorCode).toBe('NOT_FOUND');
    });

    it('BUYER_CONTACT_UPDATE del productor sobre contacto ajeno recibe FORBIDDEN', async () => {
      await seedForeignProducerAndLot();
      await store.sync(
        [buyerCreateAction('dddd0000-0000-4000-8000-000000000009', { producerId: otherProducerEntityId })],
        mockAdmin
      );

      const update: ClientAction = {
        id: 'dddd0000-0000-4000-8000-00000000000a',
        type: 'BUYER_CONTACT_UPDATE',
        payload: {
          id: 'dddd0000-0000-4000-8000-000000000009',
          changes: { status: 'CERRADO' },
        },
      };
      const res = await store.sync([update], mockProductor);
      expect(res.results[0].ok).toBe(false);
      expect(res.results[0].errorCode).toBe('FORBIDDEN');
    });

    it('BUYER_CONTACT_DELETE es idempotente: eliminar inexistente retorna ok', async () => {
      const del: ClientAction = {
        id: 'dddd0000-0000-4000-8000-00000000000b',
        type: 'BUYER_CONTACT_DELETE',
        payload: { id: '00000000-0000-4000-8000-000000000000' },
      };
      const res = await store.sync([del], mockAdmin);
      expect(res.results[0].ok).toBe(true);
    });
  });

  // ---------------------------------------------------------------
  // Snapshot Edge con las nuevas colecciones
  // ---------------------------------------------------------------
  describe('Snapshot Edge: nuevas colecciones y aislamiento por rol', () => {
    it('el snapshot del administrador incluye schedules, certificaciones y compradores', async () => {
      await store.sync([scheduleCreateAction('aaaa0000-0000-4000-8000-000000000020')], mockAdmin);
      await store.sync([certCreateAction('cccc0000-0000-4000-8000-000000000020')], mockAdmin);
      await store.sync([buyerCreateAction('dddd0000-0000-4000-8000-000000000020')], mockAdmin);

      const snapshot = await store.buildSnapshot(mockAdmin as unknown as User);
      expect(snapshot.schedules?.length).toBe(1);
      expect(snapshot.certificationRequirements?.length).toBe(1);
      expect(snapshot.buyerContacts?.length).toBe(1);
    });

    it('el snapshot del productor aísla compradores ajenos pero incluye los propios', async () => {
      await seedForeignProducerAndLot();
      await store.sync([buyerCreateAction('dddd0000-0000-4000-8000-000000000021')], mockAdmin);
      await store.sync(
        [buyerCreateAction('dddd0000-0000-4000-8000-000000000022', { producerId: otherProducerEntityId })],
        mockAdmin
      );

      const snapshot = await store.buildSnapshot(mockProductor as unknown as User);
      expect(snapshot.buyerContacts?.length).toBe(1);
      expect(snapshot.buyerContacts![0].producerId).toBe(producerEntityId);
    });
  });
});
