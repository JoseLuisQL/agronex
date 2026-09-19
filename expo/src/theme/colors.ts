// expo/src/theme/colors.ts
// Andean Agritech Field OS — Tokens Semánticos de Color
// Optimizado para legibilidad bajo alta radiación solar andina en Andarapa (2,850 m s.n.m.)

export const Colors = {
  // Brand Anchors (Verde Palto Hass Andarapa)
  primary: '#187A41', // Verde bosque profundo (Acciones primarias, botones, tabs)
  primaryDark: '#0E4D28', // Verde hoja de palto (Bordes estructurales, énfasis)
  primaryLight: '#2E8B57',
  primarySoft: '#EEF7F1', // Fondos suaves y chips activos
  primaryBorder: '#A9FFBC',

  // Tierra y Cosecha (Tonalidades minerales y agronómicas)
  tertiary: '#D97706', // Ocre tierra fértil (Cuaderno de campo, llamadas de acción)
  tertiaryDark: '#9A5B1A', // Cosecha y pesajes
  tertiarySoft: '#FEF3C7',

  // Superficies y Canvas Orgánico (Alto contraste sin brillo deslumbrante)
  background: '#F7F9F8', // Crema orgánico andino (evita fatiga visual bajo sol directo)
  surface: '#FFFFFF', // Superficie de tarjeta pura
  surfaceSubtle: '#F0F5F2',
  surfaceHighlight: '#E8F5EC',

  // Tipografía y Textos (Relación de contraste AAA >= 7:1)
  text: '#0A2414', // Carbón bosque profundo (máxima legibilidad bajo sol)
  textSecondary: '#3B4540',
  textMuted: '#697570',
  textInverse: '#FFFFFF',

  // Estructura y Micro-Bordes
  border: '#E2E8E4', // Borde sólido nivel 1
  borderStrong: '#CBD5CF',
  borderPrimary: '#187A41',

  // Estados de Sincronización y Red (Offline-First Radical)
  online: '#10B981', // Sincronizado con VPS
  onlineSoft: '#D1FAE5',
  offlineWarning: '#C2410C', // Modo Local con acciones pendientes en Outbox
  offlineWarningSoft: '#FFF7ED',
  syncing: '#2563EB', // Mutación en tránsito
  syncingSoft: '#DBEAFE',

  // Estados Agronómicos y Alertas
  success: '#10B981',
  successSoft: '#D1FAE5',
  warning: '#F59E0B',
  warningSoft: '#FEF3C7',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  info: '#0284C7',
  infoSoft: '#E0F2FE',

  // Microclima Andarapa
  altitudeChipBg: '#0E4D28',
  altitudeChipText: '#FFFFFF',
  weatherChipBg: '#E8F3EC',
  weatherChipText: '#0E4D28',
};
