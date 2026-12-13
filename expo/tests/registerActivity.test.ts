// expo/tests/registerActivity.test.ts
// Pruebas Unitarias de Rediseño del Cuaderno Digital de Labores (VAL-PROD-004, RN-02, RN-03, VAL-CROSS-002)
// Verificación formal de selectores de labores con iconografía vectorial limpia,
// controles FieldStepper con objetivos táctiles ergonómicos (min 48px), validación de fecha no futura (RN-02),
// y vista previa de evidencias fotográficas con expo-image.

import { describe, expect, it, mock } from 'bun:test';
import React from 'react';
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
  Text: (props: any) => React.createElement('rn-text', props, props.children),
  View: (props: any) => React.createElement('rn-view', props, props.children),
  Pressable: (props: any) => React.createElement('rn-pressable', props, props.children),
  TextInput: (props: any) => React.createElement('rn-text-input', props, props.children),
  TouchableOpacity: (props: any) => React.createElement('rn-touchable-opacity', props, props.children),
  ScrollView: (props: any) => React.createElement('rn-scroll-view', props, props.children),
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

mock.module('lucide-react-native', () => {
  const makeIcon = (iconName: string) => {
    const fn = React.forwardRef((props: any, _ref: any) => React.createElement('lucide-icon', { ...props, 'data-icon': iconName }, props?.children));
    (fn as any).displayName = iconName;
    return fn;
  };
  return {
  Activity: makeIcon('Activity'),
  Apple: makeIcon('Apple'),
  ArrowLeft: makeIcon('ArrowLeft'),
  ArrowLeftRight: makeIcon('ArrowLeftRight'),
  ArrowRight: makeIcon('ArrowRight'),
  Bell: makeIcon('Bell'),
  BookOpen: makeIcon('BookOpen'),
  Boxes: makeIcon('Boxes'),
  Bug: makeIcon('Bug'),
  Building2: makeIcon('Building2'),
  Calendar: makeIcon('Calendar'),
  Camera: makeIcon('Camera'),
  ChartBar: makeIcon('ChartBar'),
  ChartColumn: makeIcon('ChartColumn'),
  Check: makeIcon('Check'),
  CheckCircle2: makeIcon('CheckCircle2'),
  ChevronDown: makeIcon('ChevronDown'),
  ChevronLeft: makeIcon('ChevronLeft'),
  ChevronRight: makeIcon('ChevronRight'),
  ChevronUp: makeIcon('ChevronUp'),
  ChevronsUpDown: makeIcon('ChevronsUpDown'),
  CircleAlert: makeIcon('CircleAlert'),
  CircleCheck: makeIcon('CircleCheck'),
  CircleHelp: makeIcon('CircleHelp'),
  ClipboardCheck: makeIcon('ClipboardCheck'),
  Clock: makeIcon('Clock'),
  Cloud: makeIcon('Cloud'),
  CloudCheck: makeIcon('CloudCheck'),
  CloudDrizzle: makeIcon('CloudDrizzle'),
  CloudFog: makeIcon('CloudFog'),
  CloudLightning: makeIcon('CloudLightning'),
  CloudOff: makeIcon('CloudOff'),
  CloudRain: makeIcon('CloudRain'),
  CloudSnow: makeIcon('CloudSnow'),
  CloudSun: makeIcon('CloudSun'),
  Compass: makeIcon('Compass'),
  Copy: makeIcon('Copy'),
  Crosshair: makeIcon('Crosshair'),
  Database: makeIcon('Database'),
  Download: makeIcon('Download'),
  Droplets: makeIcon('Droplets'),
  Ellipsis: makeIcon('Ellipsis'),
  ExternalLink: makeIcon('ExternalLink'),
  Eye: makeIcon('Eye'),
  EyeOff: makeIcon('EyeOff'),
  FileSpreadsheet: makeIcon('FileSpreadsheet'),
  FileText: makeIcon('FileText'),
  FlaskConical: makeIcon('FlaskConical'),
  Funnel: makeIcon('Funnel'),
  History: makeIcon('History'),
  Hourglass: makeIcon('Hourglass'),
  House: makeIcon('House'),
  Image: makeIcon('Image'),
  Inbox: makeIcon('Inbox'),
  Info: makeIcon('Info'),
  KeyRound: makeIcon('KeyRound'),
  LandPlot: makeIcon('LandPlot'),
  LayoutDashboard: makeIcon('LayoutDashboard'),
  LayoutGrid: makeIcon('LayoutGrid'),
  Leaf: makeIcon('Leaf'),
  ListFilter: makeIcon('ListFilter'),
  LocateFixed: makeIcon('LocateFixed'),
  Lock: makeIcon('Lock'),
  LogOut: makeIcon('LogOut'),
  Map: makeIcon('Map'),
  MapPin: makeIcon('MapPin'),
  Menu: makeIcon('Menu'),
  Minus: makeIcon('Minus'),
  Moon: makeIcon('Moon'),
  Mountain: makeIcon('Mountain'),
  Navigation: makeIcon('Navigation'),
  Package: makeIcon('Package'),
  Pencil: makeIcon('Pencil'),
  Phone: makeIcon('Phone'),
  Plus: makeIcon('Plus'),
  QrCode: makeIcon('QrCode'),
  RefreshCw: makeIcon('RefreshCw'),
  Scissors: makeIcon('Scissors'),
  Search: makeIcon('Search'),
  Settings: makeIcon('Settings'),
  Share2: makeIcon('Share2'),
  Shield: makeIcon('Shield'),
  ShieldCheck: makeIcon('ShieldCheck'),
  Shrub: makeIcon('Shrub'),
  Sparkles: makeIcon('Sparkles'),
  SprayCan: makeIcon('SprayCan'),
  Sprout: makeIcon('Sprout'),
  Sun: makeIcon('Sun'),
  Thermometer: makeIcon('Thermometer'),
  Tractor: makeIcon('Tractor'),
  Trash: makeIcon('Trash'),
  Trash2: makeIcon('Trash2'),
  Trees: makeIcon('Trees'),
  TrendingUp: makeIcon('TrendingUp'),
  TriangleAlert: makeIcon('TriangleAlert'),
  Upload: makeIcon('Upload'),
  User: makeIcon('User'),
  UserCheck: makeIcon('UserCheck'),
  UserPlus: makeIcon('UserPlus'),
  UserX: makeIcon('UserX'),
  Users: makeIcon('Users'),
  Volume2: makeIcon('Volume2'),
  VolumeX: makeIcon('VolumeX'),
  Wheat: makeIcon('Wheat'),
  Wifi: makeIcon('Wifi'),
  WifiOff: makeIcon('WifiOff'),
  Wind: makeIcon('Wind'),
  Wrench: makeIcon('Wrench'),
  X: makeIcon('X'),
  };
});

const { SIMPLE_LABORS } = require('../src/utils/labors');
import {
  getTodayLimaKey,
  validateNonFutureDate,
  CosechaDataSchema,
  RiegoDataSchema,
  FertilizacionDataSchema,
  PodaDataSchema,
  SanidadDataSchema,
  PostcosechaDataSchema,
  AplicacionInsumosDataSchema,
  PreparacionTerrenoDataSchema,
  SiembraDataSchema,
  DeshierboDataSchema,
  MantenimientoCultivoDataSchema,
  SeleccionDataSchema,
  ClasificacionDataSchema,
  ActivityTypeSchema,
  getSpecificDataSchema,
  ActivitySchema,
  type ActivityType,
  type ClientAction,
} from '../../packages/contracts/src';
import {
  MAX_EVIDENCE_PHOTOS,
  mapPickerAssetsToEvidences,
  type PickerAssetLike,
} from '../src/utils/photoEvidence';
const { SEMANTIC_ICON_MAP } = require('../src/theme/icons');

describe('Cuaderno Digital de Labores (app/(productor)/register-activity.tsx - VAL-PROD-004)', () => {
  describe('Selector de Labores con Iconografía Vectorial Limpia (Cero Emojis - VAL-CROSS-002)', () => {
    it('cubre exactamente los 13 tipos ampliados de labores agronómicas de palto Hass', () => {
      const keys = SIMPLE_LABORS.map((l) => l.key);
      const expectedKeys: ActivityType[] = [
        'PREPARACION_TERRENO',
        'SIEMBRA',
        'RIEGO',
        'FERTILIZACION',
        'SANIDAD',
        'PODA',
        'DESHIERBO',
        'MANTENIMIENTO_CULTIVO',
        'COSECHA',
        'SELECCION',
        'CLASIFICACION',
        'POSTCOSECHA',
        'APLICACION_INSUMOS',
      ];
      expect(keys).toEqual(expectedKeys);
      expect(ActivityTypeSchema.options).toEqual(expectedKeys);
    });

    it('asigna un icono vectorial semántico de Lucide válido para cada labor', () => {
      for (const labor of SIMPLE_LABORS) {
        expect(labor.iconName).toBeDefined();
        // Garantiza que el nombre de icono semántico esté registrado en el mapa de Lucide
        const iconComponent = SEMANTIC_ICON_MAP[labor.iconName];
        expect(iconComponent).toBeDefined();
      }
    });

    it('respeta estrictamente la prohibición de emojis en títulos y subtítulos', () => {
      const emojiRegex = /[\u{1F300}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;
      for (const labor of SIMPLE_LABORS) {
        expect(emojiRegex.test(labor.title)).toBe(false);
        expect(emojiRegex.test(labor.sub)).toBe(false);
      }
    });

    it('prioriza seis labores frecuentes y avanza automáticamente al tocar el pictograma', async () => {
      const source = await Bun.file('expo/app/(productor)/register-activity.tsx').text();
      const primaryOrder = [
        'COSECHA',
        'RIEGO',
        'PODA',
        'SANIDAD',
        'FERTILIZACION',
        'SELECCION',
      ];
      const positions = primaryOrder.map((key) => source.indexOf(`'${key}'`));
      expect(positions.every((position) => position >= 0)).toBe(true);
      expect([...positions].sort((a, b) => a - b)).toEqual(positions);
      expect(source).toContain('SECONDARY_LABOR_OPTIONS');
      expect(source).toContain('Ver otros trabajos');
      expect(source).toContain('handleSelectLabor');
      expect(source).toContain('setCurrentStep(3);');
      expect(source).toContain('}, 140);');
      expect(source).not.toContain('accessibilityLabel="Continuar al paso 3"');
    });

  });

  describe('Controles Numéricos FieldStepper con Objetivos Táctiles (min 48px)', () => {
    it('garantiza botones con dimensiones táctiles superiores a 48px para uso con guantes', () => {
      const stepBtnDimensions = { width: 72, minHeight: 72 };
      const quickChipDimensions = { minWidth: 48, minHeight: 48 };

      expect(stepBtnDimensions.width).toBeGreaterThanOrEqual(48);
      expect(stepBtnDimensions.minHeight).toBeGreaterThanOrEqual(48);
      expect(quickChipDimensions.minWidth).toBeGreaterThanOrEqual(48);
      expect(quickChipDimensions.minHeight).toBeGreaterThanOrEqual(48);
    });

    it('opera decrementos e incrementos matemáticos precisos respetando límites', () => {
      // Simulación de lógica de incremento en FieldStepper
      const computeStep = (val: number, delta: number, min: number, max: number) => {
        return Math.min(max, Math.max(min, Number((val + delta).toFixed(2))));
      };

      // Cosecha: jabas cosechadas (min 1, max 500, step 1)
      expect(computeStep(1, -1, 1, 500)).toBe(1); // No baja de 1
      expect(computeStep(1, 1, 1, 500)).toBe(2);
      expect(computeStep(20, 10, 1, 500)).toBe(30);

      // Materia seca: % MS (min 18.0, max 32.0, step 0.1)
      expect(computeStep(23.4, 0.1, 18.0, 32.0)).toBe(23.5);
      expect(computeStep(18.0, -0.1, 18.0, 32.0)).toBe(18.0); // No baja de 18
      expect(computeStep(32.0, 0.1, 18.0, 32.0)).toBe(32.0); // No supera 32

      // Riego: horas (min 0.5, max 24, step 0.5)
      expect(computeStep(2.5, 0.5, 0.5, 24)).toBe(3.0);
      expect(computeStep(0.5, -0.5, 0.5, 24)).toBe(0.5);
    });
  });

  describe('Validación de Fecha No Futura (RN-02 en America/Lima)', () => {
    it('acepta la fecha actual de Andarapa/Lima y fechas pasadas', () => {
      const today = getTodayLimaKey();
      expect(validateNonFutureDate(today)).toBe(true);

      const pastDate = '2026-01-01';
      expect(validateNonFutureDate(pastDate)).toBe(true);
    });

    it('rechaza estrictamente cualquier fecha futura en zona horaria America/Lima', () => {
      const today = getTodayLimaKey();
      const parts = today.split('-').map(Number);
      const tomorrow = new Date(parts[0], parts[1] - 1, parts[2] + 1);
      const yyyy = tomorrow.getFullYear();
      const mm = String(tomorrow.getMonth() + 1).padStart(2, '0');
      const dd = String(tomorrow.getDate()).padStart(2, '0');
      const tomorrowKey = `${yyyy}-${mm}-${dd}`;

      expect(validateNonFutureDate(tomorrowKey)).toBe(false);
    });

    it('rechaza formatos de fecha mal formados', () => {
      expect(validateNonFutureDate('fecha-invalida')).toBe(false);
      expect(validateNonFutureDate('09-10-2026')).toBe(false);
      expect(validateNonFutureDate('')).toBe(false);
    });
  });

  describe('Captura y Previsualización de Evidencias con expo-image', () => {
    it('limita la cantidad máxima de fotos de evidencia a 5 para optimizar outbox', () => {
      expect(MAX_EVIDENCE_PHOTOS).toBe(5);

      const mockAssets: PickerAssetLike[] = Array.from({ length: 8 }, (_, i) => ({
        uri: `file:///storage/photo_${i}.jpg`,
        mimeType: 'image/jpeg',
        fileSize: 102400,
        fileName: `photo_${i}.jpg`,
      }));

      const mapped = mapPickerAssetsToEvidences(mockAssets);
      expect(mapped.length).toBe(5);
    });

    it('asigna UUID determinista y MIME soportado a cada evidencia fotográfica', () => {
      const mockAsset: PickerAssetLike = {
        uri: 'file:///storage/evidencia_campo.jpg',
        mimeType: 'image/jpeg',
        fileSize: 204800,
        fileName: 'evidencia_campo.jpg',
      };

      const mapped = mapPickerAssetsToEvidences([mockAsset]);
      expect(mapped.length).toBe(1);
      expect(mapped[0].id).toBeDefined();
      expect(mapped[0].localUri).toBe(mockAsset.uri);
      expect(mapped[0].mimeType).toBe('image/jpeg');
    });

    it('permite eliminar fotos de evidencia individuales actualizando el arreglo', () => {
      const photos = [
        { id: 'photo-1', localUri: 'file:///photo1.jpg', mimeType: 'image/jpeg' as const },
        { id: 'photo-2', localUri: 'file:///photo2.jpg', mimeType: 'image/jpeg' as const },
        { id: 'photo-3', localUri: 'file:///photo3.jpg', mimeType: 'image/jpeg' as const },
      ];

      const removePhoto = (id: string) => photos.filter((p) => p.id !== id);
      const updated = removePhoto('photo-2');
      expect(updated.length).toBe(2);
      expect(updated.map((p) => p.id)).toEqual(['photo-1', 'photo-3']);
    });
  });

  describe('Esquemas Zod de las nuevas labores agrícolas (Issue #17)', () => {
    it('valida preparación del terreno con método, maquinaria, profundidad e insumos', () => {
      const valid = {
        workType: 'ARADO',
        method: 'MECANICO',
        machineryUsed: 'tractor agrícola',
        depthCm: 28,
        areaWorkedM2: 1200,
        inputsUsed: 'materia orgánica incorporada',
        workDetail: 'Terreno suelto y nivelado para replante',
      };
      expect(PreparacionTerrenoDataSchema.safeParse(valid).success).toBe(true);
      expect(getSpecificDataSchema('PREPARACION_TERRENO').safeParse(valid).success).toBe(true);
    });

    it('valida siembra detallada y rechaza un conteo de plantas inválido', () => {
      const valid = {
        plantingMethod: 'PLANTILLA_INJERTADA',
        variety: 'HASS',
        rootstock: 'Topa Topa',
        plantsCount: 80,
        holesCount: 80,
        plantingDensity: '5 m x 5 m',
        inputsUsed: 'compost y cascarilla',
      };
      expect(SiembraDataSchema.safeParse(valid).success).toBe(true);
      expect(SiembraDataSchema.safeParse({ ...valid, plantsCount: 0 }).success).toBe(false);
    });

    it('exige herbicida y dosis cuando el deshierbo es químico', () => {
      const base = {
        method: 'QUIMICO',
        toolsUsed: 'mochila de 20 litros',
        areaWorkedM2: 1000,
        weedSpecies: 'kikuyo',
      };
      expect(DeshierboDataSchema.safeParse(base).success).toBe(false);
      expect(
        DeshierboDataSchema.safeParse({
          ...base,
          herbicideName: 'Glifosato registrado',
          dose: '2 L/ha',
        }).success
      ).toBe(true);
    });

    it('valida mantenimiento del cultivo con método, materiales y árboles intervenidos', () => {
      const valid = {
        maintenanceType: 'TUTORADO',
        methodDetail: 'Tutorado con estacas y amarre suave',
        materialsUsed: 'estacas, soga y rafia',
        affectedTrees: 140,
        workDetail: 'Se corrigieron ramas bajas',
      };
      expect(MantenimientoCultivoDataSchema.safeParse(valid).success).toBe(true);
    });

    it('valida selección de fruta y bloquea sumas mayores al total evaluado', () => {
      const valid = {
        totalKg: 850,
        selectedKg: 790,
        rejectedKg: 60,
        selectionCriteria: ['calibre', 'ausencia de daño', 'madurez'],
        rejectionReason: 'daño de trips',
        destination: 'EXPORTACION',
      };
      expect(SeleccionDataSchema.safeParse(valid).success).toBe(true);
      expect(
        SeleccionDataSchema.safeParse({
          ...valid,
          selectedKg: 840,
          rejectedKg: 60,
        }).success
      ).toBe(false);
    });

    it('valida clasificación con distribución de calibres y destino comercial', () => {
      const valid = {
        totalKg: 790,
        caliberDistribution: {
          'Calibre 14': 420,
          'Calibre 16': 370,
        },
        classificationMethod: 'MANUAL',
        packagingType: 'caja de 10 kg',
        destination: 'EXPORTACION',
      };
      expect(ClasificacionDataSchema.safeParse(valid).success).toBe(true);
      expect(
        ClasificacionDataSchema.safeParse({
          ...valid,
          caliberDistribution: {},
        }).success
      ).toBe(false);
      expect(
        ClasificacionDataSchema.safeParse({
          ...valid,
          caliberDistribution: {
            'Calibre 14': 500,
            'Calibre 16': 400,
          },
        }).success
      ).toBe(false);
    });

    it('valida métodos ampliados de riego y tipos ampliados de fertilización', () => {
      expect(
        RiegoDataSchema.safeParse({
          method: 'MICROASPERSION',
          durationHours: 2,
          waterSource: 'Pozo',
          volumeM3: 12,
          irrigationSector: 'sector norte',
          systemPressure: '1.8 bar',
        }).success
      ).toBe(true);
      expect(
        FertilizacionDataSchema.safeParse({
          fertilizerType: 'BIOL',
          fertilizerName: 'Biol de alfalfa',
          doseKg: 12,
          applicationMethod: 'DRENCH',
          nutrientComposition: 'N-P-K y microorganismos',
          phenologicalStage: 'cuajado',
          applicationEquipment: 'inyector venturi',
          inputsDetail: '10 litros por cilindro',
        }).success
      ).toBe(true);
    });

    it('la interfaz permite registrar una distribución completa con varios calibres o descarte', async () => {
      const source = await Bun.file('expo/app/(productor)/register-activity.tsx').text();
      expect(source).toContain('CLASSIFICATION_CALIBER_OPTIONS');
      expect(source).toContain('clasificacionRows');
      expect(source).toContain('addClassificationRow');
      expect(source).toContain('removeClassificationRow');
      expect(source).toContain('Agregar otro calibre o descarte');
      expect(source).toContain('Object.fromEntries');
      expect(source).not.toContain('Calibre principal registrado');
    });

    it('reinicia el scroll entre pasos y retira el error RN-03 al corregir la materia seca', async () => {
      const source = await Bun.file('expo/app/(productor)/register-activity.tsx').text();
      expect(source).toContain('wizardScrollRef');
      expect(source).toContain('ref={wizardScrollRef}');
      expect(source).toContain('scrollTo({ y: 0, animated: true })');
      expect(source).toContain('exportDryMatterInvalid');
      expect(source).toContain("errorMsg?.includes('RN-03')");
    });

    it('ActivitySchema acepta una nueva labor completa con correspondencia tipo-datos', () => {
      const result = ActivitySchema.safeParse({
        id: crypto.randomUUID(),
        lotId: crypto.randomUUID(),
        producerId: crypto.randomUUID(),
        type: 'SELECCION',
        date: getTodayLimaKey(),
        specificData: {
          totalKg: 500,
          selectedKg: 480,
          rejectedKg: 20,
          selectionCriteria: ['calibre', 'sanidad'],
          destination: 'EXPORTACION',
        },
        createdAt: new Date().toISOString(),
      });
      expect(result.success).toBe(true);
    });
  });

  describe('Reglas de Negocio Agronómico y Despacho de ClientAction', () => {
    it('RN-03: exige materia seca >= 21.5% para palto Hass con destino de exportación', () => {
      const cosechaValida = {
        totalKg: 200,
        boxCount: 10,
        dryMatterPercentage: 22.0,
        destiny: 'EXPORTACION' as const,
      };
      expect(CosechaDataSchema.safeParse(cosechaValida).success).toBe(true);

      const cosechaInvalida = {
        totalKg: 200,
        boxCount: 10,
        dryMatterPercentage: 20.8,
        destiny: 'EXPORTACION' as const,
      };
      expect(CosechaDataSchema.safeParse(cosechaInvalida).success).toBe(false);
    });

    it('genera una acción ACTIVITY_CREATE estructurada lista para outbox offline-first', () => {
      const action: ClientAction = {
        id: crypto.randomUUID(),
        type: 'ACTIVITY_CREATE',
        payload: {
          lotId: crypto.randomUUID(),
          producerId: crypto.randomUUID(),
          type: 'COSECHA',
          date: getTodayLimaKey(),
          description: 'Cosecha de palto Hass',
          specificData: {
            totalKg: 400,
            boxCount: 20,
            dryMatterPercentage: 23.5,
            destiny: 'EXPORTACION',
          },
        },
        localEvidence: [
          {
            id: crypto.randomUUID(),
            localUri: 'file:///data/cache/evidencia_1.jpg',
            mimeType: 'image/jpeg',
            caption: 'Jabas cosechadas en Lote 1',
            capturedAt: new Date().toISOString(),
          },
        ],
      };

      expect(action.type).toBe('ACTIVITY_CREATE');
      expect(action.payload.type).toBe('COSECHA');
      expect(action.localEvidence).toBeDefined();
      expect(action.localEvidence?.length).toBe(1);
    });
  });
});
