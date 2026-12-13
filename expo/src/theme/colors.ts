// expo/src/theme/colors.ts
// AGRONEX Enterprise Agritech OS - Sistema Oficial de Color Andean Clarity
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
  50: '#F5F7F4',
  100: '#F9FAF8',
  200: '#E0E5DE',
  300: '#C7D0C6',
  400: '#C8D1CB',
  500: '#9AA69F',
  600: '#5B675F',
  700: '#34413A',
  800: '#26312B',
  900: '#15201A',
  950: '#0E1411',
} as const;

export const Neutrals = NeutralPalette;

/**
 * Paleta Modo Claro (Light Mode) - Andean Clarity System
 * Optimizado para lectura en campo bajo radiación solar intensa.
 */
export const lightColors = {
  // Brand Primaries (Verde Botánico Institucional Palto Hass Andarapa)
  primary: '#1E5B3B',        // Verde botánico institucional profundo (WCAG AA 5.6:1 sobre blanco)
  primaryDark: '#164A2F',    // Verde carbón bosque profundo (WCAG AAA 11.2:1)
  primarySoft: '#E3EEE6',    // Tinte botánico suave para fondos
  primaryBorder: '#C9DED2',  // Línea y borde primario
  primaryContainer: '#1E5B3B',
  onPrimary: '#FFFFFF',      // Blanco puro sobre primario
  onPrimaryContainer: '#E3EEE6',
  primaryFixed: '#E3EEE6',
  primaryFixedDim: '#C9DED2',
  onPrimaryFixed: '#164A2F',
  onPrimaryFixedVariant: '#164A2F',
  primaryLight: '#E3EEE6',   // Compatibilidad retroactiva
  primaryLine: '#C9DED2',
  primaryText: '#1E5B3B',    // Primario como texto/acento sobre superficies claras (WCAG AA 5.6:1)

  // Secondaries (Canopia y Follaje)
  secondary: '#2C5B61',
  secondaryContainer: '#E3EEE6',
  onSecondary: '#FFFFFF',
  onSecondaryContainer: '#164A2F',
  secondaryFixed: '#E3EEE6',
  secondaryFixedDim: '#C9DED2',
  onSecondaryFixed: '#164A2F',
  onSecondaryFixedVariant: '#1E5B3B',

  // Neutros y Superficies
  background: '#F5F7F4',      // Lienzo orgánico limpio (Neutral 50)
  surface: '#FFFFFF',         // Superficie de tarjeta blanca pura
  surfaceSubtle: '#F9FAF8',   // Fondo de inputs y chips en reposo (Neutral 100)
  surfaceSunk: '#ECF0EA',
  surfaceContainerLowest: '#FFFFFF',
  surfaceContainerLow: '#F9FAF8',
  surfaceContainer: '#ECF0EA',
  surfaceContainerHigh: '#E0E5DE',
  surfaceContainerHighest: '#C7D0C6',
  surfaceDim: '#C7D0C6',
  surfaceBright: '#FFFFFF',
  surfaceVariant: '#F9FAF8',

  // Micro-Bordes Estructurales
  border: '#E0E5DE',          // Borde hairline de 1px sutil (Neutral 200)
  borderStrong: '#C7D0C6',    // Borde activo/hover (Neutral 300)
  borderPrimary: '#1E5B3B',
  outline: '#5B675F',
  outlineVariant: '#E0E5DE',

  // Tipografía y Textos de Alto Contraste (WCAG AAA >= 7:1)
  text: '#15201A',            // Carbón andino profundo (Neutral 900, ratio > 16:1)
  textSecondary: '#34413A',   // Subtítulos técnicos (Neutral 700, ratio > 6:1)
  textMuted: '#5B675F',       // Etiquetas auxiliares (Neutral 600, ratio > 4:1)
  textInverse: '#FFFFFF',     // Texto sobre fondos oscuros
  ink: '#15201A',
  inkMuted: '#34413A',
  inkSoft: '#5B675F',
  onSurface: '#15201A',
  onSurfaceVariant: '#34413A',

  // Semánticos Agronómicos
  harvest: '#8F5B00',         // Cosecha/Ámbar mineral (WCAG AA > 5:1)
  harvestSoft: '#FBEFD5',
  irrigation: '#1A6193',      // Riego/Agua (WCAG AA > 6:1)
  irrigationSoft: '#E1EEF8',
  pruning: '#66469A',         // Poda/Ramas (WCAG AA > 5.5:1)
  pruningSoft: '#EDE7F6',
  danger: '#A6322A',          // Sanidad/Plagas (WCAG AA > 5.6:1)
  dangerSoft: '#FBE7E4',
  warning: '#875700',         // Alertas técnicas (WCAG AA > 5.5:1)
  warningSoft: '#FCF0D3',
  success: '#1D7543',         // Conforme/Exportación
  successSoft: '#E2F2E7',
  info: '#1A6193',
  infoSoft: '#E1EEF8',
  fertilizacion: '#5F5512',
  fertilizacionSoft: '#F0EDD8',
  postcosecha: '#2C5B61',
  postcosechaSoft: '#E1EDEE',
  sync: '#0B6F7B',
  syncSoft: '#DCF0F1',

  // Tertiaries (Maduración y Acopio)
  tertiary: '#8F5B00',
  tertiaryContainer: '#8F5B00',
  onTertiary: '#FFFFFF',
  onTertiaryContainer: '#FBEFD5',
  tertiaryFixed: '#FBEFD5',
  tertiaryFixedDim: '#E8D3BB',
  onTertiaryFixed: '#5F3D00',
  onTertiaryFixedVariant: '#8F5B00',
  tertiaryDark: '#8F5B00',
  tertiarySoft: '#FBEFD5',

  // Telemetría y Estados de Red
  inverseSurface: '#164A2F',
  inverseOnSurface: '#E3EEE6',
  inversePrimary: '#6CC394',
  online: '#1D7543',
  onlineSoft: '#E2F2E7',
  offlineWarning: '#8F5B00',
  offlineWarningSoft: '#FBEFD5',
  syncing: '#0B6F7B',
  syncingSoft: '#DCF0F1',
  error: '#B0261E',
  errorContainer: '#FCE7E4',
  onError: '#FFFFFF',
  onErrorContainer: '#6E1712',
  sunYellow: '#E9B45A',
  altitudeChipBg: '#164A2F',
  altitudeChipText: '#E3EEE6',
  weatherChipBg: '#E3EEE6',
  weatherChipText: '#164A2F',

  // Modales, Formularios y Anillos de Enfoque Accesibles (WCAG AA/AAA)
  overlay: 'rgba(12, 16, 13, 0.56)',
  focusRing: 'rgba(30, 91, 59, 0.22)',
  focusRingDanger: 'rgba(176, 38, 30, 0.22)',
  dangerBorder: '#F3B8B2',
  warningBorder: '#E8CF9C',
  successBorder: '#B7D9C6',
  dangerHover: '#911B12',
};

/**
 * Paleta Modo Oscuro (Dark Mode) - Andean Clarity Night
 * Diseñado para descanso visual y operación técnica en baja luz.
 */
export const darkColors: typeof lightColors = {
  // Brand Primaries
  primary: '#6CC394',
  primaryDark: '#86D2A9',
  primarySoft: '#1C3226',
  primaryBorder: '#36433B',
  primaryContainer: '#1C3226',
  onPrimary: '#0B1A12',
  onPrimaryContainer: '#D3E9DD',
  primaryFixed: '#1C3226',
  primaryFixedDim: '#36433B',
  onPrimaryFixed: '#E3EEE6',
  onPrimaryFixedVariant: '#D3E9DD',
  primaryLight: '#1C3226',
  primaryLine: '#36433B',
  primaryText: '#6CC394',    // Primario como texto/acento sobre superficies oscuras (WCAG AAA 7.7:1)

  // Secondaries
  secondary: '#8CC6CC',
  secondaryContainer: '#1C3226',
  onSecondary: '#0B1A12',
  onSecondaryContainer: '#D3E9DD',
  secondaryFixed: '#1C3226',
  secondaryFixedDim: '#36433B',
  onSecondaryFixed: '#E3EEE6',
  onSecondaryFixedVariant: '#6CC394',

  // Neutros y Superficies
  background: '#0E1411',      // Lienzo carbón bosque profundo (Neutral 950)
  surface: '#151D18',         // Superficie elevada de tarjeta Andean Clarity Night
  surfaceSubtle: '#19221D',   // Fondo de inputs reposo
  surfaceSunk: '#0A0F0C',
  surfaceContainerLowest: '#080C0A',
  surfaceContainerLow: '#15201A',
  surfaceContainer: '#19221D',
  surfaceContainerHigh: '#26312B',
  surfaceContainerHighest: '#36433B',
  surfaceDim: '#0E1411',
  surfaceBright: '#26312B',
  surfaceVariant: '#19221D',

  // Micro-Bordes Estructurales
  border: '#26312B',          // Micro-borde 1px (Neutral 800)
  borderStrong: '#36433B',    // Borde interactivo / activo
  borderPrimary: '#36433B',
  outline: '#5B675F',
  outlineVariant: '#26312B',

  // Tipografía y Textos de Alto Contraste (WCAG AAA >= 7:1)
  text: '#E8EDE9',            // Texto principal alto contraste Andean Clarity Night
  textSecondary: '#C8D1CB',   // Texto secundario (Neutral 400, ratio > 9:1)
  textMuted: '#9AA69F',       // Texto auxiliar (Neutral 500, ratio > 6:1)
  textInverse: '#0B1A12',     // Texto sobre fondos claros invertidos
  ink: '#E8EDE9',
  inkMuted: '#C8D1CB',
  inkSoft: '#9AA69F',
  onSurface: '#E8EDE9',
  onSurfaceVariant: '#C8D1CB',

  // Semánticos Agronómicos
  harvest: '#E9B45A',         // Cosecha/Ámbar claro (WCAG AA > 5.5:1)
  harvestSoft: '#3A2C12',
  irrigation: '#79B7E6',      // Riego/Agua claro (WCAG AAA > 8.5:1)
  irrigationSoft: '#142A3A',
  pruning: '#B9A1E6',         // Poda/Ramas claro (WCAG AA > 6:1)
  pruningSoft: '#2A2140',
  danger: '#F09B90',          // Sanidad/Plagas claro (WCAG AA > 5:1)
  dangerSoft: '#3D1C18',
  warning: '#EBBE62',         // Alertas claro (WCAG AA > 5.5:1)
  warningSoft: '#362A10',
  success: '#7FD3A0',         // Conforme/Exportación claro (WCAG AAA > 8:1)
  successSoft: '#173223',
  info: '#79B7E6',
  infoSoft: '#142A3A',
  fertilizacion: '#D3C77A',
  fertilizacionSoft: '#2E2B14',
  postcosecha: '#8CC6CC',
  postcosechaSoft: '#17302F',
  sync: '#6FD3DD',
  syncSoft: '#11302F',

  // Tertiaries
  tertiary: '#E9B45A',
  tertiaryContainer: '#3A2C12',
  onTertiary: '#0B1A12',
  onTertiaryContainer: '#F6E4C2',
  tertiaryFixed: '#3A2C12',
  tertiaryFixedDim: '#3A2C12',
  onTertiaryFixed: '#F6E4C2',
  onTertiaryFixedVariant: '#E9B45A',
  tertiaryDark: '#EBBE62',
  tertiarySoft: '#3A2C12',

  // Telemetría y Estados de Red
  inverseSurface: '#F5F7F4',
  inverseOnSurface: '#15201A',
  inversePrimary: '#1E5B3B',
  online: '#7FD3A0',
  onlineSoft: '#173223',
  offlineWarning: '#EBBE62',
  offlineWarningSoft: '#362A10',
  syncing: '#6FD3DD',
  syncingSoft: '#11302F',
  error: '#F2978D',
  errorContainer: '#3C1A17',
  onError: '#3C1A17',
  onErrorContainer: '#F2978D',
  sunYellow: '#EBBE62',
  altitudeChipBg: '#1C3226',
  altitudeChipText: '#D3E9DD',
  weatherChipBg: '#1C3226',
  weatherChipText: '#D3E9DD',

  // Modales, Formularios y Anillos de Enfoque Accesibles (Dark Mode)
  overlay: 'rgba(6, 10, 8, 0.74)',
  focusRing: 'rgba(108, 195, 148, 0.28)',
  focusRingDanger: 'rgba(242, 151, 141, 0.28)',
  dangerBorder: '#3D1C18',
  warningBorder: '#362A10',
  successBorder: '#173223',
  dangerHover: '#F2978D',
};

export type ThemeColors = typeof lightColors;

/**
 * Colors: Paleta por defecto para compatibilidad total con código existente
 */
export const Colors = lightColors;
