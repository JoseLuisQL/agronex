// expo/src/sync/outbox.ts
// Gestión de la Cola Local 'outbox' y Persistencia Particionada por DNI (AsyncStorage)

import type {
  ClientAction,
  ActionResult,
  RejectedAction,
  Snapshot,
  User,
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

export function getRejectedStorageKey(dni: string): string {
  return `agro_rejected_v1_${dni}`;
}

export const AUTH_SESSION_STORAGE_KEY = 'agro_auth_session_v1';

export async function saveAuthSession(
  user: User,
  token: string | null
): Promise<void> {
  await setItem(
    AUTH_SESSION_STORAGE_KEY,
    JSON.stringify({ user, token, savedAt: new Date().toISOString() })
  );
}

export async function loadAuthSession(): Promise<{
  user: User;
  token: string | null;
} | null> {
  const raw = await getItem(AUTH_SESSION_STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === 'object' &&
      'user' in parsed &&
      typeof (parsed as { user: unknown }).user === 'object'
    ) {
      const record = parsed as { user: User; token?: unknown };
      return { user: record.user, token: typeof record.token === 'string' ? record.token : null };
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

export async function loadRejected(dni: string): Promise<RejectedAction[]> {
  const raw = await getItem(getRejectedStorageKey(dni));
  if (!raw) return [];
  try {
    return JSON.parse(raw) as RejectedAction[];
  } catch {
    return [];
  }
}

export async function saveRejected(
  dni: string,
  rejected: RejectedAction[]
): Promise<void> {
  await setItem(getRejectedStorageKey(dni), JSON.stringify(rejected));
}

export async function appendRejected(
  dni: string,
  newItems: RejectedAction[]
): Promise<void> {
  if (newItems.length === 0) return;
  const current = await loadRejected(dni);
  await saveRejected(dni, [...newItems, ...current]);
}

export async function discardRejected(
  dni: string,
  actionId: string
): Promise<RejectedAction[]> {
  const current = await loadRejected(dni);
  const updated = current.filter((r) => r.action.id !== actionId);
  await saveRejected(dni, updated);
  return updated;
}

export async function clearRejected(dni: string): Promise<void> {
  await removeItem(getRejectedStorageKey(dni));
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
 * Reconcilia los resultados del servidor con la cola local outbox:
 * - Acciones con ok: true se purgan de outbox.
 * - Acciones con errorKind === 'REJECTED' (o legacy sin errorKind) se extraen de outbox
 *   y se guardan en el almacén de rechazados (agro_rejected_v1_{dni}).
 * - Acciones con errorKind === 'RETRYABLE' (error transitorio de infraestructura) se conservan en outbox.
 * - Acciones no respondidas se mantienen en outbox.
 */
export async function reconcileResults(
  dni: string,
  results: ActionResult[]
): Promise<{ remaining: ClientAction[]; rejected: RejectedAction[] }> {
  const current = await loadOutbox(dni);
  const byId = new Map(results.map((r) => [r.id, r]));
  const remaining: ClientAction[] = [];
  const newlyRejected: RejectedAction[] = [];

  for (const act of current) {
    const r = byId.get(act.id);
    if (!r) {
      // No procesada aún en este lote de sync
      remaining.push(act);
      continue;
    }
    if (r.ok) {
      // Confirmada exitosamente: purgar de outbox
      continue;
    }
    if (r.errorKind === 'REJECTED' || !r.errorKind) {
      // Rechazo permanente de negocio/validación o servidor legacy: aislar en rechazados
      newlyRejected.push({
        action: act,
        error: r.error || 'Acción rechazada por el servidor',
        code: r.errorCode,
        at: new Date().toISOString(),
      });
    } else {
      // errorKind === 'RETRYABLE': error transitorio de infraestructura, reintentar
      remaining.push(act);
    }
  }

  await saveOutbox(dni, remaining);
  if (newlyRejected.length > 0) {
    await appendRejected(dni, newlyRejected);
  }
  const allRejected = await loadRejected(dni);
  return { remaining, rejected: allRejected };
}

/**
 * Purga de la outbox local las acciones confirmadas o rechazadas definitivamente.
 * Mantiene compatibilidad hacia atrás delegando en reconcileResults.
 */
export async function purgeConfirmedActions(
  dni: string,
  results: ActionResult[]
): Promise<ClientAction[]> {
  const { remaining } = await reconcileResults(dni, results);
  return remaining;
}

export async function clearLocalData(dni: string): Promise<void> {
  await removeItem(getSnapshotStorageKey(dni));
  await removeItem(getOutboxStorageKey(dni));
  await removeItem(getRejectedStorageKey(dni));
  await removeItem(getUploadQueueStorageKey(dni));
  await removeItem(getCertificationUploadQueueStorageKey(dni));
  notifyUploadQueueChange(dni);
}

// -------------------------------------------------------------
// Cola Particionada de Subida de Evidencias (agro_uploads_v1_{dni})
// -------------------------------------------------------------

export interface PendingUpload {
  evidenceId: string;
  localUri: string;
  lotId: string;
  mimeType: 'image/jpeg' | 'image/png';
  sizeBytes?: number;
  attemptCount: number;
  lastAttemptAt?: string;
  error?: string;
}

export function getUploadQueueStorageKey(dni: string): string {
  return `agro_uploads_v1_${dni}`;
}

type UploadQueueChangeListener = (dni: string) => void;
const uploadQueueChangeListeners = new Set<UploadQueueChangeListener>();

/**
 * Suscripción en memoria a cambios de las colas binarias. Permite que la bandeja
 * de sincronización se actualice cuando el motor sube evidencias en segundo plano.
 */
export function subscribeUploadQueueChanges(
  listener: UploadQueueChangeListener
): () => void {
  uploadQueueChangeListeners.add(listener);
  return () => {
    uploadQueueChangeListeners.delete(listener);
  };
}

function notifyUploadQueueChange(dni: string): void {
  uploadQueueChangeListeners.forEach((listener) => {
    try {
      listener(dni);
    } catch {
      // Un listener defectuoso no debe interrumpir la persistencia de la cola.
    }
  });
}

export async function loadUploadQueue(dni: string): Promise<PendingUpload[]> {
  const raw = await getItem(getUploadQueueStorageKey(dni));
  if (!raw) return [];
  try {
    return JSON.parse(raw) as PendingUpload[];
  } catch {
    return [];
  }
}

export async function saveUploadQueue(
  dni: string,
  queue: PendingUpload[]
): Promise<void> {
  await setItem(getUploadQueueStorageKey(dni), JSON.stringify(queue));
  notifyUploadQueueChange(dni);
}

export async function enqueueUploads(
  dni: string,
  uploads: PendingUpload[]
): Promise<PendingUpload[]> {
  const current = await loadUploadQueue(dni);
  const byId = new Set(current.map((u) => u.evidenceId));
  const toAdd = uploads.filter((u) => !byId.has(u.evidenceId));
  const updated = [...current, ...toAdd];
  await saveUploadQueue(dni, updated);
  return updated;
}

export async function dequeueUpload(
  dni: string,
  evidenceId: string
): Promise<PendingUpload[]> {
  const current = await loadUploadQueue(dni);
  const updated = current.filter((u) => u.evidenceId !== evidenceId);
  await saveUploadQueue(dni, updated);
  return updated;
}

export async function updateUploadAttempt(
  dni: string,
  evidenceId: string,
  error?: string
): Promise<PendingUpload[]> {
  const current = await loadUploadQueue(dni);
  const updated = current.map((u) => {
    if (u.evidenceId === evidenceId) {
      return {
        ...u,
        attemptCount: u.attemptCount + 1,
        lastAttemptAt: new Date().toISOString(),
        error: error || u.error,
      };
    }
    return u;
  });
  await saveUploadQueue(dni, updated);
  return updated;
}

export async function resetUploadAttempt(
  dni: string,
  evidenceId: string
): Promise<PendingUpload[]> {
  const current = await loadUploadQueue(dni);
  const updated = current.map((u) => {
    if (u.evidenceId === evidenceId) {
      return {
        ...u,
        attemptCount: 0,
        error: undefined,
      };
    }
    return u;
  });
  await saveUploadQueue(dni, updated);
  return updated;
}

export async function clearUploadQueue(dni: string): Promise<void> {
  await removeItem(getUploadQueueStorageKey(dni));
  notifyUploadQueueChange(dni);
}

// -------------------------------------------------------------
// Cola Particionada de Evidencias de Certificación
// (agro_cert_uploads_v1_{dni})
// -------------------------------------------------------------

export interface PendingCertificationUpload {
  requirementId: string;
  attachmentId: string;
  fileName: string;
  localUri: string;
  mimeType: string;
  sizeBytes?: number;
  attemptCount: number;
  lastAttemptAt?: string;
  error?: string;
}

export function getCertificationUploadQueueStorageKey(dni: string): string {
  return `agro_cert_uploads_v1_${dni}`;
}

export async function loadCertificationUploadQueue(
  dni: string
): Promise<PendingCertificationUpload[]> {
  const raw = await getItem(getCertificationUploadQueueStorageKey(dni));
  if (!raw) return [];
  try {
    return JSON.parse(raw) as PendingCertificationUpload[];
  } catch {
    return [];
  }
}

export async function saveCertificationUploadQueue(
  dni: string,
  queue: PendingCertificationUpload[]
): Promise<void> {
  await setItem(getCertificationUploadQueueStorageKey(dni), JSON.stringify(queue));
  notifyUploadQueueChange(dni);
}

export async function enqueueCertificationUploads(
  dni: string,
  uploads: PendingCertificationUpload[]
): Promise<PendingCertificationUpload[]> {
  const current = await loadCertificationUploadQueue(dni);
  const byId = new Set(current.map((u) => u.attachmentId));
  const toAdd = uploads.filter((u) => !byId.has(u.attachmentId));
  const updated = [...current, ...toAdd];
  await saveCertificationUploadQueue(dni, updated);
  return updated;
}

export async function dequeueCertificationUpload(
  dni: string,
  attachmentId: string
): Promise<PendingCertificationUpload[]> {
  const current = await loadCertificationUploadQueue(dni);
  const updated = current.filter((u) => u.attachmentId !== attachmentId);
  await saveCertificationUploadQueue(dni, updated);
  return updated;
}

export async function reassignCertificationUploadRequirement(
  dni: string,
  previousRequirementId: string,
  nextRequirementId: string
): Promise<PendingCertificationUpload[]> {
  const current = await loadCertificationUploadQueue(dni);
  const updated = current.map((upload) =>
    upload.requirementId === previousRequirementId
      ? { ...upload, requirementId: nextRequirementId }
      : upload
  );
  await saveCertificationUploadQueue(dni, updated);
  return updated;
}

export async function updateCertificationUploadAttempt(
  dni: string,
  attachmentId: string,
  error?: string
): Promise<PendingCertificationUpload[]> {
  const current = await loadCertificationUploadQueue(dni);
  const updated = current.map((u) => {
    if (u.attachmentId === attachmentId) {
      return {
        ...u,
        attemptCount: u.attemptCount + 1,
        lastAttemptAt: new Date().toISOString(),
        error: error || u.error,
      };
    }
    return u;
  });
  await saveCertificationUploadQueue(dni, updated);
  return updated;
}

export async function resetCertificationUploadAttempt(
  dni: string,
  attachmentId: string
): Promise<PendingCertificationUpload[]> {
  const current = await loadCertificationUploadQueue(dni);
  const updated = current.map((u) => {
    if (u.attachmentId === attachmentId) {
      return {
        ...u,
        attemptCount: 0,
        error: undefined,
      };
    }
    return u;
  });
  await saveCertificationUploadQueue(dni, updated);
  return updated;
}

export async function clearCertificationUploadQueue(dni: string): Promise<void> {
  await removeItem(getCertificationUploadQueueStorageKey(dni));
  notifyUploadQueueChange(dni);
}
