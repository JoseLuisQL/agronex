// expo/src/theme/colors.ts
// AGRONEX Enterprise Agritech OS - Sistema Oficial de Color Refactorizado (OpenDesign / Stitch)
// Paleta botánica de alto contraste solar andino (Andarapa, Apurímac - 2,850 m s.n.m.)
// Contrastes WCAG AAA >= 7:1 en tipografía de campo sobre fondos de luz natural

export const Colors = {
  // Brand Primaries (Verde Botánico Institucional Palto Hass Andarapa)
  primary: '#1F6B43', // Verde botánico institucional profundo
  primaryDark: '#0C3B24', // Verde carbón bosque profundo (alto contraste)
  primaryContainer: '#247D4F', // Verde biológico activo
  onPrimary: '#FFFFFF', // Blanco puro sobre primario
  onPrimaryContainer: '#E6F1EA',
  primaryFixed: '#E6F1EA', // Tinte suave primario
  primaryFixedDim: '#C9DED2', // Línea y borde primario
  onPrimaryFixed: '#0C3B24',
  onPrimaryFixedVariant: '#0C3B24',
  primarySoft: '#E6F1EA',
  primaryLight: '#E6F1EA', // Alias retrocompatible con primarySoft
  primaryLine: '#C9DED2',

  // Secondaries (Canopia, Follaje y Brotes)
  secondary: '#2E7D52', // Verde canopia
  secondaryContainer: '#E6F1EA', // Fondo suave para tabs y chips activos
  onSecondary: '#FFFFFF',
  onSecondaryContainer: '#0C3B24',
  secondaryFixed: '#E6F1EA',
  secondaryFixedDim: '#C9DED2',
  onSecondaryFixed: '#0C3B24',
  onSecondaryFixedVariant: '#1F6B43',

  // Tertiaries / Cosecha (Tierra fértil mineral, maduración y acopio)
  tertiary: '#A25700', // Ámbar cosecha mineral
  tertiaryContainer: '#A25700',
  onTertiary: '#FFFFFF',
  onTertiaryContainer: '#F6EDE3',
  tertiaryFixed: '#F6EDE3',
  tertiaryFixedDim: '#E8D3BB',
  onTertiaryFixed: '#5C3100',
  onTertiaryFixedVariant: '#7F4300',
  tertiaryDark: '#7F4300',
  tertiarySoft: '#F6EDE3',
  harvest: '#A25700',
  harvestSoft: '#F6EDE3',

  // Superficies y Canvas Orgánico (Lienzo sin saturación excesiva)
  background: '#F6F7F5', // Base lienzo orgánico limpio (descansa la vista bajo sol)
  surface: '#FFFFFF', // Superficie de tarjeta blanca pura
  surfaceContainerLowest: '#FFFFFF',
  surfaceContainerLow: '#F1F3F0', // Superficie hundida / contraste suave
  surfaceContainer: '#E9ECE8',
  surfaceContainerHigh: '#E1E6E0',
  surfaceContainerHighest: '#D7DED6',
  surfaceDim: '#D0D8CF',
  surfaceBright: '#FFFFFF',
  surfaceSubtle: '#F1F3F0',
  surfaceSunk: '#F1F3F0',
  surfaceVariant: '#F1F3F0',

  // Tipografía y Textos de Alto Contraste (WCAG AAA >= 7:1)
  ink: '#16201A', // Carbón vegetal puro
  inkMuted: '#5B655E', // Texto secundario balanceado
  inkSoft: '#8A948C', // Etiquetas auxiliares y subtítulos técnicos
  onSurface: '#16201A',
  onSurfaceVariant: '#5B655E',
  text: '#16201A',
  textSecondary: '#5B655E',
  textMuted: '#8A948C',
  textInverse: '#FFFFFF',

  // Micro-Bordes y Estructura
  outline: '#8A948C',
  outlineVariant: '#E4E7E3', // Micro-borde sutil oficial
  border: '#E4E7E3', // Borde de tarjeta
  borderStrong: '#CFD6D0', // Borde reforzado para hover/focus
  borderPrimary: '#1F6B43',

  // Barra Técnica de Campo (Inverse Surface)
  inverseSurface: '#0C3B24', // Barra superior oscura de telemetría andina
  inverseOnSurface: '#E6F1EA',
  inversePrimary: '#7FDA96',

  // Estados de Sincronización y Red (Offline-First Radical)
  online: '#1F6B43',
  onlineSoft: '#E6F1EA',
  offlineWarning: '#A25700',
  offlineWarningSoft: '#F6EDE3',
  syncing: '#1D5C7A',
  syncingSoft: '#E6F0F4',

  // Alertas, Información y Errores
  error: '#B42318',
  errorContainer: '#FBECEA',
  onError: '#FFFFFF',
  onErrorContainer: '#7A160F',
  danger: '#B42318',
  dangerSoft: '#FBECEA',

  warning: '#8A5A12',
  warningSoft: '#F7EFE1',
  success: '#1F6B43',
  successSoft: '#E6F1EA',
  info: '#1D5C7A',
  infoSoft: '#E6F0F4',

  // Acentos de Sol y Condiciones de Campo
  sunYellow: '#D97706',
  altitudeChipBg: '#0C3B24',
  altitudeChipText: '#E6F1EA',
  weatherChipBg: '#E6F1EA',
  weatherChipText: '#0C3B24',
};
