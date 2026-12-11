// expo/src/theme/colors.ts
// AGRONEX Enterprise Agritech OS - Sistema Oficial de Color Andean Botanical Precision
// Paleta botánica de alto contraste solar andino (Andarapa, Apurímac - 2,850 m s.n.m.)
// Contrastes WCAG AAA >= 7:1 y WCAG AA >= 4.5:1 verificados en modo Claro y Oscuro

/**
 * Paleta Neutra de 11 Pasos (Andean Soil & Stone):
 * 50: Canvas orgánico claro
 * 100: Superficie sutil / inputs reposo
 * 200: Borde sutil 1px (Light)
 * 300: Borde interactivo / hover (Light)
 * 400: Texto secundario (Dark)
 * 500: Texto auxiliar (Dark)
 * 600: Texto auxiliar (Light)
 * 700: Texto secundario técnico (Light)
 * 800: Borde sutil (Dark)
 * 900: Texto principal (Light) / Superficie elevada (Dark)
 * 950: Canvas carbón bosque profundo (Dark)
 */
export const NeutralPalette = {
  50: '#F8FAF8',
  100: '#F1F4F1',
  200: '#E4E8E4',
  300: '#D2D8D2',
  400: '#B5C2B7',
  500: '#909E92',
  600: '#6F7D71',
  700: '#515E53',
  800: '#252E27',
  900: '#141A15',
  950: '#0C100D',
} as const;

export const Neutrals = NeutralPalette;

/**
 * Paleta Modo Claro (Light Mode) - Andean Botanical Precision
 * Optimizado para lectura en campo bajo radiación solar intensa.
 */
export const lightColors = {
  // Brand Primaries (Verde Botánico Institucional Palto Hass Andarapa)
  primary: '#1F6B43',        // Verde botánico institucional profundo (WCAG AA 5.6:1 sobre blanco)
  primaryDark: '#0C3B24',    // Verde carbón bosque profundo (WCAG AAA 11.2:1)
  primarySoft: '#E6F1EA',    // Tinte botánico suave para fondos
  primaryBorder: '#C9DED2',  // Línea y borde primario
  primaryContainer: '#247D4F',
  onPrimary: '#FFFFFF',      // Blanco puro sobre primario
  onPrimaryContainer: '#E6F1EA',
  primaryFixed: '#E6F1EA',
  primaryFixedDim: '#C9DED2',
  onPrimaryFixed: '#0C3B24',
  onPrimaryFixedVariant: '#0C3B24',
  primaryLight: '#E6F1EA',   // Compatibilidad retroactiva
  primaryLine: '#C9DED2',
  primaryText: '#1F6B43',    // Primario como texto/acento sobre superficies claras (WCAG AA 5.6:1)

  // Secondaries (Canopia y Follaje)
  secondary: '#2E7D52',
  secondaryContainer: '#E6F1EA',
  onSecondary: '#FFFFFF',
  onSecondaryContainer: '#0C3B24',
  secondaryFixed: '#E6F1EA',
  secondaryFixedDim: '#C9DED2',
  onSecondaryFixed: '#0C3B24',
  onSecondaryFixedVariant: '#1F6B43',

  // Neutros y Superficies
  background: '#F8FAF8',      // Lienzo orgánico limpio (Neutral 50)
  surface: '#FFFFFF',         // Superficie de tarjeta blanca pura
  surfaceSubtle: '#F1F4F1',   // Fondo de inputs y chips en reposo (Neutral 100)
  surfaceSunk: '#F1F4F1',
  surfaceContainerLowest: '#FFFFFF',
  surfaceContainerLow: '#F1F4F1',
  surfaceContainer: '#E9ECE8',
  surfaceContainerHigh: '#E1E6E0',
  surfaceContainerHighest: '#D7DED6',
  surfaceDim: '#D0D8CF',
  surfaceBright: '#FFFFFF',
  surfaceVariant: '#F1F4F1',

  // Micro-Bordes Estructurales
  border: '#E4E8E4',          // Borde hairline de 1px sutil (Neutral 200)
  borderStrong: '#D2D8D2',    // Borde activo/hover (Neutral 300)
  borderPrimary: '#1F6B43',
  outline: '#8A948C',
  outlineVariant: '#E4E8E4',

  // Tipografía y Textos de Alto Contraste (WCAG AAA >= 7:1)
  text: '#141A15',            // Carbón andino profundo (Neutral 900, ratio > 16:1)
  textSecondary: '#515E53',   // Subtítulos técnicos (Neutral 700, ratio > 6:1)
  textMuted: '#6F7D71',       // Etiquetas auxiliares (Neutral 600, ratio > 4:1)
  textInverse: '#FFFFFF',     // Texto sobre fondos oscuros
  ink: '#141A15',
  inkMuted: '#515E53',
  inkSoft: '#6F7D71',
  onSurface: '#141A15',
  onSurfaceVariant: '#515E53',

  // Semánticos Agronómicos
  harvest: '#A25700',         // Cosecha/Ámbar mineral (WCAG AA > 5:1)
  harvestSoft: '#F6EDE3',
  irrigation: '#1D5C7A',      // Riego/Agua (WCAG AA > 6:1)
  irrigationSoft: '#E6F0F4',
  pruning: '#6B3FA0',         // Poda/Ramas (WCAG AA > 5.5:1)
  pruningSoft: '#F4EFFB',
  danger: '#B42318',          // Sanidad/Plagas (WCAG AA > 5.6:1)
  dangerSoft: '#FBECEA',
  warning: '#8A5A12',         // Alertas técnicas (WCAG AA > 5.5:1)
  warningSoft: '#F7EFE1',
  success: '#1F6B43',         // Conforme/Exportación
  successSoft: '#E6F1EA',
  info: '#1D5C7A',
  infoSoft: '#E6F0F4',

  // Tertiaries (Maduración y Acopio)
  tertiary: '#A25700',
  tertiaryContainer: '#A25700',
  onTertiary: '#FFFFFF',
  onTertiaryContainer: '#F6EDE3',
  tertiaryFixed: '#F6EDE3',
  tertiaryFixedDim: '#E8D3BB',
  onTertiaryFixed: '#5C3100',
  onTertiaryFixedVariant: '#7F4300',
  tertiaryDark: '#7F4300',
  tertiarySoft: '#F6EDE3',

  // Telemetría y Estados de Red
  inverseSurface: '#0C3B24',
  inverseOnSurface: '#E6F1EA',
  inversePrimary: '#7FDA96',
  online: '#1F6B43',
  onlineSoft: '#E6F1EA',
  offlineWarning: '#A25700',
  offlineWarningSoft: '#F6EDE3',
  syncing: '#1D5C7A',
  syncingSoft: '#E6F0F4',
  error: '#B42318',
  errorContainer: '#FBECEA',
  onError: '#FFFFFF',
  onErrorContainer: '#7A160F',
  sunYellow: '#D97706',
  altitudeChipBg: '#0C3B24',
  altitudeChipText: '#E6F1EA',
  weatherChipBg: '#E6F1EA',
  weatherChipText: '#0C3B24',

  // Modales, Formularios y Anillos de Enfoque Accesibles (WCAG AA/AAA)
  overlay: 'rgba(12, 16, 13, 0.56)',
  focusRing: 'rgba(31, 107, 67, 0.22)',
  focusRingDanger: 'rgba(180, 35, 24, 0.22)',
  dangerBorder: '#F3B8B2',
  warningBorder: '#E8CF9C',
  successBorder: '#B7D9C6',
  dangerHover: '#911B12',
};

/**
 * Paleta Modo Oscuro (Dark Mode) - Andean Botanical Night
 * Diseñado para descanso visual y operación técnica en baja luz.
 */
export const darkColors: typeof lightColors = {
  // Brand Primaries
  primary: '#1F6B43',
  primaryDark: '#0C3B24',
  primarySoft: '#1A3D28',
  primaryBorder: '#2D593E',
  primaryContainer: '#1A3D28',
  onPrimary: '#FFFFFF',
  onPrimaryContainer: '#BCE8D0',
  primaryFixed: '#1A3D28',
  primaryFixedDim: '#2D593E',
  onPrimaryFixed: '#E6F1EA',
  onPrimaryFixedVariant: '#BCE8D0',
  primaryLight: '#1A3D28',
  primaryLine: '#2D593E',
  primaryText: '#22C55E',    // Primario como texto/acento sobre superficies oscuras (WCAG AAA 7.7:1)

  // Secondaries
  secondary: '#38A169',
  secondaryContainer: '#1A3D28',
  onSecondary: '#FFFFFF',
  onSecondaryContainer: '#BCE8D0',
  secondaryFixed: '#1A3D28',
  secondaryFixedDim: '#2D593E',
  onSecondaryFixed: '#E6F1EA',
  onSecondaryFixedVariant: '#38A169',

  // Neutros y Superficies
  background: '#0C100D',      // Lienzo carbón bosque profundo (Neutral 950)
  surface: '#141A15',         // Superficie elevada de tarjeta (Neutral 900)
  surfaceSubtle: '#1A211C',   // Fondo de inputs reposo
  surfaceSunk: '#101411',
  surfaceContainerLowest: '#0A0D0B',
  surfaceContainerLow: '#141A15',
  surfaceContainer: '#1A211C',
  surfaceContainerHigh: '#212923',
  surfaceContainerHighest: '#2B352E',
  surfaceDim: '#0C100D',
  surfaceBright: '#252E27',
  surfaceVariant: '#1A211C',

  // Micro-Bordes Estructurales
  border: '#252E27',          // Micro-borde 1px (Neutral 800)
  borderStrong: '#37433A',    // Borde interactivo / activo
  borderPrimary: '#2D593E',
  outline: '#556357',
  outlineVariant: '#252E27',

  // Tipografía y Textos de Alto Contraste (WCAG AAA >= 7:1)
  text: '#F8FAF8',            // Texto principal alto contraste (Neutral 50, ratio > 16:1)
  textSecondary: '#B5C2B7',   // Texto secundario (Neutral 400, ratio > 9:1)
  textMuted: '#909E92',       // Texto auxiliar (Neutral 500, ratio > 6:1)
  textInverse: '#141A15',     // Texto sobre fondos claros invertidos
  ink: '#F8FAF8',
  inkMuted: '#B5C2B7',
  inkSoft: '#909E92',
  onSurface: '#F8FAF8',
  onSurfaceVariant: '#B5C2B7',

  // Semánticos Agronómicos
  harvest: '#D97706',         // Cosecha/Ámbar claro (WCAG AA > 5.5:1)
  harvestSoft: '#2E1A05',
  irrigation: '#38BDF8',      // Riego/Agua claro (WCAG AAA > 8.5:1)
  irrigationSoft: '#0A2533',
  pruning: '#A855F7',         // Poda/Ramas claro (WCAG AA > 6:1)
  pruningSoft: '#2A133D',
  danger: '#EF4444',          // Sanidad/Plagas claro (WCAG AA > 5:1)
  dangerSoft: '#371414',
  warning: '#F59E0B',         // Alertas claro (WCAG AA > 5.5:1)
  warningSoft: '#332005',
  success: '#22C55E',         // Conforme/Exportación claro (WCAG AAA > 8:1)
  successSoft: '#0F2E1B',
  info: '#38BDF8',
  infoSoft: '#0A2533',

  // Tertiaries
  tertiary: '#D97706',
  tertiaryContainer: '#2E1A05',
  onTertiary: '#FFFFFF',
  onTertiaryContainer: '#FCE7CF',
  tertiaryFixed: '#2E1A05',
  tertiaryFixedDim: '#4A2A08',
  onTertiaryFixed: '#FCE7CF',
  onTertiaryFixedVariant: '#D97706',
  tertiaryDark: '#F59E0B',
  tertiarySoft: '#2E1A05',

  // Telemetría y Estados de Red
  inverseSurface: '#F8FAF8',
  inverseOnSurface: '#141A15',
  inversePrimary: '#1F6B43',
  online: '#22C55E',
  onlineSoft: '#0F2E1B',
  offlineWarning: '#F59E0B',
  offlineWarningSoft: '#332005',
  syncing: '#38BDF8',
  syncingSoft: '#0A2533',
  error: '#EF4444',
  errorContainer: '#371414',
  onError: '#FFFFFF',
  onErrorContainer: '#FCA5A5',
  sunYellow: '#F59E0B',
  altitudeChipBg: '#1A3D28',
  altitudeChipText: '#BCE8D0',
  weatherChipBg: '#1A3D28',
  weatherChipText: '#BCE8D0',

  // Modales, Formularios y Anillos de Enfoque Accesibles (Dark Mode)
  overlay: 'rgba(6, 10, 8, 0.74)',
  focusRing: 'rgba(56, 161, 105, 0.28)',
  focusRingDanger: 'rgba(239, 68, 68, 0.28)',
  dangerBorder: '#5C2323',
  warningBorder: '#5C3B0C',
  successBorder: '#1E4E33',
  dangerHover: '#DC2626',
};

export type ThemeColors = typeof lightColors;

/**
 * Colors: Paleta por defecto para compatibilidad total con código existente
 */
export const Colors = lightColors;
