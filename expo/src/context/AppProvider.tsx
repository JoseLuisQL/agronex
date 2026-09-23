// expo/src/context/AppProvider.tsx
// Contexto Global Modular con @nkzw/create-context-hook y Reductor Optimista Offline-First

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import createContextHook from '@nkzw/create-context-hook';
import { apiRequest, setAuthToken } from '../api/client';
import {
  loadCachedSnapshot,
  saveCachedSnapshot,
  loadOutbox,
  saveOutbox,
  enqueueAction,
  purgeConfirmedActions,
  applyOutbox,
  saveAuthSession,
  loadAuthSession,
  clearAuthSession,
} from '../sync/outbox';
import {
  isDeviceOnline,
  addNetworkListener,
  syncNow as runEngineSync,
} from '../sync/engine';
import { getInitialSeedSnapshot } from '../sync/initialSeed';
import type {
  User,
  Snapshot,
  ClientAction,
  SyncResponse,
} from '../../../packages/contracts/src';

export interface AppContextValue {
  user: User | null;
  token: string | null;
  isLoadingSession: boolean;
  snapshot: Snapshot | null;
  outbox: ClientAction[];
  pendingSyncCount: number;
  isOnline: boolean;
  isSyncing: boolean;
  lastSyncTime: string | null;
  dispatch: (action: ClientAction) => Promise<void>;
  syncNow: () => Promise<void>;
  login: (dni: string, password?: string) => Promise<{ ok: boolean; error?: string; user?: User }>;
  logout: () => Promise<void>;
}

export const [AppProvider, useApp] = createContextHook((): AppContextValue => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoadingSession, setIsLoadingSession] = useState<boolean>(true);
  const [cachedSnapshot, setCachedSnapshot] = useState<Snapshot | null>(null);
  const [outbox, setOutbox] = useState<ClientAction[]>([]);
  const [isOnline, setIsOnline] = useState<boolean>(isDeviceOnline());
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);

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

  // 1. Escuchar cambios de conectividad de red
  useEffect(() => {
    const unsubscribe = addNetworkListener((online) => {
      setIsOnline(online);
      if (online && user) {
        // Disparar sincronización automática al recuperar conexión
        triggerSync(user);
      }
    });
    return unsubscribe;
  }, [user]);

  // 2. Cargar snapshot y outbox desde caché local particionada al establecer usuario
  useEffect(() => {
    if (!user) {
      setCachedSnapshot(null);
      setOutbox([]);
      return;
    }

    let isMounted = true;
    (async () => {
      const [localSnap, localOutbox] = await Promise.all([
        loadCachedSnapshot(user.dni),
        loadOutbox(user.dni),
      ]);
      if (isMounted) {
        if (localSnap) setCachedSnapshot(localSnap);
        if (localOutbox) setOutbox(localOutbox);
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
    async (currentUser: User) => {
      if (isSyncing || !isOnline) return;
      setIsSyncing(true);
      try {
        const result = await runEngineSync(currentUser);
        if (result.ok && result.snapshot) {
          setCachedSnapshot(result.snapshot);
          setOutbox(result.remainingOutbox || []);
          setLastSyncTime(new Date().toLocaleTimeString('es-PE'));
        }
      } catch (err) {
        console.warn('Error en ciclo de sincronización:', err);
      } finally {
        setIsSyncing(false);
      }
    },
    [isSyncing, isOnline]
  );

  // 5. Despacho Inmediato de Acciones (Patrón Offline-First Radical)
  const dispatch = useCallback(
    async (action: ClientAction) => {
      if (!user) return;

      // 5.1 Actualización optimista instantánea en memoria (0 ms)
      setOutbox((prev) => [...prev, action]);

      // 5.2 Persistir en AsyncStorage particionado
      await enqueueAction(user.dni, action);

      // 5.3 Si hay red, sincronizar en segundo plano sin bloquear la UI
      if (isOnline) {
        triggerSync(user);
      }
    },
    [user, isOnline, triggerSync]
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
          const currentOutbox = await loadOutbox(newUser.dni);
          setOutbox(currentOutbox);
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
            const currentOutbox = await loadOutbox(dni);
            setOutbox(currentOutbox);
            return { ok: true, user: cachedSnap.me };
          }
        }

        return {
          ok: false,
          error: res.error || 'Credenciales inválidas o sin datos locales para este DNI',
        };
      } catch (err: any) {
        return { ok: false, error: err.message };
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
  }, []);

  const manualSync = useCallback(async () => {
    if (user) {
      await triggerSync(user);
    }
  }, [user, triggerSync]);

  return {
    user,
    token,
    isLoadingSession,
    snapshot,
    outbox,
    pendingSyncCount: outbox.length,
    isOnline,
    isSyncing,
    lastSyncTime,
    dispatch,
    syncNow: manualSync,
    login,
    logout,
  };
});
