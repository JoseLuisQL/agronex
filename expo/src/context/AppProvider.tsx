// expo/src/context/AppProvider.tsx
// Contexto Global Modular con @nkzw/create-context-hook y Reductor Optimista Offline-First

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import createContextHook from '@nkzw/create-context-hook';
import { apiRequest, setAuthToken } from '../api/client';
import {
  loadCachedSnapshot,
  saveCachedSnapshot,
  loadOutbox,
  saveOutbox,
  loadRejected,
  discardRejected,
  enqueueAction,
  enqueueUploads,
  purgeConfirmedActions,
  applyOutbox,
  saveAuthSession,
  loadAuthSession,
  clearAuthSession,
} from '../sync/outbox';
import {
  isDeviceOnline,
  addNetworkListener,
  initNetworkMonitoring,
  syncNow as runEngineSync,
} from '../sync/engine';
import { useToast } from './ToastContext';
import { getInitialSeedSnapshot } from '../sync/initialSeed';
import { playSoundFeedback } from '../utils/soundFeedback';
import type {
  User,
  Snapshot,
  ClientAction,
  RejectedAction,
  SyncResponse,
} from '../../../packages/contracts/src';
import { errorMessage } from '../../../packages/contracts/src';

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
  const toast = useToast();

  // Referencias mutables para evitar stale closures en listeners de red y callbacks asincronos
  const isOnlineRef = useRef<boolean>(isOnline);
  const isSyncingRef = useRef<boolean>(false);
  const userRef = useRef<User | null>(user);

  useEffect(() => {
    isOnlineRef.current = isOnline;
  }, [isOnline]);

  useEffect(() => {
    isSyncingRef.current = isSyncing;
  }, [isSyncing]);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  // 0a. Activar deteccion real de conectividad (NetInfo en nativo,
  // eventos online/offline en web) para poder resincronizar al reconectar
  useEffect(() => initNetworkMonitoring(), []);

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
        if (localSnap) setCachedSnapshot(localSnap);
        if (localOutbox) setOutbox(localOutbox);
        if (localRejected) setRejectedActions(localRejected);
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [user]);

  // 3. Reductor Optimista Funcional Puro: Cero bloqueo de red (0 ms de latencia visual)
  const snapshot = useMemo(() => {
    if (!cachedSnapshot || !user) return cachedSnapshot;
    return applyOutbox(cachedSnapshot, outbox, user);
  }, [cachedSnapshot, outbox, user]);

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
        const result = await runEngineSync(currentUser, undefined, {
          force: options?.force ?? false,
        });
        if (result.ok && result.snapshot) {
          isOnlineRef.current = true;
          setIsOnline(true);
          setCachedSnapshot(result.snapshot);
          setOutbox(result.remainingOutbox || []);
          if (result.rejected) {
            setRejectedActions(result.rejected);
          }
          setLastSyncTime(new Date().toLocaleTimeString('es-PE'));
          // VAL-MOTION-001: Retroalimentación acústica opcional en sincronización exitosa
          playSoundFeedback('sync_success').catch(() => {});
          return { ok: true, status: 200 };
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
    [toast]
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

  // 5. Despacho Inmediato de Acciones (Patrón Offline-First Radical)
  const dispatch = useCallback(
    async (action: ClientAction) => {
      if (!user) return;

      // 5.1 Actualización optimista instantánea en memoria (0 ms)
      setOutbox((prev) => [...prev, action]);

      // 5.2 Persistir en AsyncStorage particionado
      await enqueueAction(user.dni, action);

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
          if (!cachedSnap) {
            const seed = getInitialSeedSnapshot(dni);
            if (seed) {
              cachedSnap = seed;
              await saveCachedSnapshot(dni, seed);
            }
          }

          if (cachedSnap && cachedSnap.me) {
            setUser(cachedSnap.me);
            setCachedSnapshot(cachedSnap);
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
    [isOnline]
  );

  // 7. Cierre de Sesión
  const logout = useCallback(async () => {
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

  return {
    user,
    token,
    isLoadingSession,
    snapshot,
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
    login,
    logout,
  };
});
