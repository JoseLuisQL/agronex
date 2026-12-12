// expo/src/services/nativeNotificationService.ts
// Servicio de notificaciones nativas locales para instalaciones Android/iOS.
// Diseñado para campo: permisos diferidos, canales Android claros, preferencia por productor
// y degradación silenciosa en Web o entornos sin módulo nativo.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { lightColors } from '../theme/colors';
import { getLaborTitle } from '../utils/labors';
import type { LaborSchedule, Lot } from '../../../packages/contracts/src';

export const ANDROID_NOTIFICATION_CHANNELS = {
  sync: 'agronex-campo-sync-v1',
  alerts: 'agronex-campo-alertas-v1',
  reminders: 'agronex-campo-recordatorios-v1',
} as const;

export type NativeNotificationKind = 'sync' | 'alert' | 'reminder';
export type NativeNotificationPermissionState = 'unsupported' | 'undetermined' | 'granted' | 'denied';

export interface NativeNotificationStatus {
  supported: boolean;
  enabled: boolean;
  permission: NativeNotificationPermissionState;
}

export interface NativeNotificationInput {
  kind?: NativeNotificationKind;
  title: string;
  body: string;
  route?: string;
  data?: Record<string, unknown>;
  presentInForeground?: boolean;
  sound?: boolean;
  identifier?: string;
}

const PREFERENCE_PREFIX = '@agronex_native_notifications_enabled_v1';
const PERMISSION_REQUESTED_PREFIX = '@agronex_native_notification_permission_requested_v1';
const permissionRequestedInMemory = new Set<string>();
let handlerConfigured = false;
let channelsConfigured = false;

function isNativeRuntime() {
  return Platform.OS === 'android' || Platform.OS === 'ios';
}

function preferenceKey(userDni?: string | null) {
  return `${PREFERENCE_PREFIX}:${userDni || 'anonimo'}`;
}

function permissionRequestedKey(userDni?: string | null) {
  return `${PERMISSION_REQUESTED_PREFIX}:${userDni || 'anonimo'}`;
}

async function wasPermissionRequested(userDni?: string | null): Promise<boolean> {
  const key = permissionRequestedKey(userDni);
  if (permissionRequestedInMemory.has(key)) return true;
  try {
    return (await AsyncStorage.getItem(key)) === '1';
  } catch {
    return false;
  }
}

async function markPermissionRequested(userDni?: string | null): Promise<void> {
  const key = permissionRequestedKey(userDni);
  permissionRequestedInMemory.add(key);
  try {
    await AsyncStorage.setItem(key, '1');
  } catch {
    // La memoria de sesión evita prompts repetidos aunque falle el almacenamiento.
  }
}

function normalizePermissionStatus(response?: { granted?: boolean; status?: string } | null): NativeNotificationPermissionState {
  if (!response) return 'undetermined';
  if (response.granted || response.status === 'granted') return 'granted';
  if (response.status === 'denied') return 'denied';
  return 'undetermined';
}

export function configureNativeNotificationHandler() {
  if (!isNativeRuntime() || handlerConfigured) return;

  Notifications.setNotificationHandler({
    handleNotification: async (notification) => {
      const data = notification.request.content.data || {};
      const presentInForeground = data.presentInForeground !== false;
      const isAlert = data.kind === 'alert';

      return {
        shouldShowBanner: presentInForeground,
        shouldShowList: true,
        shouldPlaySound: presentInForeground && isAlert,
        shouldSetBadge: true,
        priority: isAlert
          ? Notifications.AndroidNotificationPriority.HIGH
          : Notifications.AndroidNotificationPriority.DEFAULT,
      };
    },
  });
  handlerConfigured = true;
}

async function configureAndroidChannels() {
  if (!isNativeRuntime() || channelsConfigured || Platform.OS !== 'android') return;

  await Promise.all([
    Notifications.setNotificationChannelAsync(ANDROID_NOTIFICATION_CHANNELS.sync, {
      name: 'Sincronización de campo',
      description: 'Estado de envío y respaldo de labores registradas sin conexión.',
      importance: Notifications.AndroidImportance.DEFAULT,
      enableVibrate: true,
      vibrationPattern: [0, 120, 120, 120],
      lightColor: lightColors.primary,
      showBadge: true,
    }),
    Notifications.setNotificationChannelAsync(ANDROID_NOTIFICATION_CHANNELS.alerts, {
      name: 'Alertas de registros',
      description: 'Rechazos, evidencias fallidas y acciones que necesitan revisión.',
      importance: Notifications.AndroidImportance.HIGH,
      enableVibrate: true,
      vibrationPattern: [0, 180, 120, 180],
      lightColor: lightColors.error,
      showBadge: true,
    }),
    Notifications.setNotificationChannelAsync(ANDROID_NOTIFICATION_CHANNELS.reminders, {
      name: 'Recordatorios agronómicos',
      description: 'Recordatorios locales de trabajo de campo y revisión de cuaderno.',
      importance: Notifications.AndroidImportance.DEFAULT,
      enableVibrate: false,
      lightColor: lightColors.primary,
      showBadge: false,
    }),
  ]);

  channelsConfigured = true;
}

export async function getNativeNotificationsPreference(userDni?: string | null): Promise<boolean> {
  try {
    const stored = await AsyncStorage.getItem(preferenceKey(userDni));
    return stored === null ? true : stored === '1';
  } catch {
    return true;
  }
}

export async function setNativeNotificationsPreference(userDni: string, enabled: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(preferenceKey(userDni), enabled ? '1' : '0');
  } catch {
    // La preferencia visual puede reintentarse luego; no bloquea la experiencia de campo.
  }
}

export async function getNativeNotificationPermissionState(): Promise<NativeNotificationPermissionState> {
  if (!isNativeRuntime()) return 'unsupported';
  try {
    const current = await Notifications.getPermissionsAsync();
    return normalizePermissionStatus(current);
  } catch {
    return 'unsupported';
  }
}

export async function requestNativeNotificationPermission(): Promise<NativeNotificationPermissionState> {
  if (!isNativeRuntime()) return 'unsupported';
  try {
    const current = await Notifications.getPermissionsAsync();
    const currentState = normalizePermissionStatus(current);
    if (currentState === 'granted') return currentState;
    if (currentState === 'denied' && current.canAskAgain === false) return 'denied';

    const requested = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: true,
        allowSound: true,
      },
    });
    return normalizePermissionStatus(requested);
  } catch {
    return 'unsupported';
  }
}

export async function initializeNativeNotifications(
  userDni?: string | null,
  options: { forcePermissionPrompt?: boolean; restoreScheduleReminders?: boolean } = {}
): Promise<NativeNotificationStatus> {
  if (!isNativeRuntime()) {
    return { supported: false, enabled: false, permission: 'unsupported' };
  }

  configureNativeNotificationHandler();
  await configureAndroidChannels().catch(() => {
    channelsConfigured = false;
  });

  const enabled = await getNativeNotificationsPreference(userDni);
  let permission = await getNativeNotificationPermissionState();

  const shouldRequestPermission =
    enabled &&
    permission !== 'granted' &&
    (options.forcePermissionPrompt ||
      (permission === 'undetermined' && !(await wasPermissionRequested(userDni))));

  if (shouldRequestPermission) {
    await markPermissionRequested(userDni);
    permission = await requestNativeNotificationPermission();
  }

  if (enabled && permission === 'granted' && options.restoreScheduleReminders !== false) {
    const cachedContext = latestAgronomicReminderContext;
    if (cachedContext && cachedContext.userDni === userDni) {
      await syncAgronomicScheduleReminders(
        cachedContext.userDni,
        cachedContext.schedules,
        cachedContext.lots
      ).catch(() => 0);
    }
  }

  return {
    supported: true,
    enabled,
    permission,
  };
}

function channelForKind(kind: NativeNotificationKind) {
  if (kind === 'alert') return ANDROID_NOTIFICATION_CHANNELS.alerts;
  if (kind === 'reminder') return ANDROID_NOTIFICATION_CHANNELS.reminders;
  return ANDROID_NOTIFICATION_CHANNELS.sync;
}

export async function sendNativeNotification(userDni: string | null | undefined, input: NativeNotificationInput): Promise<boolean> {
  if (!isNativeRuntime() || !userDni) return false;

  const enabled = await getNativeNotificationsPreference(userDni);
  if (!enabled) return false;

  configureNativeNotificationHandler();
  await configureAndroidChannels().catch(() => undefined);

  const permission = await getNativeNotificationPermissionState();
  if (permission !== 'granted') return false;

  const kind = input.kind || 'sync';
  const data = {
    ...(input.data || {}),
    kind,
    route: input.route,
    presentInForeground: input.presentInForeground !== false,
  };

  try {
    await Notifications.scheduleNotificationAsync({
      identifier: input.identifier,
      content: {
        title: input.title,
        body: input.body,
        data,
        sound: input.sound === false ? undefined : kind === 'alert' ? 'default' : undefined,
        priority: kind === 'alert'
          ? Notifications.AndroidNotificationPriority.HIGH
          : Notifications.AndroidNotificationPriority.DEFAULT,
        color: lightColors.primary,
        autoDismiss: true,
      },
      trigger: Platform.OS === 'android'
        ? { channelId: channelForKind(kind) }
        : null,
    });
    return true;
  } catch {
    return false;
  }
}

const OUTBOX_REMINDER_IDENTIFIER = 'agronex-outbox-reminder-v1';

export async function cancelOutboxReminder(): Promise<void> {
  if (!isNativeRuntime()) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(OUTBOX_REMINDER_IDENTIFIER);
  } catch {
    // No existe un recordatorio pendiente o el módulo nativo no está disponible.
  }
}

export async function notifyOutboxSaved(userDni: string | null | undefined, count: number): Promise<boolean> {
  if (!isNativeRuntime() || !userDni || count <= 0) return false;

  const enabled = await getNativeNotificationsPreference(userDni);
  if (!enabled) return false;

  configureNativeNotificationHandler();
  await configureAndroidChannels().catch(() => undefined);
  const permission = await getNativeNotificationPermissionState();
  if (permission !== 'granted') return false;

  try {
    await cancelOutboxReminder();
    await Notifications.scheduleNotificationAsync({
      identifier: OUTBOX_REMINDER_IDENTIFIER,
      content: {
        title: count === 1 ? 'Tienes 1 registro sin respaldar' : `Tienes ${count} registros sin respaldar`,
        body: 'Abre AGRONEX y sincroniza cuando recuperes señal.',
        data: {
          kind: 'sync',
          route: '/(productor)/offline-queue',
          presentInForeground: false,
        },
        sound: undefined,
        priority: Notifications.AndroidNotificationPriority.DEFAULT,
        color: lightColors.primary,
        autoDismiss: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 120,
        repeats: false,
        ...(Platform.OS === 'android' ? { channelId: ANDROID_NOTIFICATION_CHANNELS.sync } : {}),
      },
    });
    return true;
  } catch {
    return false;
  }
}

export async function notifySyncCompleted(userDni: string | null | undefined, syncedCount: number): Promise<boolean> {
  if (syncedCount <= 0) return false;
  return sendNativeNotification(userDni, {
    kind: 'sync',
    title: 'Respaldo completado',
    body: syncedCount === 1
      ? '1 registro de campo ya está seguro en el servidor central.'
      : `${syncedCount} registros de campo ya están seguros en el servidor central.`,
    route: '/(productor)/offline-queue',
    presentInForeground: true,
    sound: false,
  });
}

export async function notifyRejectedActions(userDni: string | null | undefined, rejectedCount: number): Promise<boolean> {
  if (rejectedCount <= 0) return false;
  return sendNativeNotification(userDni, {
    kind: 'alert',
    title: rejectedCount === 1 ? 'Un registro necesita revisión' : `${rejectedCount} registros necesitan revisión`,
    body: 'Abre Sincronizar para revisar el motivo y corregir la información.',
    route: '/(productor)/offline-queue?tab=rejected',
    presentInForeground: true,
    sound: true,
  });
}

const EVIDENCE_FAILURE_SIGNATURE_PREFIX = '@agronex_native_notification_evidence_failure_v1';
const EVIDENCE_FAILURE_NOTIFICATION_COOLDOWN_MS = 6 * 60 * 60 * 1000;

interface EvidenceFailureNotificationRecord {
  signature: string;
  notifiedAt: number;
}

function parseEvidenceFailureNotificationRecord(stored: string | null): EvidenceFailureNotificationRecord | null {
  if (!stored) return null;
  try {
    const parsed = JSON.parse(stored) as Partial<EvidenceFailureNotificationRecord>;
    if (typeof parsed.signature !== 'string' || typeof parsed.notifiedAt !== 'number') return null;
    return { signature: parsed.signature, notifiedAt: parsed.notifiedAt };
  } catch {
    return null;
  }
}

function evidenceFailureSignatureKey(userDni: string, source: 'photo' | 'certification') {
  return `${EVIDENCE_FAILURE_SIGNATURE_PREFIX}:${source}:${userDni}`;
}

export async function notifyEvidenceUploadFailed(
  userDni: string | null | undefined,
  failedCount: number,
  failedIds: string[] = [],
  source: 'photo' | 'certification' = 'photo'
): Promise<boolean> {
  if (!userDni || failedCount <= 0) return false;

  const signature = failedIds.length > 0 ? [...failedIds].sort().join('|') : '';
  const signatureKey = evidenceFailureSignatureKey(userDni, source);
  if (signature) {
    try {
      const storedRecord = parseEvidenceFailureNotificationRecord(
        await AsyncStorage.getItem(signatureKey)
      );
      if (
        storedRecord?.signature === signature &&
        Date.now() - storedRecord.notifiedAt < EVIDENCE_FAILURE_NOTIFICATION_COOLDOWN_MS
      ) {
        return false;
      }
    } catch {
      // Si el sello no puede leerse, la alerta operativa tiene prioridad.
    }
  }

  const sent = await sendNativeNotification(userDni, {
    kind: 'alert',
    title: failedCount === 1 ? 'Una evidencia no pudo subirse' : `${failedCount} evidencias no pudieron subirse`,
    body: 'Revisa la cola de evidencias y reintenta cuando tengas mejor señal.',
    route: '/(productor)/offline-queue?tab=uploads',
    presentInForeground: true,
    sound: true,
  });

  if (sent && signature) {
    try {
      await AsyncStorage.setItem(
        signatureKey,
        JSON.stringify({ signature, notifiedAt: Date.now() } satisfies EvidenceFailureNotificationRecord)
      );
    } catch {
      // La deduplicación es un refinamiento; no bloquea el flujo de evidencias.
    }
  }

  return sent;
}

const SCHEDULE_REMINDER_IDENTIFIER_PREFIX = 'agronex-schedule-reminder-v1';
const SCHEDULE_SIGNATURE_PREFIX = '@agronex_schedule_reminder_signature_v1';
const SCHEDULE_REMINDER_HOUR = 7;
const SCHEDULE_REMINDER_HORIZON_DAYS = 7;
const SCHEDULE_REMINDER_MAX_ITEMS = 12;

interface AgronomicReminderContext {
  userDni: string;
  schedules: LaborSchedule[];
  lots: Lot[];
}

interface AgronomicReminderItem {
  schedule: LaborSchedule;
  lot?: Lot;
  triggerDate: Date;
  dayDiff: number;
}

let latestAgronomicReminderContext: AgronomicReminderContext | null = null;
let agronomicScheduleMutationQueue: Promise<unknown> = Promise.resolve();

function enqueueAgronomicScheduleMutation<T>(operation: () => Promise<T>): Promise<T> {
  const result = agronomicScheduleMutationQueue.then(operation, operation);
  agronomicScheduleMutationQueue = result.catch(() => undefined);
  return result;
}

function scheduleSignatureKey(userDni: string) {
  return `${SCHEDULE_SIGNATURE_PREFIX}:${userDni}`;
}

function parseLocalDateKey(dateKey: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return null;
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
}

function localMidnight(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function buildAgronomicReminderItems(
  schedules: LaborSchedule[],
  lots: Lot[],
  now = new Date()
): AgronomicReminderItem[] {
  const todayStart = localMidnight(now);
  const items: AgronomicReminderItem[] = [];

  for (const schedule of schedules) {
    if (schedule.status !== 'PENDIENTE') continue;
    const parsed = parseLocalDateKey(schedule.plannedDate);
    if (!parsed) continue;

    const plannedStart = new Date(parsed.year, parsed.month - 1, parsed.day).getTime();
    const dayDiff = Math.round((plannedStart - todayStart) / 86400000);
    if (dayDiff < 0 || dayDiff > SCHEDULE_REMINDER_HORIZON_DAYS) continue;

    let triggerDate = new Date(
      parsed.year,
      parsed.month - 1,
      parsed.day,
      SCHEDULE_REMINDER_HOUR,
      0,
      0,
      0
    );
    if (triggerDate.getTime() <= now.getTime() + 15000) {
      if (dayDiff !== 0) continue;
      triggerDate = new Date(now.getTime() + 60000);
    }

    items.push({
      schedule,
      lot: lots.find((candidate) => candidate.id === schedule.lotId),
      triggerDate,
      dayDiff,
    });
  }

  return items
    .sort((a, b) => a.triggerDate.getTime() - b.triggerDate.getTime())
    .slice(0, SCHEDULE_REMINDER_MAX_ITEMS);
}

function scheduleReminderSignature(items: AgronomicReminderItem[]) {
  return JSON.stringify(
    items.map((item) => [
      item.schedule.id,
      item.schedule.lotId,
      item.schedule.activityType,
      item.schedule.plannedDate,
      item.schedule.status,
      item.schedule.updatedAt || '',
    ])
  );
}

async function getScheduledAgronomicReminderRequests(): Promise<Notifications.NotificationRequest[]> {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    return scheduled.filter((request) =>
      request.identifier.startsWith(SCHEDULE_REMINDER_IDENTIFIER_PREFIX)
    );
  } catch {
    return [];
  }
}

async function cancelScheduleReminderNotifications(): Promise<void> {
  const scheduled = await getScheduledAgronomicReminderRequests();
  await Promise.all(
    scheduled.map((request) =>
      Notifications.cancelScheduledNotificationAsync(request.identifier).catch(() => undefined)
    )
  );
}

export async function cancelAgronomicScheduleReminders(userDni?: string | null): Promise<void> {
  return enqueueAgronomicScheduleMutation(async () => {
    if (!isNativeRuntime()) return;
    await cancelScheduleReminderNotifications().catch(() => undefined);
    if (userDni) {
      try {
        await AsyncStorage.removeItem(scheduleSignatureKey(userDni));
      } catch {
        // La sincronización posterior reconstruye el sello cuando sea posible.
      }
    }
  });
}

function reminderTitleForDayDiff(dayDiff: number) {
  if (dayDiff === 0) return 'Labor programada para hoy';
  if (dayDiff === 1) return 'Labor programada para mañana';
  return 'Labor programada próxima';
}

export async function syncAgronomicScheduleReminders(
  userDni: string | null | undefined,
  schedules: LaborSchedule[] = [],
  lots: Lot[] = []
): Promise<number> {
  return enqueueAgronomicScheduleMutation(async () => {
    if (!isNativeRuntime() || !userDni) return 0;

    latestAgronomicReminderContext = {
      userDni,
      schedules: [...schedules],
      lots: [...lots],
    };

    const enabled = await getNativeNotificationsPreference(userDni);
    if (!enabled) return 0;
    const permission = await getNativeNotificationPermissionState();
    if (permission !== 'granted') return 0;

    configureNativeNotificationHandler();
    await configureAndroidChannels().catch(() => undefined);

    const items = buildAgronomicReminderItems(schedules, lots);
    const signature = scheduleReminderSignature(items);
    const signatureKey = scheduleSignatureKey(userDni);

    try {
      const storedSignature = await AsyncStorage.getItem(signatureKey);
      if (storedSignature === signature) {
        const existing = await getScheduledAgronomicReminderRequests();
        const existingIds = new Set(existing.map((request) => request.identifier));
        const allExpectedExist = items.every((item) =>
          existingIds.has(`${SCHEDULE_REMINDER_IDENTIFIER_PREFIX}-${item.schedule.id}`)
        );
        if (allExpectedExist && existing.length === items.length) return 0;
      }
    } catch {
      // Si el sello no puede leerse, se reconstruye la programación local completa.
    }

    await cancelScheduleReminderNotifications();

    let scheduledCount = 0;
    try {
      for (const item of items) {
        const laborTitle = getLaborTitle(item.schedule.activityType);
        const lotLabel = item.lot?.code || 'tu lote';
        const plannedParts = parseLocalDateKey(item.schedule.plannedDate);
        const dateLabel = plannedParts
          ? `${String(plannedParts.day).padStart(2, '0')}/${String(plannedParts.month).padStart(2, '0')}`
          : item.schedule.plannedDate;
        const body = item.dayDiff <= 1
          ? `${laborTitle} en ${lotLabel}. Toca para abrir el cuaderno.`
          : `${laborTitle} en ${lotLabel} el ${dateLabel}. Toca para abrir el cuaderno.`;

        await Notifications.scheduleNotificationAsync({
          identifier: `${SCHEDULE_REMINDER_IDENTIFIER_PREFIX}-${item.schedule.id}`,
          content: {
            title: reminderTitleForDayDiff(item.dayDiff),
            body,
            data: {
              kind: 'reminder',
              route: `/(productor)/register-activity?lotId=${encodeURIComponent(item.schedule.lotId)}&scheduleId=${encodeURIComponent(item.schedule.id)}`,
              scheduleId: item.schedule.id,
              presentInForeground: false,
            },
            sound: undefined,
            priority: Notifications.AndroidNotificationPriority.DEFAULT,
            color: lightColors.primary,
            autoDismiss: true,
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: item.triggerDate,
            ...(Platform.OS === 'android' ? { channelId: ANDROID_NOTIFICATION_CHANNELS.reminders } : {}),
          },
        });
        scheduledCount += 1;
      }

      await AsyncStorage.setItem(signatureKey, signature);
    } catch {
      return scheduledCount;
    }

    return scheduledCount;
  });
}

function isDefaultNotificationResponse(response: Notifications.NotificationResponse | null | undefined) {
  return Boolean(
    response &&
      (!response.actionIdentifier ||
        response.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER)
  );
}

export function subscribeToNativeNotificationResponses(
  handler: (route: string, data: Record<string, unknown>) => void
): () => void {
  if (!isNativeRuntime()) return () => undefined;

  const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
    if (!isDefaultNotificationResponse(response)) return;
    const data = response.notification.request.content.data || {};
    const route = typeof data.route === 'string' ? data.route : '';
    if (route) handler(route, data);
  });

  return () => subscription.remove();
}

export function consumeInitialNativeNotificationRoute(): string | null {
  if (!isNativeRuntime()) return null;
  try {
    const response = Notifications.getLastNotificationResponse();
    if (!isDefaultNotificationResponse(response)) return null;
    const data = response?.notification.request.content.data || {};
    const route = typeof data.route === 'string' ? data.route : '';
    if (route) {
      Notifications.clearLastNotificationResponse();
      return route;
    }
  } catch {
    return null;
  }
  return null;
}

export function resetNativeNotificationServiceForTests() {
  handlerConfigured = false;
  channelsConfigured = false;
  permissionRequestedInMemory.clear();
  latestAgronomicReminderContext = null;
  agronomicScheduleMutationQueue = Promise.resolve();
}
