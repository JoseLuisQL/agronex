// functions/tests/edge.test.ts
// Pruebas Unitarias para Backend Serverless Edge (Cloudflare Durable Object AgronexStore)

import { describe, expect, it, beforeEach } from 'bun:test';
import { AgronexStore, type IDurableStorage } from '../src/AgronexStore';
import type {
  User,
  Producer,
  Parcel,
  Lot,
  ClientAction,
} from '../../packages/contracts/src';
import { getTodayLimaKey } from '../../packages/contracts/src';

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

describe('FASE 3: Backend Serverless Edge (Cloudflare Durable Objects)', () => {
  let storage: MockDurableStorage;
  let store: AgronexStore;

  const mockAdmin: User = {
    id: 'user-admin-edge',
    dni: '10000001',
    name: 'Admin Edge',
    role: 'admin',
    isActive: true,
    createdAt: new Date().toISOString(),
  };

  const mockProductor: User = {
    id: 'user-prod-edge',
    dni: '20000002',
    name: 'Fortunato Quispe',
    role: 'productor',
    isActive: true,
    createdAt: new Date().toISOString(),
  };

  const mockProducerEntity: Producer = {
    id: 'prod-edge-1',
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
    id: 'parc-edge-1',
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
    id: 'lot-edge-1',
    parcelId: mockParcelEntity.id,
    producerId: mockProducerEntity.id,
    code: 'LOTE-AND-001',
    variety: 'HASS',
    rootstock: 'Topa Topa',
    treeCount: 160,
    yearPlanted: 2020,
    areaM2: 4500,
    qrToken: 'qr-edge-token-001',
    isPublicTraceActive: true,
    status: 'ACTIVO',
    createdAt: new Date().toISOString(),
  };

  beforeEach(async () => {
    storage = new MockDurableStorage();
    store = new AgronexStore({ storage });

    await storage.put(`user_${mockAdmin.id}`, mockAdmin);
    await storage.put(`user_${mockProductor.id}`, mockProductor);
    await storage.put(`producer_${mockProducerEntity.id}`, mockProducerEntity);
    await storage.put(`parcel_${mockParcelEntity.id}`, mockParcelEntity);
    await storage.put(`lot_${mockLotEntity.id}`, mockLotEntity);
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

      // Disparar sincronización concurrente simultánea
      const [resA, resB] = await Promise.all([
        store.sync([action], mockProductor),
        store.sync([action], mockProductor),
      ]);

      expect(resA.results[0].ok).toBe(true);
      expect(resB.results[0].ok).toBe(true);

      // Debe haberse creado exactamente 1 actividad en almacenamiento KV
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
      expect(res.results[0].error).toContain('21.5%');
    });
  });

  describe('Portal Público de Trazabilidad en Edge', () => {
    it('obtiene la ficha de trazabilidad por QR Token con datos de lote, parcela y métricas', async () => {
      // Registrar labor de cosecha válida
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

      const trace = await store.getTrace('qr-edge-token-001');
      expect(trace).not.toBeNull();
      expect(trace.lot.code).toBe('LOTE-AND-001');
      expect(trace.metrics.meetsExportStandard).toBe(true);
      expect(trace.metrics.maxDryMatterPercentage).toBe(23.5);
    });

    it('retorna null para tokens QR inexistentes o inactivos', async () => {
      const trace = await store.getTrace('qr-inexistente');
      expect(trace).toBeNull();
    });
  });
});
