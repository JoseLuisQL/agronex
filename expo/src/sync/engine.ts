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
  type PendingUpload,
} from './outbox';
import {
  errorMessage,
  type User,
  type Snapshot,
  type SyncResponse,
  type ClientAction,
  type RejectedAction,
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

export function addNetworkListener(listener: (online: boolean) => void) {
  networkListeners.push(listener);
  return () => {
    networkListeners = networkListeners.filter((l) => l !== listener);
  };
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
  error?: string;
  status?: number;
}> {
  if (!options?.force && !isDeviceOnline()) {
    return { ok: false, error: 'Dispositivo sin conexión' };
  }

  const outbox = await loadOutbox(user.dni);

  // Aunque la outbox este vacia, se puede sincronizar para obtener el ultimo snapshot del servidor
  const syncPayload = {
    actions: outbox,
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

  // 4. Tras sincronizacion exitosa de acciones estructuradas, procesar en segundo plano la cola de subidas
  processUploadQueue(user).catch((err) => {
    console.warn('[AGRONEX] Error en subida de evidencias en segundo plano:', err);
  });

  return {
    ok: true,
    snapshot,
    remainingOutbox,
    rejected,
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

  return { uploaded, failed };
}
