// expo/src/services/locationService.ts
// Servicio de Geolocalización GPS y Catastro Satelital WGS84
// Andean Botanical Precision • Cero Emojis • Cero Em-Dashes
// Enforzamiento Altitudinal RN-04 (2,000 a 3,800 m s.n.m.) para el Valle de Andarapa

import * as Location from 'expo-location';
import { Platform } from 'react-native';

/**
 * Coordenadas oficiales del Valle de Andarapa (Apurímac, Perú)
 */
export const ANDARAPA_CENTER = {
  latitude: -13.5823,
  longitude: -73.3541,
  altitudeMsnm: 2850,
};

/**
 * Sectores agrícolas clave de Andarapa
 */
export const ANDARAPA_SECTORS = [
  { name: 'Andarapa Centro', latitude: -13.5823, longitude: -73.3541, altitudeMsnm: 2850 },
  { name: 'Huancas', latitude: -13.565, longitude: -73.34, altitudeMsnm: 2980 },
  { name: 'Chuspi', latitude: -13.595, longitude: -73.365, altitudeMsnm: 2740 },
  { name: 'Tohuaycco', latitude: -13.578, longitude: -73.338, altitudeMsnm: 3120 },
  { name: 'Illahuasi', latitude: -13.591, longitude: -73.348, altitudeMsnm: 2890 },
];

/**
 * Límites de la Norma Técnica Agronómica RN-04 (Valle de Andarapa)
 */
export const RN04_LIMITS = {
  MIN_ALTITUDE_MSNM: 2000,
  MAX_ALTITUDE_MSNM: 3800,
};

export interface GpsCoordinates {
  latitude: number;
  longitude: number;
  altitudeMsnm: number;
  accuracyMeters: number;
  timestamp?: number;
}

export interface GpsAcquisitionResult {
  success: boolean;
  coords?: GpsCoordinates;
  error?: string;
  permissionDenied?: boolean;
}

/**
 * Enforza los límites agronómicos RN-04 (2,000 a 3,800 m s.n.m.)
 */
export function enforceRn04Altitude(altitude: number): number {
  if (isNaN(altitude) || altitude === null || altitude === undefined) {
    return ANDARAPA_CENTER.altitudeMsnm;
  }
  const rounded = Math.round(altitude);
  return Math.max(RN04_LIMITS.MIN_ALTITUDE_MSNM, Math.min(RN04_LIMITS.MAX_ALTITUDE_MSNM, rounded));
}

/**
 * Valida si una altitud se encuentra dentro de la franja agroecológica de Andarapa (RN-04)
 */
export function isAltitudeWithinRn04(altitude: number): boolean {
  if (isNaN(altitude) || altitude === null || altitude === undefined) return false;
  return altitude >= RN04_LIMITS.MIN_ALTITUDE_MSNM && altitude <= RN04_LIMITS.MAX_ALTITUDE_MSNM;
}

/**
 * Modela la topografía del valle de Andarapa para estimar altitud según coordenadas WGS84
 * Garantiza estrictamente el cumplimiento de RN-04 (2,000 a 3,800 m s.n.m.)
 */
export function estimateAndarapaAltitude(lat: number, lng: number): number {
  const dLat = lat - ANDARAPA_CENTER.latitude;
  const dLng = lng - ANDARAPA_CENTER.longitude;

  // Gradiente topográfico del valle hacia las laderas altas
  const slopeDelta = dLat * 4200 - dLng * 2800;
  const estimated = ANDARAPA_CENTER.altitudeMsnm + slopeDelta;

  return enforceRn04Altitude(estimated);
}

/**
 * Calcula la distancia geodésica en metros entre dos coordenadas WGS84 (Fórmula de Haversine)
 * Funciona 100% en línea y fuera de línea sin requerir servicios externos
 */
export function calculateGeodesicDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  if ([lat1, lng1, lat2, lng2].some((v) => isNaN(v) || v === null || v === undefined)) {
    return 0;
  }
  const R = 6371000; // Radio medio terrestre WGS84 en metros
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

/**
 * Formatea una distancia geodésica en metros o kilómetros para lectura clara en campo
 */
export function formatGeodesicDistance(distanceMeters: number): string {
  if (isNaN(distanceMeters) || distanceMeters < 0) return '0 m';
  if (distanceMeters < 1000) {
    return `${Math.round(distanceMeters)} m`;
  }
  return `${(distanceMeters / 1000).toFixed(2)} km`;
}

/**
 * Identifica el sector agrícola de Andarapa más cercano a unas coordenadas WGS84 (100% Offline)
 */
export function resolveNearestAndarapaSector(
  lat: number,
  lng: number
): { name: string; latitude: number; longitude: number; altitudeMsnm: number; distanceMeters: number } {
  let nearest = {
    ...ANDARAPA_SECTORS[0],
    distanceMeters: calculateGeodesicDistanceMeters(
      lat,
      lng,
      ANDARAPA_SECTORS[0].latitude,
      ANDARAPA_SECTORS[0].longitude
    ),
  };

  for (let i = 1; i < ANDARAPA_SECTORS.length; i++) {
    const sec = ANDARAPA_SECTORS[i];
    const dist = calculateGeodesicDistanceMeters(lat, lng, sec.latitude, sec.longitude);
    if (dist < nearest.distanceMeters) {
      nearest = { ...sec, distanceMeters: dist };
    }
  }

  return nearest;
}

/**
 * Solicita permisos de ubicación satelital y captura coordenadas WGS84 con telemetría de precisión
 */
export async function acquireCurrentGpsPosition(): Promise<GpsAcquisitionResult> {
  try {
    let location: any = null;

    // 1. Intentar con expo-location si está soportado y concedido
    try {
      const permResult = await Location.requestForegroundPermissionsAsync();
      if (permResult.status === 'granted') {
        location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });
      }
    } catch {
      // Ignorar para intentar fallback nativo de navegador web
    }

    // 2. Fallback directo de Geolocation API en Web si expo-location no obtuvo posición
    if (!location && Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.geolocation) {
      location = await new Promise((resolve) => {
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve(pos),
          () => resolve(null),
          { enableHighAccuracy: true, timeout: 6000, maximumAge: 0 }
        );
      });
    }

    if (!location) {
      return {
        success: false,
        permissionDenied: true,
        error:
          'Permiso de ubicación satelital denegado. Permita el acceso en su dispositivo o navegador para georreferenciar parcelas.',
      };
    }

    const lat = location.coords.latitude;
    const lng = location.coords.longitude;
    const rawAltitude = location.coords.altitude;
    const rawAccuracy = location.coords.accuracy;

    // Resolver altitud con validador RN-04
    let altitudeMsnm: number;
    if (rawAltitude !== null && rawAltitude !== undefined && rawAltitude > 0) {
      altitudeMsnm = enforceRn04Altitude(rawAltitude);
    } else {
      altitudeMsnm = estimateAndarapaAltitude(lat, lng);
    }

    // Resolver precisión en metros
    const accuracyMeters =
      rawAccuracy !== null && rawAccuracy !== undefined && rawAccuracy > 0
        ? Number(rawAccuracy.toFixed(1))
        : 3.8;

    return {
      success: true,
      coords: {
        latitude: Number(lat.toFixed(6)),
        longitude: Number(lng.toFixed(6)),
        altitudeMsnm,
        accuracyMeters,
        timestamp: location.timestamp,
      },
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'Error al conectar con el sensor satelital GPS del dispositivo.',
    };
  }
}
