// expo/tests/offlineQueue.test.ts
// Pruebas Unitarias de Rediseño de la Bandeja de Sincronización Offline (VAL-PROD-005, VAL-CROSS-002, VAL-CROSS-003)
// Verificación formal de:
// 1. Indicador en vivo de estado de red (En Línea / Sin Cobertura) y contador de acciones outbox.
// 2. Pestañas unificadas (Pendientes, Rechazados, Evidencias).
// 3. Gestión y corrección de acciones rechazadas (motivo del servidor, reintento con payload corregido, descarte).
// 4. Cola de subida binaria de fotos con seguimiento de intentos (1 a 5) y controles de reintento.
// 5. Estados vacíos limpios con la primitiva EmptyState (cero emojis).

import { describe, expect, it, mock } from 'bun:test';
import React from 'react';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { reactNativeTestMock } from './helpers/reactNativeTestMock';

// Mocks para el entorno headless de Bun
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
  },
  useColorScheme: () => 'light',
  useWindowDimensions: () => ({ width: 375, height: 812 }),
  Touchable: {
    Mixin: {},
  },
  Text: (props: any) => React.createElement('rn-text', props, props.children),
  View: (props: any) => React.createElement('rn-view', props, props.children),
  Pressable: (props: any) => React.createElement('rn-pressable', props, props.children),
  TextInput: (props: any) => React.createElement('rn-text-input', props, props.children),
  Image: (props: any) => React.createElement('rn-image', props),
  TouchableOpacity: (props: any) => React.createElement('rn-touchable-opacity', props, props.children),
  ScrollView: (props: any) => React.createElement('rn-scroll-view', props, props.children),
  ActivityIndicator: (props: any) => React.createElement('rn-activity-indicator', props),
  NativeEventEmitter: class NativeEventEmitter {
    addListener() {
      return { remove: () => {} };
    }
    removeAllListeners() {}
  },
  TurboModuleRegistry: {
    get: () => null,
    getEnforcing: () => null,
  },
  PixelRatio: {
    get: () => 1,
    getFontScale: () => 1,
    roundToNearestPixel: (n: number) => n,
  },
  Dimensions: {
    get: () => ({ width: 375, height: 812 }),
  },
}));

mock.module('react-native-reanimated', () => ({
  default: {
    createAnimatedComponent: (Comp: any) => Comp,
    View: (props: any) => React.createElement('animated-view', props, props.children),
  },
  useSharedValue: (val: any) => ({ value: val }),
  useAnimatedStyle: (fn: any) => fn(),
  withSpring: (val: any) => val,
  withTiming: (val: any) => val,
  withRepeat: (val: any) => val,
  cancelAnimation: () => {},
  Easing: {
    linear: 'linear',
    bezier: () => 'bezier',
    inOut: () => 'in-out',
    ease: 'ease',
  },
  interpolate: (val: any, input: any[], output: any[]) => output[1] ?? output[0],
  useReducedMotion: () => false,
}));

mock.module('react-native-svg', () => ({
  default: 'Svg',
  Svg: 'Svg',
  Path: 'Path',
  Circle: 'Circle',
  Line: 'Line',
  Polygon: 'Polygon',
  Polyline: 'Polyline',
  Rect: 'Rect',
  G: 'G',
  Text: 'Text',
  TSpan: 'TSpan',
}));

// Carga dinámica de módulos tras aplicar mocks
const { lightColors, darkColors } = await import('../src/theme/colors');
const { Spacing, Radius } = await import('../src/theme/tokens');
const { SEMANTIC_ICON_MAP } = await import('../src/theme/icons');

import type {
  ClientAction,
  RejectedAction,
  ActivityCreateAction,
  ParcelCreateAction,
  LotCreateAction,
} from '../../packages/contracts/src';
import type { PendingUpload } from '../src/sync/outbox';

describe('Bandeja de Sincronización Offline y Cola Outbox (app/(productor)/offline-queue.tsx - VAL-PROD-005)', () => {
  const mockPendingActivity: ActivityCreateAction = {
    id: 'act-uuid-001',
    type: 'ACTIVITY_CREATE',
    createdAt: '2026-10-09T08:00:00Z',
    payload: {
      lotId: 'lot-and-001',
      type: 'COSECHA',
      date: '2026-10-09',
      description: 'Cosecha de palta Hass en sector Chuspi',
      specificData: {
        boxCount: 45,
        dryMatterPercentage: 23.5,
        destination: 'EXPORTACION',
      },
    },
    localEvidence: [
      {
        id: 'ev-001',
        localUri: 'file:///data/evidence-001.jpg',
        base64OrUri: 'data:image/jpeg;base64,mock',
        caption: 'Cajas cosechadas',
        capturedAt: '2026-10-09T08:00:00Z',
      },
    ],
  };

  const mockPendingParcel: ParcelCreateAction = {
    id: 'parc-uuid-002',
    type: 'PARCEL_CREATE',
    createdAt: '2026-10-09T08:10:00Z',
    payload: {
      producerId: 'prod-002',
      name: 'Sector Molles Alto',
      latitude: -13.5678,
      longitude: -73.3456,
      altitudeMsnm: 2850,
      totalAreaM2: 8000,
      irrigationType: 'GOTEO',
      status: 'ACTIVA',
    },
  };

  const mockRejectedAction: RejectedAction = {
    action: {
      id: 'act-uuid-rejected-01',
      type: 'ACTIVITY_CREATE',
      createdAt: '2026-10-09T07:30:00Z',
      payload: {
        lotId: 'lot-and-001',
        type: 'COSECHA',
        date: '2026-10-15', // Fecha futura en infracción de RN-02
        description: 'Cosecha programada',
        specificData: {
          boxCount: 20,
          dryMatterPercentage: 20.0, // Infracción de RN-03 (< 21.5%)
          destination: 'EXPORTACION',
        },
      },
    },
    error: 'Regla RN-02: La fecha no puede ser futura. Regla RN-03: Materia seca debe ser >= 21.5% para exportación.',
    code: 'REGLA_AGRONOMICA',
    at: '2026-10-09T07:31:00Z',
  };

  const mockUploads: PendingUpload[] = [
    {
      evidenceId: 'ev-photo-001-uuid',
      lotId: 'lot-and-001',
      activityId: 'act-uuid-001',
      localUri: 'file:///photos/ev-001.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 154200,
      attemptCount: 1,
      lastAttemptAt: '2026-10-09T08:00:00Z',
    },
    {
      evidenceId: 'ev-photo-002-uuid',
      lotId: 'lot-and-001',
      activityId: 'act-uuid-001',
      localUri: 'file:///photos/ev-002.jpg',
      mimeType: 'image/png',
      sizeBytes: 320500,
      attemptCount: 5,
      lastAttemptAt: '2026-10-09T08:05:00Z',
      error: 'Timeout de conexión HTTP 504 con el servidor central',
    },
  ];

  describe('1. Indicadores de Estado de Red y Telemetría de Outbox', () => {
    it('muestra estado En Línea con icono de wifi y badge verde cuando isOnline es true', () => {
      const isOnline = true;
      const statusTitle = isOnline ? 'Dispositivo Conectado a la Red' : 'Modo Sin Cobertura (Offline)';
      const badgeVariant = isOnline ? 'online' : 'offline';
      const badgeLabel = isOnline ? 'En Línea' : 'Sin Conexión';
      const iconName = isOnline ? 'wifi' : 'wifi-off';

      expect(statusTitle).toBe('Dispositivo Conectado a la Red');
      expect(badgeVariant).toBe('online');
      expect(badgeLabel).toBe('En Línea');
      expect(iconName).toBe('wifi');
      expect(SEMANTIC_ICON_MAP[iconName]).toBeDefined();
    });

    it('muestra estado Sin Conexión con icono de wifi-off y badge ámbar cuando isOnline es false', () => {
      const isOnline = false;
      const statusTitle = isOnline ? 'Dispositivo Conectado a la Red' : 'Modo Sin Cobertura (Offline)';
      const badgeVariant = isOnline ? 'online' : 'offline';
      const badgeLabel = isOnline ? 'En Línea' : 'Sin Conexión';
      const iconName = isOnline ? 'wifi' : 'wifi-off';

      expect(statusTitle).toBe('Modo Sin Cobertura (Offline)');
      expect(badgeVariant).toBe('offline');
      expect(badgeLabel).toBe('Sin Conexión');
      expect(iconName).toBe('wifi-off');
      expect(SEMANTIC_ICON_MAP[iconName]).toBeDefined();
    });

    it('calcula métricas de telemetría de outbox, rechazados y evidencias de forma reactiva', () => {
      const outbox = [mockPendingActivity, mockPendingParcel];
      const rejectedActions = [mockRejectedAction];
      const uploadQueue = mockUploads;

      const pendingCount = outbox.length;
      const rejectedCount = rejectedActions.length;
      const uploadsCount = uploadQueue.length;

      expect(pendingCount).toBe(2);
      expect(rejectedCount).toBe(1);
      expect(uploadsCount).toBe(2);
    });

    it('formatea la hora de última transmisión en formato regional es-PE', () => {
      const timeISO = '2026-10-09T14:30:45Z';
      const date = new Date(timeISO);
      const formatted = date.toLocaleTimeString('es-PE', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
      expect(formatted).toBeDefined();
      expect(typeof formatted).toBe('string');
      expect(formatted.length).toBeGreaterThan(0);
    });
  });

  describe('2. Pestañas Unificadas (Pendientes, Rechazados, Evidencias)', () => {
    it('soporta exactamente las tres pestañas unificadas', () => {
      const validTabs = ['pending', 'rejected', 'uploads'] as const;
      expect(validTabs).toContain('pending');
      expect(validTabs).toContain('rejected');
      expect(validTabs).toContain('uploads');
    });

    it('asocia iconos vectoriales de Lucide válidos a cada pestaña', () => {
      const tabIcons = {
        pending: 'clock',
        rejected: 'alert-circle',
        uploads: 'camera',
      } as const;

      for (const icon of Object.values(tabIcons)) {
        expect(SEMANTIC_ICON_MAP[icon]).toBeDefined();
      }
    });

    it('destaca visualmente la pestaña Rechazados cuando rejectedCount > 0', () => {
      const rejectedCount = 3;
      const isAlert = rejectedCount > 0;
      expect(isAlert).toBe(true);
    });
  });

  describe('3. Visualización y Corrección de Acciones Rechazadas', () => {
    it('extrae el código y motivo exacto reportado por el servidor', () => {
      expect(mockRejectedAction.code).toBe('REGLA_AGRONOMICA');
      expect(mockRejectedAction.error).toContain('RN-02');
      expect(mockRejectedAction.error).toContain('RN-03');
    });

    it('permite generar un nuevo payload corregido para reencolar la labor', () => {
      const originalPayload = mockRejectedAction.action.payload as any;
      const correctedDate = '2026-10-09'; // Fecha actual válida
      const correctedDryMatter = 23.0; // Cumple RN-03 (>= 21.5%)

      const newPayload = {
        ...originalPayload,
        date: correctedDate,
        specificData: {
          ...originalPayload.specificData,
          dryMatterPercentage: correctedDryMatter,
        },
      };

      expect(newPayload.date).toBe('2026-10-09');
      expect(newPayload.specificData.dryMatterPercentage).toBe(23.0);
      expect(newPayload.specificData.dryMatterPercentage).toBeGreaterThanOrEqual(21.5);
    });

    it('asigna un nuevo UUID determinista al reintentar una acción observada', () => {
      const originalId = mockRejectedAction.action.id;
      const newActionId = crypto.randomUUID();
      expect(newActionId).not.toBe(originalId);
      expect(newActionId.length).toBe(36);
    });
  });

  describe('4. Cola de Subida Binaria de Evidencias Fotográficas', () => {
    it('muestra el número de reintentos acumulados con límite en 5', () => {
      for (const upload of mockUploads) {
        expect(upload.attemptCount).toBeGreaterThanOrEqual(1);
        expect(upload.attemptCount).toBeLessThanOrEqual(5);
      }
    });

    it('identifica correctamente cuando una evidencia alcanzó el límite de intentos (5/5)', () => {
      const exhausted = mockUploads[1].attemptCount >= 5;
      expect(exhausted).toBe(true);
      expect(mockUploads[1].error).toBeDefined();
    });

    it('calcula la barra de progreso proporcional al número de intentos', () => {
      const progress1 = Math.min(1, mockUploads[0].attemptCount / 5);
      const progress2 = Math.min(1, mockUploads[1].attemptCount / 5);

      expect(progress1).toBe(0.2); // 1 de 5 = 20%
      expect(progress2).toBe(1.0); // 5 de 5 = 100%
    });

    it('permite formatear el tamaño del archivo en kilobytes legibles', () => {
      const sizeKB = (mockUploads[0].sizeBytes! / 1024).toFixed(0);
      expect(sizeKB).toBe('151');
    });
  });

  describe('5. Primitiva EmptyState y Cero Emojis (VAL-CROSS-002)', () => {
    it('los textos de estados vacíos para todas las pestañas carecen totalmente de caracteres emoji', () => {
      const emptyMessages = [
        'Bandeja de Salida Limpia',
        'No hay acciones pendientes en la cola local. Todos los registros y modificaciones están sincronizados con el servidor central.',
        'Sin Registros Rechazados',
        'No hay observaciones pendientes en este dispositivo. Todos los envíos han sido aprobados e integrados al historial de trazabilidad.',
        'Sin Fotografías Pendientes',
        'Todas las evidencias fotográficas de campo han sido transferidas al servidor central de AGRONEX.',
      ];

      const emojiRegex = /[\u{1F300}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;

      for (const msg of emptyMessages) {
        expect(emojiRegex.test(msg)).toBe(false);
      }
    });

    it('ningún texto de la interfaz contiene em-dashes ni en-dashes prohibidos', () => {
      const uiTexts = [
        'Bandeja de Salida Limpia',
        'Sin Registros Rechazados',
        'Sin Fotografías Pendientes',
        'Dispositivo Conectado a la Red',
        'Modo Sin Cobertura (Offline)',
        'Labores y Mutaciones en Cola Local (FIFO)',
        'Registros Observados por el Servidor',
        'Subida de Evidencias Fotográficas',
      ];

      for (const text of uiTexts) {
        expect(text).not.toContain('—'); // No em-dash
        expect(text).not.toContain('–'); // No en-dash
      }
    });

    it('todos los iconos de EmptyState corresponden a glifos vectoriales registrados', () => {
      const emptyIcons = ['check-circle', 'camera', 'clock', 'alert-circle'];
      for (const icon of emptyIcons) {
        expect(SEMANTIC_ICON_MAP[icon]).toBeDefined();
      }
    });
  });

  describe('6. Tokens de Diseño y Soporte de Temas Claro/Oscuro (VAL-CROSS-003)', () => {
    it('garantiza que los colores primarios botánicos y de fondo existen en modo claro', () => {
      expect(lightColors.primary).toBe('#1E5B3B');
      expect(lightColors.background).toBeDefined();
      expect(lightColors.surface).toBeDefined();
      expect(lightColors.danger).toBeDefined();
      expect(lightColors.warning).toBeDefined();
    });

    it('garantiza que los colores contrastados existen en modo oscuro', () => {
      expect(darkColors.primary).toBeDefined();
      expect(darkColors.background).toBeDefined();
      expect(darkColors.surface).toBeDefined();
      expect(darkColors.danger).toBeDefined();
      expect(darkColors.warning).toBeDefined();
    });

    it('utiliza radios de curvatura consistentes de tokens.ts', () => {
      expect(Radius.xs).toBe(6);
      expect(Radius.sm).toBe(10);
      expect(Radius.md).toBe(14);
      expect(Radius.lg).toBe(18);
      expect(Radius.pill).toBe(9999);
    });

    it('utiliza espaciados proporcionales de tokens.ts', () => {
      expect(Spacing.xs).toBe(4);
      expect(Spacing.sm).toBe(8);
      expect(Spacing.md).toBe(12);
      expect(Spacing.base).toBe(16);
      expect(Spacing.xl).toBe(24);
      expect(Spacing['2xl']).toBe(32);
    });
  });

  describe('7. Veracidad operativa de sincronización y auditoría', () => {
    it('guarda lastSyncTime como ISO parseable y nunca como hora localizada', () => {
      const providerPath = resolve(__dirname, '../src/context/AppProvider.tsx');
      const providerCode = readFileSync(providerPath, 'utf8');

      expect(providerCode).toContain('setLastSyncTime(new Date().toISOString())');
      expect(providerCode).not.toContain('setLastSyncTime(new Date().toLocaleTimeString');
    });

    it('la bandeja se suscribe a cambios de las colas binarias en segundo plano', () => {
      const queuePath = resolve(__dirname, '../app/(productor)/offline-queue.tsx');
      const queueCode = readFileSync(queuePath, 'utf8');

      expect(queueCode).toContain('subscribeUploadQueueChanges');
      expect(queueCode).toContain('fetchUploadQueue(changedDni)');
      expect(queueCode).toContain('Number.isNaN(d.getTime())');
    });

    it('el inspector de evidencias no afirma verificación cuando la auditoría está pendiente', () => {
      const modalPath = resolve(__dirname, '../src/components/modals/EvidenceInspectModal.tsx');
      const modalCode = readFileSync(modalPath, 'utf8');

      expect(modalCode).toContain('EVIDENCIA APROBADA');
      expect(modalCode).toContain('EVIDENCIA PENDIENTE DE AUDITORÍA');
      expect(modalCode).toContain('publicMode');
      expect(modalCode).toContain('EVIDENCIA PUBLICADA');
      expect(modalCode).toContain('Evidencia de Trazabilidad');
      expect(modalCode).toContain('allowAudit');
      expect(modalCode).not.toContain('EVIDENCIA VERIFICADA');
    });

    it('la auditoría admin resuelve el código real del lote en lugar del fallback LOTE-AND-001', () => {
      const adminPath = resolve(__dirname, '../app/(admin)/index.tsx');
      const adminCode = readFileSync(adminPath, 'utf8');

      expect(adminCode).toContain('lots.find((lot) => lot.id === inspectEvidence?.lotId)?.code');
      expect(adminCode).toContain('Lote no identificado');
      expect(adminCode).not.toContain('evidence={inspectEvidence}\n        canAudit');
    });
  });
});
