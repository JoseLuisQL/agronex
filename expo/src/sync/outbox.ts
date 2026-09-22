// expo/src/sync/outbox.ts
// Gestión de la Cola Local 'outbox' y Persistencia Particionada por DNI (AsyncStorage)

import type {
  ClientAction,
  ActionResult,
  Snapshot,
} from '../../../packages/contracts/src';
export { applyOutbox } from '../../../packages/contracts/src';

// Almacén en memoria para pruebas unitarias o cuando AsyncStorage no está inicializado
const memoryStore = new Map<string, string>();

let customStorage: {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
} | null = null;

export function setCustomStorage(storage: typeof customStorage) {
  customStorage = storage;
}

async function getItem(key: string): Promise<string | null> {
  if (customStorage) return customStorage.getItem(key);
  try {
    const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
    return await AsyncStorage.getItem(key);
  } catch {
    return memoryStore.get(key) || null;
  }
}

async function setItem(key: string, value: string): Promise<void> {
  if (customStorage) return customStorage.setItem(key, value);
  try {
    const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
    await AsyncStorage.setItem(key, value);
  } catch {
    memoryStore.set(key, value);
  }
}

async function removeItem(key: string): Promise<void> {
  if (customStorage) return customStorage.removeItem(key);
  try {
    const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
    await AsyncStorage.removeItem(key);
  } catch {
    memoryStore.delete(key);
  }
}

// Prefijos particionados por DNI para aislamiento multiusuario seguro en un mismo dispositivo móvil
export function getSnapshotStorageKey(dni: string): string {
  return `agro_snap_v1_${dni}`;
}

export function getOutboxStorageKey(dni: string): string {
  return `agro_outbox_v1_${dni}`;
}

export const AUTH_SESSION_STORAGE_KEY = 'agro_auth_session_v1';

export async function saveAuthSession(
  user: any,
  token: string | null
): Promise<void> {
  await setItem(
    AUTH_SESSION_STORAGE_KEY,
    JSON.stringify({ user, token, savedAt: new Date().toISOString() })
  );
}

export async function loadAuthSession(): Promise<{
  user: any;
  token: string | null;
} | null> {
  const raw = await getItem(AUTH_SESSION_STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && parsed.user) {
      return { user: parsed.user, token: parsed.token || null };
    }
    return null;
  } catch {
    return null;
  }
}

export async function clearAuthSession(): Promise<void> {
  await removeItem(AUTH_SESSION_STORAGE_KEY);
}

export async function loadCachedSnapshot(dni: string): Promise<Snapshot | null> {
  const raw = await getItem(getSnapshotStorageKey(dni));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Snapshot;
  } catch {
    return null;
  }
}

export async function saveCachedSnapshot(
  dni: string,
  snapshot: Snapshot
): Promise<void> {
  await setItem(getSnapshotStorageKey(dni), JSON.stringify(snapshot));
}

export async function loadOutbox(dni: string): Promise<ClientAction[]> {
  const raw = await getItem(getOutboxStorageKey(dni));
  if (!raw) return [];
  try {
    return JSON.parse(raw) as ClientAction[];
  } catch {
    return [];
  }
}

export async function saveOutbox(
  dni: string,
  outbox: ClientAction[]
): Promise<void> {
  await setItem(getOutboxStorageKey(dni), JSON.stringify(outbox));
}

/**
 * Encola una nueva acción en la outbox del usuario con latencia de 0 ms.
 */
export async function enqueueAction(
  dni: string,
  action: ClientAction
): Promise<ClientAction[]> {
  const current = await loadOutbox(dni);
  const updated = [...current, action];
  await saveOutbox(dni, updated);
  return updated;
}

/**
 * Purga de la outbox local únicamente las acciones que el servidor confirmó con ok: true.
 * Aquellas acciones con ok: false o no confirmadas permanecen en la cola para reintento.
 */
export async function purgeConfirmedActions(
  dni: string,
  results: ActionResult[]
): Promise<ClientAction[]> {
  const confirmedIds = new Set(
    results.filter((r) => r.ok).map((r) => r.id)
  );
  if (confirmedIds.size === 0) {
    return await loadOutbox(dni);
  }

  const current = await loadOutbox(dni);
  const remaining = current.filter((act) => !confirmedIds.has(act.id));
  await saveOutbox(dni, remaining);
  return remaining;
}

export async function clearLocalData(dni: string): Promise<void> {
  await removeItem(getSnapshotStorageKey(dni));
  await removeItem(getOutboxStorageKey(dni));
}
