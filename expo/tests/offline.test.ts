// expo/tests/offline.test.ts
// Pruebas Unitarias para el Motor Offline-First y Persistencia Particionada por DNI

import { describe, expect, it, beforeEach } from 'bun:test';
import {
  loadCachedSnapshot,
  saveCachedSnapshot,
  loadOutbox,
  saveOutbox,
  loadRejected,
  appendRejected,
  discardRejected,
  clearRejected,
  enqueueAction,
  reconcileResults,
  purgeConfirmedActions,
  clearLocalData,
  setCustomStorage,
  getSnapshotStorageKey,
  getOutboxStorageKey,
  getRejectedStorageKey,
} from '../src/sync/outbox';
import { applyOutbox } from '../src/sync/outbox';
import {
  addNetworkListener,
  notifyNetworkChange,
  initNetworkMonitoring,
  isDeviceOnline,
} from '../src/sync/engine';
import type {
  User,
  Snapshot,
  ClientAction,
  ActionResult,
  RejectedAction,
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

    it('purga únicamente las acciones confirmadas con ok: true y retiene las que tienen errorKind RETRYABLE', async () => {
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
        id: 'action-retryable',
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: 'lot-1',
          producerId: 'prod-1',
          type: 'COSECHA',
          date: getTodayLimaKey(),
          specificData: {
            totalKg: 500,
            boxCount: 50,
            dryMatterPercentage: 22.0,
            destiny: 'EXPORTACION',
          },
        },
      };

      await saveOutbox(mockDni1, [a1, a2]);

      const syncResults: ActionResult[] = [
        { id: 'action-ok', ok: true },
        { id: 'action-retryable', ok: false, errorKind: 'RETRYABLE', errorCode: 'DB_ERROR', error: 'Lock timeout en base de datos' },
      ];

      const remaining = await purgeConfirmedActions(mockDni1, syncResults);

      // Solo 'action-retryable' debe permanecer en outbox para reintento automático
      expect(remaining.length).toBe(1);
      expect(remaining[0].id).toBe('action-retryable');
    });
  });

  describe('Diferenciación de Errores: REJECTED vs RETRYABLE y Reconciliación (Issue P1)', () => {
    it('genera la clave particionada agro_rejected_v1_{dni}', () => {
      expect(getRejectedStorageKey(mockDni1)).toBe(`agro_rejected_v1_${mockDni1}`);
    });

    it('una labor con fecha futura (RN-02) rechazada con REJECTED sale de outbox y pasa a rejected', async () => {
      const futureAction: ClientAction = {
        id: 'act-future-rn02',
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: 'lot-1',
          producerId: 'prod-1',
          type: 'PODA',
          date: '2099-12-31', // Fecha futura inadmisible en Andarapa
          specificData: { pruningType: 'FORMACION', toolsDisinfected: true, wasteTreated: true },
        },
      };

      await saveOutbox(mockDni1, [futureAction]);

      const syncResults: ActionResult[] = [
        {
          id: 'act-future-rn02',
          ok: false,
          errorKind: 'REJECTED',
          errorCode: 'RN-02',
          error: 'Regla RN-02: Ninguna labor en activities puede tener fecha futura.',
        },
      ];

      const { remaining, rejected } = await reconcileResults(mockDni1, syncResults);

      // 1. Sale de outbox
      expect(remaining.length).toBe(0);
      const savedOutbox = await loadOutbox(mockDni1);
      expect(savedOutbox.length).toBe(0);

      // 2. Aparece en el almacén de rechazados
      expect(rejected.length).toBe(1);
      expect(rejected[0].action.id).toBe('act-future-rn02');
      expect(rejected[0].code).toBe('RN-02');
      expect(rejected[0].error).toContain('RN-02');

      const persistedRejected = await loadRejected(mockDni1);
      expect(persistedRejected.length).toBe(1);
      expect(persistedRejected[0].action.id).toBe('act-future-rn02');
    });

    it('un error transitorio de infraestructura (errorKind: RETRYABLE) permanece en la outbox', async () => {
      const validAction: ClientAction = {
        id: 'act-db-fail',
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: 'lot-1',
          producerId: 'prod-1',
          type: 'RIEGO',
          date: getTodayLimaKey(),
          specificData: { method: 'GOTEO', durationHours: 3 },
        },
      };

      await saveOutbox(mockDni1, [validAction]);

      const syncResults: ActionResult[] = [
        {
          id: 'act-db-fail',
          ok: false,
          errorKind: 'RETRYABLE',
          errorCode: 'DB_ERROR',
          error: 'Conexión abortada por timeout de socket en postgres',
        },
      ];

      const { remaining, rejected } = await reconcileResults(mockDni1, syncResults);

      // Permanece en outbox para el siguiente intento
      expect(remaining.length).toBe(1);
      expect(remaining[0].id).toBe('act-db-fail');

      // No se envía a rechazados
      expect(rejected.length).toBe(0);
    });

    it('compatibilidad con servidores legacy: si ok: false y errorKind no viene, se clasifica como REJECTED', async () => {
      const legacyRejectedAction: ClientAction = {
        id: 'act-legacy-fail',
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: 'lot-1',
          producerId: 'prod-1',
          type: 'COSECHA',
          date: getTodayLimaKey(),
          specificData: { totalKg: 200, dryMatterPercentage: 18.0 },
        },
      };

      await saveOutbox(mockDni1, [legacyRejectedAction]);

      // Servidor anterior sin campo errorKind
      const syncResults: ActionResult[] = [
        {
          id: 'act-legacy-fail',
          ok: false,
          error: 'Materia seca inferior a 21.5%',
        },
      ];

      const { remaining, rejected } = await reconcileResults(mockDni1, syncResults);

      // Se trata como REJECTED para evitar bucle infinito en la cola
      expect(remaining.length).toBe(0);
      expect(rejected.length).toBe(1);
      expect(rejected[0].action.id).toBe('act-legacy-fail');
    });

    it('permite descartar una acción rechazada específica mediante discardRejected', async () => {
      const rej1: RejectedAction = {
        action: {
          id: 'rej-1',
          type: 'ACTIVITY_CREATE',
          payload: { lotId: 'lot-1', producerId: 'prod-1', type: 'RIEGO', date: '2099-01-01' },
        },
        error: 'Fecha futura',
        code: 'RN-02',
        at: new Date().toISOString(),
      };
      const rej2: RejectedAction = {
        action: {
          id: 'rej-2',
          type: 'ACTIVITY_CREATE',
          payload: { lotId: 'lot-1', producerId: 'prod-1', type: 'COSECHA', date: getTodayLimaKey() },
        },
        error: 'Materia seca baja',
        code: 'RN-03',
        at: new Date().toISOString(),
      };

      // Guardar ambos rechazados
      await appendRejected(mockDni1, [rej1, rej2]);
      let current = await loadRejected(mockDni1);
      expect(current.length).toBe(2);

      // Descartar rej-1
      const updated = await discardRejected(mockDni1, 'rej-1');
      expect(updated.length).toBe(1);
      expect(updated[0].action.id).toBe('rej-2');

      const reloaded = await loadRejected(mockDni1);
      expect(reloaded.length).toBe(1);
      expect(reloaded[0].action.id).toBe('rej-2');
    });

    it('clearLocalData limpia también los datos de acciones rechazadas particionados', async () => {
      const sampleRej: RejectedAction = {
        action: { id: 'sample-rej', type: 'ACTIVITY_CREATE', payload: {} as any },
        at: new Date().toISOString(),
      };

      await appendRejected(mockDni1, [sampleRej]);
      expect((await loadRejected(mockDni1)).length).toBe(1);

      await clearLocalData(mockDni1);

      expect(await loadCachedSnapshot(mockDni1)).toBeNull();
      expect((await loadOutbox(mockDni1)).length).toBe(0);
      expect((await loadRejected(mockDni1)).length).toBe(0);
    });

    it('aísla los almacenes de rechazados entre diferentes productores (multiusuario)', async () => {
      const rejProd1: RejectedAction = {
        action: { id: 'act-prod1', type: 'ACTIVITY_CREATE', payload: {} as any },
        code: 'RN-02',
        at: new Date().toISOString(),
      };
      const rejProd2: RejectedAction = {
        action: { id: 'act-prod2', type: 'ACTIVITY_CREATE', payload: {} as any },
        code: 'RN-03',
        at: new Date().toISOString(),
      };

      await appendRejected(mockDni1, [rejProd1]);
      await appendRejected(mockDni2, [rejProd2]);

      const list1 = await loadRejected(mockDni1);
      const list2 = await loadRejected(mockDni2);

      expect(list1.length).toBe(1);
      expect(list1[0].action.id).toBe('act-prod1');

      expect(list2.length).toBe(1);
      expect(list2[0].action.id).toBe('act-prod2');
    });
  });

  describe('Deteccion de Red Real y Resincronizacion Automatica (NetInfo / eventos web)', () => {
    it('notifyNetworkChange notifica a todos los listeners registrados y la desuscripcion deja de notificar', () => {
      const eventsA: boolean[] = [];
      const eventsB: boolean[] = [];

      const stopA = addNetworkListener((online) => eventsA.push(online));
      const stopB = addNetworkListener((online) => eventsB.push(online));

      notifyNetworkChange(false);
      notifyNetworkChange(true);

      stopA();

      notifyNetworkChange(false);

      expect(eventsA).toEqual([false, true]);
      expect(eventsB).toEqual([false, true, false]);

      // Limpieza para no afectar a otros tests
      stopB();
      notifyNetworkChange(true);
    });

    it('isDeviceOnline refleja el estado reportado por NetInfo en entornos nativos sin navigator.onLine', () => {
      // En navegadores web la fuente en vivo es navigator.onLine; este test
      // aplica al entorno nativo (React Native) donde esa propiedad no existe.
      const hasNavigatorOnLine = typeof navigator !== 'undefined' && 'onLine' in navigator;
      if (hasNavigatorOnLine) return;

      notifyNetworkChange(false);
      expect(isDeviceOnline()).toBe(false);

      notifyNetworkChange(true);
      expect(isDeviceOnline()).toBe(true);
    });

    it('initNetworkMonitoring en web suscribe los eventos online/offline y propaga los cambios de conectividad', () => {
      interface FakeWindow {
        addEventListener: (type: string, cb: (ev?: unknown) => void) => void;
        removeEventListener: (type: string, cb: (ev?: unknown) => void) => void;
        navigator: { onLine: boolean };
      }

      const captured = new Map<string, (ev?: unknown) => void>();
      const fakeWindow: FakeWindow = {
        addEventListener: (type, cb) => {
          captured.set(type, cb);
        },
        removeEventListener: () => {},
        navigator: { onLine: true },
      };

      const globalScope = globalThis as { window?: unknown };
      const originalWindow = globalScope.window;
      globalScope.window = fakeWindow;

      try {
        const events: boolean[] = [];
        const stopListener = addNetworkListener((online) => events.push(online));
        const stopMonitoring = initNetworkMonitoring();

        captured.get('offline')?.();
        captured.get('online')?.();

        stopMonitoring();
        stopListener();

        // Estado inicial del navegador (true), luego offline y online
        expect(events).toEqual([true, false, true]);
      } finally {
        if (originalWindow === undefined) {
          delete globalScope.window;
        } else {
          globalScope.window = originalWindow;
        }
      }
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

    it('desintoxica la vista optimista: tras el rechazo en el servidor y reconcileResults, la labor rechazada desaparece de la vista', async () => {
      // 1. Productor captura offline una labor que infringe una regla (ej. fecha futura RN-02)
      const invalidAction: ClientAction = {
        id: 'act-invalid-rn02',
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: 'lot-1',
          producerId: 'prod-1',
          type: 'RIEGO',
          date: '2099-05-10', // Invalida
          specificData: { method: 'GRAVEDAD', durationHours: 4 },
        },
      };

      await enqueueAction(mockDni1, invalidAction);

      // Antes de sincronizar, la UI optimista la proyecta (0 ms latencia)
      const optimisticOutboxBefore = await loadOutbox(mockDni1);
      const viewBeforeSync = applyOutbox(sampleSnapshot, optimisticOutboxBefore, mockUser1);
      expect(viewBeforeSync.activities.length).toBe(1);
      expect(viewBeforeSync.activities[0].id).toBe('act-invalid-rn02');

      // 2. Se realiza sincronización y el servidor rechaza con errorKind: 'REJECTED'
      const syncResults: ActionResult[] = [
        {
          id: 'act-invalid-rn02',
          ok: false,
          errorKind: 'REJECTED',
          errorCode: 'RN-02',
          error: 'Regla RN-02: Ninguna labor en activities puede tener fecha futura.',
        },
      ];

      const { remaining, rejected } = await reconcileResults(mockDni1, syncResults);
      expect(remaining.length).toBe(0);
      expect(rejected.length).toBe(1);

      // 3. La UI optimista ahora se alimenta de remainingOutbox (vacío)
      const viewAfterSync = applyOutbox(sampleSnapshot, remaining, mockUser1);

      // Criterio de aceptación clave: la UI deja de mostrar la labor rechazada como si existiera
      expect(viewAfterSync.activities.length).toBe(0);
    });

    it('flujo de corrección: al corregir la labor rechazada y generar un nuevo id, se vuelve a proyectar en la UI', async () => {
      // Simular que el productor corrige la fecha y despacha una nueva acción
      const correctedAction: ClientAction = {
        id: 'act-corrected-01',
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: 'lot-1',
          producerId: 'prod-1',
          type: 'RIEGO',
          date: getTodayLimaKey(), // Fecha válida de hoy en Andarapa
          specificData: { method: 'GRAVEDAD', durationHours: 4 },
        },
      };

      await enqueueAction(mockDni1, correctedAction);

      const outbox = await loadOutbox(mockDni1);
      const view = applyOutbox(sampleSnapshot, outbox, mockUser1);

      expect(view.activities.length).toBe(1);
      expect(view.activities[0].id).toBe('act-corrected-01');
      expect(view.activities[0].date).toBe(getTodayLimaKey());
    });
  });
});
