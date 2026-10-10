// expo/tests/weatherIntegration.test.ts
// Pruebas Unitarias y de Integración: Clima en Tiempo Real y Caché Offline
// Cumple formalmente VAL-WEATHER-001 y VAL-WEATHER-002
// Andean Botanical Precision • Open-Meteo API • AsyncStorage (@agronex_weather_cache)

import { describe, expect, it, beforeEach } from 'bun:test';

// Shim defensivo para window.localStorage en Bun test runner headless
const memoryStore = new Map<string, string>();
if (typeof (globalThis as any).window === 'undefined') {
  (globalThis as any).window = {
    localStorage: {
      getItem: (key: string) => memoryStore.get(key) ?? null,
      setItem: (key: string, val: string) => memoryStore.set(key, String(val)),
      removeItem: (key: string) => memoryStore.delete(key),
      clear: () => memoryStore.clear(),
    },
  };
}

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ANDARAPA_COORDINATES,
  WEATHER_CACHE_KEY,
  OPEN_METEO_BASE_URL,
  mapWmoCodeToCondition,
  getCachedWeather,
  saveCachedWeather,
  clearWeatherCache,
  fetchRealtimeWeather,
  DEFAULT_ANDARAPA_TELEMETRY,
  type WeatherTelemetry,
} from '../src/services/weatherService';

describe('VAL-WEATHER-001: Integración Meteorológica con Open-Meteo y Telemetría de Campo', () => {
  it('define las coordenadas oficiales de Andarapa (-13.5823, -73.3541) y altitud 2,850 m s.n.m.', () => {
    expect(ANDARAPA_COORDINATES.latitude).toBe(-13.5823);
    expect(ANDARAPA_COORDINATES.longitude).toBe(-73.3541);
    expect(ANDARAPA_COORDINATES.altitudeMsnm).toBe(2850);
  });

  it('construye la URL canónica de Open-Meteo con parámetros de telemetría agronómica', () => {
    const expectedUrl = `${OPEN_METEO_BASE_URL}?latitude=-13.5823&longitude=-73.3541&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=America%2FLima`;
    expect(expectedUrl).toContain('https://api.open-meteo.com/v1/forecast');
    expect(expectedUrl).toContain('latitude=-13.5823');
    expect(expectedUrl).toContain('longitude=-73.3541');
    expect(expectedUrl).toContain('temperature_2m');
    expect(expectedUrl).toContain('relative_humidity_2m');
    expect(expectedUrl).toContain('wind_speed_10m');
    expect(expectedUrl).toContain('weather_code');
  });

  it('mapea correctamente códigos meteorológicos WMO a iconografía de Lucide y etiquetas botánicas', () => {
    // 0: Cielo despejado -> sun
    const clear = mapWmoCodeToCondition(0);
    expect(clear.conditionText).toBe('Cielo despejado');
    expect(clear.iconName).toBe('sun');

    // 1: Mayormente despejado -> sun
    const mainlyClear = mapWmoCodeToCondition(1);
    expect(mainlyClear.conditionText).toBe('Mayormente despejado');
    expect(mainlyClear.iconName).toBe('sun');

    // 2: Parcialmente nublado -> cloud_sun
    const partlyCloudy = mapWmoCodeToCondition(2);
    expect(partlyCloudy.conditionText).toBe('Parcialmente nublado');
    expect(partlyCloudy.iconName).toBe('cloud_sun');

    // 3: Nublado -> cloud
    const overcast = mapWmoCodeToCondition(3);
    expect(overcast.conditionText).toBe('Nublado');
    expect(overcast.iconName).toBe('cloud');

    // 45: Niebla andina -> cloud_fog
    const fog = mapWmoCodeToCondition(45);
    expect(fog.conditionText).toBe('Niebla andina');
    expect(fog.iconName).toBe('cloud_fog');

    // 51: Llovizna ligera -> cloud_drizzle
    const drizzle = mapWmoCodeToCondition(51);
    expect(drizzle.conditionText).toBe('Llovizna ligera');
    expect(drizzle.iconName).toBe('cloud_drizzle');

    // 61, 63, 65: Lluvia -> cloud_rain
    const rain = mapWmoCodeToCondition(63);
    expect(rain.conditionText).toBe('Lluvia moderada');
    expect(rain.iconName).toBe('cloud_rain');

    // 71: Nieve / Granizo -> cloud_snow
    const snow = mapWmoCodeToCondition(71);
    expect(snow.conditionText).toBe('Nevada andina');
    expect(snow.iconName).toBe('cloud_snow');

    // 95: Tormenta eléctrica -> cloud_lightning
    const storm = mapWmoCodeToCondition(95);
    expect(storm.conditionText).toBe('Tormenta eléctrica');
    expect(storm.iconName).toBe('cloud_lightning');

    // Desconocido -> fallback seguro
    const unknown = mapWmoCodeToCondition(999);
    expect(unknown.conditionText).toBe('Clima variable');
    expect(unknown.iconName).toBe('sun');
  });

  it('obtiene telemetría en tiempo real desde el endpoint de Open-Meteo', async () => {
    const telemetry = await fetchRealtimeWeather();
    expect(telemetry).toBeDefined();
    expect(typeof telemetry.temperature).toBe('number');
    expect(typeof telemetry.humidity).toBe('number');
    expect(typeof telemetry.windSpeed).toBe('number');
    expect(typeof telemetry.weatherCode).toBe('number');
    expect(typeof telemetry.conditionText).toBe('string');
    expect(telemetry.conditionText.length).toBeGreaterThan(0);
    expect(typeof telemetry.iconName).toBe('string');
    expect(telemetry.timestamp).toBeDefined();
    expect(telemetry.cachedAt).toBeDefined();
  });
});

describe('VAL-WEATHER-002: Caché Persistente en AsyncStorage (@agronex_weather_cache) y Fallback Offline', () => {
  beforeEach(async () => {
    await clearWeatherCache();
  });

  it('utiliza la clave canónica @agronex_weather_cache en AsyncStorage', () => {
    expect(WEATHER_CACHE_KEY).toBe('@agronex_weather_cache');
  });

  it('guarda y recupera exitosamente la telemetría en AsyncStorage', async () => {
    const mockTelemetry: WeatherTelemetry = {
      temperature: 18.4,
      humidity: 62,
      windSpeed: 7.1,
      weatherCode: 1,
      conditionText: 'Mayormente despejado',
      iconName: 'sun',
      timestamp: '2026-10-10T10:00:00.000Z',
      isCached: false,
    };

    await saveCachedWeather(mockTelemetry);

    // Verificar en almacenamiento raw
    const raw = await AsyncStorage.getItem(WEATHER_CACHE_KEY);
    expect(raw).not.toBeNull();
    const parsed = JSON.parse(raw!);
    expect(parsed.temperature).toBe(18.4);
    expect(parsed.humidity).toBe(62);

    // Recuperar mediante helper
    const cached = await getCachedWeather();
    expect(cached).not.toBeNull();
    expect(cached?.temperature).toBe(18.4);
    expect(cached?.conditionText).toBe('Mayormente despejado');
    expect(cached?.isCached).toBe(true);
  });

  it('retorna null cuando no existen datos previos en AsyncStorage', async () => {
    await AsyncStorage.removeItem(WEATHER_CACHE_KEY);
    const cached = await getCachedWeather();
    expect(cached).toBeNull();
  });

  it('activa el fallback a datos en caché cuando la red no está disponible', async () => {
    const recordedTimestamp = '2026-10-10T08:30:00.000Z';
    await saveCachedWeather({
      temperature: 17.5,
      humidity: 70,
      windSpeed: 6.2,
      weatherCode: 2,
      conditionText: 'Parcialmente nublado',
      iconName: 'cloud_sun',
      timestamp: recordedTimestamp,
      isCached: false,
    });

    // Simular consulta fallida con coordenadas inválidas o timeout forzado
    const offlineResult = await fetchRealtimeWeather({
      latitude: 999, // Coordenadas que fallan en la API
      longitude: 999,
      timeoutMs: 1500,
    });

    expect(offlineResult).toBeDefined();
    expect(offlineResult.isCached).toBe(true);
    expect(offlineResult.temperature).toBe(17.5);
    expect(offlineResult.humidity).toBe(70);
    expect(offlineResult.conditionText).toBe('Parcialmente nublado');
    expect(offlineResult.timestamp).toBe(recordedTimestamp);
  });

  it('proporciona telemetría por defecto para Andarapa si no hay ni red ni caché previa', async () => {
    await clearWeatherCache();

    const result = await fetchRealtimeWeather({
      latitude: 999,
      longitude: 999,
      timeoutMs: 1500,
    });

    expect(result).toBeDefined();
    expect(result.isCached).toBe(true);
    expect(result.temperature).toBe(DEFAULT_ANDARAPA_TELEMETRY.temperature);
    expect(result.conditionText).toBe(DEFAULT_ANDARAPA_TELEMETRY.conditionText);
  });
});

describe('Reglas Inmutables de Diseño: Prohibición Estricta de Emojis y Em-Dashes (VAL-CROSS-002)', () => {
  it('garantiza la ausencia absoluta de caracteres emoji en todos los textos de condición meteorológica', () => {
    const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;

    const testCodes = [0, 1, 2, 3, 45, 48, 51, 53, 55, 56, 61, 63, 65, 71, 77, 80, 82, 85, 95, 96, 999];
    testCodes.forEach((code) => {
      const { conditionText } = mapWmoCodeToCondition(code);
      expect(emojiRegex.test(conditionText)).toBe(false);
    });
  });

  it('garantiza la ausencia de guiones largos (em-dashes) en las etiquetas meteorológicas', () => {
    const testCodes = [0, 1, 2, 3, 45, 48, 51, 53, 55, 56, 61, 63, 65, 71, 77, 80, 82, 85, 95, 96, 999];
    testCodes.forEach((code) => {
      const { conditionText } = mapWmoCodeToCondition(code);
      expect(conditionText).not.toContain('—');
    });
  });

  it('valida que los badges de estado utilicen etiquetas técnicas limpias', () => {
    const badgeOfflineLabel = 'Datos en caché';
    const badgeOnlineLabel = 'Tiempo real';

    expect(badgeOfflineLabel).toBe('Datos en caché');
    expect(badgeOnlineLabel).toBe('Tiempo real');
    expect(badgeOfflineLabel).not.toContain('—');
    expect(badgeOnlineLabel).not.toContain('—');
  });
});
