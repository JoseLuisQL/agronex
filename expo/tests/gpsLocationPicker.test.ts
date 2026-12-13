// expo/tests/gpsLocationPicker.test.ts
// Verificación Automatizada de Comportamiento: Geolocalización GPS y Catastro Interactivo
// Contratos de Validación: VAL-GPS-001, VAL-GPS-002, RN-04, VAL-CROSS-002
// Andean Botanical Precision • Cero Emojis • Cero Em-Dashes

import { describe, it, expect, mock } from 'bun:test';
import React from 'react';
import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';
import { reactNativeTestMock } from './helpers/reactNativeTestMock';

// Mock de React Native para el entorno headless
mock.module('react-native', () => ({
  ...reactNativeTestMock,
  Platform: {
    select: (obj: any) => obj?.web ?? obj?.default,
    OS: 'web',
  },
  StyleSheet: {
    create: (styles: any) => styles,
    hairlineWidth: 1,
    absoluteFill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
    absoluteFillObject: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  },
  useColorScheme: () => 'light',
  useWindowDimensions: () => ({ width: 375, height: 812 }),
  Text: (props: any) => React.createElement('rn-text', props, props.children),
  View: (props: any) => React.createElement('rn-view', props, props.children),
  Pressable: (props: any) => React.createElement('rn-pressable', props, props.children),
  TextInput: (props: any) => React.createElement('rn-text-input', props, props.children),
  Modal: (props: any) => (props.visible ? React.createElement('rn-modal', props, props.children) : null),
  ScrollView: (props: any) => React.createElement('rn-scroll-view', props, props.children),
  TouchableWithoutFeedback: (props: any) => React.createElement('rn-touchable', props, props.children),
}));

mock.module('expo-location', () => ({
  requestForegroundPermissionsAsync: async () => ({ status: 'granted' }),
  getCurrentPositionAsync: async () => ({
    coords: {
      latitude: -13.5823,
      longitude: -73.3541,
      altitude: 2850,
      accuracy: 3.5,
    },
    timestamp: 1728550000000,
  }),
  Accuracy: {
    High: 4,
  },
}));

// Carga dinámica para garantizar que mock.module tome efecto antes de la evaluación
const locationService = await import('../src/services/locationService');
const {
  ANDARAPA_CENTER,
  ANDARAPA_SECTORS,
  RN04_LIMITS,
  enforceRn04Altitude,
  isAltitudeWithinRn04,
  estimateAndarapaAltitude,
  acquireCurrentGpsPosition,
  calculateGeodesicDistanceMeters,
  formatGeodesicDistance,
  resolveNearestAndarapaSector,
} = locationService;

describe('VAL-GPS-001: Solicitud interactiva de permisos y captura de coordenadas GPS con indicador de precisión', () => {
  it('1. El servicio locationService define el centro oficial de Andarapa y límites RN-04', () => {
    expect(ANDARAPA_CENTER.latitude).toBeCloseTo(-13.5823, 4);
    expect(ANDARAPA_CENTER.longitude).toBeCloseTo(-73.3541, 4);
    expect(ANDARAPA_CENTER.altitudeMsnm).toBe(2850);

    expect(RN04_LIMITS.MIN_ALTITUDE_MSNM).toBe(2000);
    expect(RN04_LIMITS.MAX_ALTITUDE_MSNM).toBe(3800);
  });

  it('2. Valida correctamente altitudes dentro del piso agroecológico de Andarapa (RN-04: 2,000 a 3,800 m s.n.m.)', () => {
    expect(isAltitudeWithinRn04(2850)).toBe(true);
    expect(isAltitudeWithinRn04(2000)).toBe(true);
    expect(isAltitudeWithinRn04(3800)).toBe(true);
    expect(isAltitudeWithinRn04(2980)).toBe(true);

    // Fuera de rango
    expect(isAltitudeWithinRn04(1999)).toBe(false);
    expect(isAltitudeWithinRn04(3801)).toBe(false);
    expect(isAltitudeWithinRn04(1500)).toBe(false);
    expect(isAltitudeWithinRn04(4200)).toBe(false);
    expect(isAltitudeWithinRn04(NaN)).toBe(false);
  });

  it('3. Enforza las cotas altitudinales RN-04 acotando valores extremos', () => {
    expect(enforceRn04Altitude(1500)).toBe(2000);
    expect(enforceRn04Altitude(4200)).toBe(3800);
    expect(enforceRn04Altitude(2850)).toBe(2850);
    expect(enforceRn04Altitude(NaN)).toBe(2850);
  });

  it('4. Modela la topografía del valle de Andarapa respetando estrictamente RN-04', () => {
    ANDARAPA_SECTORS.forEach((sec: any) => {
      const estimated = estimateAndarapaAltitude(sec.latitude, sec.longitude);
      expect(estimated).toBeGreaterThanOrEqual(2000);
      expect(estimated).toBeLessThanOrEqual(3800);
    });
  });

  it('5. acquireCurrentGpsPosition adquiere coordenadas WGS84, altitud RN-04 y margen de precisión', async () => {
    const result = await acquireCurrentGpsPosition();
    expect(result.success).toBe(true);
    expect(result.coords).toBeDefined();
    expect(result.coords?.latitude).toBeCloseTo(-13.5823, 4);
    expect(result.coords?.longitude).toBeCloseTo(-73.3541, 4);
    expect(result.coords?.altitudeMsnm).toBe(2850);
    expect(result.coords?.accuracyMeters).toBe(3.5);
  });

  it('6. GpsPermissionModal.tsx existe y contiene explicación contextual andina', () => {
    const modalPath = resolve(__dirname, '../src/components/modals/GpsPermissionModal.tsx');
    expect(existsSync(modalPath)).toBe(true);

    const code = readFileSync(modalPath, 'utf8');
    expect(code).toContain('Permiso de Ubicación en Campo Andino');
    expect(code).toContain('valle de Andarapa');
    expect(code).toContain('Norma RN-04');
    expect(code).toContain('Permitir y Capturar GPS');
    expect(code).toContain('gps-permission-dialog');
  });

  it('7. GpsAccuracyChip.tsx existe y formatea margen métrico con clasificación por niveles', () => {
    const chipPath = resolve(__dirname, '../src/components/ui/GpsAccuracyChip.tsx');
    expect(existsSync(chipPath)).toBe(true);

    const code = readFileSync(chipPath, 'utf8');
    expect(code).toContain('accuracyMeters');
    expect(code).toContain('Precisión Alta');
    expect(code).toContain('Margen Amplio');
    expect(code).toContain('Precisión Óptima');
    expect(code).toContain('tabular-nums');
  });
});

describe('VAL-GPS-002: Selector interactivo de ubicación con mapa para parcelas y lotes', () => {
  it('1. LocationPickerModal.tsx existe e implementa visor interactivo Leaflet/OSM en Web', () => {
    const modalPath = resolve(__dirname, '../src/components/modals/LocationPickerModal.tsx');
    expect(existsSync(modalPath)).toBe(true);

    const code = readFileSync(modalPath, 'utf8');
    expect(code).toContain('map-picker-modal');
    expect(code).toContain('marker-placed-coordinates');
    expect(code).toContain('leaflet@1.9.4');
    expect(code).toContain('openstreetmap.org');
    expect(code).toContain('COORDS_UPDATE');
    expect(code).toContain('LATITUD WGS84');
    expect(code).toContain('LONGITUD WGS84');
    expect(code).toContain('RN-04 Válida (2,000 - 3,800 msnm)');
  });

  it('2. LocationPickerModal incluye accesos rápidos a sectores agrícolas de Andarapa', () => {
    const modalPath = resolve(__dirname, '../src/components/modals/LocationPickerModal.tsx');
    const code = readFileSync(modalPath, 'utf8');

    expect(code).toContain('ANDARAPA_SECTORS');
    expect(code).toContain('Mi GPS Actual');
    expect(code).toContain('Confirmar Ubicación');
  });

  it('3. ParcelLotModal.tsx integra los botones GPS y selector de mapa', () => {
    const modalPath = resolve(__dirname, '../src/components/modals/ParcelLotModal.tsx');
    const code = readFileSync(modalPath, 'utf8');

    expect(code).toContain('Obtener mi ubicación GPS');
    expect(code).toContain('Seleccionar en el Mapa');
    expect(code).toContain('GpsPermissionModal');
    expect(code).toContain('LocationPickerModal');
    expect(code).toContain('GpsAccuracyChip');
  });

  it('4. parcels.tsx integra los botones GPS y selector de mapa en formulario de catastro', () => {
    const parcelsPath = resolve(__dirname, '../app/(admin)/parcels.tsx');
    const code = readFileSync(parcelsPath, 'utf8');

    expect(code).toContain('Obtener mi ubicación GPS');
    expect(code).toContain('Seleccionar en el Mapa');
    expect(code).toContain('GpsPermissionModal');
    expect(code).toContain('LocationPickerModal');
    expect(code).toContain('GpsAccuracyChip');
  });
});

describe('VAL-GPS-003: Visor Cartográfico GPS del Lote para el Productor (Online + Offline)', () => {
  it('1. Calcula distancia geodésica Haversine y resuelve sector más cercano 100% offline', () => {
    expect(
      calculateGeodesicDistanceMeters(
        ANDARAPA_CENTER.latitude,
        ANDARAPA_CENTER.longitude,
        ANDARAPA_CENTER.latitude,
        ANDARAPA_CENTER.longitude
      )
    ).toBe(0);

    const distToHuancas = calculateGeodesicDistanceMeters(
      ANDARAPA_CENTER.latitude,
      ANDARAPA_CENTER.longitude,
      ANDARAPA_SECTORS[1].latitude,
      ANDARAPA_SECTORS[1].longitude
    );
    expect(distToHuancas).toBeGreaterThan(1500);
    expect(distToHuancas).toBeLessThan(3500);

    expect(formatGeodesicDistance(45)).toBe('45 m');
    expect(formatGeodesicDistance(1850)).toBe('1.85 km');

    const nearest = resolveNearestAndarapaSector(
      ANDARAPA_SECTORS[3].latitude,
      ANDARAPA_SECTORS[3].longitude
    );
    expect(nearest.name).toBe('Tohuaycco');
    expect(nearest.altitudeMsnm).toBe(3120);
  });

  it('2. LotGpsMapCard.tsx implementa motor dual (Capa Satelital Agronómica Online + Plano Catastral Offline) y telemetría RN-04', () => {
    const cardPath = resolve(__dirname, '../src/components/LotGpsMapCard.tsx');
    expect(existsSync(cardPath)).toBe(true);

    const code = readFileSync(cardPath, 'utf8');
    expect(code).toContain('Ubicación GPS');
    expect(code).toContain('World_Imagery');
    expect(code).toContain('lot-gps-offline-radar');
    expect(code).toContain('lot-gps-coordinates-grid');
    expect(code).toContain('Latitud WGS84');
    expect(code).toContain('Longitud WGS84');
    expect(code).toContain('Altitud RN-04');
    expect(code).toContain('Mi Ubicación GPS');
    expect(code).toContain('Ampliar Mapa');
    expect(code).toContain('LocationPickerModal');
    expect(code).toContain('GpsPermissionModal');
  });

  it('3. El visor GPS del productor se carga exclusivamente en la vista de detalle del lote (lot/[id].tsx) sin sobrecargar el inicio', () => {
    const lotDetailPath = resolve(__dirname, '../app/(productor)/lot/[id].tsx');
    const prodHomePath = resolve(__dirname, '../app/(productor)/index.tsx');

    const lotDetailCode = readFileSync(lotDetailPath, 'utf8');
    const prodHomeCode = readFileSync(prodHomePath, 'utf8');

    expect(lotDetailCode).toContain('LotGpsMapCard');
    expect(lotDetailCode).toContain('renderGpsMapCard');

    expect(prodHomeCode).not.toContain('LotGpsMapCard');
  });
});

describe('VAL-CROSS-002: Prohibición Estricta de Emojis y Em-Dashes', () => {
  it('1. Cero caracteres emoji en los nuevos componentes de GPS y Mapa', () => {
    const files = [
      '../src/services/locationService.ts',
      '../src/components/ui/GpsAccuracyChip.tsx',
      '../src/components/modals/GpsPermissionModal.tsx',
      '../src/components/modals/LocationPickerModal.tsx',
      '../src/components/LotGpsMapCard.tsx',
    ];

    const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;

    for (const rel of files) {
      const fullPath = resolve(__dirname, rel);
      const content = readFileSync(fullPath, 'utf8');
      expect(emojiRegex.test(content)).toBe(false);
    }
  });

  it('2. Cero em-dashes (—) en textos de interfaz de los nuevos componentes', () => {
    const files = [
      '../src/services/locationService.ts',
      '../src/components/ui/GpsAccuracyChip.tsx',
      '../src/components/modals/GpsPermissionModal.tsx',
      '../src/components/modals/LocationPickerModal.tsx',
      '../src/components/LotGpsMapCard.tsx',
    ];

    for (const rel of files) {
      const fullPath = resolve(__dirname, rel);
      const content = readFileSync(fullPath, 'utf8');
      expect(content).not.toContain('—');
    }
  });
});
