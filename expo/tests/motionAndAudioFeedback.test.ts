// expo/tests/motionAndAudioFeedback.test.ts
// AGRONEX Enterprise Agritech OS - Pruebas de Pulido Sensorial y Micro-interacciones (VAL-MOTION-001)
// Verifica:
// 1. Tonos acústicos discretos opcionales para guardado offline (outbox save) y sincronización (sync success).
// 2. Conmutador accesible Switch en Pantalla de Configuración (desactivado por defecto).
// 3. Físicas de resorte Reanimated en controles interactivos (Button, IconButton, Card, Switch).
// 4. Colapso estricto a duración cero o cambios simples de opacidad cuando useReducedMotion() es true.
// 5. Cero emojis y cero em-dashes en todos los textos del módulo.

import { describe, expect, it, mock, beforeEach } from 'bun:test';
import React from 'react';
import fs from 'fs';
import path from 'path';
import { reactNativeTestMock } from './helpers/reactNativeTestMock';

// Estado simulado para AsyncStorage
const mockStorage: Record<string, string> = {};

mock.module('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: async (key: string) => mockStorage[key] ?? null,
    setItem: async (key: string, value: string) => {
      mockStorage[key] = value;
    },
    removeItem: async (key: string) => {
      delete mockStorage[key];
    },
    clear: async () => {
      Object.keys(mockStorage).forEach((k) => delete mockStorage[k]);
    },
  },
}));

let mockReducedMotion = false;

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
  Touchable: { Mixin: {} },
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
  PanResponder: {
    create: () => ({ panHandlers: {} }),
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

mock.module('react-native-reanimated', () => ({
  default: {
    createAnimatedComponent: (Comp: any) => Comp,
    View: (props: any) => React.createElement('animated-view', props, props.children),
  },
  useSharedValue: (val: any) => ({ value: val }),
  useAnimatedStyle: (fn: any) => fn(),
  withSpring: (val: any, config?: any) => ({ type: 'spring', val, config }),
  withTiming: (val: any, config?: any) => ({ type: 'timing', val, config }),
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
  useReducedMotion: () => mockReducedMotion,
}));

mock.module('expo-haptics', () => ({
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
  impactAsync: async () => {},
  notificationAsync: async () => {},
}));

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
    info: () => {},
  }),
}));

const {
  SOUND_FEEDBACK_STORAGE_KEY,
  isSoundFeedbackEnabled,
  setSoundFeedbackEnabled,
  getSoundFeedbackEnabledSync,
  subscribeSoundFeedback,
  playSoundFeedback,
  resetSoundFeedbackStateForTesting,
} = await import('../src/utils/soundFeedback');

const {
  Durations,
  SpringPresets,
  ScalePresets,
  getSpringConfig,
  getTimingConfig,
  getMotionDuration,
  getTransitionDuration,
  getOpacityTransition,
  useReducedMotion,
  Motion,
} = await import('../src/theme/motion');

const { Switch } = await import('../src/components/ui/Switch');
const { Button } = await import('../src/components/ui/Button');
const { IconButton } = await import('../src/components/ui/IconButton');
const { Card } = await import('../src/components/ui/Card');
const { default: AdminSettingsScreen } = await import('../app/(admin)/settings');

describe('VAL-MOTION-001: Retroalimentación Acústica Opcional y Sensorial', () => {
  beforeEach(() => {
    Object.keys(mockStorage).forEach((k) => delete mockStorage[k]);
    resetSoundFeedbackStateForTesting();
  });

  it('1. Utiliza la clave canónica en AsyncStorage (@agronex_sound_feedback_enabled)', () => {
    expect(SOUND_FEEDBACK_STORAGE_KEY).toBe('@agronex_sound_feedback_enabled');
  });

  it('2. Inicializa desactivado por defecto (false) para respetar ambientes de campo silenciosos', async () => {
    const isEnabled = await isSoundFeedbackEnabled();
    expect(isEnabled).toBe(false);
    expect(getSoundFeedbackEnabledSync()).toBe(false);
  });

  it('3. Permite activar y desactivar los efectos de sonido con persistencia reactiva', async () => {
    let notifiedValue: boolean | null = null;
    const unsubscribe = subscribeSoundFeedback((val) => {
      notifiedValue = val;
    });

    await setSoundFeedbackEnabled(true);
    expect(await isSoundFeedbackEnabled()).toBe(true);
    expect(getSoundFeedbackEnabledSync()).toBe(true);
    expect(mockStorage[SOUND_FEEDBACK_STORAGE_KEY]).toBe('true');
    expect(notifiedValue).toBe(true);

    await setSoundFeedbackEnabled(false);
    expect(await isSoundFeedbackEnabled()).toBe(false);
    expect(getSoundFeedbackEnabledSync()).toBe(false);
    expect(mockStorage[SOUND_FEEDBACK_STORAGE_KEY]).toBe('false');
    expect(notifiedValue).toBe(false);

    unsubscribe();
  });

  it('4. playSoundFeedback se ejecuta sin errores tanto cuando el sonido está desactivado como activado', async () => {
    // Cuando está desactivado (por defecto)
    await expect(playSoundFeedback('outbox_save')).resolves.toBeUndefined();
    await expect(playSoundFeedback('sync_success')).resolves.toBeUndefined();

    // Cuando se fuerza la reproducción (previsualización en Configuración)
    await expect(playSoundFeedback('outbox_save', { force: true })).resolves.toBeUndefined();
    await expect(playSoundFeedback('sync_success', { force: true })).resolves.toBeUndefined();

    // Cuando se activa formalmente
    await setSoundFeedbackEnabled(true);
    await expect(playSoundFeedback('outbox_save')).resolves.toBeUndefined();
    await expect(playSoundFeedback('sync_success')).resolves.toBeUndefined();
  });

  it('5. AppProvider.tsx integra playSoundFeedback en outbox save y sync completion', () => {
    const appProviderCode = fs.readFileSync(
      path.resolve(__dirname, '../src/context/AppProvider.tsx'),
      'utf8'
    );

    // Importación de la utilidad
    expect(appProviderCode).toContain("import { playSoundFeedback } from '../utils/soundFeedback'");

    // Despacho de guardado offline en outbox
    expect(appProviderCode).toContain("playSoundFeedback('outbox_save')");

    // Despacho de confirmación en sincronización exitosa
    expect(appProviderCode).toContain("playSoundFeedback('sync_success')");
  });
});

describe('VAL-MOTION-001: Conmutador en Pantalla de Configuración (app/(admin)/settings.tsx)', () => {
  it('1. Renderiza la tarjeta de Retroalimentación Acústica con Switch accesible', () => {
    const settingsCode = fs.readFileSync(
      path.resolve(__dirname, '../app/(admin)/settings.tsx'),
      'utf8'
    );

    expect(settingsCode).toContain('Retroalimentación Acústica');
    expect(settingsCode).toContain('Efectos de Sonido');
    expect(settingsCode).toContain('sound-effects-switch');
    expect(settingsCode).toContain('useSoundFeedback');
    expect(settingsCode).toContain('isSoundEnabled');
    expect(settingsCode).toContain('handleToggleSound');
  });

  it('2. Provee botones de prueba interactiva para tonos de guardado y sincronización', () => {
    const settingsCode = fs.readFileSync(
      path.resolve(__dirname, '../app/(admin)/settings.tsx'),
      'utf8'
    );

    expect(settingsCode).toContain('test-sound-outbox-btn');
    expect(settingsCode).toContain('test-sound-sync-btn');
    expect(settingsCode).toContain('Probar Guardado Offline');
    expect(settingsCode).toContain('Probar Sincronización');
    expect(settingsCode).toContain("playPreviewSound('outbox_save')");
    expect(settingsCode).toContain("playPreviewSound('sync_success')");
  });

  it('3. Contiene nota de accesibilidad informando compatibilidad con useReducedMotion()', () => {
    const settingsCode = fs.readFileSync(
      path.resolve(__dirname, '../app/(admin)/settings.tsx'),
      'utf8'
    );

    expect(settingsCode).toContain('useReducedMotion()');
    expect(settingsCode).toContain('Desactivado por defecto');
  });

  it('4. Instancia AdminSettingsScreen sin errores en entorno headless', () => {
    expect(AdminSettingsScreen).toBeDefined();
    const element = React.createElement(AdminSettingsScreen);
    expect(element).toBeDefined();
  });
});

describe('VAL-MOTION-001: Físicas de Resorte Reanimated y Respeto a useReducedMotion()', () => {
  it('1. motion.ts define duraciones estándar y presets de física de resorte calibrados', () => {
    expect(Durations.instant).toBe(0);
    expect(Durations.fast).toBe(160);
    expect(Durations.base).toBe(200);
    expect(Durations.slow).toBe(260);

    expect(SpringPresets.press.damping).toBe(18);
    expect(SpringPresets.press.stiffness).toBe(240);

    expect(SpringPresets.sheet.damping).toBe(24);
    expect(SpringPresets.sheet.stiffness).toBe(200);

    expect(ScalePresets.pressed).toBe(0.97);
    expect(ScalePresets.cardPressed).toBe(0.985);
    expect(ScalePresets.normal).toBe(1.0);
  });

  it('2. getSpringConfig colapsa a respuesta instantánea cuando reducedMotion es true', () => {
    const normalConfig = getSpringConfig('press', false);
    expect(normalConfig.damping).toBe(18);
    expect(normalConfig.stiffness).toBe(240);

    const reducedConfig = getSpringConfig('press', true);
    expect(reducedConfig.damping).toBe(100);
    expect(reducedConfig.stiffness).toBe(1000);
    expect(reducedConfig.mass).toBe(0.1);
  });

  it('3. getTimingConfig y helpers de duración colapsan a 0 ms cuando reducedMotion es true', () => {
    expect(getTimingConfig('base', false)).toEqual({ duration: 200 });
    expect(getTimingConfig('base', true)).toEqual({ duration: 0 });

    expect(getMotionDuration('base', false)).toBe(200);
    expect(getMotionDuration('base', true)).toBe(0);

    expect(getTransitionDuration('fast', false)).toBe(160);
    expect(getTransitionDuration('fast', true)).toBe(0);

    expect(getOpacityTransition('fast', false)).toEqual({ duration: 160 });
    expect(getOpacityTransition('fast', true)).toEqual({ duration: 0 });
  });

  it('4. Button.tsx ejecuta resorte escala 0.97 y colapsa a opacidad duración 0 bajo reducedMotion', () => {
    const buttonCode = fs.readFileSync(
      path.resolve(__dirname, '../src/components/ui/Button.tsx'),
      'utf8'
    );

    // Escala 0.97 en pulsación
    expect(buttonCode).toContain('ScalePresets.pressed');
    expect(buttonCode).toContain("getSpringConfig('press', false)");

    // Respeto estricto a reducedMotion con colapso de escala y opacidad instantánea
    expect(buttonCode).toContain('if (reducedMotion)');
    expect(buttonCode).toContain('scale.value = ScalePresets.normal');
    expect(buttonCode).toContain('opacity.value = withTiming(0.85, { duration: 0 })');
    expect(buttonCode).toContain('opacity.value = withTiming(1, { duration: 0 })');
  });

  it('5. IconButton.tsx ejecuta resorte escala 0.97 y colapsa a opacidad duración 0 bajo reducedMotion', () => {
    const iconBtnCode = fs.readFileSync(
      path.resolve(__dirname, '../src/components/ui/IconButton.tsx'),
      'utf8'
    );

    expect(iconBtnCode).toContain('ScalePresets.pressed');
    expect(iconBtnCode).toContain("getSpringConfig('press', false)");
    expect(iconBtnCode).toContain('if (reducedMotion)');
    expect(iconBtnCode).toContain('scale.value = ScalePresets.normal');
    expect(iconBtnCode).toContain('opacity.value = withTiming(0.82, { duration: 0 })');
    expect(iconBtnCode).toContain('opacity.value = withTiming(1, { duration: 0 })');
  });

  it('6. Card.tsx utiliza resorte Reanimated y colapsa a opacidad duración 0 bajo reducedMotion', () => {
    const cardCode = fs.readFileSync(
      path.resolve(__dirname, '../src/components/ui/Card.tsx'),
      'utf8'
    );

    expect(cardCode).toContain('ScalePresets.cardPressed');
    expect(cardCode).toContain("getSpringConfig('press', false)");
    expect(cardCode).toContain('if (reducedMotion)');
    expect(cardCode).toContain('scale.value = ScalePresets.normal');
    expect(cardCode).toContain('opacity.value = withTiming(0.92, { duration: 0 })');
    expect(cardCode).toContain('opacity.value = withTiming(1, { duration: 0 })');
  });

  it('7. Switch.tsx colapsa la animación de deslizamiento a duración 0 bajo reducedMotion', () => {
    const switchCode = fs.readFileSync(
      path.resolve(__dirname, '../src/components/ui/Switch.tsx'),
      'utf8'
    );

    expect(switchCode).toContain('withTiming(value ? 1 : 0, { duration: 0 })');
    expect(switchCode).toContain("withSpring(value ? 1 : 0, getSpringConfig('gentle', false))");
  });

  it('8. Skeleton.tsx detiene shimmer y colapsa a placeholder estático bajo reducedMotion', () => {
    const skeletonCode = fs.readFileSync(
      path.resolve(__dirname, '../src/components/ui/Skeleton.tsx'),
      'utf8'
    );

    expect(skeletonCode).toContain('if (reducedMotion || !shimmer)');
    expect(skeletonCode).toContain('cancelAnimation(progress)');
    expect(skeletonCode).toContain('progress.value = 0');
  });
});

describe('Reglas Inmutables de Diseño: Cero Emojis y Cero Em-Dashes (VAL-CROSS-002)', () => {
  const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;

  const filesToCheck = [
    path.resolve(__dirname, '../src/utils/soundFeedback.ts'),
    path.resolve(__dirname, '../src/theme/motion.ts'),
    path.resolve(__dirname, '../src/theme/icons.ts'),
    path.resolve(__dirname, '../app/(admin)/settings.tsx'),
    path.resolve(__dirname, '../src/components/ui/Button.tsx'),
    path.resolve(__dirname, '../src/components/ui/IconButton.tsx'),
    path.resolve(__dirname, '../src/components/ui/Card.tsx'),
    path.resolve(__dirname, '../src/components/ui/Switch.tsx'),
  ];

  it('1. Cero caracteres emoji en todos los archivos modificados o creados', () => {
    for (const file of filesToCheck) {
      const content = fs.readFileSync(file, 'utf8');
      const hasEmoji = emojiRegex.test(content);
      expect(hasEmoji).toBe(false);
    }
  });

  it('2. Cero em-dashes (—) en textos de interfaz de los archivos modificados', () => {
    for (const file of filesToCheck) {
      const content = fs.readFileSync(file, 'utf8');
      expect(content.includes('—')).toBe(false);
    }
  });
});
