// expo/src/services/weatherService.ts
// Servicio de Integración Meteorológica en Tiempo Real con Open-Meteo y Caché Offline
// Andean Botanical Precision • Coordenadas Andarapa (-13.5823, -73.3541)
// Cero Emojis • Cero Em-Dashes • Persistencia en AsyncStorage (@agronex_weather_cache)

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SemanticIconName } from '../theme/icons';

/**
 * Coordenadas oficiales de la microcuenca de Andarapa (Apurímac, Perú)
 * Latitud: -13.5823, Longitud: -73.3541
 */
export const ANDARAPA_COORDINATES = {
  latitude: -13.5823,
  longitude: -73.3541,
  altitudeMsnm: 2850,
};

/**
 * Clave canónica de almacenamiento en AsyncStorage (VAL-WEATHER-002)
 */
export const WEATHER_CACHE_KEY = '@agronex_weather_cache';

/**
 * URL del servicio meteorológico abierto Open-Meteo (sin claves privadas)
 */
export const OPEN_METEO_BASE_URL = 'https://api.open-meteo.com/v1/forecast';

/**
 * Telemetría meteorológica estructurada para tarjetas de campo y panel ejecutivo
 */
export interface WeatherTelemetry {
  /** Temperatura en grados Celsius (2m sobre el suelo) */
  temperature: number;
  /** Humedad relativa porcentual (%) */
  humidity: number;
  /** Velocidad del viento en km/h (10m sobre el suelo) */
  windSpeed: number;
  /** Código numérico WMO de condición meteorológica */
  weatherCode: number;
  /** Descripción agronómica textual en español (ej. "Cielo despejado") */
  conditionText: string;
  /** Nombre del icono vectorial semántico de Lucide correspondiente */
  iconName: SemanticIconName;
  /** Marca de tiempo ISO de la lectura */
  timestamp: string;
  /** Indica si la telemetría proviene de la caché offline local */
  isCached: boolean;
  /** Marca de tiempo ISO en la que se persistió en AsyncStorage */
  cachedAt?: string;
}

export interface WeatherStorage {
  getItem: (key: string) => Promise<string | null> | string | null;
  setItem: (key: string, value: string) => Promise<void> | void;
  removeItem: (key: string) => Promise<void> | void;
}

// Almacenamiento en memoria defensivo en caso de entorno headless o sin bridge nativo
const memoryFallback = new Map<string, string>();
let customStorage: WeatherStorage | null = null;

export function setCustomWeatherStorage(storage: WeatherStorage | null): void {
  customStorage = storage;
}

/**
 * Mapeo oficial de códigos meteorológicos WMO (World Meteorological Organization)
 * a descripciones en lenguaje botánico andino e iconografía vectorial de Lucide.
 * REGLAS: Cero emojis. Cero em-dashes.
 */
export function mapWmoCodeToCondition(code: number): {
  conditionText: string;
  iconName: SemanticIconName;
} {
  switch (code) {
    case 0:
      return { conditionText: 'Cielo despejado', iconName: 'sun' };
    case 1:
      return { conditionText: 'Mayormente despejado', iconName: 'sun' };
    case 2:
      return { conditionText: 'Parcialmente nublado', iconName: 'cloud_sun' };
    case 3:
      return { conditionText: 'Nublado', iconName: 'cloud' };
    case 45:
      return { conditionText: 'Niebla andina', iconName: 'cloud_fog' };
    case 48:
      return { conditionText: 'Niebla con escarcha', iconName: 'cloud_fog' };
    case 51:
      return { conditionText: 'Llovizna ligera', iconName: 'cloud_drizzle' };
    case 53:
      return { conditionText: 'Llovizna moderada', iconName: 'cloud_drizzle' };
    case 55:
      return { conditionText: 'Llovizna densa', iconName: 'cloud_drizzle' };
    case 56:
    case 57:
      return { conditionText: 'Llovizna helada', iconName: 'cloud_drizzle' };
    case 61:
      return { conditionText: 'Lluvia ligera', iconName: 'cloud_rain' };
    case 63:
      return { conditionText: 'Lluvia moderada', iconName: 'cloud_rain' };
    case 65:
      return { conditionText: 'Lluvia fuerte', iconName: 'cloud_rain' };
    case 66:
    case 67:
      return { conditionText: 'Lluvia helada', iconName: 'cloud_rain' };
    case 71:
    case 73:
    case 75:
      return { conditionText: 'Nevada andina', iconName: 'cloud_snow' };
    case 77:
      return { conditionText: 'Granizo fino', iconName: 'cloud_snow' };
    case 80:
    case 81:
      return { conditionText: 'Chubascos dispersos', iconName: 'cloud_rain' };
    case 82:
      return { conditionText: 'Chubascos violentos', iconName: 'cloud_rain' };
    case 85:
    case 86:
      return { conditionText: 'Chubascos de nieve', iconName: 'cloud_snow' };
    case 95:
      return { conditionText: 'Tormenta eléctrica', iconName: 'cloud_lightning' };
    case 96:
    case 99:
      return { conditionText: 'Tormenta con granizo', iconName: 'cloud_lightning' };
    default:
      return { conditionText: 'Clima variable', iconName: 'sun' };
  }
}

/**
 * Telemetría agronómica predeterminada de contingencia para Andarapa
 * (usada exclusivamente cuando no hay red ni datos previos en caché)
 */
export const DEFAULT_ANDARAPA_TELEMETRY: WeatherTelemetry = {
  temperature: 19.0,
  humidity: 65,
  windSpeed: 8.5,
  weatherCode: 0,
  conditionText: 'Cielo despejado',
  iconName: 'sun',
  timestamp: new Date().toISOString(),
  isCached: true,
  cachedAt: new Date().toISOString(),
};

/**
 * Recupera la última lectura meteorológica almacenada en AsyncStorage
 */
export async function getCachedWeather(): Promise<WeatherTelemetry | null> {
  try {
    let raw: string | null = null;
    if (customStorage) {
      raw = await customStorage.getItem(WEATHER_CACHE_KEY);
    } else {
      try {
        raw = await AsyncStorage.getItem(WEATHER_CACHE_KEY);
      } catch {
        raw = memoryFallback.get(WEATHER_CACHE_KEY) ?? null;
      }
    }

    if (!raw) {
      raw = memoryFallback.get(WEATHER_CACHE_KEY) ?? null;
    }
    if (!raw) return null;

    const parsed = JSON.parse(raw) as WeatherTelemetry;
    if (typeof parsed.temperature === 'number' && typeof parsed.humidity === 'number') {
      return {
        ...parsed,
        isCached: true,
      };
    }
    return null;
  } catch (error) {
    const memRaw = memoryFallback.get(WEATHER_CACHE_KEY);
    if (memRaw) {
      try {
        const parsed = JSON.parse(memRaw);
        return { ...parsed, isCached: true };
      } catch {
        return null;
      }
    }
    return null;
  }
}

/**
 * Persiste la lectura meteorológica en AsyncStorage bajo @agronex_weather_cache
 */
export async function saveCachedWeather(data: WeatherTelemetry): Promise<void> {
  const payload: WeatherTelemetry = {
    ...data,
    isCached: false,
    cachedAt: new Date().toISOString(),
  };
  const serialized = JSON.stringify(payload);
  memoryFallback.set(WEATHER_CACHE_KEY, serialized);

  try {
    if (customStorage) {
      await customStorage.setItem(WEATHER_CACHE_KEY, serialized);
    } else {
      await AsyncStorage.setItem(WEATHER_CACHE_KEY, serialized);
    }
  } catch (error) {
    // Memoria local ya actualizada como contingencia
  }
}

/**
 * Elimina la caché meteorológica (para pruebas y depuración)
 */
export async function clearWeatherCache(): Promise<void> {
  memoryFallback.delete(WEATHER_CACHE_KEY);
  try {
    if (customStorage) {
      await customStorage.removeItem(WEATHER_CACHE_KEY);
    } else {
      await AsyncStorage.removeItem(WEATHER_CACHE_KEY);
    }
  } catch (error) {
    // Memoria local ya limpiada
  }
}

export interface FetchWeatherOptions {
  timeoutMs?: number;
  latitude?: number;
  longitude?: number;
}

/**
 * Consulta la API en tiempo real de Open-Meteo para las coordenadas de Andarapa.
 * Si la red falla o está desconectada, recupera limpiamente la última lectura en caché.
 */
export async function fetchRealtimeWeather(
  options: FetchWeatherOptions = {}
): Promise<WeatherTelemetry> {
  const {
    timeoutMs = 6000,
    latitude = ANDARAPA_COORDINATES.latitude,
    longitude = ANDARAPA_COORDINATES.longitude,
  } = options;

  const url = `${OPEN_METEO_BASE_URL}?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=America%2FLima`;

  try {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

    const response = await fetch(url, {
      signal: controller ? controller.signal : undefined,
      headers: {
        Accept: 'application/json',
      },
    });

    if (timeoutId) clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`Open-Meteo HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    const current = data?.current;

    if (!current || typeof current.temperature_2m !== 'number') {
      throw new Error('Respuesta de Open-Meteo sin estructura current esperada');
    }

    const weatherCode = Number(current.weather_code ?? 0);
    const { conditionText, iconName } = mapWmoCodeToCondition(weatherCode);

    const telemetry: WeatherTelemetry = {
      temperature: Math.round(current.temperature_2m * 10) / 10,
      humidity: Math.round(current.relative_humidity_2m ?? 0),
      windSpeed: Math.round((current.wind_speed_10m ?? 0) * 10) / 10,
      weatherCode,
      conditionText,
      iconName,
      timestamp: current.time ? new Date(current.time).toISOString() : new Date().toISOString(),
      isCached: false,
      cachedAt: new Date().toISOString(),
    };

    // Persistir en AsyncStorage para disponibilidad offline (VAL-WEATHER-002)
    await saveCachedWeather(telemetry);

    return telemetry;
  } catch (err) {
    // Modo de contingencia offline: recuperar de caché local persistida
    const cached = await getCachedWeather();
    if (cached) {
      return {
        ...cached,
        isCached: true,
      };
    }

    // Si no existía caché previa, devolver telemetría de contingencia por defecto
    return {
      ...DEFAULT_ANDARAPA_TELEMETRY,
      timestamp: new Date().toISOString(),
      isCached: true,
      cachedAt: new Date().toISOString(),
    };
  }
}
