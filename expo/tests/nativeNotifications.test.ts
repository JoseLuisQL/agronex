// expo/tests/nativeNotifications.test.ts
// Pruebas unitarias del servicio de notificaciones nativas locales del productor.
// Verifica canales Android, permisos, preferencias por DNI, recordatorios offline,
// deduplicación de evidencias fallidas y deep links diferidos de arranque en frío.

import { beforeEach, describe, expect, it, mock } from 'bun:test';
import fs from 'fs';
import path from 'path';
import type { LaborSchedule, Lot } from '../../../packages/contracts/src';
import { reactNativeTestMock } from './helpers/reactNativeTestMock';

let platformOs: 'android' | 'ios' | 'web' = 'android';
let currentPermissionStatus: 'granted' | 'denied' | 'undetermined' = 'granted';
let requestedPermissionStatus: 'granted' | 'denied' | 'undetermined' = 'granted';
let permissionRequests = 0;
let notificationHandler: any = null;
let lastResponse: any = null;
let responseListener: ((response: any) => void) | null = null;

const scheduledCalls: any[] = [];
const scheduledRequestStore = new Map<string, any>();
const cancelledIdentifiers: string[] = [];
const configuredChannels: Array<[string, any]> = [];
const storage: Record<string, string> = {};

mock.module('react-native', () => ({
  ...reactNativeTestMock,
  Platform: {
    ...reactNativeTestMock.Platform,
    get OS() {
      return platformOs;
    },
    select: (obj: any) => obj?.[platformOs] ?? obj?.default,
  },
}));

mock.module('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: async (key: string) => storage[key] ?? null,
    setItem: async (key: string, value: string) => {
      storage[key] = value;
    },
    removeItem: async (key: string) => {
      delete storage[key];
    },
    clear: async () => {
      Object.keys(storage).forEach((key) => delete storage[key]);
    },
    getAllKeys: async () => Object.keys(storage),
    multiGet: async (keys: string[]) => keys.map((key) => [key, storage[key] ?? null]),
    multiSet: async (pairs: [string, string][]) => {
      pairs.forEach(([key, value]) => {
        storage[key] = value;
      });
    },
    multiRemove: async (keys: string[]) => {
      keys.forEach((key) => delete storage[key]);
    },
  },
}));

mock.module('expo-notifications', () => ({
  DEFAULT_ACTION_IDENTIFIER: 'expo.modules.notifications.actions.DEFAULT',
  setNotificationHandler: (handler: any) => {
    notificationHandler = handler;
  },
  setNotificationChannelAsync: async (id: string, config: any) => {
    configuredChannels.push([id, config]);
    return { id, ...config };
  },
  getPermissionsAsync: async () => ({
    granted: currentPermissionStatus === 'granted',
    status: currentPermissionStatus,
    canAskAgain: true,
  }),
  requestPermissionsAsync: async () => {
    permissionRequests += 1;
    return {
      granted: requestedPermissionStatus === 'granted',
      status: requestedPermissionStatus,
      canAskAgain: true,
    };
  },
  scheduleNotificationAsync: async (request: any) => {
    const identifier = request.identifier || `mock-${scheduledCalls.length + 1}`;
    const storedRequest = { ...request, identifier };
    scheduledCalls.push(storedRequest);
    scheduledRequestStore.set(identifier, storedRequest);
    return identifier;
  },
  cancelScheduledNotificationAsync: async (identifier: string) => {
    cancelledIdentifiers.push(identifier);
    scheduledRequestStore.delete(identifier);
  },
  getAllScheduledNotificationsAsync: async () => Array.from(scheduledRequestStore.values()),
  addNotificationResponseReceivedListener: (listener: (response: any) => void) => {
    responseListener = listener;
    return {
      remove: () => {
        responseListener = null;
      },
    };
  },
  getLastNotificationResponse: () => lastResponse,
  clearLastNotificationResponse: () => {
    lastResponse = null;
  },
  AndroidNotificationPriority: { DEFAULT: 'default', HIGH: 'high', MAX: 'max', LOW: 'low', MIN: 'min' },
  AndroidImportance: { DEFAULT: 3, HIGH: 4, MAX: 5, LOW: 2, MIN: 1, NONE: 0, UNSPECIFIED: -1000 },
  SchedulableTriggerInputTypes: {
    TIME_INTERVAL: 'timeInterval',
    DAILY: 'daily',
    WEEKLY: 'weekly',
    CALENDAR: 'calendar',
    DATE: 'date',
  },
}));

const {
  ANDROID_NOTIFICATION_CHANNELS,
  configureNativeNotificationHandler,
  consumeInitialNativeNotificationRoute,
  getNativeNotificationPermissionState,
  getNativeNotificationsPreference,
  initializeNativeNotifications,
  notifyEvidenceUploadFailed,
  notifyOutboxSaved,
  notifyRejectedActions,
  notifySyncCompleted,
  resetNativeNotificationServiceForTests,
  sendNativeNotification,
  setNativeNotificationsPreference,
  subscribeToNativeNotificationResponses,
  syncAgronomicScheduleReminders,
  cancelAgronomicScheduleReminders,
} = await import('../src/services/nativeNotificationService');

function resetNotificationMocks() {
  platformOs = 'android';
  currentPermissionStatus = 'granted';
  requestedPermissionStatus = 'granted';
  permissionRequests = 0;
  notificationHandler = null;
  lastResponse = null;
  responseListener = null;
  scheduledCalls.length = 0;
  scheduledRequestStore.clear();
  cancelledIdentifiers.length = 0;
  configuredChannels.length = 0;
  Object.keys(storage).forEach((key) => delete storage[key]);
  resetNativeNotificationServiceForTests();
}

function localDateKeyPlus(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function buildScheduleReminderFixture(plannedDate: string, id = 'schedule-1'): LaborSchedule {
  return {
    id,
    lotId: 'lot-1',
    producerId: 'producer-1',
    activityType: 'RIEGO',
    plannedDate,
    responsibleName: 'Don Fortunato',
    status: 'PENDIENTE',
    createdAt: '2026-12-01T08:00:00.000Z',
  };
}

function buildLotFixture(): Lot {
  return {
    id: 'lot-1',
    parcelId: 'parcel-1',
    producerId: 'producer-1',
    code: 'LOTE-AND-001',
    variety: 'HASS',
    rootstock: 'Zutano',
    treeCount: 320,
    yearPlanted: 2021,
    areaM2: 5000,
    qrToken: 'qr-token-1',
    isPublicTraceActive: true,
    status: 'ACTIVO',
    createdAt: '2026-12-01T08:00:00.000Z',
  };
}

describe('Notificaciones nativas locales del productor (APK Android/iOS)', () => {
  beforeEach(() => {
    resetNotificationMocks();
  });

  it('inicializa canales Android de sincronización, alertas y recordatorios con permiso explícito', async () => {
    const status = await initializeNativeNotifications('20000002');

    expect(status).toEqual({ supported: true, enabled: true, permission: 'granted' });
    expect(permissionRequests).toBe(0);
    expect(configuredChannels.map(([id]) => id)).toEqual([
      ANDROID_NOTIFICATION_CHANNELS.sync,
      ANDROID_NOTIFICATION_CHANNELS.alerts,
      ANDROID_NOTIFICATION_CHANNELS.reminders,
    ]);
    expect(configuredChannels[1][1].importance).toBe(4);
    expect(configuredChannels[0][1].name).toBe('Sincronización de campo');
  });

  it('solicita permiso nativo cuando el sistema aún no lo ha decidido', async () => {
    currentPermissionStatus = 'undetermined';
    requestedPermissionStatus = 'granted';

    const status = await initializeNativeNotifications('20000002');

    expect(status.permission).toBe('granted');
    expect(permissionRequests).toBe(1);
  });

  it('no vuelve a pedir permiso automáticamente después del primer intento por productor', async () => {
    currentPermissionStatus = 'undetermined';
    requestedPermissionStatus = 'denied';

    await initializeNativeNotifications('20000002');
    await initializeNativeNotifications('20000002');

    expect(permissionRequests).toBe(1);
  });

  it('permite reintentar el permiso desde la activación manual del productor', async () => {
    currentPermissionStatus = 'denied';
    requestedPermissionStatus = 'granted';

    const automatic = await initializeNativeNotifications('20000002');
    expect(automatic.permission).toBe('denied');
    expect(permissionRequests).toBe(0);

    const manual = await initializeNativeNotifications('20000002', { forcePermissionPrompt: true });
    expect(manual.permission).toBe('granted');
    expect(permissionRequests).toBe(1);
  });

  it('degrada sin errores en web y no programa notificaciones nativas', async () => {
    platformOs = 'web';

    const status = await initializeNativeNotifications('20000002');
    const sent = await sendNativeNotification('20000002', {
      title: 'Prueba',
      body: 'No debe enviarse en web',
    });

    expect(status.supported).toBe(false);
    expect(status.permission).toBe('unsupported');
    expect(sent).toBe(false);
    expect(scheduledCalls).toHaveLength(0);
    expect(await getNativeNotificationPermissionState()).toBe('unsupported');
  });

  it('respeta la preferencia por DNI y no solicita permiso cuando el productor desactiva avisos', async () => {
    expect(await getNativeNotificationsPreference('20000002')).toBe(true);
    await setNativeNotificationsPreference('20000002', false);

    const status = await initializeNativeNotifications('20000002');
    const sent = await notifySyncCompleted('20000002', 2);

    expect(status.enabled).toBe(false);
    expect(permissionRequests).toBe(0);
    expect(sent).toBe(false);
    expect(scheduledCalls).toHaveLength(0);
  });

  it('envía sincronización completada por el canal sync con deep link a la cola offline', async () => {
    const sent = await notifySyncCompleted('20000002', 3);

    expect(sent).toBe(true);
    expect(scheduledCalls).toHaveLength(1);
    const request = scheduledCalls[0];
    expect(request.content.title).toBe('Respaldo completado');
    expect(request.content.body).toContain('3 registros');
    expect(request.content.data.kind).toBe('sync');
    expect(request.content.data.route).toBe('/(productor)/offline-queue');
    expect(request.trigger).toEqual({ channelId: ANDROID_NOTIFICATION_CHANNELS.sync });
  });

  it('envía rechazos por canal de alertas con alta prioridad, sonido y pestaña rejected', async () => {
    const sent = await notifyRejectedActions('20000002', 2);

    expect(sent).toBe(true);
    const request = scheduledCalls[0];
    expect(request.content.title).toBe('2 registros necesitan revisión');
    expect(request.content.data.route).toBe('/(productor)/offline-queue?tab=rejected');
    expect(request.content.priority).toBe('high');
    expect(request.content.sound).toBe('default');
    expect(request.trigger).toEqual({ channelId: ANDROID_NOTIFICATION_CHANNELS.alerts });
  });

  it('programa recordatorio offline diferido de 120 segundos y reemplaza el anterior', async () => {
    const sent = await notifyOutboxSaved('20000002', 4);

    expect(sent).toBe(true);
    expect(cancelledIdentifiers).toContain('agronex-outbox-reminder-v1');
    expect(scheduledCalls).toHaveLength(1);
    const request = scheduledCalls[0];
    expect(request.identifier).toBe('agronex-outbox-reminder-v1');
    expect(request.content.title).toBe('Tienes 4 registros sin respaldar');
    expect(request.content.data.presentInForeground).toBe(false);
    expect(request.trigger.type).toBe('timeInterval');
    expect(request.trigger.seconds).toBe(120);
    expect(request.trigger.repeats).toBe(false);
    expect(request.trigger.channelId).toBe(ANDROID_NOTIFICATION_CHANNELS.sync);
  });

  it('programa recordatorios agronómicos nativos para labores pendientes de mañana', async () => {
    const schedule = buildScheduleReminderFixture(localDateKeyPlus(1));

    const count = await syncAgronomicScheduleReminders('20000002', [schedule], [buildLotFixture()]);

    expect(count).toBe(1);
    expect(scheduledCalls).toHaveLength(1);
    const request = scheduledCalls[0];
    expect(request.identifier).toBe('agronex-schedule-reminder-v1-schedule-1');
    expect(request.content.title).toBe('Labor programada para mañana');
    expect(request.content.body).toContain('Regar');
    expect(request.content.body).toContain('LOTE-AND-001');
    expect(request.content.data.kind).toBe('reminder');
    expect(request.content.data.route).toBe('/(productor)/register-activity?lotId=lot-1&scheduleId=schedule-1');
    expect(request.content.data.presentInForeground).toBe(false);
    expect(request.trigger.type).toBe('date');
    expect(request.trigger.date.getHours()).toBe(7);
    expect(request.trigger.channelId).toBe(ANDROID_NOTIFICATION_CHANNELS.reminders);
  });

  it('deduplica recordatorios agronómicos si la programación no cambió', async () => {
    const schedule = buildScheduleReminderFixture(localDateKeyPlus(1));

    const first = await syncAgronomicScheduleReminders('20000002', [schedule], [buildLotFixture()]);
    const second = await syncAgronomicScheduleReminders('20000002', [schedule], [buildLotFixture()]);

    expect(first).toBe(1);
    expect(second).toBe(0);
    expect(scheduledCalls).toHaveLength(1);
  });

  it('reprograma recordatorios agronómicos cuando cambia la fecha planificada', async () => {
    const initial = buildScheduleReminderFixture(localDateKeyPlus(1));
    const moved = {
      ...initial,
      plannedDate: localDateKeyPlus(3),
      updatedAt: '2026-12-02T08:00:00.000Z',
    };

    const first = await syncAgronomicScheduleReminders('20000002', [initial], [buildLotFixture()]);
    const second = await syncAgronomicScheduleReminders('20000002', [moved], [buildLotFixture()]);

    expect(first).toBe(1);
    expect(second).toBe(1);
    expect(cancelledIdentifiers).toContain('agronex-schedule-reminder-v1-schedule-1');
    expect(scheduledCalls).toHaveLength(2);
    expect(scheduledCalls[1].content.title).toBe('Labor programada próxima');
  });

  it('cancela el recordatorio nativo cuando la labor programada queda ejecutada', async () => {
    const pending = buildScheduleReminderFixture(localDateKeyPlus(1));
    const executed = { ...pending, status: 'EJECUTADA' as const };

    await syncAgronomicScheduleReminders('20000002', [pending], [buildLotFixture()]);
    expect(scheduledRequestStore.size).toBe(1);

    const count = await syncAgronomicScheduleReminders('20000002', [executed], [buildLotFixture()]);

    expect(count).toBe(0);
    expect(cancelledIdentifiers).toContain('agronex-schedule-reminder-v1-schedule-1');
    expect(scheduledRequestStore.size).toBe(0);
  });

  it('restaura recordatorios agronómicos al reactivar el servicio después de cancelarlos', async () => {
    const schedule = buildScheduleReminderFixture(localDateKeyPlus(1));

    await syncAgronomicScheduleReminders('20000002', [schedule], [buildLotFixture()]);
    await cancelAgronomicScheduleReminders('20000002');
    expect(scheduledRequestStore.size).toBe(0);

    await initializeNativeNotifications('20000002');

    expect(scheduledCalls).toHaveLength(2);
    expect(scheduledRequestStore.has('agronex-schedule-reminder-v1-schedule-1')).toBe(true);
  });

  it('no programa recordatorios agronómicos cuando la preferencia está desactivada', async () => {
    await setNativeNotificationsPreference('20000002', false);
    const schedule = buildScheduleReminderFixture(localDateKeyPlus(1));

    const count = await syncAgronomicScheduleReminders('20000002', [schedule], [buildLotFixture()]);

    expect(count).toBe(0);
    expect(scheduledCalls).toHaveLength(0);
  });

  it('deduplica alertas repetidas de evidencias fotográficas fallidas con los mismos IDs', async () => {
    const first = await notifyEvidenceUploadFailed('20000002', 2, ['ev-b', 'ev-a'], 'photo');
    const second = await notifyEvidenceUploadFailed('20000002', 2, ['ev-a', 'ev-b'], 'photo');
    const changed = await notifyEvidenceUploadFailed('20000002', 3, ['ev-a', 'ev-b', 'ev-c'], 'photo');

    expect(first).toBe(true);
    expect(second).toBe(false);
    expect(changed).toBe(true);
    expect(scheduledCalls).toHaveLength(2);
  });

  it('vuelve a avisar evidencias fallidas después del periodo de silencio operativo', async () => {
    const signature = ['ev-a', 'ev-b'].sort().join('|');
    storage['@agronex_native_notification_evidence_failure_v1:photo:20000002'] = JSON.stringify({
      signature,
      notifiedAt: Date.now() - (6 * 60 * 60 * 1000) - 1000,
    });

    const sent = await notifyEvidenceUploadFailed('20000002', 2, ['ev-b', 'ev-a'], 'photo');

    expect(sent).toBe(true);
    expect(scheduledCalls).toHaveLength(1);
  });

  it('mantiene sellos independientes para fotos y documentos de certificación', async () => {
    await notifyEvidenceUploadFailed('20000002', 1, ['same-id'], 'photo');
    const certificationSent = await notifyEvidenceUploadFailed('20000002', 1, ['same-id'], 'certification');

    expect(certificationSent).toBe(true);
    expect(scheduledCalls).toHaveLength(2);
  });

  it('el handler foreground usa banner/list modernos y sonido solo para alertas visibles', async () => {
    configureNativeNotificationHandler();
    expect(notificationHandler).toBeDefined();

    const syncBehavior = await notificationHandler.handleNotification({
      request: { content: { data: { kind: 'sync', presentInForeground: false } } },
    });
    const alertBehavior = await notificationHandler.handleNotification({
      request: { content: { data: { kind: 'alert', presentInForeground: true } } },
    });

    expect(syncBehavior.shouldShowBanner).toBe(false);
    expect(syncBehavior.shouldShowList).toBe(true);
    expect(syncBehavior.shouldPlaySound).toBe(false);
    expect(alertBehavior.shouldShowBanner).toBe(true);
    expect(alertBehavior.shouldPlaySound).toBe(true);
    expect(alertBehavior.priority).toBe('high');
  });

  it('enruta taps de notificación y consume una sola vez la respuesta de arranque en frío', () => {
    const received: string[] = [];
    const unsubscribe = subscribeToNativeNotificationResponses((route) => received.push(route));

    responseListener?.({
      actionIdentifier: 'expo.modules.notifications.actions.DEFAULT',
      notification: {
        request: {
          content: {
            data: { route: '/(productor)/offline-queue?tab=rejected' },
          },
        },
      },
    });
    expect(received).toEqual(['/(productor)/offline-queue?tab=rejected']);

    responseListener?.({
      actionIdentifier: 'accion-personalizada',
      notification: {
        request: {
          content: {
            data: { route: '/(productor)/offline-queue?tab=uploads' },
          },
        },
      },
    });
    expect(received).toEqual(['/(productor)/offline-queue?tab=rejected']);

    lastResponse = {
      actionIdentifier: 'expo.modules.notifications.actions.DEFAULT',
      notification: {
        request: {
          content: {
            data: { route: '/(productor)/offline-queue' },
          },
        },
      },
    };
    expect(consumeInitialNativeNotificationRoute()).toBe('/(productor)/offline-queue');
    expect(consumeInitialNativeNotificationRoute()).toBeNull();
    unsubscribe();
  });
});

describe('Integración estructural de notificaciones y motion móvil del productor', () => {
  it('app.json declara POST_NOTIFICATIONS, plugin expo-notifications e icono dedicado del APK', () => {
    const appJson = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../app.json'), 'utf8'));

    expect(appJson.expo.android.permissions).toContain('POST_NOTIFICATIONS');
    const plugin = appJson.expo.plugins.find((entry: any) => Array.isArray(entry) && entry[0] === 'expo-notifications');
    expect(plugin).toBeDefined();
    expect(plugin[1].icon).toBe('./assets/images/notification-icon.png');
    expect(fs.existsSync(path.resolve(__dirname, '../assets/images/notification-icon.png'))).toBe(true);
  });

  it('el layout raíz retiene el deep link hasta que la sesión del productor esté restaurada', () => {
    const layoutCode = fs.readFileSync(path.resolve(__dirname, '../app/_layout.tsx'), 'utf8');

    expect(layoutCode).toContain('pendingNotificationRoute');
    expect(layoutCode).toContain("user?.role !== 'productor'");
    expect(layoutCode).toContain("user.role !== 'productor'");
    expect(layoutCode).toContain('consumeInitialNativeNotificationRoute');
    expect(layoutCode).toContain('isProducerRoute');
    expect(layoutCode).toContain('subscribeToNativeNotificationResponses');
    expect(layoutCode).toContain('SafeAreaProvider');
  });

  it('MotionFadeIn es compatible con Expo Reanimated, reduced motion y mocks de prueba simples', () => {
    const motionCode = fs.readFileSync(path.resolve(__dirname, '../src/components/ui/MotionFadeIn.tsx'), 'utf8');

    expect(motionCode).toContain('useReducedMotion');
    expect(motionCode).toContain('useSharedValue');
    expect(motionCode).toContain('useAnimatedStyle');
    expect(motionCode).toContain('withTiming');
    expect(motionCode).toContain('getTimingConfig');
    expect(motionCode).not.toContain('withDelay');
    expect(motionCode).not.toContain('LayoutAnimation');
    expect(motionCode).not.toContain('interpolate(');
  });

  it('dashboard, wizard, lote, certificaciones y cola offline aplican MotionFadeIn de forma consistente', () => {
    const dashboardCode = fs.readFileSync(path.resolve(__dirname, '../app/(productor)/index.tsx'), 'utf8');
    const wizardCode = fs.readFileSync(path.resolve(__dirname, '../app/(productor)/register-activity.tsx'), 'utf8');
    const lotCode = fs.readFileSync(path.resolve(__dirname, '../app/(productor)/lot/[id].tsx'), 'utf8');
    const certificationsCode = fs.readFileSync(path.resolve(__dirname, '../app/(productor)/certifications.tsx'), 'utf8');
    const offlineCode = fs.readFileSync(path.resolve(__dirname, '../app/(productor)/offline-queue.tsx'), 'utf8');

    for (const code of [dashboardCode, wizardCode, lotCode, certificationsCode, offlineCode]) {
      expect(code).toContain('MotionFadeIn');
    }
    expect(wizardCode).toContain('key={`wizard-step-${currentStep}`}');
    expect(offlineCode).toContain('key={`offline-tab-${activeTab}`}');
    expect(offlineCode).toContain('useLocalSearchParams<{ tab?: string }>()');
    expect(offlineCode).toContain('setActiveTab(tab);');
  });

  it('la navegación inferior móvil es flotante, safe-area-aware y tiene acción principal táctil', () => {
    const navCode = fs.readFileSync(path.resolve(__dirname, '../src/components/ui/ProducerBottomNav.tsx'), 'utf8');

    expect(navCode).toContain('useSafeAreaInsets');
    expect(navCode).toContain('useAnimatedStyle');
    expect(navCode).toContain('withSpring');
    expect(navCode).toContain('Abrir cuaderno de campo para registrar una labor');
    expect(navCode).toContain('pendingCount');
    expect(navCode).toContain('router.navigate');
    expect(navCode).not.toContain('#');
  });

  it('AppProvider cancela recordatorios al cerrar sesión y reprograma colas offline restauradas', () => {
    const providerCode = fs.readFileSync(path.resolve(__dirname, '../src/context/AppProvider.tsx'), 'utf8');

    expect(providerCode).toContain('void cancelOutboxReminder();');
    expect(providerCode).toContain('void cancelAgronomicScheduleReminders(user?.dni);');
    expect(providerCode).toContain('syncAgronomicScheduleReminders');
    expect(providerCode).toContain('localOutbox.length > 0');
    expect(providerCode).toContain('void notifyOutboxSaved(user.dni, localOutbox.length);');
    expect(providerCode).toContain('void notifyRejectedActions(currentUser.dni, newlyRejected.length);');
    expect(providerCode).toContain('void notifySyncCompleted(currentUser.dni, confirmedCount);');
  });

  it('el wizard usa stepper lineal minimalista con progreso conectado y sin bloques pesados', () => {
    const wizardCode = fs.readFileSync(path.resolve(__dirname, '../app/(productor)/register-activity.tsx'), 'utf8');

    expect(wizardCode).toContain('wizardConnectorTrack');
    expect(wizardCode).toContain('wizardConnectorProgress');
    expect(wizardCode).toContain('scaleX: animatedProgress.value');
    expect(wizardCode).toContain('WIZARD_STEPS.length - 1');
    expect(wizardCode).toContain('borderRadius: Radius.xl');
    expect(wizardCode).toContain('laborAdvanceTimeoutRef');
    expect(wizardCode).toContain('appliedScheduleParamRef');
    expect(wizardCode).toContain('setSelectedScheduleId(linkedSchedule.id);');
    expect(wizardCode).toContain('Toca un trabajo y continuarás automáticamente.');
    expect(wizardCode).toContain('setCurrentStep(3);');
    expect(wizardCode).not.toContain('backgroundColor: isActive\n                            ? colors.primary');
  });
});
