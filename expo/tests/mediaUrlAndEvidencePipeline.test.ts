// expo/tests/mediaUrlAndEvidencePipeline.test.ts
// Verificacion Integral del Pipeline de Evidencias Fotograficas y Resolucion de Medios
// Andean Botanical Precision • Cero Emojis • Cero Em-Dashes

import { describe, it, expect, beforeEach } from 'bun:test';
import { resolveMediaUrl } from '../src/utils/mediaUrl';
import { getBaseApiUrl } from '../src/api/client';
import {
  addSnapshotListener,
  prepareActionForTransport,
  processCertificationUploadQueue,
  processUploadQueue,
} from '../src/sync/engine';
import {
  saveCachedSnapshot,
  loadCachedSnapshot,
  enqueueCertificationUploads,
  enqueueUploads,
  loadCertificationUploadQueue,
  resetCertificationUploadAttempt,
  dequeueCertificationUpload,
  dequeueUpload,
  reassignCertificationUploadRequirement,
  setCustomStorage,
  subscribeUploadQueueChanges,
  type PendingCertificationUpload,
  type PendingUpload,
} from '../src/sync/outbox';
import type { CertificationRequirement, ClientAction, User, Snapshot, Evidence } from '../../packages/contracts/src';
import appJson from '../app.json';

function signedTestMediaUrl(path: string, audience: 'app' | 'public' = 'app'): string {
  const expiresAt = Math.floor(Date.now() / 1000) + 3600;
  return `${path}?maud=${audience}&mexp=${expiresAt}&msig=${'0'.repeat(64)}`;
}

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

      const signedPath = signedTestMediaUrl('/uploads/lote-001/evidencia-123.jpg');
      expect(resolveMediaUrl(signedPath)).toBe(`${base}${signedPath}`);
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

      // Mock de fetch global para responder a /api/upload/:evidenceId con 200 y remoteUrl firmada
      const uploadedRemoteUrl = signedTestMediaUrl('/uploads/lot-001/ev-test-reconcile-1.jpg');
      const originalFetch = globalThis.fetch;
      globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
        const urlStr = String(input);
        if (urlStr.includes('/api/upload/ev-test-reconcile-1')) {
          return new Response(
            JSON.stringify({
              ok: true,
              evidenceId: 'ev-test-reconcile-1',
              remoteUrl: uploadedRemoteUrl,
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
        expect(ev?.remoteUrl).toBe(uploadedRemoteUrl);
      } finally {
        globalThis.fetch = originalFetch;
      }
    });

    it('notifica cambios de la cola binaria para refrescar la bandeja sin reabrirla', async () => {
      const events: string[] = [];
      const unsubscribe = subscribeUploadQueueChanges((dni) => {
        events.push(dni);
      });

      try {
        await enqueueUploads(testUser.dni, [
          {
            evidenceId: 'ev-test-listener-1',
            localUri: 'data:image/jpeg;base64,fakeimg',
            lotId: 'lot-001',
            mimeType: 'image/jpeg',
            attemptCount: 0,
          },
        ]);
        await dequeueUpload(testUser.dni, 'ev-test-listener-1');
      } finally {
        unsubscribe();
      }

      expect(events).toEqual([testUser.dni, testUser.dni]);

      await enqueueUploads(testUser.dni, [
        {
          evidenceId: 'ev-test-listener-2',
          localUri: 'data:image/jpeg;base64,fakeimg',
          lotId: 'lot-001',
          mimeType: 'image/jpeg',
          attemptCount: 0,
        },
      ]);
      expect(events.length).toBe(2);
    });
  });

  describe('4. Pipeline de evidencias documentales de certificaciones (Issue #16)', () => {
    const testUser: User = {
      id: 'usr-prod-cert-001',
      dni: '20000002',
      name: 'Faustino Quispe',
      role: 'productor',
      isActive: true,
      createdAt: '2026-01-01T00:00:00Z',
    };

    it('retira localUri de acciones CERT_REQUIREMENT antes de viajar por /api/sync', () => {
      const attachment = {
        id: 'f1000000-0000-4000-8000-000000000001',
        kind: 'DOCUMENTO' as const,
        fileName: 'plan-bpa.pdf',
        mimeType: 'application/pdf',
        localUri: 'data:application/pdf;base64,JVBERi0xLjQ=',
        createdAt: new Date().toISOString(),
      };
      const action: ClientAction = {
        id: 'f1000000-0000-4000-8000-000000000002',
        type: 'CERT_REQUIREMENT_UPDATE',
        payload: {
          id: 'f1000000-0000-4000-8000-000000000003',
          changes: {
            evidenceAttachments: [attachment],
          },
        },
      };

      const prepared = prepareActionForTransport(action);
      expect(prepared.type).toBe('CERT_REQUIREMENT_UPDATE');
      if (prepared.type !== 'CERT_REQUIREMENT_UPDATE') throw new Error('tipo inesperado');
      const transported = prepared.payload.changes.evidenceAttachments?.[0];
      expect(transported).toBeDefined();
      expect(transported?.localUri).toBeUndefined();
      expect(transported?.uploadStatus).toBe('PENDING');

      if (action.type !== 'CERT_REQUIREMENT_UPDATE') throw new Error('tipo original inesperado');
      expect(action.payload.changes.evidenceAttachments?.[0].localUri).toBe(attachment.localUri);
    });

    it('sube PDF por endpoint multipart dedicado y reconcilia remoteUrl en cachedSnapshot', async () => {
      const requirementId = 'f1000000-0000-4000-8000-000000000004';
      const attachmentId = 'f1000000-0000-4000-8000-000000000005';
      const requirement: CertificationRequirement = {
        id: requirementId,
        producerId: 'f1000000-0000-4000-8000-000000000006',
        certificationType: 'SENASA_BPA',
        certificationProduct: 'PALTA_HASS',
        institution: 'SENASA',
        requirement: 'Croquis y documentación del predio',
        status: 'PENDIENTE',
        evidenceRequired: true,
        evidenceAttachments: [
          {
            id: attachmentId,
            kind: 'DOCUMENTO',
            fileName: 'croquis.pdf',
            mimeType: 'application/pdf',
            localUri: 'data:application/pdf;base64,JVBERi0xLjQ=',
            uploadStatus: 'PENDING',
            createdAt: new Date().toISOString(),
          },
        ],
        createdAt: new Date().toISOString(),
      };

      const initialSnapshot: Snapshot = {
        serverTimeISO: '2026-12-09T20:00:00.000Z',
        todayKey: '2026-12-09',
        me: testUser,
        producers: [],
        parcels: [],
        lots: [],
        activities: [],
        evidences: [],
        certificationRequirements: [requirement],
        config: {
          minDryMatterHass: 21.5,
          publicTraceUrlBase: 'https://agronex.pe/trace/',
          spssExportVersion: '28.0',
        },
      };
      await saveCachedSnapshot(testUser.dni, initialSnapshot);

      const uploadItem: PendingCertificationUpload = {
        requirementId,
        attachmentId,
        fileName: 'croquis.pdf',
        localUri: 'data:application/pdf;base64,JVBERi0xLjQ=',
        mimeType: 'application/pdf',
        attemptCount: 0,
      };
      await enqueueCertificationUploads(testUser.dni, [uploadItem]);

      const uploadedRemoteUrl = signedTestMediaUrl(`/uploads/cert-${requirementId}/${attachmentId}.pdf`);
      const originalFetch = globalThis.fetch;
      globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
        const urlStr = String(input);
        if (urlStr.includes(`/api/upload/certification/${requirementId}/${attachmentId}`)) {
          return new Response(
            JSON.stringify({
              ok: true,
              requirementId,
              attachmentId,
              remoteUrl: uploadedRemoteUrl,
            }),
            {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            }
          );
        }
        return originalFetch(input, init);
      }) as typeof fetch;

      const notifiedSnapshots: Snapshot[] = [];
      const unsubscribeSnapshotListener = addSnapshotListener((dni, nextSnapshot) => {
        if (dni === testUser.dni) {
          notifiedSnapshots.push(nextSnapshot);
        }
      });

      try {
        const res = await processCertificationUploadQueue(testUser);
        expect(res.uploaded).toContain(attachmentId);
        expect((await loadCertificationUploadQueue(testUser.dni)).length).toBe(0);

        const updatedSnapshot = await loadCachedSnapshot(testUser.dni);
        const updatedReq = updatedSnapshot?.certificationRequirements?.find((req) => req.id === requirementId);
        const updatedAttachment = updatedReq?.evidenceAttachments?.find((item) => item.id === attachmentId);
        expect(updatedAttachment?.uploadStatus).toBe('UPLOADED');
        expect(updatedAttachment?.remoteUrl).toBe(uploadedRemoteUrl);
        expect(updatedAttachment?.localUri).toBeUndefined();

        expect(notifiedSnapshots.length).toBeGreaterThan(0);
        const notifiedReq = notifiedSnapshots.at(-1)?.certificationRequirements?.find(
          (req) => req.id === requirementId
        );
        const notifiedAttachment = notifiedReq?.evidenceAttachments?.find(
          (item) => item.id === attachmentId
        );
        expect(notifiedAttachment?.uploadStatus).toBe('UPLOADED');
        expect(notifiedAttachment?.remoteUrl).toBe(uploadedRemoteUrl);
      } finally {
        unsubscribeSnapshotListener();
        globalThis.fetch = originalFetch;
      }
    });

    it('mantiene la evidencia en cola e incrementa reintento cuando el servidor rechaza la subida', async () => {
      const requirementId = 'f1000000-0000-4000-8000-000000000007';
      const attachmentId = 'f1000000-0000-4000-8000-000000000008';
      await enqueueCertificationUploads(testUser.dni, [
        {
          requirementId,
          attachmentId,
          fileName: 'registro.txt',
          localUri: 'data:text/plain;base64,cmVnaXN0cm8=',
          mimeType: 'text/plain',
          attemptCount: 0,
        },
      ]);

      const originalFetch = globalThis.fetch;
      globalThis.fetch = (async () =>
        new Response(JSON.stringify({ error: 'Tipo de archivo no permitido' }), {
          status: 415,
          headers: { 'Content-Type': 'application/json' },
        })
      ) as typeof fetch;

      try {
        const res = await processCertificationUploadQueue(testUser);
        expect(res.failed).toContain(attachmentId);
        const queue = await loadCertificationUploadQueue(testUser.dni);
        expect(queue.length).toBe(1);
        expect(queue[0].attemptCount).toBe(1);
      } finally {
        globalThis.fetch = originalFetch;
      }
    });

    it('permite reiniciar y descartar manualmente documentos de certificación pendientes', async () => {
      const requirementId = 'f1000000-0000-4000-8000-000000000009';
      const attachmentId = 'f1000000-0000-4000-8000-00000000000a';
      await enqueueCertificationUploads(testUser.dni, [
        {
          requirementId,
          attachmentId,
          fileName: 'manual-bpa.pdf',
          localUri: 'data:application/pdf;base64,JVBERi0xLjQ=',
          mimeType: 'application/pdf',
          attemptCount: 4,
          error: 'timeout',
        },
      ]);

      const resetQueue = await resetCertificationUploadAttempt(testUser.dni, attachmentId);
      expect(resetQueue[0].attemptCount).toBe(0);
      expect(resetQueue[0].error).toBeUndefined();

      const remaining = await dequeueCertificationUpload(testUser.dni, attachmentId);
      expect(remaining.length).toBe(0);
      expect((await loadCertificationUploadQueue(testUser.dni)).length).toBe(0);
    });

    it('reasigna binarios pendientes cuando una creación rechazada se reintenta con nuevo actionId', async () => {
      const oldRequirementId = 'f1000000-0000-4000-8000-000000000010';
      const newRequirementId = 'f1000000-0000-4000-8000-000000000011';
      const attachmentId = 'f1000000-0000-4000-8000-000000000012';
      await enqueueCertificationUploads(testUser.dni, [
        {
          requirementId: oldRequirementId,
          attachmentId,
          fileName: 'manual-bpa.pdf',
          localUri: 'data:application/pdf;base64,JVBERi0xLjQ=',
          mimeType: 'application/pdf',
          attemptCount: 0,
        },
      ]);

      const reassigned = await reassignCertificationUploadRequirement(
        testUser.dni,
        oldRequirementId,
        newRequirementId
      );
      expect(reassigned[0].requirementId).toBe(newRequirementId);
      expect((await loadCertificationUploadQueue(testUser.dni))[0].requirementId).toBe(newRequirementId);
    });
  });

  describe('5. Directiva de Diseno: Cero Emojis y Cero Em-Dashes (VAL-CROSS-002)', () => {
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
