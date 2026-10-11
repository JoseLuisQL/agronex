// expo/src/hooks/useWeather.ts
// Hook de React para Telemetría Meteorológica en Tiempo Real y Resiliencia Offline/Online
// Andean Botanical Precision - Open-Meteo API - AsyncStorage (@agronex_weather_cache)

import { useState, useEffect, useCallback, useRef } from 'react';
import { Platform } from 'react-native';
import {
  fetchRealtimeWeather,
  getCachedWeather,
  DEFAULT_ANDARAPA_TELEMETRY,
  type WeatherTelemetry,
} from '../services/weatherService';

export interface UseWeatherOptions {
  /** Si debe iniciar la consulta automáticamente al montar (por defecto: true) */
  autoFetch?: boolean;
  /** Coordenada de latitud del lote/parcela activa (fallback a Andarapa) */
  latitude?: number;
  /** Coordenada de longitud del lote/parcela activa (fallback a Andarapa) */
  longitude?: number;
  /** Intervalo de actualización automática en tiempo real en ms (por defecto: 90000 ms) */
  refreshIntervalMs?: number;
  /** Estado reactivo de conectividad del sistema para conmutación instantánea Online/Offline */
  isOnline?: boolean;
}

export interface UseWeatherReturn {
  /** Telemetría meteorológica estructurada o null si aún no se inicializa */
  weather: WeatherTelemetry | null;
  /** Estado de carga inicial */
  isLoading: boolean;
  /** Estado de refresco en curso (manual o automático) */
  isRefreshing: boolean;
  /** Indica si los datos mostrados provienen de caché offline */
  isCached: boolean;
  /** Marca de tiempo ISO de la última actualización exitosa */
  lastUpdatedAt: string | null;
  /** Mensaje de error si la adquisición falló por completo */
  error: string | null;
  /** Función para recargar la telemetría en tiempo real bajo demanda */
  refetch: () => Promise<void>;
}

export function useWeather(options?: UseWeatherOptions): UseWeatherReturn {
  const autoFetch = options?.autoFetch ?? true;
  const latitude = options?.latitude;
  const longitude = options?.longitude;
  const refreshIntervalMs = options?.refreshIntervalMs ?? 90000;
  const isOnline = options?.isOnline ?? true;

  const [weather, setWeather] = useState<WeatherTelemetry | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const isMountedRef = useRef<boolean>(true);
  const prevOnlineRef = useRef<boolean>(isOnline);

  const loadWeather = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) {
        setIsRefreshing(true);
      }
      setError(null);

      // En modo offline estricto, resolver instantáneamente desde caché local sin bloquear la UI
      if (!isOnline) {
        try {
          const cached = await getCachedWeather();
          if (isMountedRef.current) {
            if (cached) {
              setWeather({ ...cached, isCached: true });
            } else {
              setWeather((prev) =>
                prev
                  ? { ...prev, isCached: true }
                  : { ...DEFAULT_ANDARAPA_TELEMETRY, isCached: true }
              );
            }
            setIsLoading(false);
            setIsRefreshing(false);
          }
        } catch {
          if (isMountedRef.current) {
            setIsLoading(false);
            setIsRefreshing(false);
          }
        }
        return;
      }

      try {
        const data = await fetchRealtimeWeather({
          latitude,
          longitude,
        });
        if (isMountedRef.current) {
          setWeather(data);
        }
      } catch (err: any) {
        if (isMountedRef.current) {
          setError(err?.message || 'Error al obtener datos del clima');
          const cached = await getCachedWeather();
          if (cached && isMountedRef.current) {
            setWeather({ ...cached, isCached: true });
          }
        }
      } finally {
        if (isMountedRef.current) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [isOnline, latitude, longitude]
  );

  // Hidratación inicial inmediata desde caché + fetch en tiempo real
  useEffect(() => {
    isMountedRef.current = true;

    getCachedWeather().then((cached) => {
      if (cached && isMountedRef.current) {
        setWeather((prev) => prev ?? cached);
        setIsLoading(false);
      }
    });

    if (autoFetch) {
      loadWeather(false);
    }

    return () => {
      isMountedRef.current = false;
    };
  }, [autoFetch, loadWeather]);

  // Conmutación instantánea cuando la red pasa de Offline -> Online o viceversa
  useEffect(() => {
    if (prevOnlineRef.current !== isOnline) {
      prevOnlineRef.current = isOnline;
      if (isOnline && autoFetch) {
        loadWeather(true);
      } else if (!isOnline) {
        setWeather((prev) => (prev ? { ...prev, isCached: true } : prev));
      }
    }
  }, [isOnline, autoFetch, loadWeather]);

  // Suscripción a eventos nativos del navegador en Web (online / offline) y ciclo periódico en tiempo real
  useEffect(() => {
    if (!autoFetch) return;

    const handleBrowserOnline = () => {
      if (isMountedRef.current) {
        loadWeather(true);
      }
    };

    const handleBrowserOffline = () => {
      if (isMountedRef.current) {
        setWeather((prev) => (prev ? { ...prev, isCached: true } : prev));
      }
    };

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.addEventListener('online', handleBrowserOnline);
      window.addEventListener('offline', handleBrowserOffline);
    }

    let intervalId: ReturnType<typeof setInterval> | null = null;
    if (isOnline && refreshIntervalMs > 0) {
      intervalId = setInterval(() => {
        if (isMountedRef.current && isOnline) {
          loadWeather(false);
        }
      }, refreshIntervalMs);
    }

    return () => {
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.removeEventListener('online', handleBrowserOnline);
        window.removeEventListener('offline', handleBrowserOffline);
      }
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [autoFetch, isOnline, refreshIntervalMs, loadWeather]);

  const refetch = useCallback(async () => {
    await loadWeather(true);
  }, [loadWeather]);

  const isCached = !isOnline || (weather?.isCached ?? false);

  return {
    weather,
    isLoading: isLoading && !weather,
    isRefreshing,
    isCached,
    lastUpdatedAt: weather?.cachedAt || weather?.timestamp || null,
    error,
    refetch,
  };
}
