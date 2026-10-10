// expo/src/theme/icons.ts
// AGRONEX Enterprise Agritech OS - Sistema Unificado de Iconografía Vectorial
// Andean Botanical Precision • Lucide React Native • Trazo Constante 1.5 • Cero Emojis
// Conforme a las reglas de diseño institucional y directivas de AGENTS.md

import React, { forwardRef } from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import {
  House,
  Search,
  LandPlot,
  Wheat,
  Droplets,
  Scissors,
  Bug,
  RefreshCw,
  Settings,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  Sprout,
  Package,
  Boxes,
  Trees,
  Apple,
  MapPin,
  User,
  Users,
  FlaskConical,
  QrCode,
  Check,
  CircleCheck,
  X,
  TriangleAlert,
  CircleAlert,
  Info,
  Plus,
  Minus,
  Trash,
  Pencil,
  Eye,
  EyeOff,
  Funnel,
  ListFilter,
  Download,
  Upload,
  Camera,
  Image,
  LogOut,
  Calendar,
  Clock,
  Shield,
  ShieldCheck,
  Wifi,
  WifiOff,
  ChartColumn,
  ChartBar,
  FileText,
  FileSpreadsheet,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Activity,
  TrendingUp,
  Mountain,
  Sun,
  Moon,
  Cloud,
  CloudRain,
  CloudSun,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudSnow,
  Wind,
  Thermometer,
  ArrowLeftRight,
  Share2,
  Copy,
  ExternalLink,
  Lock,
  BookOpen,
  Menu,
  Ellipsis,
  LayoutDashboard,
  Map,
  LocateFixed,
  Compass,
  Crosshair,
  Navigation,
  Volume2,
  VolumeX,
  Bell,
  type LucideIcon,
  type LucideProps,
} from 'lucide-react-native';
import { IconSizes, type IconSizeKey } from './tokens';
import { type ThemeColors, lightColors } from './colors';
import { useTheme, defaultThemeValue, type ThemeContextValue } from './ThemeProvider';

/**
 * Grosor de trazo estándar e inmutable para toda la iconografía de AGRONEX:
 * 1.5px hairline uniforme en toda la aplicación (VAL-DS-002)
 */
export const STANDARD_STROKE_WIDTH = 1.5;

/**
 * Nombres semánticos primarios requeridos por el contrato y la especificación:
 * home, search, lot, harvest, irrigation, pruning, pest, sync, settings, chevron
 */
export type PrimarySemanticIconName =
  | 'home'
  | 'search'
  | 'lot'
  | 'harvest'
  | 'irrigation'
  | 'pruning'
  | 'pest'
  | 'sync'
  | 'settings'
  | 'chevron';

/**
 * Nombres semánticos agronómicos y de dominio:
 */
export type AgronomicIconName =
  | 'cosecha'
  | 'riego'
  | 'poda'
  | 'sanidad'
  | 'fitosanitario'
  | 'fertilizacion'
  | 'fertilizer'
  | 'abono'
  | 'postcosecha'
  | 'postharvest'
  | 'insumos'
  | 'supplies'
  | 'arbol'
  | 'arbol_palto'
  | 'tree'
  | 'palta'
  | 'palta_fruto'
  | 'fruit'
  | 'parcela'
  | 'parcel'
  | 'productor'
  | 'producer'
  | 'investigacion'
  | 'research'
  | 'spss'
  | 'lote_qr'
  | 'qr'
  | 'offline'
  | 'offline_sync';

/**
 * Nombres semánticos generales de interfaz de usuario:
 */
export type UiIconName =
  | 'chevron_right'
  | 'chevron-right'
  | 'chevron_left'
  | 'chevron-left'
  | 'chevron_down'
  | 'chevron-down'
  | 'chevron_up'
  | 'chevron-up'
  | 'chevrons_up_down'
  | 'chevrons-up-down'
  | 'selector'
  | 'check'
  | 'check_circle'
  | 'check-circle'
  | 'close'
  | 'x'
  | 'alert'
  | 'warning'
  | 'triangle_alert'
  | 'triangle-alert'
  | 'alert_circle'
  | 'alert-circle'
  | 'error'
  | 'info'
  | 'plus'
  | 'add'
  | 'minus'
  | 'remove'
  | 'trash'
  | 'delete'
  | 'edit'
  | 'pencil'
  | 'eye'
  | 'eye_off'
  | 'eye-off'
  | 'filter'
  | 'funnel'
  | 'list_filter'
  | 'list-filter'
  | 'download'
  | 'upload'
  | 'camera'
  | 'image'
  | 'photo'
  | 'logout'
  | 'exit'
  | 'calendar'
  | 'clock'
  | 'shield'
  | 'shield_check'
  | 'shield-check'
  | 'verified'
  | 'wifi'
  | 'wifi_off'
  | 'wifi-off'
  | 'chart'
  | 'stats'
  | 'chart_column'
  | 'chart-column'
  | 'chart_bar'
  | 'chart-bar'
  | 'file'
  | 'document'
  | 'file_text'
  | 'file-text'
  | 'spreadsheet'
  | 'arrow_right'
  | 'arrow-right'
  | 'arrow_left'
  | 'arrow-left'
  | 'user'
  | 'users'
  | 'sparkles'
  | 'activity'
  | 'trending_up'
  | 'trending-up'
  | 'share'
  | 'copy'
  | 'external_link'
  | 'external-link'
  | 'lock'
  | 'book'
  | 'notebook'
  | 'book_open'
  | 'book-open'
  | 'sun'
  | 'moon'
  | 'luna'
  | 'dark_mode'
  | 'light_mode'
  | 'cloud'
  | 'cloud_rain'
  | 'cloud-rain'
  | 'cloud_sun'
  | 'cloud-sun'
  | 'cloud_drizzle'
  | 'cloud-drizzle'
  | 'cloud_fog'
  | 'cloud-fog'
  | 'cloud_lightning'
  | 'cloud-lightning'
  | 'cloud_snow'
  | 'cloud-snow'
  | 'wind'
  | 'viento'
  | 'clima'
  | 'weather'
  | 'thermometer'
  | 'temperatura'
  | 'menu'
  | 'more'
  | 'ellipsis'
  | 'more_horizontal'
  | 'more-horizontal'
  | 'layout_dashboard'
  | 'layout-dashboard'
  | 'dashboard'
  | 'map'
  | 'gps'
  | 'locate'
  | 'crosshair'
  | 'compass'
  | 'navigation'
  | 'map_pin'
  | 'map-pin'
  | 'volume'
  | 'volume-2'
  | 'volume_2'
  | 'volume-x'
  | 'volume_x'
  | 'sound'
  | 'audio'
  | 'bell';

export type SemanticIconName = PrimarySemanticIconName | AgronomicIconName | UiIconName;

export type IconDirection = 'right' | 'left' | 'up' | 'down';

export type IconSize = IconSizeKey | number;

/**
 * Icono seguro de contingencia vectorial.
 * CERO emojis bajo cualquier circunstancia (Regla sagrada AGRONEX).
 */
export const FALLBACK_ICON: LucideIcon = CircleAlert;

/**
 * Mapa canónico de iconos vectoriales semánticos indexados sobre Lucide.
 */
export const SEMANTIC_ICON_MAP: Record<string, LucideIcon> = {
  // 1. Primarios requeridos por la especificación
  home: House,
  search: Search,
  lot: LandPlot,
  harvest: Wheat,
  irrigation: Droplets,
  pruning: Scissors,
  pest: Bug,
  sync: RefreshCw,
  settings: Settings,
  chevron: ChevronRight,

  // 2. Dominio Agronómico & Palto Hass Andarapa
  cosecha: Wheat,
  riego: Droplets,
  poda: Scissors,
  sanidad: Bug,
  fitosanitario: Bug,
  fertilizacion: Sprout,
  fertilizer: Sprout,
  abono: Sprout,
  postcosecha: Package,
  postharvest: Package,
  insumos: Boxes,
  supplies: Boxes,
  arbol: Trees,
  arbol_palto: Trees,
  tree: Trees,
  palta: Apple,
  palta_fruto: Apple,
  fruit: Apple,
  parcela: MapPin,
  parcel: MapPin,
  map_pin: MapPin,
  'map-pin': MapPin,
  productor: User,
  producer: User,
  investigacion: FlaskConical,
  research: FlaskConical,
  spss: FileSpreadsheet,
  lote_qr: QrCode,
  qr: QrCode,
  offline: WifiOff,
  offline_sync: RefreshCw,
  mountain: Mountain,
  altitud: Mountain,
  altitude: Mountain,
  sun: Sun,
  moon: Moon,
  luna: Moon,
  dark_mode: Moon,
  light_mode: Sun,
  cloud: Cloud,
  cloud_rain: CloudRain,
  'cloud-rain': CloudRain,
  cloud_sun: CloudSun,
  'cloud-sun': CloudSun,
  cloud_drizzle: CloudDrizzle,
  'cloud-drizzle': CloudDrizzle,
  cloud_fog: CloudFog,
  'cloud-fog': CloudFog,
  cloud_lightning: CloudLightning,
  'cloud-lightning': CloudLightning,
  cloud_snow: CloudSnow,
  'cloud-snow': CloudSnow,
  wind: Wind,
  viento: Wind,
  clima: Sun,
  weather: Sun,
  thermometer: Thermometer,
  temperatura: Thermometer,
  swap: ArrowLeftRight,

  // 3. Controles Direccionales y Chevron
  chevron_right: ChevronRight,
  'chevron-right': ChevronRight,
  chevron_left: ChevronLeft,
  'chevron-left': ChevronLeft,
  chevron_down: ChevronDown,
  'chevron-down': ChevronDown,
  chevron_up: ChevronUp,
  'chevron-up': ChevronUp,
  chevrons_up_down: ChevronsUpDown,
  'chevrons-up-down': ChevronsUpDown,
  selector: ChevronsUpDown,

  // 4. Estados y Acciones de Interfaz
  check: Check,
  check_circle: CircleCheck,
  'check-circle': CircleCheck,
  close: X,
  x: X,
  alert: TriangleAlert,
  warning: TriangleAlert,
  triangle_alert: TriangleAlert,
  'triangle-alert': TriangleAlert,
  alert_circle: CircleAlert,
  'alert-circle': CircleAlert,
  error: CircleAlert,
  info: Info,
  plus: Plus,
  add: Plus,
  minus: Minus,
  remove: Minus,
  trash: Trash,
  delete: Trash,
  edit: Pencil,
  pencil: Pencil,
  eye: Eye,
  eye_off: EyeOff,
  'eye-off': EyeOff,
  filter: Funnel,
  funnel: Funnel,
  list_filter: ListFilter,
  'list-filter': ListFilter,
  download: Download,
  upload: Upload,
  camera: Camera,
  image: Image,
  photo: Image,
  logout: LogOut,
  exit: LogOut,
  calendar: Calendar,
  clock: Clock,
  shield: Shield,
  shield_check: ShieldCheck,
  'shield-check': ShieldCheck,
  verified: ShieldCheck,
  wifi: Wifi,
  wifi_off: WifiOff,
  'wifi-off': WifiOff,
  chart: ChartColumn,
  stats: ChartColumn,
  chart_column: ChartColumn,
  'chart-column': ChartColumn,
  chart_bar: ChartBar,
  'chart-bar': ChartBar,
  file: FileText,
  document: FileText,
  file_text: FileText,
  'file-text': FileText,
  spreadsheet: FileSpreadsheet,
  arrow_right: ArrowRight,
  'arrow-right': ArrowRight,
  arrow_left: ArrowLeft,
  'arrow-left': ArrowLeft,
  user: User,
  users: Users,
  sparkles: Sparkles,
  activity: Activity,
  trending_up: TrendingUp,
  'trending-up': TrendingUp,
  share: Share2,
  copy: Copy,
  external_link: ExternalLink,
  'external-link': ExternalLink,
  lock: Lock,
  book: BookOpen,
  notebook: BookOpen,
  book_open: BookOpen,
  'book-open': BookOpen,
  menu: Menu,
  more: Ellipsis,
  ellipsis: Ellipsis,
  more_horizontal: Ellipsis,
  'more-horizontal': Ellipsis,
  layout_dashboard: LayoutDashboard,
  'layout-dashboard': LayoutDashboard,
  dashboard: LayoutDashboard,
  map: Map,
  gps: LocateFixed,
  locate: LocateFixed,
  crosshair: Crosshair,
  compass: Compass,
  navigation: Navigation,
  volume: Volume2,
  'volume-2': Volume2,
  volume_2: Volume2,
  'volume-x': VolumeX,
  volume_x: VolumeX,
  sound: Volume2,
  audio: Volume2,
  bell: Bell,
};

/**
 * Normaliza nombres semánticos de iconos eliminando mayúsculas y espacios.
 */
export function normalizeSemanticIconName(name: string): string {
  if (!name) return 'home';
  return name.trim().toLowerCase();
}

/**
 * Verifica si un nombre de icono está registrado en el mapa semántico.
 */
export function isSemanticIconName(name: string): boolean {
  const norm = normalizeSemanticIconName(name);
  return norm in SEMANTIC_ICON_MAP;
}

/**
 * Obtiene el componente Lucide correspondiente según el nombre semántico y dirección opcional.
 */
export function getIconComponent(name: SemanticIconName | string, direction?: IconDirection): LucideIcon {
  const norm = normalizeSemanticIconName(name);

  // Tratamiento especial de chevron con dirección
  if (norm === 'chevron') {
    switch (direction) {
      case 'left':
        return ChevronLeft;
      case 'up':
        return ChevronUp;
      case 'down':
        return ChevronDown;
      case 'right':
      default:
        return ChevronRight;
    }
  }

  // Búsqueda directa o con reemplazo de guiones
  if (SEMANTIC_ICON_MAP[norm]) {
    return SEMANTIC_ICON_MAP[norm];
  }

  const underscoreNorm = norm.replace(/-/g, '_');
  if (SEMANTIC_ICON_MAP[underscoreNorm]) {
    return SEMANTIC_ICON_MAP[underscoreNorm];
  }

  const hyphenNorm = norm.replace(/_/g, '-');
  if (SEMANTIC_ICON_MAP[hyphenNorm]) {
    return SEMANTIC_ICON_MAP[hyphenNorm];
  }

  // Fallback seguro sin emojis
  return FALLBACK_ICON;
}

/**
 * Resuelve el tamaño en píxeles a partir de la escala de tokens o un valor numérico explícito.
 */
export function resolveIconSize(size?: IconSize): number {
  if (typeof size === 'number') {
    return size;
  }
  if (typeof size === 'string' && size in IconSizes) {
    return IconSizes[size as IconSizeKey];
  }
  return IconSizes.base; // 24px estándar
}

/**
 * Verifica de forma segura si existe un despachador activo de React hooks
 * para prevenir advertencias e inconsistencias en ejecuciones aisladas o pruebas.
 */
function hasHookDispatcher(): boolean {
  try {
    const internals = (React as any).__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
    if (internals && internals.H === null) {
      return false;
    }
    const secret = (React as any).__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED;
    if (secret && secret.ReactCurrentDispatcher && secret.ReactCurrentDispatcher.current === null) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Obtiene el tema activo con salvaguarda defensiva para entornos headless y pruebas unitarias.
 */
export function useSafeTheme(): ThemeContextValue {
  if (!hasHookDispatcher()) {
    return defaultThemeValue;
  }
  try {
    return useTheme() ?? defaultThemeValue;
  } catch {
    return defaultThemeValue;
  }
}

/**
 * Resuelve el color final del icono integrándolo con las variables del tema activo.
 */
export function resolveIconColor(
  color?: keyof ThemeColors | string,
  themeColors: ThemeColors = lightColors
): string {
  if (!color) {
    return themeColors.text;
  }
  if (typeof color === 'string' && color in themeColors) {
    return (themeColors as any)[color];
  }
  return color;
}

export interface IconProps extends Omit<LucideProps, 'size' | 'color' | 'strokeWidth'> {
  /**
   * Nombre semántico del icono (ej. 'home', 'search', 'lot', 'harvest', 'irrigation', etc.)
   */
  name: SemanticIconName | string;

  /**
   * Tamaño del icono: token ('xs', 'sm', 'md', 'base', 'lg', 'xl', '2xl') o número en px.
   * Default: 'base' (24px)
   */
  size?: IconSize;

  /**
   * Color del icono: clave semántica de ThemeColors (ej. 'primary', 'harvest', 'danger', 'textSecondary')
   * o color CSS/Hex arbitrario. Si se omite, toma theme.colors.text.
   */
  color?: keyof ThemeColors | string;

  /**
   * Grosor de línea vectorial.
   * Default: STANDARD_STROKE_WIDTH (1.5)
   */
  strokeWidth?: number;

  /**
   * Dirección opcional cuando name es 'chevron' ('right', 'left', 'up', 'down').
   * Default: 'right'
   */
  direction?: IconDirection;

  /**
   * Estilos de contenedor o layout adicionales.
   */
  style?: StyleProp<ViewStyle>;

  /**
   * Etiqueta de accesibilidad (por defecto: "Icono {name}").
   */
  accessibilityLabel?: string;
}

/**
 * Componente Unificado de Iconografía Vectorial de AGRONEX (Andean Botanical Precision)
 *
 * Características:
 * - Trazo uniforme constante de 1.5px (strokeWidth).
 * - Integración total con tokens de tamaño (IconSizes) y colores del tema activo.
 * - Cero emojis en mapeos, estados de error o contingencias.
 * - Soporte total para Web SPA y Android nativo con react-native-svg y Lucide.
 */
export const Icon = forwardRef<any, IconProps>(function Icon(
  {
    name,
    size = 'base',
    color,
    strokeWidth = STANDARD_STROKE_WIDTH,
    direction,
    style,
    accessibilityLabel,
    ...rest
  },
  ref
) {
  const theme = useSafeTheme();
  const IconComponent = getIconComponent(name, direction);
  const resolvedSize = resolveIconSize(size);
  const resolvedColor = resolveIconColor(color, theme.colors);

  const label = accessibilityLabel || `Icono ${normalizeSemanticIconName(name)}`;

  return React.createElement(IconComponent as any, {
    ref,
    size: resolvedSize,
    color: resolvedColor,
    strokeWidth,
    style,
    accessibilityRole: 'image',
    accessibilityLabel: label,
    ...rest,
  });
});

Icon.displayName = 'Icon';
