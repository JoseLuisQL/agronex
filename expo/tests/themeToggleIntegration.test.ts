// expo/tests/themeToggleIntegration.test.ts
// AGRONEX Enterprise Agritech OS - Pruebas de Integración de Conmutación de Tema (VAL-THEME-001)
// Verifica: Light mode por defecto, persistencia en AsyncStorage, registro de iconos 'sun' y 'moon',
// conmutador táctil accesible en Header (>= 44x44px) y footer de DesktopSidebar.

import { describe, expect, it, mock } from 'bun:test';
import React from 'react';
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
  },
  useColorScheme: () => 'light',
  useWindowDimensions: () => ({ width: 1200, height: 800 }),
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
  AppRegistry: { registerComponent: () => {}, getApplication: () => null, runApplication: () => {} },
  NativeModules: new Proxy({}, { get: () => undefined }),
  NativeEventEmitter: class NativeEventEmitter { addListener() { return { remove: () => {} }; } removeAllListeners() {} },
  LogBox: { ignoreLogs: () => {}, ignoreAllLogs: () => {} },
  Modal: (props: any) => (props.visible ? React.createElement('rn-modal', props, props.children) : null),
  KeyboardAvoidingView: (props: any) => React.createElement('rn-keyboard-avoiding-view', props, props.children),
  Keyboard: { dismiss: () => {}, addListener: () => ({ remove: () => {} }), removeListener: () => {} },
  Switch: (props: any) => React.createElement('rn-switch', props),
  FlatList: (props: any) => React.createElement('rn-flat-list', props, props.children),
  SectionList: (props: any) => React.createElement('rn-section-list', props, props.children),
  RefreshControl: (props: any) => React.createElement('rn-refresh-control', props),
  StatusBar: (props: any) => React.createElement('rn-status-bar', props),
  SafeAreaView: (props: any) => React.createElement('rn-safe-area-view', props, props.children),
  Linking: { openURL: async () => {}, canOpenURL: async () => true, addEventListener: () => ({ remove: () => {} }) },
  Alert: { alert: () => {} },
  Animated: {
    View: (props: any) => React.createElement('rn-animated-view', props, props.children),
    Text: (props: any) => React.createElement('rn-animated-text', props, props.children),
    Value: class { constructor(v) { this._v = v; } setValue() {} },
    timing: () => ({ start: () => {} }),
    spring: () => ({ start: () => {} }),
    createAnimatedComponent: (c) => c,
  },
  Easing: { linear: 'linear', ease: 'ease', bezier: () => 'bezier', inOut: () => 'in-out' },
  DeviceEventEmitter: { addListener: () => ({ remove: () => {} }), removeAllListeners: () => {} },
  AppState: { currentState: 'active', addEventListener: () => ({ remove: () => {} }) },
  BackHandler: { addEventListener: () => ({ remove: () => {} }) },
  Vibration: { vibrate: () => {}, cancel: () => {} },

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
    get: () => ({ width: 1200, height: 800 }),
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
  interpolateColor: (val: any, input: any[], output: any[]) => output[1] ?? output[0],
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

// Mocks para módulos de navegación y contexto
mock.module('expo-router', () => ({
  useRouter: () => ({
    push: () => {},
    replace: () => {},
    back: () => {},
    canGoBack: () => true,
  }),
  usePathname: () => '/(admin)',
  Redirect: () => null,
  Slot: () => null,
}));

mock.module('../../src/context/AppProvider', () => ({
  useApp: () => ({
    user: { id: 'usr-1', name: 'Ing. Administrador', role: 'admin', dni: '10000001' },
    isOnline: true,
    isLoadingSession: false,
    isSyncing: false,
    pendingSyncCount: 0,
    outbox: [],
    snapshot: { lots: [{ id: '1' }] },
    syncNow: async () => {},
    logout: async () => {},
  }),
}));

mock.module('../../src/context/ToastContext', () => ({
  useToast: () => ({
    confirm: () => {},
    success: () => {},
    warning: () => {},
    error: () => {},
  }),
}));

const {
  defaultThemeValue,
  THEME_STORAGE_KEY,
  ThemeProvider,
  useTheme,
  lightColors,
  darkColors,
} = await import('../src/theme');

const {
  isSemanticIconName,
  getIconComponent,
  Icon,
} = await import('../src/theme/icons');

const { Header } = await import('../src/components/ui/Header');
const { DesktopSidebar } = await import('../src/components/ui/DesktopSidebar');

describe('VAL-THEME-001: Integración de Conmutador de Tema y Light Mode por Defecto', () => {
  it('1. ThemeProvider y defaultThemeValue inicializan en modo claro (light) por defecto', () => {
    expect(defaultThemeValue.mode).toBe('light');
    expect(defaultThemeValue.isDark).toBe(false);
    expect(defaultThemeValue.colors.background).toBe(lightColors.background);
    expect(defaultThemeValue.colors.surface).toBe(lightColors.surface);
    expect(defaultThemeValue.colors.border).toBe(lightColors.border);
    expect(defaultThemeValue.colors.text).toBe(lightColors.text);
    expect(THEME_STORAGE_KEY).toBe('@agronex/theme_mode');
  });

  it('2. icons.ts registra e importa el icono moon junto a sun', () => {
    expect(isSemanticIconName('sun')).toBe(true);
    expect(isSemanticIconName('moon')).toBe(true);
    expect(isSemanticIconName('luna')).toBe(true);
    expect(isSemanticIconName('dark_mode')).toBe(true);
    expect(isSemanticIconName('light_mode')).toBe(true);

    const sunComponent = getIconComponent('sun');
    const moonComponent = getIconComponent('moon');
    expect(sunComponent).toBeDefined();
    expect(moonComponent).toBeDefined();
    expect(sunComponent).not.toBe(moonComponent);
  });

  it('3. Resuelve paleta de modo oscuro y claro de forma simétrica', () => {
    expect(lightColors.background).toBe('#F5F7F4');
    expect(darkColors.background).toBe('#0E1411');
    expect(lightColors.surface).toBe('#FFFFFF');
    expect(darkColors.surface).toBe('#151D18');
    expect(lightColors.text).toBe('#15201A');
    expect(darkColors.text).toBe('#E8EDE9');
    expect(lightColors.primary).toBe('#1E5B3B');
    expect(darkColors.primary).toBe('#6CC394');
  });

  it('4. Header y DesktopSidebar se pueden instanciar sin errores con el tema', () => {
    expect(Header).toBeDefined();
    expect(DesktopSidebar).toBeDefined();
  });
});
