// test-setup.ts
// Preload global para `bun test` en AGRONEX.
// 1. Define globals del runtime Expo/RN ausentes en Bun (__DEV__, EXPO_OS, globalThis.expo).
// 2. Registra mocks base de modulos nativos expo-* que las pantallas importan transitivamente.
//    Los mock.module de cada archivo de prueba se registran despues y prevalecen sobre estos.

import { mock } from 'bun:test';
import React from 'react';

if (typeof (globalThis as any).__DEV__ === 'undefined') {
  (globalThis as any).__DEV__ = true;
}
if (typeof process !== 'undefined' && process.env && !process.env.EXPO_OS) {
  process.env.EXPO_OS = 'web';
}

if (typeof (globalThis as any).expo === 'undefined') {
  class ExpoEventEmitter {
    addListener() {
      return { remove: () => {} };
    }
    removeListener() {}
    removeAllListeners() {}
    emit() {}
  }
  class ExpoSharedObject {
    release() {}
  }
  (globalThis as any).expo = {
    EventEmitter: ExpoEventEmitter,
    SharedObject: ExpoSharedObject,
    NativeModule: class {},
    modules: {},
  };
}

for (const extension of ['.png', '.jpg', '.jpeg', '.webp']) {
  const requireWithExtensions = require as unknown as {
    extensions?: Record<string, ((module: { exports: unknown }) => void) | undefined>;
  };
  if (requireWithExtensions.extensions && !requireWithExtensions.extensions[extension]) {
    requireWithExtensions.extensions[extension] = (module) => {
      module.exports = 1;
    };
  }
}

const el = (tag: string) => (props: any) => React.createElement(tag, props, props?.children);

// expo-location: GPS de parcelas y evidencias
mock.module('expo-location', () => ({
  requestForegroundPermissionsAsync: async () => ({ status: 'granted', granted: true }),
  getForegroundPermissionsAsync: async () => ({ status: 'granted', granted: true }),
  getCurrentPositionAsync: async () => ({
    coords: { latitude: -13.5823, longitude: -73.3541, altitude: 2850, accuracy: 5 },
    timestamp: Date.now(),
  }),
  getLastKnownPositionAsync: async () => null,
  watchPositionAsync: async () => ({ remove: () => {} }),
  reverseGeocodeAsync: async () => [],
  Accuracy: { Highest: 5, High: 4, Balanced: 3 },
}));

// expo-image: visor optimizado de evidencias
mock.module('expo-image', () => ({
  Image: el('expo-image'),
  ImageBackground: el('expo-image-background'),
}));

// expo-image-picker: captura de evidencias fotograficas
mock.module('expo-image-picker', () => ({
  launchCameraAsync: async () => ({ canceled: true, assets: [] }),
  launchImageLibraryAsync: async () => ({ canceled: true, assets: [] }),
  requestCameraPermissionsAsync: async () => ({ status: 'granted', granted: true }),
  requestMediaLibraryPermissionsAsync: async () => ({ status: 'granted', granted: true }),
  MediaTypeOptions: { Images: 'Images' },
}));

// expo-media-library: guardado de evidencias en galeria
mock.module('expo-media-library', () => ({
  requestPermissionsAsync: async () => ({ status: 'granted', granted: true }),
  saveToLibraryAsync: async () => ({}),
  createAssetAsync: async () => ({}),
}));

// expo-haptics: retroalimentacion tactil de botones
mock.module('expo-haptics', () => ({
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
  impactAsync: async () => {},
  notificationAsync: async () => {},
  selectionAsync: async () => {},
}));

// expo-file-system: cache local de evidencias
mock.module('expo-file-system', () => ({
  documentDirectory: 'file:///mock/',
  cacheDirectory: 'file:///mock-cache/',
  readAsStringAsync: async () => '',
  writeAsStringAsync: async () => {},
  deleteAsync: async () => {},
  makeDirectoryAsync: async () => {},
  getInfoAsync: async () => ({ exists: false }),
  copyAsync: async () => {},
  EncodingType: { Base64: 'base64' },
}));

// expo-constants: constantes de plataforma
mock.module('expo-constants', () => ({
  default: { expoConfig: { name: 'agronex' }, platform: { os: 'web' } },
  expoConfig: { name: 'agronex' },
}));

// expo-linking: apertura de enlaces
mock.module('expo-linking', () => ({
  openURL: async () => {},
  canOpenURL: async () => true,
  createURL: (p: string) => 'agronex://' + p,
  addEventListener: () => ({ remove: () => {} }),
}));

// expo-av / expo-audio: retroalimentacion sonora
mock.module('expo-audio', () => ({
  useAudioPlayer: () => ({ play: () => {}, pause: () => {}, remove: () => {} }),
  useAudioPlayerStatus: () => ({ playing: false }),
  setAudioModeAsync: async () => {},
}));
mock.module('expo-av', () => ({
  Audio: {
    Sound: { createAsync: async () => ({ sound: { playAsync: async () => {}, unloadAsync: async () => {} } }) },
    setAudioModeAsync: async () => {},
  },
}));

// expo-clipboard: copia de enlaces de trazabilidad
mock.module('expo-clipboard', () => ({
  setStringAsync: async () => {},
  getStringAsync: async () => '',
}));

// expo-notifications: notificaciones locales nativas degradadas en pruebas headless
mock.module('expo-notifications', () => ({
  DEFAULT_ACTION_IDENTIFIER: 'expo.modules.notifications.actions.DEFAULT',
  setNotificationHandler: () => {},
  setNotificationChannelAsync: async () => ({}),
  getPermissionsAsync: async () => ({ granted: true, status: 'granted', canAskAgain: true }),
  requestPermissionsAsync: async () => ({ granted: true, status: 'granted', canAskAgain: true }),
  scheduleNotificationAsync: async () => 'mock-notification-id',
  cancelScheduledNotificationAsync: async () => {},
  getAllScheduledNotificationsAsync: async () => [],
  addNotificationResponseReceivedListener: () => ({ remove: () => {} }),
  getLastNotificationResponse: () => null,
  clearLastNotificationResponse: () => {},
  AndroidNotificationPriority: { DEFAULT: 'default', HIGH: 'high', MAX: 'max', LOW: 'low', MIN: 'min' },
  AndroidImportance: { DEFAULT: 3, HIGH: 4, MAX: 5, LOW: 2, MIN: 1, NONE: 0, UNSPECIFIED: -1000 },
  SchedulableTriggerInputTypes: {
    TIME_INTERVAL: 'timeInterval',
    DAILY: 'daily',
    WEEKLY: 'weekly',
    CALENDAR: 'calendar',
    DATE: 'date',
  },
}));

// expo-network: telemetria de conectividad
mock.module('expo-network', () => ({
  getNetworkStateAsync: async () => ({ isConnected: true, isInternetReachable: true }),
  NetworkStateType: { WIFI: 'WIFI', CELLULAR: 'CELLULAR' },
}));

// react-native-safe-area-context: insets seguros degradados en pruebas headless
mock.module('react-native-safe-area-context', () => ({
  SafeAreaProvider: el('safe-area-provider'),
  SafeAreaView: el('safe-area-view'),
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  initialWindowMetrics: {
    frame: { x: 0, y: 0, width: 390, height: 844 },
    insets: { top: 0, right: 0, bottom: 0, left: 0 },
  },
}));

// react-native: nucleo inutilizable en Bun (index.js contiene sintaxis TS sin transpilar).
// Mock base global para cualquier import transitivo incidental (Platform, StyleSheet, etc.);
// los mock.module por archivo registrados despues prevalecen sobre este.
try {
  const { reactNativeTestMock } = require('./tests/helpers/reactNativeTestMock');
  mock.module('react-native', () => reactNativeTestMock);
} catch {
  // react-native ya esta mockeado por el archivo de prueba.
}

// @react-native-community/netinfo: deteccion de red en nativo
mock.module('@react-native-community/netinfo', () => ({
  default: {
    fetch: async () => ({ isConnected: true, isInternetReachable: true, type: 'wifi' }),
    addEventListener: () => () => {},
  },
  fetch: async () => ({ isConnected: true, isInternetReachable: true, type: 'wifi' }),
  addEventListener: () => () => {},
}));

// @react-native-async-storage/async-storage: persistencia particionada por DNI
try {
  const store: Record<string, string> = {};
  mock.module('@react-native-async-storage/async-storage', () => ({
    default: {
      getItem: async (k: string) => store[k] ?? null,
      setItem: async (k: string, v: string) => {
        store[k] = v;
      },
      removeItem: async (k: string) => {
        delete store[k];
      },
      clear: async () => {
        Object.keys(store).forEach((k) => delete store[k]);
      },
      getAllKeys: async () => Object.keys(store),
      multiGet: async (keys: string[]) => keys.map((k) => [k, store[k] ?? null]),
      multiSet: async (pairs: [string, string][]) => {
        pairs.forEach(([k, v]) => (store[k] = v));
      },
      multiRemove: async (keys: string[]) => {
        keys.forEach((k) => delete store[k]);
      },
    },
  }));
} catch {
  // AsyncStorage ya esta mockeado por el archivo de prueba.
}

// lucide-react-native: iconografia vectorial unificada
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
  Sparkles: makeIcon('Sparkles'),
  Sprout: makeIcon('Sprout'),
  Sun: makeIcon('Sun'),
  Thermometer: makeIcon('Thermometer'),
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
