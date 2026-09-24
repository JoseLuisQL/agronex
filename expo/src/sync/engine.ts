// expo/src/sync/engine.ts
// Motor de Sincronización Automática, Detección de Red y Reconciliación con TanStack Query v5

import { QueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/client';
import {
  loadOutbox,
  saveCachedSnapshot,
  reconcileResults,
  loadRejected,
  loadUploadQueue,
  dequeueUpload,
  updateUploadAttempt,
  type PendingUpload,
} from './outbox';
import type {
  User,
  Snapshot,
  SyncResponse,
  ClientAction,
  RejectedAction,
} from '../../../packages/contracts/src';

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
  if (typeof navigator !== 'undefined' && 'onLine' in navigator) {
    return navigator.onLine;
  }
  return currentOnlineState;
}

/**
 * Ejecuta el ciclo de sincronización enviando la outbox a POST /api/sync
 * y reconciliando el snapshot consolidado.
 */
export async function syncNow(
  user: User,
  presenceLotId?: string
): Promise<{
  ok: boolean;
  snapshot?: Snapshot;
  remainingOutbox?: ClientAction[];
  rejected?: RejectedAction[];
  error?: string;
}> {
  if (!isDeviceOnline()) {
    return { ok: false, error: 'Dispositivo sin conexión' };
  }

  const outbox = await loadOutbox(user.dni);

  // Aunque la outbox esté vacía, se puede sincronizar para obtener el último snapshot del servidor
  const syncPayload = {
    actions: outbox,
    presence: presenceLotId ? { currentLotId: presenceLotId } : undefined,
  };

  const response = await apiRequest<SyncResponse>('/api/sync', {
    method: 'POST',
    body: JSON.stringify(syncPayload),
  });

  if (!response.ok || !response.data) {
    return {
      ok: false,
      error: response.error || 'Fallo en la respuesta de sincronización',
    };
  }

  const { results, snapshot } = response.data;

  // 1. Reconciliar resultados: purgar confirmadas, aislar rechazadas definitivas y retener reintentables
  const { remaining: remainingOutbox, rejected } = await reconcileResults(user.dni, results);

  // 2. Guardar en almacenamiento particionado el nuevo snapshot canónico
  await saveCachedSnapshot(user.dni, snapshot);

  // 3. Notificar a TanStack Query para invalidar y refrescar
  queryClient.setQueryData(['snapshot', user.dni], snapshot);
  queryClient.setQueryData(['outbox', user.dni], remainingOutbox);
  queryClient.setQueryData(['rejected', user.dni], rejected);

  // 4. Tras sincronización exitosa de acciones estructuradas, procesar en segundo plano la cola de subidas
  processUploadQueue(user).catch((err) => {
    console.warn('[AGRONEX] Error en subida de evidencias en segundo plano:', err);
  });

  return {
    ok: true,
    snapshot,
    remainingOutbox,
    rejected,
  };
}

/**
 * Procesa la cola de subidas de evidencias fotográficas en segundo plano de manera asíncrona e independiente.
 * Cada archivo binario se envía vía POST /api/upload/:evidenceId con multipart/form-data.
 * Al completar exitosamente, se retira de la cola mediante dequeueUpload.
 * Si falla, se incrementa el contador de reintentos mediante updateUploadAttempt.
 */
export async function processUploadQueue(
  user: User,
  token?: string | null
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
          formData.append('file', {
            uri: item.localUri,
            name: filename,
            type: item.mimeType,
          } as any);
        }
      } else {
        // En React Native móvil estándar
        formData.append('file', {
          uri: item.localUri,
          name: filename,
          type: item.mimeType,
        } as any);
      }

      const headers: Record<string, string> = {};
      if (token) {
        headers['X-AGRO-Token'] = token;
      }

      const res = await apiRequest<{ ok: boolean; evidenceId: string; remoteUrl: string }>(
        `/api/upload/${item.evidenceId}`,
        {
          method: 'POST',
          body: formData,
          headers,
        }
      );

      if (res.ok) {
        await dequeueUpload(user.dni, item.evidenceId);
        uploaded.push(item.evidenceId);
      } else {
        await updateUploadAttempt(user.dni, item.evidenceId, res.error);
        failed.push(item.evidenceId);
      }
    } catch (err: any) {
      await updateUploadAttempt(
        user.dni,
        item.evidenceId,
        err.message || 'Error desconocido al subir evidencia'
      );
      failed.push(item.evidenceId);
    }
  }

  return { uploaded, failed };
}
