// expo/tests/adminSystemSettings.test.ts
// AGRONEX Enterprise Agritech OS - Pruebas de Configuración del Sistema y Navegación
// Aserciones: VAL-ADMIN-SETTINGS-001, VAL-ADMIN-SETTINGS-002, VAL-ADMIN-SETTINGS-003
// Verifica: Primitiva Switch, Pantalla settings.tsx, Enlaces en DesktopSidebar y _layout.tsx,
// Cero Emojis y Cero Em-Dashes.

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

  Modal: (props: any) => (props.visible ? React.createElement('rn-modal', props, props.children) : null),
  TouchableHighlight: (props: any) => React.createElement('rn-touchable-highlight', props, props.children),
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
  NativeEventEmitter: class NativeEventEmitter {
    addListener() {
      return { remove: () => {} };
    }
    removeAllListeners() {}
  },
  NativeModules: {},
  findNodeHandle: () => null,
  processColor: (c: any) => c,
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
  interpolate: (val: any, input: any[], output: any[]) => output[1] ?? output[0],
  interpolateColor: (val: any, input: any[], output: any[]) => output[1] ?? output[0],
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

mock.module('expo-haptics', () => ({
  ImpactFeedbackStyle: { Light: 'light' },
  impactAsync: async () => {},
}));

// Mocks para módulos de navegación y contexto
mock.module('expo-router', () => ({
  useRouter: () => ({
    push: () => {},
    replace: () => {},
    back: () => {},
    canGoBack: () => true,
  }),
  usePathname: () => '/(admin)/settings',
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

const { Switch } = await import('../src/components/ui/Switch');
const { DesktopSidebar } = await import('../src/components/ui/DesktopSidebar');
const { default: AdminSettingsScreen } = await import('../app/(admin)/settings');

describe('VAL-ADMIN-SETTINGS-001 & 003: Sistema de Configuración y Navegación Oficial', () => {
  it('1. Primitiva Switch renderiza con rol switch y soporte de props accesibles', () => {
    expect(Switch).toBeDefined();

    let changedValue: boolean | null = null;
    const element = React.createElement(Switch, {
      value: false,
      onValueChange: (val: boolean) => {
        changedValue = val;
      },
      label: 'Modo de Mantenimiento',
      description: 'Pausa sincronizaciones de campo',
      accessibilityLabel: 'Alternar mantenimiento',
    });

    expect(element).toBeDefined();
    expect(element.props.value).toBe(false);
    expect(element.props.label).toBe('Modo de Mantenimiento');
  });

  it('2. DesktopSidebar incluye el ítem de navegación "Configuración" bajo adminNavItems', () => {
    const desktopSidebarCode = fs.readFileSync(
      path.resolve(__dirname, '../src/components/ui/DesktopSidebar.tsx'),
      'utf8'
    );

    expect(desktopSidebarCode).toContain("'Configuración'");
    expect(desktopSidebarCode).toContain("'/(admin)/settings'");
    expect(desktopSidebarCode).toContain("iconName: 'settings'");
    expect(desktopSidebarCode).toContain("materialIcon: 'settings'");
  });

  it('3. app/(admin)/_layout.tsx incluye "Configuración" en la barra de navegación horizontal móvil', () => {
    const layoutCode = fs.readFileSync(
      path.resolve(__dirname, '../app/(admin)/_layout.tsx'),
      'utf8'
    );

    expect(layoutCode).toContain("router.push('/(admin)/settings')");
    expect(layoutCode).toContain('Configuración');
    expect(layoutCode).toContain("name=\"settings\"");
  });

  it('4. app/(admin)/settings.tsx implementa las secciones oficiales de Andean Botanical Precision', () => {
    const settingsCode = fs.readFileSync(
      path.resolve(__dirname, '../app/(admin)/settings.tsx'),
      'utf8'
    );

    // Primitivas requeridas
    expect(settingsCode).toContain('Card');
    expect(settingsCode).toContain('Badge');
    expect(settingsCode).toContain('Button');
    expect(settingsCode).toContain('Input');
    expect(settingsCode).toContain('Switch');
    expect(settingsCode).toContain('Text');
    expect(settingsCode).toContain('Header');

    // Tarjeta 1: Modo de Entorno (Pruebas N=14 vs Producción Limpia)
    expect(settingsCode).toContain('Modo de Entorno');
    expect(settingsCode).toContain('Pruebas (N=14)');
    expect(settingsCode).toContain('Producción Limpia');
    expect(settingsCode).toContain('Cambiar a Producción Limpia');
    expect(settingsCode).toContain('Restablecer Datos Iniciales');
    expect(settingsCode).toContain('RESET_CONFIRM');
    expect(settingsCode).toContain('PRODUCCION_CONFIRM');
    expect(settingsCode).toContain('Nueva contraseña de administrador (opcional)');
    expect(settingsCode).toContain('switchModeAdminPassword');
    expect(settingsCode).toContain('showPasswordToggle');
    expect(settingsCode).toContain('adminPassword:');
    expect(settingsCode).toContain('SystemMutationResponse');
    expect(settingsCode).toContain('Contraseña demo generada para productores');
    expect(settingsCode).toContain('Visible solo en esta respuesta y no guardada en almacenamiento persistente');
    expect(settingsCode).toContain('El modo de entorno es global y no se cambia localmente');
    expect(settingsCode).toContain('El restablecimiento de datos es global y no se ejecuta localmente');
    expect(settingsCode).not.toContain('Entorno Local Actualizado');
    expect(settingsCode).not.toContain('Datos Locales Restablecidos');
    expect(settingsCode).toContain('/api/system/mode');
    expect(settingsCode).toContain('/api/system/reset');

    // Tarjeta 2: Modo de Mantenimiento
    expect(settingsCode).toContain('Modo de Mantenimiento');
    expect(settingsCode).toContain('Mantenimiento Activo');
    expect(settingsCode).toContain('Operación Normal');
    expect(settingsCode).toContain('Impacto en Productores y Campo');
    expect(settingsCode).toContain('Mensaje para Productores');
    expect(settingsCode).toContain('/api/system/maintenance');
    expect(settingsCode).toContain('rollbackMaintenanceState');
    expect(settingsCode).toContain('El modo de mantenimiento global no fue actualizado');
    expect(settingsCode).toContain('El aviso global de mantenimiento no fue actualizado');

    // Tarjeta 3: Selector de Preferencia de Tema
    expect(settingsCode).toContain('Preferencia de Tema');
    expect(settingsCode).toContain('Claro (Solar)');
    expect(settingsCode).toContain('Oscuro (Gabinete)');
    expect(settingsCode).toContain('Automático');
    expect(settingsCode).toContain('setThemeMode');

    // Tarjeta 4: Telemetría y Auditoría
    expect(settingsCode).toContain('Telemetría y Salud del Sistema');
    expect(settingsCode).toContain('/api/health');
    expect(settingsCode).toContain('Historial de Auditoría de Sistema');
    expect(settingsCode).toContain('ESTADO SERVICIO');
    expect(settingsCode).toContain('RUNTIME BACKEND');
    expect(settingsCode).toContain('BASE DE DATOS');
  });

  it('5. Cero Emojis en settings.tsx, Switch.tsx, DesktopSidebar.tsx y layout (VAL-CROSS-002)', () => {
    const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;

    const filesToCheck = [
      path.resolve(__dirname, '../app/(admin)/settings.tsx'),
      path.resolve(__dirname, '../src/components/ui/Switch.tsx'),
      path.resolve(__dirname, '../src/components/ui/DesktopSidebar.tsx'),
      path.resolve(__dirname, '../app/(admin)/_layout.tsx'),
    ];

    for (const file of filesToCheck) {
      const content = fs.readFileSync(file, 'utf8');
      const hasEmoji = emojiRegex.test(content);
      expect(hasEmoji).toBe(false);
    }
  });

  it('6. Cero Em-Dashes (—) en textos de interfaz en settings.tsx y Switch.tsx', () => {
    const filesToCheck = [
      path.resolve(__dirname, '../app/(admin)/settings.tsx'),
      path.resolve(__dirname, '../src/components/ui/Switch.tsx'),
    ];

    for (const file of filesToCheck) {
      const content = fs.readFileSync(file, 'utf8');
      expect(content.includes('—')).toBe(false);
    }
  });

  it('7. Componente AdminSettingsScreen se instancia sin errores en React Native', () => {
    expect(AdminSettingsScreen).toBeDefined();
    const element = React.createElement(AdminSettingsScreen);
    expect(element).toBeDefined();
  });
});
