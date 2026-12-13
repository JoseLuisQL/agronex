// expo/tests/helpers/reactNativeTestMock.ts
// Mock compartido y amplio de react-native para pruebas headless en Bun.
// Cada archivo puede sobrescribir dimensiones o comportamiento después del spread.

import React from 'react';

const createHostComponent = (name: string) => (props: any) =>
  React.createElement(name, props, props?.children);

const createAnimation = () => ({
  start: (_callback?: (result: { finished: boolean }) => void) => {},
  stop: () => {},
  reset: () => {},
});

class MockAnimatedValue {
  private currentValue: number;

  constructor(value: number) {
    this.currentValue = value;
  }

  setValue(value: number) {
    this.currentValue = value;
  }

  setOffset(_offset: number) {}
  flattenOffset() {}
  extractOffset() {}
  addListener() {
    return 'mock-listener';
  }
  removeListener(_id: string) {}
  removeAllListeners() {}
  stopAnimation(callback?: (value: number) => void) {
    callback?.(this.currentValue);
  }
  resetAnimation(callback?: (value: number) => void) {
    callback?.(this.currentValue);
  }
  interpolate(config: any) {
    const input = config?.inputRange ?? [0, 1];
    const output = config?.outputRange ?? input;
    return {
      __getValue: () => output[output.length - 1] ?? output[0] ?? this.currentValue,
      interpolate: () => this.interpolate(config),
    };
  }
  __getValue() {
    return this.currentValue;
  }
}

export const reactNativeTestMock = {
  Platform: {
    OS: 'web',
    Version: 'web',
    isPad: false,
    isTV: false,
    select: (obj: any) => obj?.web ?? obj?.default,
  },
  StyleSheet: {
    create: (styles: any) => styles,
    compose: (...styles: any[]) => styles,
    flatten: (style: any) => style,
    hairlineWidth: 1,
    absoluteFill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
    absoluteFillObject: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  },
  useColorScheme: () => 'light',
  useWindowDimensions: () => ({ width: 375, height: 812, scale: 1, fontScale: 1 }),
  Touchable: { Mixin: {} },
  Text: createHostComponent('rn-text'),
  View: createHostComponent('rn-view'),
  Pressable: createHostComponent('rn-pressable'),
  TextInput: createHostComponent('rn-text-input'),
  Image: createHostComponent('rn-image'),
  ImageBackground: createHostComponent('rn-image-background'),
  TouchableOpacity: createHostComponent('rn-touchable-opacity'),
  TouchableHighlight: createHostComponent('rn-touchable-highlight'),
  TouchableWithoutFeedback: createHostComponent('rn-touchable-without-feedback'),
  ScrollView: createHostComponent('rn-scroll-view'),
  ActivityIndicator: createHostComponent('rn-activity-indicator'),
  AppRegistry: { registerComponent: () => {}, getApplication: () => null, runApplication: () => {} },
  NativeModules: new Proxy({}, { get: () => undefined }),
  NativeEventEmitter: class NativeEventEmitter {
    addListener() {
      return { remove: () => {} };
    }
    removeAllListeners() {}
    removeSubscription() {}
  },
  LogBox: { ignoreLogs: () => {}, ignoreAllLogs: () => {} },
  Modal: (props: any) => (props.visible ? React.createElement('rn-modal', props, props.children) : null),
  KeyboardAvoidingView: createHostComponent('rn-keyboard-avoiding-view'),
  Keyboard: {
    dismiss: () => {},
    addListener: () => ({ remove: () => {} }),
    removeListener: () => {},
    removeAllListeners: () => {},
  },
  Switch: createHostComponent('rn-switch'),
  FlatList: createHostComponent('rn-flat-list'),
  SectionList: createHostComponent('rn-section-list'),
  VirtualizedList: createHostComponent('rn-virtualized-list'),
  RefreshControl: createHostComponent('rn-refresh-control'),
  StatusBar: createHostComponent('rn-status-bar'),
  SafeAreaView: createHostComponent('rn-safe-area-view'),
  Linking: {
    openURL: async () => {},
    canOpenURL: async () => true,
    addEventListener: () => ({ remove: () => {} }),
    removeEventListener: () => {},
    getInitialURL: async () => null,
  },
  Alert: { alert: () => {}, prompt: () => {} },
  Share: { share: async () => ({ action: 'sharedAction' }) },
  Clipboard: { setString: () => {}, getString: async () => '' },
  Animated: {
    View: createHostComponent('rn-animated-view'),
    Text: createHostComponent('rn-animated-text'),
    ScrollView: createHostComponent('rn-animated-scroll-view'),
    Image: createHostComponent('rn-animated-image'),
    FlatList: createHostComponent('rn-animated-flat-list'),
    Value: MockAnimatedValue,
    ValueXY: class ValueXY {
      x = new MockAnimatedValue(0);
      y = new MockAnimatedValue(0);
      setValue() {}
      setOffset() {}
      flattenOffset() {}
      extractOffset() {}
      addListener() {
        return 'mock-listener';
      }
      removeListener() {}
      removeAllListeners() {}
      stopAnimation() {}
      resetAnimation() {}
    },
    timing: createAnimation,
    spring: createAnimation,
    decay: createAnimation,
    delay: createAnimation,
    sequence: (_animations: any[]) => createAnimation(),
    parallel: (_animations: any[], _config?: any) => createAnimation(),
    stagger: (_time: number, _animations: any[]) => createAnimation(),
    loop: (_animation: any, _config?: any) => createAnimation(),
    event: (_argMapping: any[], _config?: any) => () => {},
    createAnimatedComponent: (component: any) => component,
    forkEvent: (event: any) => event,
    unforkEvent: () => {},
    add: () => new MockAnimatedValue(0),
    subtract: () => new MockAnimatedValue(0),
    divide: () => new MockAnimatedValue(0),
    multiply: () => new MockAnimatedValue(0),
    modulo: () => new MockAnimatedValue(0),
    diffClamp: () => new MockAnimatedValue(0),
  },
  Easing: {
    linear: (value: number) => value,
    ease: (value: number) => value,
    quad: (value: number) => value,
    cubic: (value: number) => value,
    poly: () => (value: number) => value,
    sin: (value: number) => value,
    circle: (value: number) => value,
    exp: (value: number) => value,
    elastic: () => (value: number) => value,
    back: () => (value: number) => value,
    bounce: (value: number) => value,
    bezier: () => (value: number) => value,
    in: (easing: any) => easing,
    out: (easing: any) => easing,
    inOut: (easing: any) => easing,
    step0: (value: number) => value,
    step1: (value: number) => value,
  },
  DeviceEventEmitter: { addListener: () => ({ remove: () => {} }), removeAllListeners: () => {}, emit: () => {} },
  AppState: {
    currentState: 'active',
    addEventListener: () => ({ remove: () => {} }),
    removeEventListener: () => {},
  },
  BackHandler: {
    addEventListener: () => ({ remove: () => {} }),
    removeEventListener: () => {},
    exitApp: () => {},
  },
  Vibration: { vibrate: () => {}, cancel: () => {} },
  AccessibilityInfo: {
    addEventListener: () => ({ remove: () => {} }),
    removeEventListener: () => {},
    announceForAccessibility: () => {},
    isReduceMotionEnabled: async () => false,
    isScreenReaderEnabled: async () => false,
    setAccessibilityFocus: () => {},
  },
  InteractionManager: {
    runAfterInteractions: (task?: () => void) => {
      task?.();
      return { then: (onDone?: () => void) => Promise.resolve().then(onDone), done: () => {}, cancel: () => {} };
    },
    createInteractionHandle: () => 1,
    clearInteractionHandle: () => {},
  },
  PanResponder: {
    create: (config: any) => ({ panHandlers: {}, getInteractionHandle: () => null, config }),
  },
  UIManager: {
    measure: () => {},
    measureInWindow: () => {},
    getViewManagerConfig: () => null,
    hasViewManagerConfig: () => false,
  },
  findNodeHandle: () => null,
  TurboModuleRegistry: {
    get: () => null,
    getEnforcing: () => null,
  },
  PixelRatio: {
    get: () => 1,
    getFontScale: () => 1,
    getPixelSizeForLayoutSize: (value: number) => value,
    roundToNearestPixel: (value: number) => value,
    startDetecting: () => {},
  },
  Dimensions: {
    get: () => ({ width: 375, height: 812, scale: 1, fontScale: 1 }),
    set: () => {},
    addEventListener: () => ({ remove: () => {} }),
    removeEventListener: () => {},
  },
  I18nManager: {
    isRTL: false,
    doLeftAndRightSwapInRTL: false,
    allowRTL: () => {},
    forceRTL: () => {},
    swapLeftAndRightInRTL: () => {},
  },
};
