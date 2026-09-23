// expo/src/sync/engine.ts
// Motor de Sincronización Automática, Detección de Red y Reconciliación con TanStack Query v5

import { QueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/client';
import {
  loadOutbox,
  saveCachedSnapshot,
  reconcileResults,
  loadRejected,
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

  return {
    ok: true,
    snapshot,
    remainingOutbox,
    rejected,
  };
}
