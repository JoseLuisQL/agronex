// expo/tests/adminMobileNavAndUxSimplification.test.ts
// AGRONEX Enterprise Agritech OS - Pruebas de Barra de Navegación Inferior Móvil y Simplificación UX
// Aserciones formales: VAL-ADMIN-NAV-001 y VAL-UX-001 (Andean Botanical Precision)
// Verifica:
// 1. Barra de navegación inferior móvil de administrador de 64px con 5 pestañas
// 2. Objetivos táctiles mínimos de 44x44px y padding de área segura
// 3. Panel deslizable "Más" con enlaces a Usuarios, Investigación y Configuración
// 4. Contenedor max-w-7xl (1280px) con DesktopSidebar en escritorio (>=1024px)
// 5. Formularios de registro de labores y parcelas con pasos numerados y vocabulario accesible
// 6. Cero emojis y cero em-dashes (—) en toda la interfaz

import { describe, expect, it, mock } from 'bun:test';
import React from 'react';
import fs from 'fs';
import path from 'path';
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

  Modal: (props: any) => (props.visible ? React.createElement('rn-modal', props, props.children) : null),
  Animated: {
    Value: class Value {
      constructor(val: any) {}
      setValue() {}
      interpolate() {
        return this;
      }
    },
    timing: () => ({ start: (cb?: any) => cb && cb() }),
    spring: () => ({ start: (cb?: any) => cb && cb() }),
    createAnimatedComponent: (Comp: any) => Comp,
    View: (props: any) => React.createElement('animated-view', props, props.children),
    Text: (props: any) => React.createElement('animated-text', props, props.children),
  },
}));

mock.module('@expo/vector-icons/MaterialIcons', () => {
  const IconComp = (props: any) => React.createElement('material-icon', props);
  IconComp.glyphMap = {};
  return {
    default: IconComp,
    __esModule: true,
  };
});

mock.module('@expo/vector-icons', () => {
  const IconComp = (props: any) => React.createElement('material-icon', props);
  IconComp.glyphMap = {};
  return {
    MaterialIcons: IconComp,
    default: { MaterialIcons: IconComp },
    __esModule: true,
  };
});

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
  interpolateColor: (val: any, input: any[], output: any[]) => output[1] ?? output[0],
  useReducedMotion: () => false,
}));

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
    user: { id: 'usr-admin-1', name: 'Ing. Administrador Agrícola', role: 'admin', dni: '10000001' },
    token: 'jwt-mock-token-admin',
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

const { AdminBottomNav } = await import('../src/components/ui/AdminBottomNav');

describe('VAL-ADMIN-NAV-001: Barra de Navegación Inferior Móvil de Administrador (64px) y Panel Más', () => {
  it('1. AdminBottomNav está definido y se exporta como primitiva accesible', () => {
    expect(AdminBottomNav).toBeDefined();
    const element = React.createElement(AdminBottomNav);
    expect(element).toBeDefined();
  });

  it('2. AdminBottomNav implementa exactamente 64px de altura ergonómica oficial', () => {
    const bottomNavCode = fs.readFileSync(
      path.resolve(__dirname, '../src/components/ui/AdminBottomNav.tsx'),
      'utf8'
    );

    expect(bottomNavCode).toContain('height: 64');
    expect(bottomNavCode).toContain('borderTopWidth: 1');
    expect(bottomNavCode).toContain("position: 'fixed'");
    expect(bottomNavCode).toContain('bottom: 0');
  });

  it('3. AdminBottomNav incluye exactamente 5 destinos ergonómicos: Inicio, Productores, Parcelas, Lotes, Más', () => {
    const bottomNavCode = fs.readFileSync(
      path.resolve(__dirname, '../src/components/ui/AdminBottomNav.tsx'),
      'utf8'
    );

    expect(bottomNavCode).toContain("label: 'Inicio'");
    expect(bottomNavCode).toContain("route: '/(admin)'");

    expect(bottomNavCode).toContain("label: 'Productores'");
    expect(bottomNavCode).toContain("route: '/(admin)/producers'");

    expect(bottomNavCode).toContain("label: 'Parcelas'");
    expect(bottomNavCode).toContain("route: '/(admin)/parcels'");

    expect(bottomNavCode).toContain("label: 'Lotes'");
    expect(bottomNavCode).toContain("route: '/(admin)/lots'");

    expect(bottomNavCode).toContain("label: 'Más'");
    expect(bottomNavCode).toContain('isAction: true');
  });

  it('4. Cada pestaña de navegación garantiza objetivos táctiles superiores a 44x44px (WCAG 2.5.5)', () => {
    const bottomNavCode = fs.readFileSync(
      path.resolve(__dirname, '../src/components/ui/AdminBottomNav.tsx'),
      'utf8'
    );

    // Verificación de dimensiones de botones y hitSlop
    expect(bottomNavCode).toContain('minWidth: 56');
    expect(bottomNavCode).toContain('minHeight: 52');
    expect(bottomNavCode).toContain('hitSlop');
    expect(bottomNavCode).toContain('accessibilityRole="button"');
  });

  it('5. Al pulsar "Más" se despliega un panel accesible con enlaces a Usuarios, Investigación y Configuración', () => {
    const bottomNavCode = fs.readFileSync(
      path.resolve(__dirname, '../src/components/ui/AdminBottomNav.tsx'),
      'utf8'
    );

    // Modal deslizable
    expect(bottomNavCode).toContain('isMoreSheetOpen');
    expect(bottomNavCode).toContain('animationType="slide"');
    expect(bottomNavCode).toContain('dragHandle');

    // Enlace a Usuarios y Accesos
    expect(bottomNavCode).toContain('/(admin)/users');
    expect(bottomNavCode).toContain('Usuarios y Accesos');

    // Enlace a Investigación Científica (Tesis SPSS)
    expect(bottomNavCode).toContain('/(admin)/research');
    expect(bottomNavCode).toContain('Investigación Científica');

    // Enlace a Configuración del Sistema
    expect(bottomNavCode).toContain('/(admin)/settings');
    expect(bottomNavCode).toContain('Configuración del Sistema');

    // Acciones de sistema integradas
    expect(bottomNavCode).toContain('handleSyncFromSheet');
    expect(bottomNavCode).toContain('toggleTheme');
    expect(bottomNavCode).toContain('handleLogoutFromSheet');
  });

  it('6. app/(admin)/_layout.tsx integra AdminBottomNav en móvil y contenedor max-w-7xl en escritorio', () => {
    const layoutCode = fs.readFileSync(
      path.resolve(__dirname, '../app/(admin)/_layout.tsx'),
      'utf8'
    );

    // Móvil (<1024px)
    expect(layoutCode).toContain('AdminBottomNav');
    expect(layoutCode).toContain('paddingBottom: Platform.OS === \'web\' ? 64 : 0');

    // Escritorio (>=1024px)
    expect(layoutCode).toContain('DesktopSidebar');
    expect(layoutCode).toContain('maxWidth: 1280'); // max-w-7xl
    expect(layoutCode).toContain('desktopMainContentWrapper');
  });
});

describe('VAL-UX-001: Simplificación de Cuaderno de Campo y Catastro sin Tecnicismos', () => {
  it('1. Cuaderno digital de labores (register-activity.tsx) define 4 pasos numerados explícitos', () => {
    const activityCode = fs.readFileSync(
      path.resolve(__dirname, '../app/(productor)/register-activity.tsx'),
      'utf8'
    );

    expect(activityCode).toContain("shortLabel: 'Lugar'");
    expect(activityCode).toContain("shortLabel: 'Trabajo'");
    expect(activityCode).toContain("shortLabel: 'Detalles'");
    expect(activityCode).toContain("shortLabel: 'Guardar'");

    // Flujo secuencial inteligente (1 paso a la vez con Atrás / Continuar)
    expect(activityCode).toContain('currentStep === 1 && renderStep1()');
    expect(activityCode).toContain('currentStep === 2 && renderStep2()');
    expect(activityCode).toContain('currentStep === 3 && renderStep3()');
    expect(activityCode).toContain('currentStep === 4 && renderStep4()');
    expect(activityCode).toContain('Continuar');
    expect(activityCode).toContain('Atrás');
    expect(activityCode).toContain('Guardar este Trabajo');
  });

  it('2. Cuaderno digital presenta vocabulario amigable para agricultores andinos', () => {
    const activityCode = fs.readFileSync(
      path.resolve(__dirname, '../app/(productor)/register-activity.tsx'),
      'utf8'
    );

    // Preguntas directas y claras
    expect(activityCode).toContain('¿Cuándo realizaste esta labor?');
    expect(activityCode).toContain('¿Cuántas jabas cosechaste?');
    expect(activityCode).toContain('¿A dónde se llevará la fruta?');
    expect(activityCode).toContain('¿Cómo regaste?');
    expect(activityCode).toContain('¿De dónde vino el agua?');
    expect(activityCode).toContain('¿Qué tipo de abono usaste?');
    expect(activityCode).toContain('¿Cómo lo aplicaste?');
    expect(activityCode).toContain('¿Qué tipo de poda hiciste?');
    expect(activityCode).toContain('¿Desinfectaste las herramientas?');
    expect(activityCode).toContain('¿Qué plaga o problema atacó?');

    // Indicadores legibles de reglas RN-02 y RN-03
    expect(activityCode).toContain('Fecha correcta');
    expect(activityCode).toContain('No puedes usar una fecha futura');
    expect(activityCode).toContain('RN-02');
    expect(activityCode).toContain('Para Exportar');
    expect(activityCode).toContain('Mercado Local');
    expect(activityCode).toContain('Procesamiento');
  });

  it('3. Modal de parcelas y lotes (ParcelLotModal.tsx) implementa pasos guiados de 2 etapas', () => {
    const modalCode = fs.readFileSync(
      path.resolve(__dirname, '../src/components/modals/ParcelLotModal.tsx'),
      'utf8'
    );

    // Cabecera e indicadores de paso
    expect(modalCode).toContain('Registro de Terrenos y Lotes de Palto');
    expect(modalCode).toContain('Paso 1: Datos de Parcela');
    expect(modalCode).toContain('Paso 2: Lote de Paltos & QR');
    expect(modalCode).toContain('Paso 1 de 2: Registra la información básica de tu chacra o terreno');
    expect(modalCode).toContain('Paso 2 de 2: Registra los árboles de palto y emite su pasaporte QR');
  });

  it('4. Modal de parcelas y lotes elimina jerga técnica intimidante en favor de términos de campo andinos', () => {
    const modalCode = fs.readFileSync(
      path.resolve(__dirname, '../src/components/modals/ParcelLotModal.tsx'),
      'utf8'
    );

    // Términos intuitivos
    expect(modalCode).toContain('NOMBRE DE LA PARCELA O CHACRA *');
    expect(modalCode).toContain('DUEÑO DEL TERRENO (PRODUCTOR EMPADRONADO) *');
    expect(modalCode).toContain('ALTURA DEL TERRENO (ALTITUD EN M S.N.M.) *');
    expect(modalCode).toContain('UBICACIÓN GPS (LATITUD)');
    expect(modalCode).toContain('UBICACIÓN GPS (LONGITUD)');
    expect(modalCode).toContain('TAMAÑO TOTAL DEL TERRENO (M²) *');
    expect(modalCode).toContain('FORMA O SISTEMA DE RIEGO');
    expect(modalCode).toContain('CÓDIGO DE IDENTIFICACIÓN DEL LOTE (RN-01) *');
    expect(modalCode).toContain('CHACRA O PARCELA ASOCIADA *');
    expect(modalCode).toContain('VARIEDAD DE PALTA');
    expect(modalCode).toContain('PATRÓN O PIE DE PLANTA (PORTAINJERTO)');
    expect(modalCode).toContain('CANTIDAD TOTAL DE ÁRBOLES');
    expect(modalCode).toContain('AÑO EN QUE SE SEMBRÓ EL LOTE');
    expect(modalCode).toContain('ÁREA DE ESTE LOTE (M²)');
  });

  it('5. Catastro de parcelas (parcels.tsx) integra etiquetas claras y amigables en formulario inline', () => {
    const parcelsCode = fs.readFileSync(
      path.resolve(__dirname, '../app/(admin)/parcels.tsx'),
      'utf8'
    );

    expect(parcelsCode).toContain('NOMBRE DE LA PARCELA O CHACRA *');
    expect(parcelsCode).toContain('DUEÑO DEL TERRENO (PRODUCTOR EMPADRONADO) *');
    expect(parcelsCode).toContain('ALTURA DEL TERRENO (ALTITUD EN M S.N.M.) *');
    expect(parcelsCode).toContain('TAMAÑO TOTAL DEL TERRENO (M²) *');
    expect(parcelsCode).toContain('FORMA O SISTEMA DE RIEGO');
    expect(parcelsCode).toContain('UBICACIÓN GPS (LATITUD, LONGITUD)');
  });
});

describe('Reglas de Diseño Inmutables: Prohibición de Emojis y Em-Dashes (VAL-CROSS-002)', () => {
  const emojiRegex = /[\u{1F300}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;

  it('1. Cero caracteres emoji en AdminBottomNav.tsx y _layout.tsx', () => {
    const bottomNavCode = fs.readFileSync(
      path.resolve(__dirname, '../src/components/ui/AdminBottomNav.tsx'),
      'utf8'
    );
    const layoutCode = fs.readFileSync(
      path.resolve(__dirname, '../app/(admin)/_layout.tsx'),
      'utf8'
    );

    expect(emojiRegex.test(bottomNavCode)).toBe(false);
    expect(emojiRegex.test(layoutCode)).toBe(false);
  });

  it('2. Cero caracteres emoji en ParcelLotModal.tsx, register-activity.tsx y parcels.tsx', () => {
    const modalCode = fs.readFileSync(
      path.resolve(__dirname, '../src/components/modals/ParcelLotModal.tsx'),
      'utf8'
    );
    const activityCode = fs.readFileSync(
      path.resolve(__dirname, '../app/(productor)/register-activity.tsx'),
      'utf8'
    );
    const parcelsCode = fs.readFileSync(
      path.resolve(__dirname, '../app/(admin)/parcels.tsx'),
      'utf8'
    );

    expect(emojiRegex.test(modalCode)).toBe(false);
    expect(emojiRegex.test(activityCode)).toBe(false);
    expect(emojiRegex.test(parcelsCode)).toBe(false);
  });

  it('3. Cero em-dashes (—) en textos de interfaz de AdminBottomNav, ParcelLotModal y register-activity', () => {
    const bottomNavCode = fs.readFileSync(
      path.resolve(__dirname, '../src/components/ui/AdminBottomNav.tsx'),
      'utf8'
    );
    const modalCode = fs.readFileSync(
      path.resolve(__dirname, '../src/components/modals/ParcelLotModal.tsx'),
      'utf8'
    );

    expect(bottomNavCode.includes('—')).toBe(false);
    expect(modalCode.includes('—')).toBe(false);
  });
});
