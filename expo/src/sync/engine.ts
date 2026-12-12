// expo/src/sync/engine.ts
// Motor de Sincronización Automática, Detección de Red y Reconciliación con TanStack Query v5

import { QueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/client';
import {
  loadOutbox,
  loadCachedSnapshot,
  saveCachedSnapshot,
  reconcileResults,
  loadRejected,
  loadUploadQueue,
  dequeueUpload,
  updateUploadAttempt,
  loadCertificationUploadQueue,
  dequeueCertificationUpload,
  updateCertificationUploadAttempt,
} from './outbox';
import { notifyEvidenceUploadFailed } from '../services/nativeNotificationService';
import {
  errorMessage,
  type User,
  type Snapshot,
  type SyncResponse,
  type ClientAction,
  type ActionResult,
  type RejectedAction,
  type CertificationEvidenceAttachment,
} from '../../../packages/contracts/src';

/** Parte de archivo en el formato nativo de FormData en React Native. */
interface RNFilePart {
  uri: string;
  name: string;
  type: string;
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 5000,
    },
  },
});

export interface SyncEngineStatus {
  isOnline: boolean;
  isSyncing: boolean;
  lastSyncISO?: string;
  error?: string;
}

let networkListeners: ((online: boolean) => void)[] = [];
let currentOnlineState = true;
type SnapshotListener = (dni: string, snapshot: Snapshot) => void;
let snapshotListeners: SnapshotListener[] = [];

export function addNetworkListener(listener: (online: boolean) => void) {
  networkListeners.push(listener);
  return () => {
    networkListeners = networkListeners.filter((l) => l !== listener);
  };
}

/**
 * Notifica actualizaciones locales del snapshot canónico producidas fuera del
 * ciclo principal de sync, por ejemplo cuando una evidencia binaria termina de
 * subirse. AppProvider usa este canal para reflejar el cambio sin esperar otra
 * sincronización manual.
 */
export function addSnapshotListener(listener: SnapshotListener) {
  snapshotListeners.push(listener);
  return () => {
    snapshotListeners = snapshotListeners.filter((l) => l !== listener);
  };
}

function notifySnapshotListeners(dni: string, snapshot: Snapshot) {
  for (const listener of snapshotListeners) {
    listener(dni, snapshot);
  }
}

export function notifyNetworkChange(online: boolean) {
  currentOnlineState = online;
  for (const l of networkListeners) {
    l(online);
  }
}

export function isDeviceOnline(): boolean {
  // En web navigator.onLine es la fuente confiable y en vivo;
  // en React Native no existe y se usa el estado reportado por NetInfo.
  if (typeof navigator !== 'undefined' && 'onLine' in navigator) {
    return navigator.onLine;
  }
  return currentOnlineState;
}

export function stripCertificationLocalBinaries(
  attachments: CertificationEvidenceAttachment[] | undefined
): CertificationEvidenceAttachment[] | undefined {
  if (!attachments) return attachments;
  return attachments.map((attachment) => {
    const { localUri: _localUri, ...canonical } = attachment;
    if (attachment.localUri && !attachment.remoteUrl && !attachment.uploadStatus) {
      return { ...canonical, uploadStatus: 'PENDING' as const };
    }
    return canonical;
  });
}

/**
 * Las URI locales pueden ser data URLs de varios megabytes y solo pertenecen al
 * dispositivo. Se conservan en el estado optimista volátil y en la cola binaria,
 * pero nunca viajan dentro del canal estructural /api/sync ni se duplican en el
 * outbox persistente ni en el canon del servidor.
 */
export function prepareActionForTransport(action: ClientAction): ClientAction {
  if (action.type === 'CERT_REQUIREMENT_UPDATE') {
    const attachments = stripCertificationLocalBinaries(action.payload.changes.evidenceAttachments);
    if (!attachments) return action;
    return {
      ...action,
      payload: {
        ...action.payload,
        changes: {
          ...action.payload.changes,
          evidenceAttachments: attachments,
        },
      },
    };
  }

  if (action.type === 'CERT_REQUIREMENT_CREATE') {
    const attachments = stripCertificationLocalBinaries(action.payload.evidenceAttachments);
    if (!attachments) return action;
    return {
      ...action,
      payload: {
        ...action.payload,
        evidenceAttachments: attachments,
      },
    };
  }

  return action;
}

let networkMonitoringCleanup: (() => void) | null = null;

/**
 * Inicializa la deteccion real de conectividad del dispositivo:
 * - Nativo: NetInfo (@react-native-community/netinfo), suscripcion unica.
 * - Web: eventos online/offline del navegador.
 * Es idempotente: llamadas repetidas registran un unico monitor.
 * Retorna una funcion de limpieza para desmontar el monitoreo.
 */
export function initNetworkMonitoring(): () => void {
  if (networkMonitoringCleanup) return networkMonitoringCleanup;

  const cleanups: (() => void)[] = [];
  let active = true;

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    const goOnline = () => notifyNetworkChange(true);
    const goOffline = () => notifyNetworkChange(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    // Sincronizar el estado inicial real del navegador al arrancar
    notifyNetworkChange(window.navigator.onLine === true);
    cleanups.push(() => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    });
  } else {
    // Entorno nativo (Android/iOS): la importacion dinamica evita acoplar
    // el modulo a react-native en pruebas con Bun.
    void import('@react-native-community/netinfo')
      .then((NetInfoModule) => {
        if (!active) return;
        const unsubscribe = NetInfoModule.default.addEventListener((state) => {
          if (state.isConnected !== null && state.isConnected !== undefined) {
            notifyNetworkChange(state.isConnected === true);
          }
        });
        cleanups.push(unsubscribe);
      })
      .catch((err: unknown) => {
        console.warn('[AGRONEX] NetInfo no disponible, deteccion de red queda estatica:', err);
      });
  }

  networkMonitoringCleanup = () => {
    active = false;
    while (cleanups.length > 0) {
      cleanups.pop()?.();
    }
    networkMonitoringCleanup = null;
  };
  return networkMonitoringCleanup;
}

/**
 * Ejecuta el ciclo de sincronizacion enviando la outbox a POST /api/sync
 * y reconciliando el snapshot consolidado.
 * Admite options.force para permitir intentos manuales con prueba de conexion real
 * aun cuando la bandera offline se encuentre activa (VAL-OFFLINE-SYNC-001).
 */
export async function syncNow(
  user: User,
  presenceLotId?: string,
  options?: { force?: boolean }
): Promise<{
  ok: boolean;
  snapshot?: Snapshot;
  remainingOutbox?: ClientAction[];
  rejected?: RejectedAction[];
  results?: ActionResult[];
  error?: string;
  status?: number;
}> {
  if (!options?.force && !isDeviceOnline()) {
    return { ok: false, error: 'Dispositivo sin conexión' };
  }

  const outbox = await loadOutbox(user.dni);

  // Aunque la outbox este vacia, se puede sincronizar para obtener el ultimo snapshot del servidor
  const syncPayload = {
    actions: outbox.map(prepareActionForTransport),
    presence: presenceLotId ? { currentLotId: presenceLotId } : undefined,
  };

  const response = await apiRequest<SyncResponse>('/api/sync', {
    method: 'POST',
    body: JSON.stringify(syncPayload),
  });

  if (!response.ok || !response.data) {
    if (response.status === 0) {
      notifyNetworkChange(false);
    }
    return {
      ok: false,
      error: response.error || 'Fallo en la respuesta de sincronización',
      status: response.status,
    };
  }

  // Notificar estado de red online tras conexion exitosa con el servidor
  notifyNetworkChange(true);

  const { results, snapshot } = response.data;

  // 1. Reconciliar resultados: purgar confirmadas, aislar rechazadas definitivas y retener reintentables
  const { remaining: remainingOutbox, rejected } = await reconcileResults(user.dni, results);

  // 2. Guardar en almacenamiento particionado el nuevo snapshot canonico
  await saveCachedSnapshot(user.dni, snapshot);

  // 3. Notificar a TanStack Query para invalidar y refrescar
  queryClient.setQueryData(['snapshot', user.dni], snapshot);
  queryClient.setQueryData(['outbox', user.dni], remainingOutbox);
  queryClient.setQueryData(['rejected', user.dni], rejected);
  notifySnapshotListeners(user.dni, snapshot);

  // 4. Tras sincronizacion exitosa de acciones estructuradas, procesar en segundo plano
  // las colas binarias independientes. Nunca bloquean la interfaz ni el snapshot canonico.
  processUploadQueue(user).catch((err) => {
    console.warn('[AGRONEX] Error en subida de evidencias en segundo plano:', err);
  });
  processCertificationUploadQueue(user).catch((err) => {
    console.warn('[AGRONEX] Error en subida de evidencias de certificacion:', err);
  });

  return {
    ok: true,
    snapshot,
    remainingOutbox,
    rejected,
    results,
    status: response.status,
  };
}

function rnPart(uri: string, filename: string, mimeType: string): RNFilePart {
  return { uri, name: filename, type: mimeType };
}

/**
 * Procesa la cola de subidas de evidencias fotográficas en segundo plano de manera asíncrona e independiente.
 * Cada archivo binario se envía vía POST /api/upload/:evidenceId con multipart/form-data.
 * Al completar exitosamente, se retira de la cola mediante dequeueUpload.
 * Si falla, se incrementa el contador de reintentos mediante updateUploadAttempt.
 */
export async function processUploadQueue(
  user: User
): Promise<{ uploaded: string[]; failed: string[] }> {
  if (!isDeviceOnline()) {
    return { uploaded: [], failed: [] };
  }

  const queue = await loadUploadQueue(user.dni);
  if (queue.length === 0) {
    return { uploaded: [], failed: [] };
  }

  const uploaded: string[] = [];
  const failed: string[] = [];

  for (const item of queue) {
    // Si ha superado 5 intentos fallidos, omitir para no saturar la red
    if (item.attemptCount >= 5) {
      failed.push(item.evidenceId);
      continue;
    }

    try {
      const formData = new FormData();
      const ext = item.mimeType === 'image/png' ? 'png' : 'jpg';
      const filename = `${item.evidenceId}.${ext}`;

      // En entornos web o donde fetch pueda resolver el blob/uri (data: o blob: o http:)
      if (
        typeof fetch !== 'undefined' &&
        (item.localUri.startsWith('data:') ||
          item.localUri.startsWith('blob:') ||
          item.localUri.startsWith('http'))
      ) {
        try {
          const blobRes = await fetch(item.localUri);
          const blob = await blobRes.blob();
          formData.append('file', blob, filename);
        } catch {
          formData.append('file', rnPart(item.localUri, filename, item.mimeType) as unknown as Blob);
        }
      } else {
        // En React Native móvil estándar
        formData.append('file', rnPart(item.localUri, filename, item.mimeType) as unknown as Blob);
      }

      // La cabecera X-AGRO-Token la inyecta apiRequest desde el estado
      // global de autenticacion del cliente (expo/src/api/client.ts).
      const res = await apiRequest<{ ok: boolean; evidenceId: string; remoteUrl: string }>(
        `/api/upload/${item.evidenceId}`,
        {
          method: 'POST',
          body: formData,
        }
      );

      if (res.ok) {
        await dequeueUpload(user.dni, item.evidenceId);
        uploaded.push(item.evidenceId);

        // Reconciliar estado de la evidencia en el snapshot local (cachedSnapshot)
        const remoteUrl = res.data?.remoteUrl;
        if (remoteUrl) {
          const cachedSnap = await loadCachedSnapshot(user.dni);
          if (cachedSnap && Array.isArray(cachedSnap.evidences)) {
            let found = false;
            const updatedEvidences = cachedSnap.evidences.map((ev) => {
              if (ev.id === item.evidenceId) {
                found = true;
                return {
                  ...ev,
                  uploadStatus: 'UPLOADED' as const,
                  remoteUrl,
                };
              }
              return ev;
            });

            const newSnapshot: Snapshot = {
              ...cachedSnap,
              evidences: found
                ? updatedEvidences
                : [
                    ...cachedSnap.evidences,
                    {
                      id: item.evidenceId,
                      activityId: '',
                      lotId: item.lotId,
                      remoteUrl,
                      uploadStatus: 'UPLOADED' as const,
                      capturedAt: new Date().toISOString(),
                    },
                  ],
            };
            await saveCachedSnapshot(user.dni, newSnapshot);
            queryClient.setQueryData(['snapshot', user.dni], newSnapshot);
            notifySnapshotListeners(user.dni, newSnapshot);
          }
        }
      } else {
        await updateUploadAttempt(user.dni, item.evidenceId, res.error);
        failed.push(item.evidenceId);
      }
    } catch (err: unknown) {
      await updateUploadAttempt(
        user.dni,
        item.evidenceId,
        errorMessage(err)
      );
      failed.push(item.evidenceId);
    }
  }

  if (user.role === 'productor' && failed.length > 0) {
    void notifyEvidenceUploadFailed(user.dni, failed.length, failed);
  }

  return { uploaded, failed };
}

function certificationFileExtension(mimeType: string, fileName: string): string {
  const normalized = mimeType.toLowerCase();
  if (normalized === 'image/png') return 'png';
  if (normalized === 'image/jpeg' || normalized === 'image/jpg') return 'jpg';
  if (normalized === 'application/pdf') return 'pdf';
  if (normalized === 'text/plain') return 'txt';
  const match = fileName.match(/\.([A-Za-z0-9]{2,5})$/);
  return match ? match[1].toLowerCase() : 'bin';
}

/**
 * Procesa la cola offline de archivos de evidencia de certificaciones.
 * El metadato del checklist viaja por /api/sync; el binario se sube luego por
 * multipart de forma idempotente y actualiza el snapshot local con remoteUrl.
 */
export async function processCertificationUploadQueue(
  user: User
): Promise<{ uploaded: string[]; failed: string[] }> {
  if (!isDeviceOnline()) {
    return { uploaded: [], failed: [] };
  }

  const queue = await loadCertificationUploadQueue(user.dni);
  if (queue.length === 0) {
    return { uploaded: [], failed: [] };
  }

  const uploaded: string[] = [];
  const failed: string[] = [];

  for (const item of queue) {
    if (item.attemptCount >= 5) {
      failed.push(item.attachmentId);
      continue;
    }

    try {
      const formData = new FormData();
      const ext = certificationFileExtension(item.mimeType, item.fileName);
      const filename = `${item.attachmentId}.${ext}`;

      if (
        typeof fetch !== 'undefined' &&
        (item.localUri.startsWith('data:') ||
          item.localUri.startsWith('blob:') ||
          item.localUri.startsWith('http'))
      ) {
        try {
          const blobRes = await fetch(item.localUri);
          const blob = await blobRes.blob();
          formData.append('file', blob, filename);
        } catch {
          formData.append('file', rnPart(item.localUri, filename, item.mimeType) as unknown as Blob);
        }
      } else {
        formData.append('file', rnPart(item.localUri, filename, item.mimeType) as unknown as Blob);
      }

      const res = await apiRequest<{
        ok: boolean;
        requirementId: string;
        attachmentId: string;
        remoteUrl: string;
      }>(`/api/upload/certification/${item.requirementId}/${item.attachmentId}`, {
        method: 'POST',
        body: formData,
      });

      if (res.ok && res.data?.remoteUrl) {
        await dequeueCertificationUpload(user.dni, item.attachmentId);
        uploaded.push(item.attachmentId);

        const cachedSnap = await loadCachedSnapshot(user.dni);
        if (cachedSnap && Array.isArray(cachedSnap.certificationRequirements)) {
          let found = false;
          const updatedRequirements = cachedSnap.certificationRequirements.map((req) => {
            if (req.id !== item.requirementId) return req;
            const currentAttachments = Array.isArray(req.evidenceAttachments)
              ? req.evidenceAttachments
              : [];
            const updatedAttachments = currentAttachments.map((attachment) => {
              if (attachment.id !== item.attachmentId) return attachment;
              found = true;
              return {
                ...attachment,
                localUri: undefined,
                remoteUrl: res.data?.remoteUrl,
                uploadStatus: 'UPLOADED' as const,
                uploadedAt: new Date().toISOString(),
              };
            });
            return { ...req, evidenceAttachments: updatedAttachments };
          });

          if (found) {
            const newSnapshot: Snapshot = {
              ...cachedSnap,
              certificationRequirements: updatedRequirements,
            };
            await saveCachedSnapshot(user.dni, newSnapshot);
            queryClient.setQueryData(['snapshot', user.dni], newSnapshot);
            notifySnapshotListeners(user.dni, newSnapshot);
          }
        }
      } else {
        await updateCertificationUploadAttempt(user.dni, item.attachmentId, res.error);
        failed.push(item.attachmentId);
      }
    } catch (err: unknown) {
      await updateCertificationUploadAttempt(user.dni, item.attachmentId, errorMessage(err));
      failed.push(item.attachmentId);
    }
  }

  if (user.role === 'productor' && failed.length > 0) {
    void notifyEvidenceUploadFailed(user.dni, failed.length, failed, 'certification');
  }

  return { uploaded, failed };
}
