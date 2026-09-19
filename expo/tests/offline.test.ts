// expo/tests/offline.test.ts
// Pruebas Unitarias para el Motor Offline-First y Persistencia Particionada por DNI

import { describe, expect, it, beforeEach } from 'bun:test';
import {
  loadCachedSnapshot,
  saveCachedSnapshot,
  loadOutbox,
  saveOutbox,
  enqueueAction,
  purgeConfirmedActions,
  clearLocalData,
  setCustomStorage,
  getSnapshotStorageKey,
  getOutboxStorageKey,
} from '../src/sync/outbox';
import { applyOutbox } from '../src/sync/outbox';
import type {
  User,
  Snapshot,
  ClientAction,
  ActionResult,
} from '../../packages/contracts/src';
import { getTodayLimaKey } from '../../packages/contracts/src';

class MemoryStorageMock {
  private map = new Map<string, string>();

  async getItem(key: string): Promise<string | null> {
    return this.map.get(key) || null;
  }

  async setItem(key: string, value: string): Promise<void> {
    this.map.set(key, value);
  }

  async removeItem(key: string): Promise<void> {
    this.map.delete(key);
  }

  clear(): void {
    this.map.clear();
  }
}

describe('FASE 4: Motor Offline-First Radical en Frontend (Expo SDK 54)', () => {
  let mockStorage: MemoryStorageMock;

  const mockDni1 = '20000002';
  const mockDni2 = '30000003';

  const mockUser1: User = {
    id: 'user-01',
    dni: mockDni1,
    name: 'Fortunato Quispe',
    role: 'productor',
    isActive: true,
    createdAt: new Date().toISOString(),
  };

  const sampleSnapshot: Snapshot = {
    serverTimeISO: new Date().toISOString(),
    todayKey: getTodayLimaKey(),
    me: mockUser1,
    producers: [],
    parcels: [
      {
        id: 'parc-1',
        producerId: 'prod-1',
        name: 'Sector Chuspi Lote 1',
        latitude: -13.582,
        longitude: -73.345,
        altitudeMsnm: 2900,
        totalAreaM2: 5000,
        irrigationType: 'GOTEO',
        status: 'ACTIVA',
        createdAt: new Date().toISOString(),
      },
    ],
    lots: [
      {
        id: 'lot-1',
        parcelId: 'parc-1',
        producerId: 'prod-1',
        code: 'LOTE-AND-001',
        variety: 'HASS',
        rootstock: 'Topa Topa',
        treeCount: 150,
        yearPlanted: 2020,
        areaM2: 5000,
        qrToken: 'qr-token-uuid-1',
        isPublicTraceActive: true,
        status: 'ACTIVO',
        createdAt: new Date().toISOString(),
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

  beforeEach(() => {
    mockStorage = new MemoryStorageMock();
    setCustomStorage(mockStorage);
  });

  describe('Particionamiento Estricto por DNI en AsyncStorage', () => {
    it('genera claves de almacenamiento particionadas por DNI para evitar cruce de datos', () => {
      expect(getSnapshotStorageKey(mockDni1)).toBe(`agro_snap_v1_${mockDni1}`);
      expect(getOutboxStorageKey(mockDni1)).toBe(`agro_outbox_v1_${mockDni1}`);
    });

    it('aísla los snapshots de diferentes productores en un mismo dispositivo', async () => {
      const snapDni2: Snapshot = {
        ...sampleSnapshot,
        me: { ...mockUser1, dni: mockDni2, name: 'Segundo Productor' },
      };

      await saveCachedSnapshot(mockDni1, sampleSnapshot);
      await saveCachedSnapshot(mockDni2, snapDni2);

      const loaded1 = await loadCachedSnapshot(mockDni1);
      const loaded2 = await loadCachedSnapshot(mockDni2);

      expect(loaded1?.me.dni).toBe(mockDni1);
      expect(loaded2?.me.dni).toBe(mockDni2);
    });

    it('aísla las colas de outbox de diferentes productores', async () => {
      const act1: ClientAction = {
        id: 'act-1',
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: 'lot-1',
          producerId: 'prod-1',
          type: 'RIEGO',
          date: getTodayLimaKey(),
          specificData: { method: 'GOTEO', durationHours: 2 },
        },
      };

      const act2: ClientAction = {
        id: 'act-2',
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: 'lot-2',
          producerId: 'prod-2',
          type: 'PODA',
          date: getTodayLimaKey(),
          specificData: {
            pruningType: 'MANTENIMIENTO',
            toolsDisinfected: true,
            wasteTreated: true,
          },
        },
      };

      await enqueueAction(mockDni1, act1);
      await enqueueAction(mockDni2, act2);

      const outbox1 = await loadOutbox(mockDni1);
      const outbox2 = await loadOutbox(mockDni2);

      expect(outbox1.length).toBe(1);
      expect(outbox1[0].id).toBe('act-1');

      expect(outbox2.length).toBe(1);
      expect(outbox2[0].id).toBe('act-2');
    });
  });

  describe('Encolado y Purga Selectiva de Outbox', () => {
    it('encola acciones consecutivas preservando el orden FIFO', async () => {
      const actionA: ClientAction = {
        id: 'a1',
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: 'lot-1',
          producerId: 'prod-1',
          type: 'RIEGO',
          date: getTodayLimaKey(),
          specificData: { method: 'GOTEO', durationHours: 1 },
        },
      };

      const actionB: ClientAction = {
        id: 'a2',
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: 'lot-1',
          producerId: 'prod-1',
          type: 'FERTILIZACION',
          date: getTodayLimaKey(),
          specificData: {
            fertilizerName: 'Guano',
            fertilizerType: 'ORGANICO',
            doseKg: 50,
            applicationMethod: 'AL_SUELO',
          },
        },
      };

      await enqueueAction(mockDni1, actionA);
      const res = await enqueueAction(mockDni1, actionB);

      expect(res.length).toBe(2);
      expect(res[0].id).toBe('a1');
      expect(res[1].id).toBe('a2');
    });

    it('purga únicamente las acciones confirmadas con ok: true y retiene las pendientes o fallidas', async () => {
      const a1: ClientAction = {
        id: 'action-ok',
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: 'lot-1',
          producerId: 'prod-1',
          type: 'RIEGO',
          date: getTodayLimaKey(),
          specificData: { method: 'GOTEO', durationHours: 2 },
        },
      };

      const a2: ClientAction = {
        id: 'action-fail',
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: 'lot-1',
          producerId: 'prod-1',
          type: 'COSECHA',
          date: getTodayLimaKey(),
          specificData: {
            totalKg: 500,
            boxCount: 50,
            dryMatterPercentage: 17.0, // Inválido
            destiny: 'EXPORTACION',
          },
        },
      };

      await saveOutbox(mockDni1, [a1, a2]);

      const syncResults: ActionResult[] = [
        { id: 'action-ok', ok: true },
        { id: 'action-fail', ok: false, error: 'Materia seca < 21.5%' },
      ];

      const remaining = await purgeConfirmedActions(mockDni1, syncResults);

      // Solo 'action-fail' debe permanecer en outbox para corrección o descarte
      expect(remaining.length).toBe(1);
      expect(remaining[0].id).toBe('action-fail');
    });
  });

  describe('Proyección Optimista con applyOutbox (Latencia 0 ms en Campo)', () => {
    it('agrega labores y evidencias instantáneamente a la vista sin mutar el snapshot previo', () => {
      const newAction: ClientAction = {
        id: 'act-opt-01',
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: 'lot-1',
          producerId: 'prod-1',
          type: 'SANIDAD',
          date: getTodayLimaKey(),
          description: 'Control de Arañita Roja',
          specificData: {
            targetPest: 'Arañita Roja',
            productName: 'Azufre Micronizado',
            activeIngredient: 'Azufre elemental',
            dosePerCylinder: '1 kg / 200 L',
            waitingPeriodDays: 5,
          },
        },
        localEvidence: [
          {
            id: 'ev-opt-01',
            base64OrUri: 'file:///data/user/0/agronex/cache/photo_spider.jpg',
            caption: 'Follaje antes de la aplicación',
          },
        ],
      };

      const outbox: ClientAction[] = [newAction];
      const view = applyOutbox(sampleSnapshot, outbox, mockUser1);

      // Verificación de inmutabilidad
      expect(sampleSnapshot.activities.length).toBe(0);
      expect(sampleSnapshot.evidences.length).toBe(0);

      // Verificación de proyección optimista
      expect(view.activities.length).toBe(1);
      expect(view.activities[0].id).toBe('act-opt-01');
      expect(view.activities[0].type).toBe('SANIDAD');
      expect(view.evidences.length).toBe(1);
      expect(view.evidences[0].id).toBe('ev-opt-01');
      expect(view.evidences[0].localUri).toContain('photo_spider.jpg');
    });
  });
});
