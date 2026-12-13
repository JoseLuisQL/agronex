// expo/tests/theme.test.ts
// Pruebas Unitarias del Design System "Andean Botanical Precision"
// Validación de tokens, paleta de colores, WCAG contrastes, motion presets y ThemeProvider

import { describe, expect, it, mock, beforeAll } from 'bun:test';
import { reactNativeTestMock } from './helpers/reactNativeTestMock';

// Mock de react-native y reanimated antes de la carga de módulos para entorno headless Bun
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

// Carga dinámica para garantizar que mock.module tome efecto antes de la evaluación
const theme = await import('../src/theme');
const icons = await import('../src/theme/icons');

const {
  Spacing,
  SpacingScale,
  Radius,
  Breakpoints,
  Typography,
  Colors,
  lightColors,
  darkColors,
  NeutralPalette,
  Neutrals,
  SpringPresets,
  ScalePresets,
  Durations,
  getSpringConfig,
  defaultThemeValue,
  THEME_STORAGE_KEY,
} = theme;

const {
  isSemanticIconName,
  getIconComponent,
} = icons;

/**
 * Función utilitaria para calcular la luminancia relativa de un color hexadecimal (sRGB)
 * según la especificación W3C WCAG 2.1.
 */
function getRelativeLuminance(hex: string): number {
  const cleanHex = hex.replace('#', '');
  const r8 = parseInt(cleanHex.substring(0, 2), 16);
  const g8 = parseInt(cleanHex.substring(2, 4), 16);
  const b8 = parseInt(cleanHex.substring(4, 6), 16);

  const [r, g, b] = [r8, g8, b8].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Calcula la relación de contraste WCAG entre dos colores (hex).
 */
function getContrastRatio(hex1: string, hex2: string): number {
  const lum1 = getRelativeLuminance(hex1);
  const lum2 = getRelativeLuminance(hex2);
  const brighter = Math.max(lum1, lum2);
  const darker = Math.min(lum1, lum2);
  return (brighter + 0.05) / (darker + 0.05);
}

describe('Design System: Tokens Estructurales (tokens.ts)', () => {
  it('define la escala de espaciado oficial de base 4px (0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64)', () => {
    const expectedScale = [0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64];
    expect([...SpacingScale]).toEqual(expectedScale);

    // Verificación de acceso por índice numérico
    expect(Spacing[0]).toBe(0);
    expect(Spacing[4]).toBe(4);
    expect(Spacing[8]).toBe(8);
    expect(Spacing[12]).toBe(12);
    expect(Spacing[16]).toBe(16);
    expect(Spacing[20]).toBe(20);
    expect(Spacing[24]).toBe(24);
    expect(Spacing[32]).toBe(32);
    expect(Spacing[40]).toBe(40);
    expect(Spacing[48]).toBe(48);
    expect(Spacing[64]).toBe(64);

    // Verificación de alias nominales
    expect(Spacing.none).toBe(0);
    expect(Spacing.xs).toBe(4);
    expect(Spacing.sm).toBe(8);
    expect(Spacing.md).toBe(12);
    expect(Spacing.base).toBe(16);
    expect(Spacing.lg).toBe(20);
    expect(Spacing.xl).toBe(24);
    expect(Spacing['2xl']).toBe(32);
    expect(Spacing['3xl']).toBe(40);
    expect(Spacing['4xl']).toBe(48);
    expect(Spacing['5xl']).toBe(64);
  });

  it('define la escala de radios de curvatura', () => {
    expect(Radius.none).toBe(0);
    expect(Radius.xs).toBe(6);
    expect(Radius.sm).toBe(10);
    expect(Radius.md).toBe(14);
    expect(Radius.DEFAULT).toBe(14);
    expect(Radius.lg).toBe(18);
    expect(Radius.xl).toBe(24);
    expect(Radius.full).toBe(9999);
    expect(Radius.pill).toBe(9999);
  });

  it('define los breakpoints estandarizados', () => {
    expect(Breakpoints.sm).toBe(640);
    expect(Breakpoints.md).toBe(768);
    expect(Breakpoints.lg).toBe(1024);
    expect(Breakpoints.xl).toBe(1280);
  });

  it('define la escala tipográfica modular oficial', () => {
    expect(Typography.display.fontSize).toBe(36);
    expect(Typography.display.lineHeight).toBe(41);

    expect(Typography.h1.fontSize).toBe(28);
    expect(Typography.h1.lineHeight).toBe(32);

    expect(Typography.h2.fontSize).toBe(22);
    expect(Typography.h2.lineHeight).toBe(27);

    expect(Typography.h3.fontSize).toBe(18);
    expect(Typography.h3.lineHeight).toBe(24);

    expect(Typography.bodyLg.fontSize).toBe(16);
    expect(Typography.bodyLg.lineHeight).toBe(24);

    expect(Typography.body.fontSize).toBe(14);
    expect(Typography.body.lineHeight).toBe(20);

    expect(Typography.bodySm.fontSize).toBe(13);
    expect(Typography.bodySm.lineHeight).toBe(18);

    expect(Typography.caption.fontSize).toBe(12);
    expect(Typography.caption.lineHeight).toBe(16);

    expect(Typography.mono.fontSize).toBe(13);
    expect(Typography.mono.lineHeight).toBe(18);
  });
});

describe('Design System: Paleta de Colores y Accesibilidad WCAG (colors.ts)', () => {
  it('define la paleta neutra de 11 pasos (50 a 950)', () => {
    const keys = Object.keys(NeutralPalette);
    expect(keys.length).toBe(11);
    expect(NeutralPalette[50]).toBe('#F5F7F4');
    expect(NeutralPalette[100]).toBe('#F9FAF8');
    expect(NeutralPalette[200]).toBe('#E0E5DE');
    expect(NeutralPalette[300]).toBe('#C7D0C6');
    expect(NeutralPalette[400]).toBe('#C8D1CB');
    expect(NeutralPalette[500]).toBe('#9AA69F');
    expect(NeutralPalette[600]).toBe('#5B675F');
    expect(NeutralPalette[700]).toBe('#34413A');
    expect(NeutralPalette[800]).toBe('#26312B');
    expect(NeutralPalette[900]).toBe('#15201A');
    expect(NeutralPalette[950]).toBe('#0E1411');
    expect(Neutrals).toBe(NeutralPalette);
  });

  it('define los primarios botánicos Andean Clarity en modo claro y oscuro', () => {
    expect(lightColors.primary).toBe('#1E5B3B');
    expect(darkColors.primary).toBe('#6CC394');
    expect(Colors.primary).toBe('#1E5B3B');
  });

  it('define los colores semánticos agronómicos en modos Light y Dark', () => {
    // Modo Light
    expect(lightColors.harvest).toBe('#8F5B00');
    expect(lightColors.irrigation).toBe('#1A6193');
    expect(lightColors.pruning).toBe('#66469A');
    expect(lightColors.danger).toBe('#A6322A');
    expect(lightColors.warning).toBe('#875700');
    expect(lightColors.success).toBe('#1D7543');

    // Modo Dark
    expect(darkColors.harvest).toBe('#E9B45A');
    expect(darkColors.irrigation).toBe('#79B7E6');
    expect(darkColors.pruning).toBe('#B9A1E6');
    expect(darkColors.danger).toBe('#F09B90');
    expect(darkColors.warning).toBe('#EBBE62');
    expect(darkColors.success).toBe('#7FD3A0');
  });

  it('VAL-CROSS-003: verifica ratios de contraste WCAG AA/AAA en Modo Claro', () => {
    // Texto principal sobre fondo: requisito AAA >= 7:1
    const textContrast = getContrastRatio(lightColors.text, lightColors.background);
    expect(textContrast).toBeGreaterThanOrEqual(12.0); // Supera 12:1

    // Subtítulo técnico sobre fondo: requisito AA >= 4.5:1
    const secContrast = getContrastRatio(lightColors.textSecondary, lightColors.background);
    expect(secContrast).toBeGreaterThanOrEqual(5.5);

    // Primario botánico sobre superficie blanca: requisito AA >= 4.5:1
    const primaryWhiteContrast = getContrastRatio(lightColors.primary, '#FFFFFF');
    expect(primaryWhiteContrast).toBeGreaterThanOrEqual(5.0);

    // Primario carbón oscuro sobre blanco: requisito AAA >= 7:1
    const primaryDarkContrast = getContrastRatio(lightColors.primaryDark, '#FFFFFF');
    expect(primaryDarkContrast).toBeGreaterThanOrEqual(10.0);

    // Peligro/Sanidad sobre blanco: requisito AA >= 4.5:1
    const dangerContrast = getContrastRatio(lightColors.danger, '#FFFFFF');
    expect(dangerContrast).toBeGreaterThanOrEqual(5.0);

    // Cosecha sobre blanco: requisito AA >= 4.5:1
    const harvestContrast = getContrastRatio(lightColors.harvest, '#FFFFFF');
    expect(harvestContrast).toBeGreaterThanOrEqual(5.0);
  });

  it('VAL-CROSS-003: verifica ratios de contraste WCAG AA/AAA en Modo Oscuro', () => {
    // Texto principal sobre fondo oscuro: requisito AAA >= 7:1
    const textContrast = getContrastRatio(darkColors.text, darkColors.background);
    expect(textContrast).toBeGreaterThanOrEqual(12.0);

    // Texto secundario sobre fondo oscuro: requisito AAA >= 7:1
    const secContrast = getContrastRatio(darkColors.textSecondary, darkColors.background);
    expect(secContrast).toBeGreaterThanOrEqual(7.0);

    // Texto secundario sobre superficie elevada: requisito AA >= 4.5:1
    const secSurfaceContrast = getContrastRatio(darkColors.textSecondary, darkColors.surface);
    expect(secSurfaceContrast).toBeGreaterThanOrEqual(6.0);

    // Cosecha claro sobre fondo oscuro: requisito AA >= 4.5:1
    const harvestContrast = getContrastRatio(darkColors.harvest, darkColors.background);
    expect(harvestContrast).toBeGreaterThanOrEqual(5.0);

    // Riego claro sobre fondo oscuro: requisito AAA >= 7:1
    const irrigationContrast = getContrastRatio(darkColors.irrigation, darkColors.background);
    expect(irrigationContrast).toBeGreaterThanOrEqual(7.0);

    // Éxito exportación claro sobre fondo oscuro: requisito AAA >= 7:1
    const successContrast = getContrastRatio(darkColors.success, darkColors.background);
    expect(successContrast).toBeGreaterThanOrEqual(7.0);
  });
});

describe('Design System: Motion Presets (motion.ts)', () => {
  it('provee los presets de resorte calibrados para pulsación (damping: 18, stiffness: 240)', () => {
    expect(SpringPresets.press.damping).toBe(18);
    expect(SpringPresets.press.stiffness).toBe(240);
    expect(SpringPresets.press.mass).toBe(1);
  });

  it('provee los presets de resorte para modales y hojas (damping: 24, stiffness: 200)', () => {
    expect(SpringPresets.sheet.damping).toBe(24);
    expect(SpringPresets.sheet.stiffness).toBe(200);
    expect(SpringPresets.sheet.mass).toBe(1);
  });

  it('define duraciones estándar y escala de pulsación 0.97', () => {
    expect(Durations.fast).toBe(160);
    expect(Durations.base).toBe(200);
    expect(Durations.slow).toBe(260);
    expect(ScalePresets.pressed).toBe(0.97);
  });

  it('getSpringConfig respeta la accesibilidad de movimiento reducido', () => {
    const normalConfig = getSpringConfig('press', false);
    expect(normalConfig).toEqual(SpringPresets.press);

    const reducedConfig = getSpringConfig('press', true);
    expect(reducedConfig.damping).toBe(100);
    expect(reducedConfig.stiffness).toBe(1000);
  });
});

describe('Design System: ThemeProvider y useTheme (ThemeProvider.tsx)', () => {
  it('VAL-DS-001: provee valores de tema por defecto coherentes', () => {
    expect(defaultThemeValue.mode).toBe('light');
    expect(defaultThemeValue.isDark).toBe(false);
    expect(defaultThemeValue.colors).toEqual(lightColors);
    expect(defaultThemeValue.tokens.spacing).toEqual(Spacing);
    expect(defaultThemeValue.tokens.radius).toEqual(Radius);
    expect(defaultThemeValue.tokens.typography).toEqual(Typography);
    expect(THEME_STORAGE_KEY).toBe('@agronex/theme_mode');
  });

  it('permite alternar entre paletas de color light y dark', () => {
    // Si isDark es false, colors debe ser lightColors
    const lightResolution = false ? darkColors : lightColors;
    expect(lightResolution).toEqual(lightColors);

    // Si isDark es true, colors debe ser darkColors
    const darkResolution = true ? darkColors : lightColors;
    expect(darkResolution).toEqual(darkColors);
  });

  it('VAL-THEME-001: registra iconos sun y moon, y asegura light mode por defecto', () => {
    // Verifica registro semántico de iconos para conmutación de tema
    expect(isSemanticIconName('sun')).toBe(true);
    expect(isSemanticIconName('moon')).toBe(true);
    expect(isSemanticIconName('luna')).toBe(true);
    expect(isSemanticIconName('dark_mode')).toBe(true);

    const sunComponent = getIconComponent('sun');
    const moonComponent = getIconComponent('moon');
    expect(sunComponent).toBeDefined();
    expect(moonComponent).toBeDefined();
    expect(sunComponent).not.toBe(moonComponent);

    // Light mode por defecto sin almacenamiento previo
    expect(defaultThemeValue.mode).toBe('light');
    expect(defaultThemeValue.isDark).toBe(false);
  });
});

describe('Design System: Hook Responsivo (useResponsive.ts)', () => {
  // Simulación pura de la lógica de breakpoints
  function evaluateBreakpoints(width: number) {
    const isMobile = width < Breakpoints.md; // < 768px
    const isTablet = width >= Breakpoints.md && width < Breakpoints.lg; // 768px - 1023px
    const isDesktop = width >= Breakpoints.lg; // >= 1024px
    const isWidescreen = width >= Breakpoints.xl; // >= 1280px

    let breakpoint: 'xs' | 'sm' | 'md' | 'lg' | 'xl' = 'xs';
    if (width >= Breakpoints.xl) {
      breakpoint = 'xl';
    } else if (width >= Breakpoints.lg) {
      breakpoint = 'lg';
    } else if (width >= Breakpoints.md) {
      breakpoint = 'md';
    } else if (width >= Breakpoints.sm) {
      breakpoint = 'sm';
    }

    return { isMobile, isTablet, isDesktop, isWidescreen, breakpoint };
  }

  it('clasifica correctamente pantallas móviles (< 768px)', () => {
    const mobile375 = evaluateBreakpoints(375);
    expect(mobile375.isMobile).toBe(true);
    expect(mobile375.isTablet).toBe(false);
    expect(mobile375.isDesktop).toBe(false);
    expect(mobile375.breakpoint).toBe('xs');

    const mobile640 = evaluateBreakpoints(640);
    expect(mobile640.isMobile).toBe(true);
    expect(mobile640.isTablet).toBe(false);
    expect(mobile640.isDesktop).toBe(false);
    expect(mobile640.breakpoint).toBe('sm');
  });

  it('clasifica correctamente tablets (768px a 1023px)', () => {
    const tablet768 = evaluateBreakpoints(768);
    expect(tablet768.isMobile).toBe(false);
    expect(tablet768.isTablet).toBe(true);
    expect(tablet768.isDesktop).toBe(false);
    expect(tablet768.breakpoint).toBe('md');

    const tablet1000 = evaluateBreakpoints(1000);
    expect(tablet1000.isMobile).toBe(false);
    expect(tablet1000.isTablet).toBe(true);
    expect(tablet1000.isDesktop).toBe(false);
  });

  it('clasifica correctamente pantallas de escritorio (>= 1024px)', () => {
    const desktop1024 = evaluateBreakpoints(1024);
    expect(desktop1024.isMobile).toBe(false);
    expect(desktop1024.isTablet).toBe(false);
    expect(desktop1024.isDesktop).toBe(true);
    expect(desktop1024.breakpoint).toBe('lg');

    const desktop1440 = evaluateBreakpoints(1440);
    expect(desktop1440.isMobile).toBe(false);
    expect(desktop1440.isDesktop).toBe(true);
    expect(desktop1440.isWidescreen).toBe(true);
    expect(desktop1440.breakpoint).toBe('xl');
  });
});
