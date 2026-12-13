// expo/tests/icons.test.ts
// AGRONEX Enterprise Agritech OS - Pruebas Unitarias del Sistema Unificado de Iconografía
// Verificación de VAL-DS-002 y VAL-CROSS-002: Lucide Vectorial, Trazo Constante 1.5, Cero Emojis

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
const {
  Icon,
  STANDARD_STROKE_WIDTH,
  SEMANTIC_ICON_MAP,
  FALLBACK_ICON,
  getIconComponent,
  isSemanticIconName,
  resolveIconSize,
  normalizeSemanticIconName,
  IconSizes,
  IconTokens,
  lightColors,
  darkColors,
} = await import('../src/theme');

const { AgroIcon, AGRO_DEFAULT_COLORS } = await import('../src/components/AgroIcon');
const IconsCollection = await import('../src/components/icons');

describe('VAL-DS-002: Sistema Unificado de Iconografía Vectorial (Lucide React Native)', () => {
  it('garantiza que STANDARD_STROKE_WIDTH es constante en 1.5', () => {
    expect(STANDARD_STROKE_WIDTH).toBe(1.5);
    expect(IconTokens.strokeWidth).toBe(1.5);
  });

  it('acepta todos los nombres semánticos primarios requeridos', () => {
    const requiredSemanticNames = [
      'home',
      'search',
      'lot',
      'harvest',
      'irrigation',
      'pruning',
      'pest',
      'sync',
      'settings',
      'chevron',
    ];

    for (const name of requiredSemanticNames) {
      expect(isSemanticIconName(name)).toBe(true);
      const Component = getIconComponent(name);
      expect(Component).toBeDefined();
      expect(typeof Component).toBe('object'); // React.forwardRef object
    }
  });

  it('resuelve correctamente las variantes direccionales de chevron', () => {
    const chevronRight = getIconComponent('chevron', 'right');
    const chevronLeft = getIconComponent('chevron', 'left');
    const chevronUp = getIconComponent('chevron', 'up');
    const chevronDown = getIconComponent('chevron', 'down');

    expect(chevronRight).toBeDefined();
    expect(chevronLeft).toBeDefined();
    expect(chevronUp).toBeDefined();
    expect(chevronDown).toBeDefined();

    // Las variantes direccionales deben ser componentes distintos
    expect(chevronRight).not.toBe(chevronLeft);
    expect(chevronUp).not.toBe(chevronDown);

    // Mapeo semántico directo por guión o guión bajo
    expect(getIconComponent('chevron-right')).toBe(chevronRight);
    expect(getIconComponent('chevron_left')).toBe(chevronLeft);
    expect(getIconComponent('chevron-up')).toBe(chevronUp);
    expect(getIconComponent('chevron_down')).toBe(chevronDown);
  });

  it('soporta la terminología agronómica oficial de campo y labores de palto Hass', () => {
    const agronomicTerms = [
      'cosecha',
      'riego',
      'poda',
      'sanidad',
      'fertilizacion',
      'fertilizer',
      'postcosecha',
      'postharvest',
      'insumos',
      'supplies',
      'arbol_palto',
      'palta_fruto',
      'parcela',
      'productor',
      'investigacion',
      'spss',
      'lote_qr',
      'qr',
      'offline_sync',
    ];

    for (const term of agronomicTerms) {
      expect(isSemanticIconName(term)).toBe(true);
      const Component = getIconComponent(term);
      expect(Component).toBeDefined();
    }
  });

  it('normaliza nombres con mayúsculas, espacios y variaciones tipográficas', () => {
    expect(normalizeSemanticIconName('  HARVEST  ')).toBe('harvest');
    expect(getIconComponent('  HARVEST  ')).toBe(getIconComponent('harvest'));
    expect(getIconComponent('Irrigation')).toBe(getIconComponent('irrigation'));
    expect(getIconComponent('LOTE_QR')).toBe(getIconComponent('lote_qr'));
  });

  it('integra tokens de tamaño con la escala oficial (IconSizes)', () => {
    expect(resolveIconSize('xs')).toBe(14);
    expect(resolveIconSize('sm')).toBe(16);
    expect(resolveIconSize('md')).toBe(20);
    expect(resolveIconSize('base')).toBe(24);
    expect(resolveIconSize('lg')).toBe(28);
    expect(resolveIconSize('xl')).toBe(32);
    expect(resolveIconSize('2xl')).toBe(40);

    // Valor numérico directo
    expect(resolveIconSize(18)).toBe(18);
    expect(resolveIconSize(64)).toBe(64);

    // Default sin parámetro
    expect(resolveIconSize()).toBe(24);
  });

  it('renderiza elemento React con strokeWidth constante 1.5 por defecto', () => {
    const element: any = React.createElement(Icon, { name: 'harvest' });
    expect(element).toBeDefined();
    expect(element.type).toBe(Icon);
    expect(element.props.name).toBe('harvest');

    // Al evaluar directamente el renderizado del componente
    const rendered: any = (Icon as any).render(
      { name: 'harvest' },
      null
    );

    expect(rendered).toBeDefined();
    expect(rendered.props.strokeWidth).toBe(1.5);
    expect(rendered.props.size).toBe(24);
    expect(rendered.props.accessibilityRole).toBe('image');
    expect(rendered.props.accessibilityLabel).toBe('Icono harvest');
  });

  it('permite sobrescribir el tamaño mediante token o número directo', () => {
    const renderedToken: any = (Icon as any).render(
      { name: 'irrigation', size: 'lg' },
      null
    );
    expect(renderedToken.props.size).toBe(28);

    const renderedNum: any = (Icon as any).render(
      { name: 'irrigation', size: 36 },
      null
    );
    expect(renderedNum.props.size).toBe(36);
  });

  it('integra colores semánticos con la paleta activa del tema', () => {
    const renderedHarvest: any = (Icon as any).render(
      { name: 'harvest', color: 'harvest' },
      null
    );
    expect(renderedHarvest.props.color).toBe(lightColors.harvest);

    const renderedPrimary: any = (Icon as any).render(
      { name: 'lot', color: 'primary' },
      null
    );
    expect(renderedPrimary.props.color).toBe(lightColors.primary);

    const renderedDanger: any = (Icon as any).render(
      { name: 'pest', color: 'danger' },
      null
    );
    expect(renderedDanger.props.color).toBe(lightColors.danger);

    // Color CSS directo
    const renderedCustom: any = (Icon as any).render(
      { name: 'sync', color: '#123456' },
      null
    );
    expect(renderedCustom.props.color).toBe('#123456');

    // Color por defecto toma text de la paleta activa
    const renderedDefault: any = (Icon as any).render(
      { name: 'home' },
      null
    );
    expect(renderedDefault.props.color).toBe(lightColors.text);
  });
});

describe('VAL-CROSS-002: Prohibición Estricta de Emojis en el Sistema de Iconos', () => {
  const emojiRegex = /[\u{1F300}-\u{1F5FF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;

  it('asegura que ninguna clave del mapa semántico contiene caracteres emoji', () => {
    const keys = Object.keys(SEMANTIC_ICON_MAP);
    for (const key of keys) {
      expect(emojiRegex.test(key)).toBe(false);
    }
  });

  it('asegura que el icono de contingencia (fallback) es un vector Lucide sin emojis', () => {
    expect(FALLBACK_ICON).toBeDefined();
    expect(typeof FALLBACK_ICON).toBe('object');
    expect(FALLBACK_ICON.displayName).toBe('CircleAlert');

    const fallbackComponent = getIconComponent('icono_inexistente_xyz');
    expect(fallbackComponent).toBe(FALLBACK_ICON);
  });

  it('asegura que no se genera ningún texto con emojis en las etiquetas de accesibilidad', () => {
    const allNames = ['home', 'harvest', 'riego', 'poda', 'sanidad', 'unknown_key'];
    for (const name of allNames) {
      const rendered: any = (Icon as any).render({ name }, null);
      expect(emojiRegex.test(rendered.props.accessibilityLabel)).toBe(false);
    }
  });
});

describe('Compatibilidad Retroactiva y Reemplazo de Bitmaps PNG (AgroIcon y Colección)', () => {
  it('AgroIcon renderiza el componente Icon con strokeWidth constante 1.5 en lugar de imágenes PNG', () => {
    const renderedAgro: any = AgroIcon({ name: 'cosecha', size: 32 });
    expect(renderedAgro).toBeDefined();
    expect(renderedAgro.type).toBe(Icon);
    expect(renderedAgro.props.name).toBe('cosecha');
    expect(renderedAgro.props.size).toBe(32);
    expect(renderedAgro.props.strokeWidth).toBe(1.5);
    expect(renderedAgro.props.color).toBe('harvest');
  });

  it('asigna colores semánticos agronómicos por defecto en AgroIcon', () => {
    expect(AGRO_DEFAULT_COLORS.cosecha).toBe('harvest');
    expect(AGRO_DEFAULT_COLORS.riego).toBe('irrigation');
    expect(AGRO_DEFAULT_COLORS.fertilizacion).toBe('fertilizacion');
    expect(AGRO_DEFAULT_COLORS.poda).toBe('pruning');
    expect(AGRO_DEFAULT_COLORS.sanidad).toBe('danger');
    expect(AGRO_DEFAULT_COLORS.postcosecha).toBe('postcosecha');
    expect(AGRO_DEFAULT_COLORS.arbol_palto).toBe('primary');
    expect(AGRO_DEFAULT_COLORS.palta_fruto).toBe('primary');
    expect(AGRO_DEFAULT_COLORS.parcela).toBe('primary');
    expect(AGRO_DEFAULT_COLORS.lote_qr).toBe('primary');
  });

  it('todos los iconos especializados de la colección utilizan Icon con strokeWidth 1.5', () => {
    const iconsToTest = [
      { comp: IconsCollection.HarvestCrateIcon, expectedName: 'cosecha', expectedColor: 'harvest' },
      { comp: IconsCollection.DripIrrigationIcon, expectedName: 'riego', expectedColor: 'irrigation' },
      { comp: IconsCollection.PruningShearsIcon, expectedName: 'poda', expectedColor: 'pruning' },
      { comp: IconsCollection.PestInspectionIcon, expectedName: 'sanidad', expectedColor: 'danger' },
      { comp: IconsCollection.BiolFertilizerIcon, expectedName: 'fertilizacion', expectedColor: 'fertilizacion' },
      { comp: IconsCollection.PostcosechaIcon, expectedName: 'postcosecha', expectedColor: 'postcosecha' },
      { comp: IconsCollection.InsumosIcon, expectedName: 'insumos', expectedColor: 'fertilizacion' },
      { comp: IconsCollection.AvocadoTreeIcon, expectedName: 'arbol_palto', expectedColor: 'primary' },
      { comp: IconsCollection.AvocadoFruitIcon, expectedName: 'palta_fruto', expectedColor: 'primary' },
      { comp: IconsCollection.ParcelaIcon, expectedName: 'parcela', expectedColor: 'primary' },
      { comp: IconsCollection.QrPassportIcon, expectedName: 'lote_qr', expectedColor: 'primary' },
      { comp: IconsCollection.ProductorIcon, expectedName: 'productor', expectedColor: 'primary' },
      { comp: IconsCollection.InvestigacionIcon, expectedName: 'investigacion', expectedColor: 'info' },
      { comp: IconsCollection.OfflineShieldIcon, expectedName: 'sync', expectedColor: 'primary' },
    ];

    for (const { comp, expectedName, expectedColor } of iconsToTest) {
      const rendered: any = comp({ size: 24 });
      expect(rendered).toBeDefined();
      expect(rendered.type).toBe(Icon);
      expect(rendered.props.name).toBe(expectedName);
      expect(rendered.props.strokeWidth).toBe(1.5);
      expect(rendered.props.color).toBe(expectedColor);
    }
  });
});
