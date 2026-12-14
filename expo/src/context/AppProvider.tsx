// expo/src/context/AppProvider.tsx
// Contexto Global Modular con @nkzw/create-context-hook y Reductor Optimista Offline-First

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import createContextHook from '@nkzw/create-context-hook';
import { apiRequest, setAuthToken } from '../api/client';
import {
  loadCachedSnapshot,
  saveCachedSnapshot,
  loadOutbox,
  saveOutbox,
  loadRejected,
  discardRejected,
  clearRejected,
  enqueueAction,
  enqueueUploads,
  enqueueCertificationUploads,
  dequeueCertificationUpload,
  loadCertificationUploadQueue,
  reassignCertificationUploadRequirement,
  purgeConfirmedActions,
  applyOutbox,
  saveAuthSession,
  loadAuthSession,
  clearAuthSession,
} from '../sync/outbox';
import {
  isDeviceOnline,
  addNetworkListener,
  addSnapshotListener,
  initNetworkMonitoring,
  syncNow as runEngineSync,
  prepareActionForTransport,
} from '../sync/engine';
import { useToast } from './ToastContext';
import { getInitialSeedSnapshot } from '../sync/initialSeed';
import { playSoundFeedback } from '../utils/soundFeedback';
import {
  cancelAgronomicScheduleReminders,
  cancelOutboxReminder,
  initializeNativeNotifications,
  notifyOutboxSaved,
  notifyRejectedActions,
  notifySyncCompleted,
  syncAgronomicScheduleReminders,
} from '../services/nativeNotificationService';
import type {
  User,
  Snapshot,
  ClientAction,
  RejectedAction,
  SyncResponse,
  SystemMode,
} from '../../../packages/contracts/src';
import { errorMessage } from '../../../packages/contracts/src';

export const MAINTENANCE_STORAGE_KEY = '@agronex_system_maintenance_v1';
export const SYSTEM_MODE_STORAGE_KEY = '@agronex_system_mode_v1';
export const MAINTENANCE_CHANNEL_NAME = 'agronex_maintenance_channel';
export const DEFAULT_MAINTENANCE_MESSAGE =
  'El sistema se encuentra en mantenimiento programado. Sus registros en campo permanecen protegidos en la cola local de su dispositivo.';

export interface MaintenanceStatePayload {
  isMaintenanceMode: boolean;
  maintenanceMessage: string;
  systemMode?: SystemMode;
  updatedAt: number;
}

export interface SyncResult {
  ok: boolean;
  error?: string;
  status?: number;
}

export interface AppContextValue {
  user: User | null;
  token: string | null;
  isLoadingSession: boolean;
  snapshot: Snapshot | null;
  systemMode: SystemMode;
  isMaintenanceMode: boolean;
  maintenanceMessage: string;
  outbox: ClientAction[];
  pendingSyncCount: number;
  rejectedActions: RejectedAction[];
  rejectedCount: number;
  isOnline: boolean;
  isSyncing: boolean;
  lastSyncTime: string | null;
  dispatch: (action: ClientAction) => Promise<void>;
  discardRejectedAction: (actionId: string) => Promise<void>;
  retryRejectedAction: (rejected: RejectedAction, modifiedPayload?: unknown) => Promise<void>;
  syncNow: () => Promise<SyncResult>;
  applySystemModeSnapshot: (mode: SystemMode, serverSnapshot?: Snapshot) => Promise<void>;
  applyMaintenanceState: (
    isMaintenanceMode: boolean,
    maintenanceMessage?: string,
    options?: { broadcast?: boolean }
  ) => Promise<void>;
  refreshMaintenanceState: () => Promise<{ isMaintenanceMode: boolean; maintenanceMessage: string }>;
  login: (dni: string, password?: string) => Promise<{ ok: boolean; error?: string; user?: User }>;
  logout: () => Promise<void>;
}

export const [AppProvider, useApp] = createContextHook((): AppContextValue => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoadingSession, setIsLoadingSession] = useState<boolean>(true);
  const [cachedSnapshot, setCachedSnapshot] = useState<Snapshot | null>(null);
  const [outbox, setOutbox] = useState<ClientAction[]>([]);
  const [rejectedActions, setRejectedActions] = useState<RejectedAction[]>([]);
  const [isOnline, setIsOnline] = useState<boolean>(isDeviceOnline());
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);
  const [maintenanceOverride, setMaintenanceOverride] = useState<MaintenanceStatePayload | null>(null);
  const [persistedSystemMode, setPersistedSystemMode] = useState<SystemMode>('PRUEBAS');
  const toast = useToast();

  // Referencias mutables para evitar stale closures en listeners de red y callbacks asincronos
  const isOnlineRef = useRef<boolean>(isOnline);
  const isSyncingRef = useRef<boolean>(false);
  const userRef = useRef<User | null>(user);
  const persistedSystemModeRef = useRef<SystemMode>(persistedSystemMode);
  const maintenanceChannelRef = useRef<BroadcastChannel | null>(null);
  const lastLocalMaintenanceMutationRef = useRef<number>(0);

  useEffect(() => {
    isOnlineRef.current = isOnline;
  }, [isOnline]);

  useEffect(() => {
    isSyncingRef.current = isSyncing;
  }, [isSyncing]);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    persistedSystemModeRef.current = persistedSystemMode;
  }, [persistedSystemMode]);

  const syncPersistedSystemMode = useCallback(
    (nextMode?: SystemMode, options?: { broadcast?: boolean }) => {
      if (nextMode !== 'PRODUCCION' && nextMode !== 'PRUEBAS') return;
      persistedSystemModeRef.current = nextMode;
      setPersistedSystemMode((prev) => (prev === nextMode ? prev : nextMode));
      void AsyncStorage.setItem(SYSTEM_MODE_STORAGE_KEY, nextMode).catch(() => {});

      if (options?.broadcast && maintenanceChannelRef.current) {
        try {
          maintenanceChannelRef.current.postMessage({
            systemMode: nextMode,
            updatedAt: Date.now(),
          });
        } catch {
          // Ignorar errores de canal cerrado
        }
      }
    },
    []
  );

  // 0a. Activar deteccion real de conectividad (NetInfo en nativo,
  // eventos online/offline en web) para poder resincronizar al reconectar
  useEffect(() => initNetworkMonitoring(), []);

  // 0b. Aplicar y difundir el estado de Modo de Mantenimiento en tiempo real (0 ms)
  const applyMaintenanceState = useCallback(
    async (
      nextActive: boolean,
      nextMessage?: string,
      options?: { broadcast?: boolean }
    ): Promise<void> => {
      const cleanMessage =
        nextMessage !== undefined
          ? nextMessage.trim()
          : maintenanceOverride?.maintenanceMessage ??
            cachedSnapshot?.config?.maintenanceMessage ??
            '';
      const nowTs = Date.now();
      lastLocalMaintenanceMutationRef.current = nowTs;

      const payload: MaintenanceStatePayload = {
        isMaintenanceMode: Boolean(nextActive),
        maintenanceMessage: cleanMessage,
        updatedAt: nowTs,
      };

      setMaintenanceOverride(payload);

      setCachedSnapshot((prev) => {
        if (!prev) return prev;
        if (
          prev.config?.isMaintenanceMode === payload.isMaintenanceMode &&
          (prev.config?.maintenanceMessage || '') === payload.maintenanceMessage
        ) {
          return prev;
        }
        const updated: Snapshot = {
          ...prev,
          config: {
            ...prev.config,
            isMaintenanceMode: payload.isMaintenanceMode,
            maintenanceMessage: payload.maintenanceMessage,
          },
        };
        const currentUser = userRef.current;
        if (currentUser) {
          void saveCachedSnapshot(currentUser.dni, updated);
        }
        return updated;
      });

      try {
        await AsyncStorage.setItem(MAINTENANCE_STORAGE_KEY, JSON.stringify(payload));
      } catch {
        // Ignorar errores de almacenamiento aislado
      }

      if (options?.broadcast !== false && maintenanceChannelRef.current) {
        try {
          maintenanceChannelRef.current.postMessage(payload);
        } catch {
          // Ignorar errores de canal cerrado
        }
      }
    },
    [cachedSnapshot?.config?.maintenanceMessage, maintenanceOverride?.maintenanceMessage]
  );

  // 0c. Consultar estado de mantenimiento en vivo desde el servidor (GET /api/system/maintenance)
  const refreshMaintenanceState = useCallback(async (): Promise<{
    isMaintenanceMode: boolean;
    maintenanceMessage: string;
  }> => {
    try {
      const res = await apiRequest<{
        ok: boolean;
        systemMode?: SystemMode;
        isMaintenanceMode: boolean;
        maintenanceMessage?: string;
      }>('/api/system/maintenance');

      if (res.ok && res.data && typeof res.data.isMaintenanceMode === 'boolean') {
        const serverActive = Boolean(res.data.isMaintenanceMode);
        const serverMsg = (res.data.maintenanceMessage || '').trim();
        const serverMode = res.data.systemMode;
        const nowTs = Date.now();

        if (serverMode === 'PRODUCCION' || serverMode === 'PRUEBAS') {
          syncPersistedSystemMode(serverMode, { broadcast: false });
        }

        setMaintenanceOverride((prev) => {
          if (
            prev &&
            prev.isMaintenanceMode === serverActive &&
            prev.maintenanceMessage === serverMsg &&
            prev.systemMode === serverMode
          ) {
            return prev;
          }
          const nextPayload: MaintenanceStatePayload = {
            isMaintenanceMode: serverActive,
            maintenanceMessage: serverMsg,
            ...(serverMode === 'PRODUCCION' || serverMode === 'PRUEBAS'
              ? { systemMode: serverMode }
              : {}),
            updatedAt: nowTs,
          };
          void AsyncStorage.setItem(MAINTENANCE_STORAGE_KEY, JSON.stringify(nextPayload)).catch(
            () => {}
          );
          return nextPayload;
        });

        setCachedSnapshot((prev) => {
          if (!prev) return prev;
          const nextSystemMode =
            serverMode === 'PRODUCCION' || serverMode === 'PRUEBAS'
              ? serverMode
              : prev.config?.systemMode;
          if (
            prev.config?.isMaintenanceMode === serverActive &&
            (prev.config?.maintenanceMessage || '') === serverMsg &&
            prev.config?.systemMode === nextSystemMode
          ) {
            return prev;
          }
          const updated: Snapshot = {
            ...prev,
            config: {
              ...prev.config,
              ...(nextSystemMode ? { systemMode: nextSystemMode } : {}),
              isMaintenanceMode: serverActive,
              maintenanceMessage: serverMsg,
            },
          };
          const currentUser = userRef.current;
          if (currentUser) {
            void saveCachedSnapshot(currentUser.dni, updated);
          }
          return updated;
        });

        return {
          isMaintenanceMode: serverActive,
          maintenanceMessage: serverMsg || DEFAULT_MAINTENANCE_MESSAGE,
        };
      }
    } catch {
      // Silencioso en modo offline o sin backend
    }

    // Fallback a almacenamiento local compartido si el backend no respondió
    try {
      const [storedRaw, storedMode] = await Promise.all([
        AsyncStorage.getItem(MAINTENANCE_STORAGE_KEY),
        AsyncStorage.getItem(SYSTEM_MODE_STORAGE_KEY),
      ]);
      if (storedMode === 'PRODUCCION' || storedMode === 'PRUEBAS') {
        syncPersistedSystemMode(storedMode, { broadcast: false });
      }
      if (storedRaw) {
        const parsed = JSON.parse(storedRaw) as Partial<MaintenanceStatePayload>;
        if (parsed.systemMode === 'PRODUCCION' || parsed.systemMode === 'PRUEBAS') {
          syncPersistedSystemMode(parsed.systemMode, { broadcast: false });
        }
        if (typeof parsed.isMaintenanceMode === 'boolean') {
          const fallbackPayload: MaintenanceStatePayload = {
            isMaintenanceMode: parsed.isMaintenanceMode,
            maintenanceMessage: (parsed.maintenanceMessage || '').trim(),
            ...(parsed.systemMode ? { systemMode: parsed.systemMode } : {}),
            updatedAt: parsed.updatedAt || Date.now(),
          };
          setMaintenanceOverride((prev) => {
            if (
              prev &&
              prev.isMaintenanceMode === fallbackPayload.isMaintenanceMode &&
              prev.maintenanceMessage === fallbackPayload.maintenanceMessage
            ) {
              return prev;
            }
            return fallbackPayload;
          });
          return {
            isMaintenanceMode: fallbackPayload.isMaintenanceMode,
            maintenanceMessage:
              fallbackPayload.maintenanceMessage || DEFAULT_MAINTENANCE_MESSAGE,
          };
        }
      }
    } catch {
      // Ignorar errores de parseo
    }

    const fallbackActive = Boolean(
      maintenanceOverride?.isMaintenanceMode ?? cachedSnapshot?.config?.isMaintenanceMode
    );
    const fallbackMessage =
      maintenanceOverride?.maintenanceMessage ||
      cachedSnapshot?.config?.maintenanceMessage ||
      DEFAULT_MAINTENANCE_MESSAGE;

    return {
      isMaintenanceMode: fallbackActive,
      maintenanceMessage: fallbackMessage,
    };
  }, [
    cachedSnapshot?.config?.isMaintenanceMode,
    cachedSnapshot?.config?.maintenanceMessage,
    maintenanceOverride?.isMaintenanceMode,
    maintenanceOverride?.maintenanceMessage,
    syncPersistedSystemMode,
  ]);

  // 0d. Suscripción en tiempo real a BroadcastChannel, evento storage y polling ligero
  useEffect(() => {
    let isMounted = true;

    // Hidratar estado de mantenimiento y modo del sistema persistido inmediatamente al montar
    (async () => {
      try {
        const [storedRaw, storedMode] = await Promise.all([
          AsyncStorage.getItem(MAINTENANCE_STORAGE_KEY),
          AsyncStorage.getItem(SYSTEM_MODE_STORAGE_KEY),
        ]);
        if (!isMounted) return;

        if (storedMode === 'PRODUCCION' || storedMode === 'PRUEBAS') {
          syncPersistedSystemMode(storedMode, { broadcast: false });
        }

        if (storedRaw) {
          const parsed = JSON.parse(storedRaw) as Partial<MaintenanceStatePayload>;
          if (parsed.systemMode === 'PRODUCCION' || parsed.systemMode === 'PRUEBAS') {
            syncPersistedSystemMode(parsed.systemMode, { broadcast: false });
          }
          if (typeof parsed.isMaintenanceMode === 'boolean') {
            setMaintenanceOverride({
              isMaintenanceMode: parsed.isMaintenanceMode,
              maintenanceMessage: (parsed.maintenanceMessage || '').trim(),
              ...(parsed.systemMode ? { systemMode: parsed.systemMode } : {}),
              updatedAt: parsed.updatedAt || Date.now(),
            });
          }
        }
      } catch {
        // Ignorar
      }
    })();

    // Canal BroadcastChannel para propagación instantánea entre pestañas/ventanas web
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        const channel = new BroadcastChannel(MAINTENANCE_CHANNEL_NAME);
        maintenanceChannelRef.current = channel;
        channel.onmessage = (event: MessageEvent) => {
          const data = event?.data as Partial<MaintenanceStatePayload> | undefined;
          if (!data) return;
          if (data.systemMode === 'PRODUCCION' || data.systemMode === 'PRUEBAS') {
            syncPersistedSystemMode(data.systemMode, { broadcast: false });
          }
          if (typeof data.isMaintenanceMode === 'boolean') {
            void applyMaintenanceState(
              data.isMaintenanceMode,
              data.maintenanceMessage || '',
              { broadcast: false }
            );
          }
        };
      } catch {
        maintenanceChannelRef.current = null;
      }
    }

    // Listener de evento storage en Web para cambios en localStorage entre pestañas
    const handleStorageEvent = (event: StorageEvent) => {
      if (
        event.key === SYSTEM_MODE_STORAGE_KEY &&
        (event.newValue === 'PRODUCCION' || event.newValue === 'PRUEBAS')
      ) {
        syncPersistedSystemMode(event.newValue, { broadcast: false });
        return;
      }
      if (event.key === MAINTENANCE_STORAGE_KEY && event.newValue) {
        try {
          const parsed = JSON.parse(event.newValue) as Partial<MaintenanceStatePayload>;
          if (parsed.systemMode === 'PRODUCCION' || parsed.systemMode === 'PRUEBAS') {
            syncPersistedSystemMode(parsed.systemMode, { broadcast: false });
          }
          if (typeof parsed.isMaintenanceMode === 'boolean') {
            void applyMaintenanceState(
              parsed.isMaintenanceMode,
              parsed.maintenanceMessage || '',
              { broadcast: false }
            );
          }
        } catch {
          // Ignorar
        }
      }
    };

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.addEventListener('storage', handleStorageEvent);
    }

    return () => {
      isMounted = false;
      if (maintenanceChannelRef.current) {
        try {
          maintenanceChannelRef.current.close();
        } catch {
          // Ignorar
        }
        maintenanceChannelRef.current = null;
      }
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.removeEventListener('storage', handleStorageEvent);
      }
    };
  }, [applyMaintenanceState, syncPersistedSystemMode]);

  // 0e. Polling en tiempo real cada 3 segundos (incluyendo pantalla de login para reflejar cambios de entorno/mantenimiento)
  useEffect(() => {
    void refreshMaintenanceState();

    const intervalId = setInterval(() => {
      void refreshMaintenanceState();
    }, 3000);
    (intervalId as unknown as { unref?: () => void })?.unref?.();

    const handleWindowFocus = () => {
      void refreshMaintenanceState();
    };

    const handleVisibilityChange = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        void refreshMaintenanceState();
      }
    };

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.addEventListener('focus', handleWindowFocus);
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', handleVisibilityChange);
      }
    }

    return () => {
      clearInterval(intervalId);
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.removeEventListener('focus', handleWindowFocus);
        if (typeof document !== 'undefined') {
          document.removeEventListener('visibilitychange', handleVisibilityChange);
        }
      }
    };
  }, [user, refreshMaintenanceState]);

  // 0. Cargar sesión persistida en AsyncStorage al iniciar (Persistencia de Sesión Offline-First)
  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const saved = await loadAuthSession();
        if (isMounted && saved && saved.user) {
          setUser(saved.user);
          if (saved.token) {
            setToken(saved.token);
            setAuthToken(saved.token);
          }
        }
      } catch (err) {
        console.warn('Error al restaurar sesión previa:', err);
      } finally {
        if (isMounted) {
          setIsLoadingSession(false);
        }
      }
    })();

    return () => {
      isMounted = false;
    };
  }, []);

  // 2. Cargar snapshot, outbox y rechazados desde caché local particionada al establecer usuario
  useEffect(() => {
    if (!user) {
      setCachedSnapshot(null);
      setOutbox([]);
      setRejectedActions([]);
      return;
    }

    let isMounted = true;
    (async () => {
      const [localSnap, localOutbox, localRejected] = await Promise.all([
        loadCachedSnapshot(user.dni),
        loadOutbox(user.dni),
        loadRejected(user.dni),
      ]);
      if (isMounted) {
        if (localSnap) {
          setCachedSnapshot(localSnap);
          if (
            localSnap.config?.systemMode === 'PRODUCCION' ||
            localSnap.config?.systemMode === 'PRUEBAS'
          ) {
            syncPersistedSystemMode(localSnap.config.systemMode, { broadcast: false });
          }
        }
        if (localOutbox) setOutbox(localOutbox);
        if (localRejected) setRejectedActions(localRejected);
        if (
          user.role === 'productor' &&
          localOutbox.length > 0 &&
          !isOnlineRef.current
        ) {
          void notifyOutboxSaved(user.dni, localOutbox.length);
        }
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [user, syncPersistedSystemMode]);

  // 3. Reductor Optimista Funcional Puro: Cero bloqueo de red (0 ms de latencia visual)
  const snapshot = useMemo(() => {
    if (!cachedSnapshot || !user) return cachedSnapshot;
    return applyOutbox(cachedSnapshot, outbox, user);
  }, [cachedSnapshot, outbox, user]);

  // Inicializar notificaciones nativas solo cuando existe una identidad
  // autenticada y sincronizar recordatorios locales de labores programadas.
  // En web o entornos sin modulo nativo el servicio degrada sin efectos.
  useEffect(() => {
    if (!user?.dni || user.role !== 'productor') return;
    void (async () => {
      await initializeNativeNotifications(user.dni, { restoreScheduleReminders: false });
      await syncAgronomicScheduleReminders(
        user.dni,
        snapshot?.schedules || [],
        snapshot?.lots || []
      );
    })();
  }, [user?.dni, user?.role, snapshot?.schedules, snapshot?.lots]);

  const systemMode: SystemMode = useMemo(() => {
    if (
      snapshot?.config?.systemMode === 'PRODUCCION' ||
      snapshot?.config?.systemMode === 'PRUEBAS'
    ) {
      return snapshot.config.systemMode;
    }
    return persistedSystemMode;
  }, [snapshot?.config?.systemMode, persistedSystemMode]);

  const isMaintenanceMode: boolean = useMemo(() => {
    if (maintenanceOverride && typeof maintenanceOverride.isMaintenanceMode === 'boolean') {
      return maintenanceOverride.isMaintenanceMode;
    }
    return Boolean(snapshot?.config?.isMaintenanceMode);
  }, [maintenanceOverride, snapshot?.config?.isMaintenanceMode]);

  const maintenanceMessage: string = useMemo(() => {
    const candidate =
      maintenanceOverride?.maintenanceMessage ??
      snapshot?.config?.maintenanceMessage ??
      '';
    return candidate.trim() || DEFAULT_MAINTENANCE_MESSAGE;
  }, [maintenanceOverride?.maintenanceMessage, snapshot?.config?.maintenanceMessage]);

  // 4. Sincronización con el Servidor
  const triggerSync = useCallback(
    async (
      currentUser: User,
      options?: { force?: boolean }
    ): Promise<SyncResult> => {
      if (isSyncingRef.current) {
        return { ok: false, error: 'Sincronización en curso' };
      }
      if (!options?.force && !isOnlineRef.current) {
        return { ok: false, error: 'Dispositivo sin conexión' };
      }
      isSyncingRef.current = true;
      setIsSyncing(true);
      try {
        const [initialOutbox, initialRejected] = await Promise.all([
          loadOutbox(currentUser.dni),
          loadRejected(currentUser.dni),
        ]);
        const initialOutboxIds = new Set(initialOutbox.map((action) => action.id));
        const initialRejectedIds = new Set(initialRejected.map((entry) => entry.action.id));
        const result = await runEngineSync(currentUser, undefined, {
          force: options?.force ?? false,
        });
        if (result.ok && result.snapshot) {
          isOnlineRef.current = true;
          setIsOnline(true);
          setCachedSnapshot(result.snapshot);
          if (
            result.snapshot.config?.systemMode === 'PRODUCCION' ||
            result.snapshot.config?.systemMode === 'PRUEBAS'
          ) {
            syncPersistedSystemMode(result.snapshot.config.systemMode, { broadcast: true });
          }
          if (typeof result.snapshot.config?.isMaintenanceMode === 'boolean') {
            void applyMaintenanceState(
              Boolean(result.snapshot.config.isMaintenanceMode),
              result.snapshot.config.maintenanceMessage || '',
              { broadcast: true }
            );
          }
          setOutbox(result.remainingOutbox || []);
          if (result.rejected) {
            setRejectedActions(result.rejected);
          }
          setLastSyncTime(new Date().toISOString());

          const newlyRejected = (result.rejected || []).filter(
            (entry) => !initialRejectedIds.has(entry.action.id)
          );
          const confirmedCount = (result.results || []).filter(
            (actionResult) => actionResult.ok && initialOutboxIds.has(actionResult.id)
          ).length;

          if ((result.remainingOutbox || []).length === 0) {
            void cancelOutboxReminder();
          }
          if (currentUser.role === 'productor' && confirmedCount > 0) {
            void notifySyncCompleted(currentUser.dni, confirmedCount);
          }
          if (currentUser.role === 'productor' && newlyRejected.length > 0) {
            void notifyRejectedActions(currentUser.dni, newlyRejected.length);
          }

          // Si nuevas acciones entraron a la outbox mientras este lote viajaba,
          // ejecutar un ciclo de drenaje posterior. No se reagendan acciones
          // RETRYABLE antiguas para evitar bucles calientes contra el servidor.
          const hasLateActions = (result.remainingOutbox || []).some(
            (action) => !initialOutboxIds.has(action.id)
          );
          if (hasLateActions && isOnlineRef.current) {
            setTimeout(() => {
              void triggerSync(currentUser, { force: options?.force ?? false });
            }, 0);
          }
          // VAL-MOTION-001: Retroalimentación acústica opcional en sincronización exitosa
          playSoundFeedback('sync_success').catch(() => {});
          return { ok: true, status: 200 };
        } else if (result.status === 503) {
          // Modo de mantenimiento detectado en respuesta 503 del servidor: activar vista en tiempo real
          void applyMaintenanceState(
            true,
            result.error || DEFAULT_MAINTENANCE_MESSAGE,
            { broadcast: true }
          );
          return {
            ok: false,
            error: result.error || DEFAULT_MAINTENANCE_MESSAGE,
            status: 503,
          };
        } else if (result.status === 401) {
          // Sesion iniciada offline o token invalido/expirado: el outbox se
          // conserva intacto hasta que el usuario vuelva a iniciar sesion
          toast.warning(
            'Sesión no autenticada',
            'Su sesión expiró o se inició sin conexión. Inicie sesión nuevamente para sincronizar sus labores.'
          );
          return { ok: false, error: result.error || 'Sesión no autenticada', status: 401 };
        } else {
          if (result.status === 0) {
            isOnlineRef.current = false;
            setIsOnline(false);
          }
          return {
            ok: false,
            error: result.error || 'No se pudo conectar con el servidor',
            status: result.status,
          };
        }
      } catch (err) {
        const msg = errorMessage(err);
        console.warn('Error en ciclo de sincronización:', err);
        return { ok: false, error: msg };
      } finally {
        isSyncingRef.current = false;
        setIsSyncing(false);
      }
    },
    [applyMaintenanceState, syncPersistedSystemMode, toast]
  );

  // 1. Escuchar cambios de conectividad de red con referencia mutable para evitar stale closure
  useEffect(() => {
    const unsubscribe = addNetworkListener((online) => {
      isOnlineRef.current = online;
      setIsOnline(online);
      const currentUser = userRef.current;
      if (online && currentUser) {
        // Disparar sincronización automática al recuperar conexión
        void triggerSync(currentUser, { force: true });
      }
    });
    return unsubscribe;
  }, [triggerSync]);

  // 1b. Reflejar reconciliaciones locales del motor que ocurren después de una
  // subida binaria exitosa, sin obligar al usuario a sincronizar manualmente.
  useEffect(() => {
    return addSnapshotListener((dni, nextSnapshot) => {
      const currentUser = userRef.current;
      if (!currentUser || currentUser.dni !== dni) return;
      setCachedSnapshot(nextSnapshot);
    });
  }, []);

  // 5. Despacho Inmediato de Acciones (Patrón Offline-First Radical)
  const dispatch = useCallback(
    async (action: ClientAction) => {
      if (!user) return;

      // 5.1 Actualización optimista instantánea en memoria (0 ms)
      setOutbox((prev) => [...prev, action]);

      // 5.2 Persistir en AsyncStorage particionado. Los binarios locales de
      // certificaciones no se duplican en el outbox estructural: permanecen solo
      // en la cola multipart y el reductor mantiene los metadatos del adjunto.
      await enqueueAction(user.dni, prepareActionForTransport(action));

      if (!isOnlineRef.current && user.role === 'productor') {
        const queuedActions = await loadOutbox(user.dni);
        void notifyOutboxSaved(user.dni, queuedActions.length);
      }

      // VAL-MOTION-001: Retroalimentación acústica opcional en guardado offline exitoso
      playSoundFeedback('outbox_save').catch(() => {});

      // Encolar evidencias locales en la cola particionada de subidas
      if (
        action.type === 'ACTIVITY_CREATE' &&
        action.localEvidence &&
        action.localEvidence.length > 0
      ) {
        const lotId =
          action.type === 'ACTIVITY_CREATE' ? action.payload.lotId : '';
        const uploadsToEnqueue = action.localEvidence
          .filter((ev) => ev.localUri || ev.base64OrUri)
          .map((ev) => ({
            evidenceId: ev.id,
            localUri: ev.localUri || ev.base64OrUri || '',
            lotId,
            mimeType:
              ev.mimeType ||
              (ev.localUri?.endsWith('.png') ||
              ev.base64OrUri?.startsWith('data:image/png')
                ? ('image/png' as const)
                : ('image/jpeg' as const)),
            sizeBytes: ev.sizeBytes,
            attemptCount: 0,
          }));
        if (uploadsToEnqueue.length > 0) {
          await enqueueUploads(user.dni, uploadsToEnqueue);
        }
      }

      // Encolar archivos documentales/fotograficos asociados a evidencias de certificacion.
      // El canal estructural sigue siendo /api/sync; el binario se transmite despues por
      // una cola idempotente independiente para no bloquear el registro offline.
      if (action.type === 'CERT_REQUIREMENT_UPDATE' || action.type === 'CERT_REQUIREMENT_CREATE') {
        const attachments =
          action.type === 'CERT_REQUIREMENT_UPDATE'
            ? action.payload.changes.evidenceAttachments
            : action.payload.evidenceAttachments;
        const requirementId =
          action.type === 'CERT_REQUIREMENT_UPDATE' ? action.payload.id : action.id;
        if (Array.isArray(attachments)) {
          const certUploads = attachments
            .filter((attachment) => Boolean(attachment.localUri))
            .map((attachment) => ({
              requirementId,
              attachmentId: attachment.id,
              fileName: attachment.fileName,
              localUri: attachment.localUri || '',
              mimeType: attachment.mimeType || 'application/octet-stream',
              sizeBytes: attachment.sizeBytes,
              attemptCount: 0,
            }));
          if (certUploads.length > 0) {
            await enqueueCertificationUploads(user.dni, certUploads);
          }

          // Cuando una actualización reemplaza la lista completa de adjuntos,
          // cualquier binario eliminado debe salir también de la cola pendiente
          // para evitar reintentos eternos contra un adjunto ya descartado.
          const activeAttachmentIds = new Set(attachments.map((attachment) => attachment.id));
          const pendingQueue = await loadCertificationUploadQueue(user.dni);
          for (const pending of pendingQueue) {
            if (pending.requirementId === requirementId && !activeAttachmentIds.has(pending.attachmentId)) {
              await dequeueCertificationUpload(user.dni, pending.attachmentId);
            }
          }
        }
      }

      if (action.type === 'CERT_REQUIREMENT_DELETE') {
        const pendingQueue = await loadCertificationUploadQueue(user.dni);
        for (const pending of pendingQueue) {
          if (pending.requirementId === action.payload.id) {
            await dequeueCertificationUpload(user.dni, pending.attachmentId);
          }
        }
      }

      // 5.3 Si hay red, sincronizar en segundo plano sin bloquear la UI
      if (isOnlineRef.current) {
        void triggerSync(user);
      }
    },
    [user, triggerSync]
  );

  const discardRejectedAction = useCallback(
    async (actionId: string) => {
      if (!user) return;
      const updated = await discardRejected(user.dni, actionId);
      setRejectedActions(updated);
    },
    [user]
  );

  const retryRejectedAction = useCallback(
    async (rejected: RejectedAction, modifiedPayload?: unknown) => {
      if (!user) return;
      await discardRejected(user.dni, rejected.action.id);
      const updatedRejected = await loadRejected(user.dni);
      setRejectedActions(updatedRejected);

      // El payload corregido pertenece al mismo tipo de accion rechazada
      // (asi se construyo en el servidor); el cast preserva esa correlacion
      // que TypeScript no puede verificar tras el spread.
      const newAction = {
        ...rejected.action,
        id: crypto.randomUUID(),
        payload: modifiedPayload ?? rejected.action.payload,
      } as ClientAction;

      if (newAction.type === 'CERT_REQUIREMENT_CREATE') {
        await reassignCertificationUploadRequirement(
          user.dni,
          rejected.action.id,
          newAction.id
        );
      }

      await dispatch(newAction);
    },
    [user, dispatch]
  );

  // 6. Autenticación con soporte Offline
  const login = useCallback(
    async (dni: string, password?: string): Promise<{ ok: boolean; error?: string; user?: User }> => {
      try {
        if (!password || !password.trim()) {
          return { ok: false, error: 'Contraseña requerida' };
        }

        // 1. Intentar autenticación remota con validación estricta
        const res = await apiRequest<{
          ok: boolean;
          token: string;
          user: User;
          snapshot: Snapshot;
        }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ dni, password: password.trim() }),
        });

        if (res.ok && res.data) {
          const { token: newToken, user: newUser, snapshot: initialSnap } = res.data;
          setAuthToken(newToken);
          setToken(newToken);
          setUser(newUser);
          setCachedSnapshot(initialSnap);
          if (
            initialSnap?.config?.systemMode === 'PRODUCCION' ||
            initialSnap?.config?.systemMode === 'PRUEBAS'
          ) {
            syncPersistedSystemMode(initialSnap.config.systemMode, { broadcast: true });
          }
          if (typeof initialSnap?.config?.isMaintenanceMode === 'boolean') {
            void applyMaintenanceState(
              Boolean(initialSnap.config.isMaintenanceMode),
              initialSnap.config.maintenanceMessage || '',
              { broadcast: true }
            );
          }
          await saveCachedSnapshot(newUser.dni, initialSnap);
          await saveAuthSession(newUser, newToken);
          const [currentOutbox, currentRejected] = await Promise.all([
            loadOutbox(newUser.dni),
            loadRejected(newUser.dni),
          ]);
          setOutbox(currentOutbox);
          setRejectedActions(currentRejected);
          return { ok: true, user: newUser };
        }

        // Si el servidor rechazó explícitamente las credenciales (400, 401, 429), NO realizar fallback offline
        if (res.status === 400 || res.status === 401 || res.status === 429) {
          return {
            ok: false,
            error: res.error || 'Credenciales incorrectas',
          };
        }

        // 2. Solo ante fallo de red genuino (status 0 o sin internet), permitir sesión offline previa
        if (res.status === 0 || !isOnline) {
          let cachedSnap = await loadCachedSnapshot(dni);
          if (!cachedSnap && persistedSystemModeRef.current !== 'PRODUCCION') {
            const seed = getInitialSeedSnapshot(dni);
            if (seed) {
              cachedSnap = seed;
              await saveCachedSnapshot(dni, seed);
            }
          }

          if (cachedSnap && cachedSnap.me) {
            setUser(cachedSnap.me);
            setCachedSnapshot(cachedSnap);
            if (
              cachedSnap.config?.systemMode === 'PRODUCCION' ||
              cachedSnap.config?.systemMode === 'PRUEBAS'
            ) {
              syncPersistedSystemMode(cachedSnap.config.systemMode, { broadcast: false });
            }
            await saveAuthSession(cachedSnap.me, null);
            const [currentOutbox, currentRejected] = await Promise.all([
              loadOutbox(dni),
              loadRejected(dni),
            ]);
            setOutbox(currentOutbox);
            setRejectedActions(currentRejected);
            return { ok: true, user: cachedSnap.me };
          }
        }

        return {
          ok: false,
          error: res.error || 'Credenciales inválidas o sin datos locales para este DNI',
        };
      } catch (err: unknown) {
        return { ok: false, error: errorMessage(err) };
      }
    },
    [applyMaintenanceState, isOnline, syncPersistedSystemMode]
  );

  // 7. Cierre de Sesión
  const logout = useCallback(async () => {
    void cancelOutboxReminder();
    void cancelAgronomicScheduleReminders(user?.dni);
    try {
      await clearAuthSession();
    } catch (e) {
      console.warn('Error al limpiar sesión:', e);
    }
    setAuthToken(null);
    setToken(null);
    setUser(null);
    setCachedSnapshot(null);
    setOutbox([]);
    setRejectedActions([]);
  }, []);

  const manualSync = useCallback(async (): Promise<SyncResult> => {
    const currentUser = userRef.current;
    if (!currentUser) {
      toast.warning('Sin Sesión', 'Debe iniciar sesión para sincronizar sus datos.');
      return { ok: false, error: 'Usuario no autenticado' };
    }
    // Intento manual con prueba de conexión real (force: true)
    return triggerSync(currentUser, { force: true });
  }, [triggerSync, toast]);

  // 8. Conmutación en Tiempo Real de Modo del Sistema (PRODUCCION / PRUEBAS) con Purga Total de Caché Local
  const applySystemModeSnapshot = useCallback(
    async (mode: SystemMode, serverSnapshot?: Snapshot): Promise<void> => {
      syncPersistedSystemMode(mode, { broadcast: true });

      const currentUser = userRef.current;
      if (!currentUser) return;

      const nowIso = new Date().toISOString();
      const todayKey = nowIso.split('T')[0];
      const baseConfig = {
        minAltitudeAndarapa: 2000,
        maxAltitudeAndarapa: 3800,
        minDryMatterHass: 21.5,
        publicTraceUrlBase: 'https://agronex.pe/trace/',
        spssExportVersion: '27.0',
        isMaintenanceMode: cachedSnapshot?.config?.isMaintenanceMode ?? false,
        maintenanceMessage: cachedSnapshot?.config?.maintenanceMessage ?? '',
      };

      let nextSnapshot: Snapshot;
      if (serverSnapshot) {
        nextSnapshot = {
          ...serverSnapshot,
          config: {
            ...serverSnapshot.config,
            systemMode: mode,
            isMaintenanceMode: serverSnapshot.config?.isMaintenanceMode ?? false,
            maintenanceMessage: serverSnapshot.config?.maintenanceMessage ?? '',
          },
        };
      } else if (mode === 'PRODUCCION') {
        nextSnapshot = {
          serverTimeISO: nowIso,
          todayKey,
          me: currentUser,
          producers: [],
          parcels: [],
          lots: [],
          activities: [],
          evidences: [],
          assessments: [],
          users: [currentUser],
          config: {
            ...baseConfig,
            systemMode: 'PRODUCCION',
          },
        };
      } else {
        const seed = getInitialSeedSnapshot(currentUser.dni);
        nextSnapshot = seed
          ? {
              ...seed,
              config: {
                ...seed.config,
                systemMode: 'PRUEBAS',
                isMaintenanceMode: cachedSnapshot?.config?.isMaintenanceMode ?? false,
                maintenanceMessage: cachedSnapshot?.config?.maintenanceMessage ?? '',
              },
            }
          : {
              serverTimeISO: nowIso,
              todayKey,
              me: currentUser,
              producers: [],
              parcels: [],
              lots: [],
              activities: [],
              evidences: [],
              assessments: [],
              users: [currentUser],
              config: {
                ...baseConfig,
                systemMode: 'PRUEBAS',
              },
            };
      }

      // 8.1 Purga inmediata en memoria (0 ms de latencia visual en todas las pantallas)
      setOutbox([]);
      setRejectedActions([]);
      setCachedSnapshot(nextSnapshot);
      setLastSyncTime(new Date().toISOString());

      // 8.2 Persistir el nuevo estado limpio en AsyncStorage
      await Promise.all([
        saveOutbox(currentUser.dni, []),
        clearRejected(currentUser.dni),
        saveCachedSnapshot(currentUser.dni, nextSnapshot),
      ]);

      // 8.3 Si no vino snapshot directo del servidor y hay red, sincronizar en segundo plano
      if (!serverSnapshot && isOnlineRef.current) {
        void triggerSync(currentUser, { force: true });
      }
    },
    [
      cachedSnapshot?.config?.maintenanceMessage,
      cachedSnapshot?.config?.isMaintenanceMode,
      syncPersistedSystemMode,
      triggerSync,
    ]
  );

  return {
    user,
    token,
    isLoadingSession,
    snapshot,
    systemMode,
    isMaintenanceMode,
    maintenanceMessage,
    outbox,
    pendingSyncCount: outbox.length,
    rejectedActions,
    rejectedCount: rejectedActions.length,
    isOnline,
    isSyncing,
    lastSyncTime,
    dispatch,
    discardRejectedAction,
    retryRejectedAction,
    syncNow: manualSync,
    applySystemModeSnapshot,
    applyMaintenanceState,
    refreshMaintenanceState,
    login,
    logout,
  };
});
