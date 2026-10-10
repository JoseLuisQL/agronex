// expo/tests/mediaUrlAndEvidencePipeline.test.ts
// Verificacion Integral del Pipeline de Evidencias Fotograficas y Resolucion de Medios
// Andean Botanical Precision • Cero Emojis • Cero Em-Dashes

import { describe, it, expect, beforeEach } from 'bun:test';
import { resolveMediaUrl } from '../src/utils/mediaUrl';
import { getBaseApiUrl } from '../src/api/client';
import { processUploadQueue } from '../src/sync/engine';
import {
  saveCachedSnapshot,
  loadCachedSnapshot,
  enqueueUploads,
  setCustomStorage,
  type PendingUpload,
} from '../src/sync/outbox';
import type { User, Snapshot, Evidence } from '../../packages/contracts/src';
import appJson from '../app.json';

describe('Pipeline de Evidencias y Resolucion Canonica de URLs (VAL-EVID-001, VAL-EVID-002, VAL-EVID-003)', () => {
  const memory = new Map<string, string>();

  beforeEach(() => {
    memory.clear();
    setCustomStorage({
      getItem: async (key) => memory.get(key) || null,
      setItem: async (key, val) => {
        memory.set(key, val);
      },
      removeItem: async (key) => {
        memory.delete(key);
      },
    });
  });

  describe('1. Utilidad Canónica resolveMediaUrl (expo/src/utils/mediaUrl.ts)', () => {
    it('retorna cadena vacía para valores nulos, indefinidos o vacíos', () => {
      expect(resolveMediaUrl(null)).toBe('');
      expect(resolveMediaUrl(undefined)).toBe('');
      expect(resolveMediaUrl('')).toBe('');
      expect(resolveMediaUrl('   ')).toBe('');
    });

    it('preserva sin cambios URLs absolutas con esquema http o https', () => {
      expect(resolveMediaUrl('http://cdn.agronex.pe/foto.jpg')).toBe('http://cdn.agronex.pe/foto.jpg');
      expect(resolveMediaUrl('https://images.unsplash.com/photo-123')).toBe('https://images.unsplash.com/photo-123');
    });

    it('preserva sin cambios esquemas de datos locales: data:, blob:, file:', () => {
      expect(resolveMediaUrl('data:image/jpeg;base64,/9j/4AAQSkZJRg==')).toBe('data:image/jpeg;base64,/9j/4AAQSkZJRg==');
      expect(resolveMediaUrl('blob:http://localhost:8081/uuid-123')).toBe('blob:http://localhost:8081/uuid-123');
      expect(resolveMediaUrl('file:///var/mobile/Containers/Data/photo.jpg')).toBe('file:///var/mobile/Containers/Data/photo.jpg');
    });

    it('antepone la URL base de la API a rutas relativas de uploads sin duplicar barras', () => {
      const base = getBaseApiUrl().replace(/\/+$/, '');
      expect(resolveMediaUrl('/uploads/lote-001/evidencia-123.jpg')).toBe(`${base}/uploads/lote-001/evidencia-123.jpg`);
      expect(resolveMediaUrl('uploads/lote-001/evidencia-123.jpg')).toBe(`${base}/uploads/lote-001/evidencia-123.jpg`);
    });
  });

  describe('2. Permisos y Configuracion en app.json (VAL-EVID-003)', () => {
    it('declara permisos claros de camara y galeria en expo-image-picker plugin', () => {
      const plugins = appJson.expo.plugins as any[];
      const imagePickerPlugin = plugins.find(
        (p) => Array.isArray(p) && p[0] === 'expo-image-picker'
      );
      expect(imagePickerPlugin).toBeDefined();
      const config = imagePickerPlugin[1];
      expect(config.cameraPermission).toBeDefined();
      expect(config.cameraPermission.length).toBeGreaterThan(10);
      expect(config.photosPermission).toBeDefined();
      expect(config.photosPermission.length).toBeGreaterThan(10);
      expect(config.photosPermission).toContain('galeria');
    });

    it('declara permisos nativos de galeria e imagenes en android y ios', () => {
      expect(appJson.expo.android.permissions).toContain('CAMERA');
      expect(appJson.expo.android.permissions).toContain('READ_MEDIA_IMAGES');
      expect(appJson.expo.ios.infoPlist.NSCameraUsageDescription).toBeDefined();
      expect(appJson.expo.ios.infoPlist.NSPhotoLibraryUsageDescription).toBeDefined();
    });
  });

  describe('3. Reconciliacion de Snapshot tras Subida Exitosa (expo/src/sync/engine.ts)', () => {
    const testUser: User = {
      id: 'usr-prod-001',
      dni: '20000002',
      name: 'Faustino Quispe',
      role: 'productor',
      isActive: true,
      createdAt: '2026-01-01T00:00:00Z',
    };

    it('actualiza el estado de la evidencia a UPLOADED con remoteUrl en cachedSnapshot', async () => {
      const initialEvidence: Evidence = {
        id: 'ev-test-reconcile-1',
        activityId: 'act-001',
        lotId: 'lot-001',
        localUri: 'file:///local/cache/photo.jpg',
        uploadStatus: 'PENDING',
        capturedAt: '2026-10-09T18:00:00.000Z',
      };

      const initialSnapshot: Snapshot = {
        serverTimeISO: '2026-10-09T20:00:00.000Z',
        todayKey: '2026-10-09',
        me: testUser,
        producers: [],
        parcels: [],
        lots: [],
        activities: [],
        evidences: [initialEvidence],
        config: {
          systemMode: 'DEMOSTRACION_N14',
          maxPhotoSizeBytes: 5242880,
          allowedMimeTypes: ['image/jpeg', 'image/png'],
          maintenanceMode: false,
        },
      };

      await saveCachedSnapshot(testUser.dni, initialSnapshot);

      // Simular elemento en cola de subida
      const uploadItem: PendingUpload = {
        evidenceId: 'ev-test-reconcile-1',
        localUri: 'data:image/jpeg;base64,fakeimg',
        lotId: 'lot-001',
        mimeType: 'image/jpeg',
        attemptCount: 0,
      };

      await enqueueUploads(testUser.dni, [uploadItem]);

      // Mock de fetch global para responder a /api/upload/:evidenceId con 200 y remoteUrl
      const originalFetch = globalThis.fetch;
      globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
        const urlStr = String(input);
        if (urlStr.includes('/api/upload/ev-test-reconcile-1')) {
          return new Response(
            JSON.stringify({
              ok: true,
              evidenceId: 'ev-test-reconcile-1',
              remoteUrl: '/uploads/lot-001/ev-test-reconcile-1.jpg',
            }),
            {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            }
          );
        }
        return originalFetch(input, init);
      }) as typeof fetch;

      try {
        const res = await processUploadQueue(testUser);
        expect(res.uploaded).toContain('ev-test-reconcile-1');

        const updatedSnapshot = await loadCachedSnapshot(testUser.dni);
        expect(updatedSnapshot).not.toBeNull();
        const ev = updatedSnapshot?.evidences.find((e) => e.id === 'ev-test-reconcile-1');
        expect(ev).toBeDefined();
        expect(ev?.uploadStatus).toBe('UPLOADED');
        expect(ev?.remoteUrl).toBe('/uploads/lot-001/ev-test-reconcile-1.jpg');
      } finally {
        globalThis.fetch = originalFetch;
      }
    });
  });

  describe('4. Directiva de Diseno: Cero Emojis y Cero Em-Dashes (VAL-CROSS-002)', () => {
    it('garantiza la ausencia total de emojis en mediaUrl.ts', async () => {
      const file = Bun.file('expo/src/utils/mediaUrl.ts');
      const text = await file.text();
      const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;
      expect(emojiRegex.test(text)).toBe(false);
    });

    it('garantiza la ausencia total de guiones largos (em-dashes) en mediaUrl.ts', async () => {
      const file = Bun.file('expo/src/utils/mediaUrl.ts');
      const text = await file.text();
      expect(text.includes('\u2014')).toBe(false);
    });
  });
});
