// expo/src/hooks/useWeather.ts
// Hook de React para Telemetría Meteorológica en Tiempo Real y Resiliencia Offline
// Andean Botanical Precision • Open-Meteo API • AsyncStorage (@agronex_weather_cache)

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  fetchRealtimeWeather,
  getCachedWeather,
  type WeatherTelemetry,
} from '../services/weatherService';

export interface UseWeatherReturn {
  /** Telemetría meteorológica estructurada o null si aún no se inicializa */
  weather: WeatherTelemetry | null;
  /** Estado de carga inicial */
  isLoading: boolean;
  /** Estado de refresco manual */
  isRefreshing: boolean;
  /** Indica si los datos mostrados provienen de caché offline */
  isCached: boolean;
  /** Mensaje de error si la adquisición falló por completo */
  error: string | null;
  /** Función para recargar la telemetría bajo demanda */
  refetch: () => Promise<void>;
}

export function useWeather(options?: { autoFetch?: boolean }): UseWeatherReturn {
  const autoFetch = options?.autoFetch ?? true;
  const [weather, setWeather] = useState<WeatherTelemetry | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const isMountedRef = useRef<boolean>(true);

  const loadWeather = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) {
      setIsRefreshing(true);
    } else if (!weather) {
      setIsLoading(true);
    }
    setError(null);

    try {
      const data = await fetchRealtimeWeather();
      if (isMountedRef.current) {
        setWeather(data);
      }
    } catch (err: any) {
      if (isMountedRef.current) {
        setError(err?.message || 'Error al obtener datos del clima');
        // Asegurar que si hay datos en caché se mantengan
        const cached = await getCachedWeather();
        if (cached && isMountedRef.current) {
          setWeather(cached);
        }
      }
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, [weather]);

  useEffect(() => {
    isMountedRef.current = true;

    // Carga inicial optimista desde caché para eliminar layout shifts
    getCachedWeather().then((cached) => {
      if (cached && isMountedRef.current && !weather) {
        setWeather(cached);
        setIsLoading(false);
      }
    });

    if (autoFetch) {
      loadWeather(false);
    }

    return () => {
      isMountedRef.current = false;
    };
  }, [autoFetch]);

  const refetch = useCallback(async () => {
    await loadWeather(true);
  }, [loadWeather]);

  return {
    weather,
    isLoading: isLoading && !weather,
    isRefreshing,
    isCached: weather?.isCached ?? false,
    error,
    refetch,
  };
}
