// expo/src/theme/icons.ts
// AGRONEX Enterprise Agritech OS - Sistema Unificado de Iconografia Vectorial
// Andean Clarity System - Lucide React Native - Trazo Constante 1.5 - Cero Emojis
// Conforme a las reglas de diseno institucional y directivas de AGENTS.md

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
  UserPlus,
  UserCheck,
  UserX,
  Phone,
  KeyRound,
  Database,
  History,
  FlaskConical,
  QrCode,
  Check,
  CircleCheck,
  CheckCircle2,
  X,
  TriangleAlert,
  CircleAlert,
  CircleHelp,
  Info,
  Plus,
  Minus,
  Trash,
  Trash2,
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
  Hourglass,
  Shield,
  ShieldCheck,
  Wifi,
  WifiOff,
  ChartColumn,
  ChartBar,
  FileText,
  FileSpreadsheet,
  ClipboardCheck,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Activity,
  TrendingUp,
  Mountain,
  Sun,
  Moon,
  Cloud,
  CloudOff,
  CloudCheck,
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
  Inbox,
  LayoutGrid,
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
  Building2,
  Wrench,
  type LucideIcon,
  type LucideProps,
} from 'lucide-react-native';
import Leaf from 'lucide-react-native/icons/leaf';
import Tractor from 'lucide-react-native/icons/tractor';
import SprayCan from 'lucide-react-native/icons/spray-can';
import { IconSizes, type IconSizeKey } from './tokens';
import { type ThemeColors, lightColors } from './colors';
import { useTheme, defaultThemeValue, type ThemeContextValue } from './ThemeProvider';

/**
 * Grosor de trazo estandar e inmutable para toda la iconografia de AGRONEX:
 * 1.5px hairline uniforme en toda la aplicacion (VAL-DS-002)
 */
export const STANDARD_STROKE_WIDTH = 1.5;

/**
 * Nombres semanticos primarios requeridos por el contrato y la especificacion:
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
 * Nombres semanticos agronomicos y de dominio:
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
  | 'shrub'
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
  | 'qr_code'
  | 'qr-code'
  | 'qr-code-2'
  | 'offline'
  | 'offline_sync'
  | 'mountain'
  | 'altitud'
  | 'altitude'
  | 'agriculture'
  | 'sprout'
  | 'eco'
  | 'shopping-basket'
  | 'water-drop'
  | 'content-cut'
  | 'pest-control';

/**
 * Nombres semanticos generales de interfaz de usuario:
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
  | 'warning-amber'
  | 'triangle_alert'
  | 'triangle-alert'
  | 'alert_triangle'
  | 'alert-triangle'
  | 'alert_circle'
  | 'alert-circle'
  | 'circle_alert'
  | 'circle-alert'
  | 'error'
  | 'error-outline'
  | 'info'
  | 'info-outline'
  | 'help'
  | 'help_outline'
  | 'help-outline'
  | 'plus'
  | 'add'
  | 'minus'
  | 'remove'
  | 'trash'
  | 'delete'
  | 'delete-outline'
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
  | 'log_out'
  | 'log-out'
  | 'exit'
  | 'refresh'
  | 'calendar'
  | 'clock'
  | 'hourglass-empty'
  | 'shield'
  | 'shield_check'
  | 'shield-check'
  | 'admin-panel-settings'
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
  | 'clipboard_check'
  | 'clipboard-check'
  | 'assignment'
  | 'flask'
  | 'science'
  | 'arrow_right'
  | 'arrow-right'
  | 'arrow_forward'
  | 'arrow-forward'
  | 'arrow_left'
  | 'arrow-left'
  | 'swap'
  | 'user'
  | 'users'
  | 'people'
  | 'manage-accounts'
  | 'person'
  | 'person-outline'
  | 'person-off'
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
  | 'menu-book'
  | 'inbox'
  | 'package'
  | 'inventory-2'
  | 'grid_view'
  | 'grid-view'
  | 'sun'
  | 'moon'
  | 'luna'
  | 'dark_mode'
  | 'dark-mode'
  | 'light_mode'
  | 'light-mode'
  | 'cloud'
  | 'cloud_off'
  | 'cloud-off'
  | 'cloud_done'
  | 'cloud-done'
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
  | 'bell'
  | 'building'
  | 'sede'
  | 'sucursal'
  | 'branch'
  | 'wrench'
  | 'maintenance'
  | 'mantenimiento';

export type SemanticIconName = PrimarySemanticIconName | AgronomicIconName | UiIconName;

export type IconDirection = 'right' | 'left' | 'up' | 'down';

export type IconSize = IconSizeKey | number;

/**
 * Icono seguro de contingencia vectorial.
 * CERO emojis bajo cualquier circunstancia (Regla sagrada AGRONEX).
 */
export const FALLBACK_ICON: LucideIcon = CircleAlert;

/**
 * Mapa canonico de iconos vectoriales semanticos indexados sobre Lucide.
 */
export const SEMANTIC_ICON_MAP: Record<string, LucideIcon> = {
  // 1. Primarios requeridos por la especificacion
  home: House,
  search: Search,
  lot: LandPlot,
  'land-plot': LandPlot,
  land_plot: LandPlot,
  harvest: Wheat,
  irrigation: Droplets,
  pruning: Scissors,
  pest: Bug,
  sync: RefreshCw,
  settings: Settings,
  chevron: ChevronRight,

  // 2. Dominio Agronomico y Palto Hass Andarapa
  cosecha: Wheat,
  'shopping-basket': Wheat,
  riego: Droplets,
  'water-drop': Droplets,
  poda: Scissors,
  'content-cut': Scissors,
  sanidad: Bug,
  fitosanitario: Bug,
  'pest-control': Bug,
  fertilizacion: Leaf,
  fertilizer: Sprout,
  abono: Sprout,
  agriculture: Tractor,
  sprout: Sprout,
  eco: Sprout,
  postcosecha: Package,
  postharvest: Package,
  package: Package,
  'inventory-2': Package,
  insumos: SprayCan,
  supplies: Boxes,
  arbol: Trees,
  arbol_palto: Trees,
  tree: Trees,
  shrub: Leaf,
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
  flask: FlaskConical,
  science: FlaskConical,
  spss: FileSpreadsheet,
  lote_qr: QrCode,
  qr: QrCode,
  qr_code: QrCode,
  'qr-code': QrCode,
  'qr-code-2': QrCode,
  'qr-code-scanner': QrCode,
  offline: WifiOff,
  offline_sync: RefreshCw,
  refresh: RefreshCw,
  mountain: Mountain,
  altitud: Mountain,
  altitude: Mountain,
  sun: Sun,
  moon: Moon,
  luna: Moon,
  dark_mode: Moon,
  'dark-mode': Moon,
  light_mode: Sun,
  'light-mode': Sun,
  cloud: Cloud,
  cloud_off: CloudOff,
  'cloud-off': CloudOff,
  cloud_done: CloudCheck,
  'cloud-done': CloudCheck,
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
  'check-circle': CheckCircle2,
  close: X,
  x: X,
  alert: TriangleAlert,
  warning: TriangleAlert,
  'warning-amber': TriangleAlert,
  triangle_alert: TriangleAlert,
  'triangle-alert': TriangleAlert,
  alert_triangle: TriangleAlert,
  'alert-triangle': TriangleAlert,
  alert_circle: CircleAlert,
  'alert-circle': CircleAlert,
  circle_alert: CircleAlert,
  'circle-alert': CircleAlert,
  error: CircleAlert,
  'error-outline': CircleAlert,
  info: Info,
  'info-outline': Info,
  help: CircleHelp,
  help_outline: CircleHelp,
  'help-outline': CircleHelp,
  plus: Plus,
  add: Plus,
  minus: Minus,
  remove: Minus,
  trash: Trash,
  delete: Trash,
  'delete-outline': Trash2,
  'trash-2': Trash2,
  trash_2: Trash2,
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
  log_out: LogOut,
  'log-out': LogOut,
  exit: LogOut,
  calendar: Calendar,
  clock: Clock,
  'hourglass-empty': Hourglass,
  shield: Shield,
  shield_check: ShieldCheck,
  'shield-check': ShieldCheck,
  'admin-panel-settings': ShieldCheck,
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
  code: FileText,
  spreadsheet: FileSpreadsheet,
  'table-chart': FileSpreadsheet,
  table_chart: FileSpreadsheet,
  clipboard_check: ClipboardCheck,
  'clipboard-check': ClipboardCheck,
  assignment: ClipboardCheck,
  arrow_right: ArrowRight,
  'arrow-right': ArrowRight,
  arrow_forward: ArrowRight,
  'arrow-forward': ArrowRight,
  arrow_left: ArrowLeft,
  'arrow-left': ArrowLeft,
  user: User,
  person: User,
  'person-outline': User,
  'person-off': UserX,
  'user-x': UserX,
  user_x: UserX,
  'user-plus': UserPlus,
  user_plus: UserPlus,
  'user-check': UserCheck,
  user_check: UserCheck,
  phone: Phone,
  'key-round': KeyRound,
  key_round: KeyRound,
  'badge-check': ShieldCheck,
  badge_check: ShieldCheck,
  storage: Database,
  database: Database,
  schedule: Clock,
  history: History,
  analytics: ChartColumn,
  'volume-up': Volume2,
  volume_up: Volume2,
  users: Users,
  groups: Users,
  people: Users,
  'manage-accounts': Users,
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
  'menu-book': BookOpen,
  inbox: Inbox,
  grid_view: LayoutGrid,
  'grid-view': LayoutGrid,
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
  building: Building2,
  sede: Building2,
  sucursal: Building2,
  branch: Building2,
  wrench: Wrench,
  maintenance: Wrench,
  mantenimiento: Wrench,
};

/**
 * Retorna la lista completa de nombres semanticos registrados en el mapa.
 */
export function getSemanticIconNames(): string[] {
  return Object.keys(SEMANTIC_ICON_MAP);
}

/**
 * Normaliza nombres semanticos de iconos eliminando mayusculas y espacios.
 */
export function normalizeSemanticIconName(name: string): string {
  if (!name) return 'home';
  return name.trim().toLowerCase();
}

/**
 * Verifica si un nombre de icono esta registrado en el mapa semantico.
 */
export function isSemanticIconName(name: string): boolean {
  const norm = normalizeSemanticIconName(name);
  if (norm === 'chevron') return true;
  if (norm in SEMANTIC_ICON_MAP) return true;
  const underscoreNorm = norm.replace(/-/g, '_');
  if (underscoreNorm in SEMANTIC_ICON_MAP) return true;
  const hyphenNorm = norm.replace(/_/g, '-');
  return hyphenNorm in SEMANTIC_ICON_MAP;
}

/**
 * Obtiene el componente Lucide correspondiente segun el nombre semantico y direccion opcional.
 */
export function getIconComponent(name: SemanticIconName | string, direction?: IconDirection): LucideIcon {
  const norm = normalizeSemanticIconName(name);

  // Tratamiento especial de chevron con direccion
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

  // Busqueda directa o con reemplazo de guiones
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
 * Resuelve el tamano en pixeles a partir de la escala de tokens o un valor numerico explicito.
 */
export function resolveIconSize(size?: IconSize): number {
  if (typeof size === 'number') {
    return size;
  }
  if (typeof size === 'string' && size in IconSizes) {
    return IconSizes[size as IconSizeKey];
  }
  return IconSizes.base; // 24px estandar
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
 * Resuelve el color final del icono integrandolo con las variables del tema activo.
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
   * Nombre semantico del icono (ej. 'home', 'search', 'lot', 'harvest', 'irrigation', etc.)
   */
  name: SemanticIconName | string;

  /**
   * Tamano del icono: token ('xs', 'sm', 'md', 'base', 'lg', 'xl', '2xl') o numero en px.
   * Default: 'base' (24px)
   */
  size?: IconSize;

  /**
   * Color del icono: clave semantica de ThemeColors (ej. 'primary', 'harvest', 'danger', 'textSecondary')
   * o color CSS/Hex arbitrario. Si se omite, toma theme.colors.text.
   */
  color?: keyof ThemeColors | string;

  /**
   * Grosor de linea vectorial.
   * Default: STANDARD_STROKE_WIDTH (1.5)
   */
  strokeWidth?: number;

  /**
   * Direccion opcional cuando name es 'chevron' ('right', 'left', 'up', 'down').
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
 * Componente Unificado de Iconografia Vectorial de AGRONEX (Andean Clarity System)
 *
 * Caracteristicas:
 * - Trazo uniforme constante de 1.5px (strokeWidth).
 * - Integracion total con tokens de tamano (IconSizes) y colores del tema activo.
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
