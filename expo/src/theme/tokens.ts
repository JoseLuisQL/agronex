// expo/src/theme/tokens.ts
// AGRONEX Enterprise Agritech OS - Tokens Estructurales y Tipográficos
// Sistema Andean Botanical Precision (Inspirado en la rigurosidad de Linear y Things 3)

import { Platform, StyleSheet } from 'react-native';

/**
 * Escala de Espaciado Oficial (Base 4):
 * 0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64
 */
export const SpacingScale = [0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64] as const;

export const Spacing = {
  // Escala numérica directa
  0: 0,
  4: 4,
  8: 8,
  12: 12,
  16: 16,
  20: 20,
  24: 24,
  32: 32,
  40: 40,
  48: 48,
  64: 64,

  // Nombres canónicos de la escala
  none: 0,
  xs: 4,      // 4px - micro-separador, padding de chips
  sm: 8,      // 8px - espaciado compacto
  md: 12,     // 12px - separación media de formulario
  base: 16,   // 16px - gutter estándar de contenido
  lg: 20,     // 20px - separación destacada
  xl: 24,     // 24px - padding de tarjetas y vistas
  '2xl': 32,  // 32px - separación entre secciones
  '3xl': 40,  // 40px - márgenes de encabezado
  '4xl': 48,  // 48px - separación amplia
  '5xl': 64,  // 64px - altura de barra de navegación

  // Aliases de compatibilidad previa
  gutter: 16,
  xxl: 48,
} as const;

export type SpacingKey = keyof typeof Spacing;

/**
 * Escala de Radios de Borde:
 * none (0), xs (4), sm (8), md (12), lg (16), xl (24), full (9999)
 */
export const Radius = {
  none: 0,
  xs: 4,       // 4px - chips micro, badges compactos
  sm: 8,       // 8px - inputs, botones secundarios
  md: 12,      // 12px - tarjetas estándar, botones principales
  DEFAULT: 12, // 12px - radio por defecto
  lg: 16,      // 16px - modales, tarjetas destacadas
  xl: 24,      // 24px - contenedores amplios
  full: 9999,  // 9999px - avatares y pills
  pill: 9999,
} as const;

export type RadiusKey = keyof typeof Radius;

/**
 * Escala Oficial de Tamaños de Iconos (Andean Botanical Precision):
 * xs (14), sm (16), md (20), base (24 - estándar), lg (28), xl (32), 2xl (40)
 */
export const IconSizes = {
  xs: 14,
  sm: 16,
  md: 20,
  base: 24,
  lg: 28,
  xl: 32,
  '2xl': 40,
} as const;

export type IconSizeKey = keyof typeof IconSizes;

export const IconTokens = {
  strokeWidth: 1.5,
  size: IconSizes,
} as const;

/**
 * Breakpoints Normalizados de Pantalla:
 * sm: 640px (móvil ancho)
 * md: 768px (tablets verticales)
 * lg: 1024px (escritorio / tablets horizontales)
 * xl: 1280px (pantalla ancha de escritorio)
 */
export const Breakpoints = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
} as const;

export type BreakpointKey = keyof typeof Breakpoints;

export const ZIndex = {
  base: 1,
  sticky: 10,
  dropdown: 50,
  overlay: 100,
  modal: 1000,
  popover: 1100,
  toast: 1200,
} as const;

export type ZIndexKey = keyof typeof ZIndex;

const fontDisplay = Platform.select({
  web: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  default: 'sans-serif',
});

const fontBody = Platform.select({
  web: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  default: 'sans-serif',
});

const fontMono = Platform.select({
  web: '"JetBrains Mono", "Fira Code", Menlo, Monaco, Consolas, monospace',
  default: 'monospace',
});

export const Fonts = {
  heading: fontDisplay,
  body: fontBody,
  mono: fontMono,
  display: fontDisplay,
};

export const Typography = {
  fonts: {
    heading: fontDisplay,
    body: fontBody,
    mono: fontMono,
  },
  // Escala Modular Oficial (Andean Botanical Precision)
  display: {
    fontFamily: fontDisplay,
    fontSize: 32,
    fontWeight: '700' as const,
    lineHeight: 38,
    letterSpacing: -0.5,
  },
  h1: {
    fontFamily: fontDisplay,
    fontSize: 24,
    fontWeight: '700' as const,
    lineHeight: 30,
    letterSpacing: -0.3,
  },
  h2: {
    fontFamily: fontDisplay,
    fontSize: 20,
    fontWeight: '600' as const,
    lineHeight: 26,
    letterSpacing: -0.2,
  },
  h3: {
    fontFamily: fontDisplay,
    fontSize: 18,
    fontWeight: '600' as const,
    lineHeight: 24,
  },
  bodyLg: {
    fontFamily: fontBody,
    fontSize: 16,
    fontWeight: '500' as const,
    lineHeight: 24,
  },
  body: {
    fontFamily: fontBody,
    fontSize: 14,
    fontWeight: '400' as const,
    lineHeight: 20,
  },
  bodySm: {
    fontFamily: fontBody,
    fontSize: 13,
    fontWeight: '500' as const,
    lineHeight: 18,
  },
  caption: {
    fontFamily: fontBody,
    fontSize: 12,
    fontWeight: '500' as const,
    lineHeight: 16,
    letterSpacing: 0.2,
  },
  mono: {
    fontFamily: fontMono,
    fontSize: 13,
    fontWeight: '600' as const,
    lineHeight: 18,
  },

  // Aliases de compatibilidad previa
  displayHero: {
    fontFamily: fontDisplay,
    fontSize: 30,
    fontWeight: '700' as const,
    lineHeight: 36,
    letterSpacing: -0.5,
  },
  headlineLg: {
    fontFamily: fontDisplay,
    fontSize: 22,
    fontWeight: '700' as const,
    lineHeight: 28,
    letterSpacing: -0.3,
  },
  headlineMd: {
    fontFamily: fontDisplay,
    fontSize: 19,
    fontWeight: '600' as const,
    lineHeight: 25,
  },
  headlineSm: {
    fontFamily: fontDisplay,
    fontSize: 17,
    fontWeight: '600' as const,
    lineHeight: 23,
  },
  bodySmall: {
    fontFamily: fontBody,
    fontSize: 13,
    fontWeight: '500' as const,
    lineHeight: 18,
  },
  labelNumeric: {
    fontFamily: fontMono,
    fontSize: 16,
    fontWeight: '700' as const,
    lineHeight: 20,
  },
  labelBadge: {
    fontFamily: fontBody,
    fontSize: 12,
    fontWeight: '600' as const,
    lineHeight: 16,
    letterSpacing: 0.2,
  },
  labelMicro: {
    fontFamily: fontBody,
    fontSize: 11,
    fontWeight: '600' as const,
    lineHeight: 14,
    letterSpacing: 0.3,
  },
  hero: {
    fontFamily: fontDisplay,
    fontSize: 28,
    fontWeight: '700' as const,
    lineHeight: 34,
    letterSpacing: -0.5,
  },
  title1: {
    fontFamily: fontDisplay,
    fontSize: 22,
    fontWeight: '700' as const,
    lineHeight: 28,
  },
  title2: {
    fontFamily: fontDisplay,
    fontSize: 18,
    fontWeight: '600' as const,
    lineHeight: 24,
  },
  title3: {
    fontFamily: fontDisplay,
    fontSize: 16,
    fontWeight: '600' as const,
    lineHeight: 22,
  },
  badge: {
    fontFamily: fontBody,
    fontSize: 12,
    fontWeight: '600' as const,
  },
  titleMedium: {
    fontFamily: fontDisplay,
    fontSize: 16,
    fontWeight: '600' as const,
    lineHeight: 22,
  },
  titleSmall: {
    fontFamily: fontDisplay,
    fontSize: 14,
    fontWeight: '600' as const,
    lineHeight: 20,
  },
  headlineSmall: {
    fontFamily: fontDisplay,
    fontSize: 17,
    fontWeight: '600' as const,
    lineHeight: 23,
  },
  headlineMedium: {
    fontFamily: fontDisplay,
    fontSize: 19,
    fontWeight: '600' as const,
    lineHeight: 25,
  },
  labelMedium: {
    fontFamily: fontBody,
    fontSize: 14,
    fontWeight: '600' as const,
    lineHeight: 18,
  },
  labelSmall: {
    fontFamily: fontBody,
    fontSize: 12,
    fontWeight: '600' as const,
    lineHeight: 16,
  },
  bodyXs: {
    fontFamily: fontBody,
    fontSize: 11,
    fontWeight: '500' as const,
    lineHeight: 15,
  },
  labelSm: {
    fontFamily: fontBody,
    fontSize: 12,
    fontWeight: '600' as const,
    lineHeight: 16,
  },
};

export const Shadows = StyleSheet.create({
  // Elevaciones táctiles de campo para alta radiación solar (nítidas, sin desenfoques lavados)
  tactile1: {
    ...Platform.select({
      web: {
        boxShadow: '0 1px 2px 0 rgba(22, 32, 26, 0.05)',
      } as any,
      default: {
        shadowColor: '#16201A',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
      },
    }),
  },
  tactile2: {
    ...Platform.select({
      web: {
        boxShadow: '0 3px 6px -1px rgba(22, 32, 26, 0.08), 0 2px 4px -2px rgba(22, 32, 26, 0.04)',
      } as any,
      default: {
        shadowColor: '#16201A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
        elevation: 2,
      },
    }),
  },
  activeCard: {
    ...Platform.select({
      web: {
        boxShadow: '0 4px 14px -2px rgba(31, 107, 67, 0.12), 0 2px 6px -2px rgba(31, 107, 67, 0.06)',
      } as any,
      default: {
        shadowColor: '#1F6B43',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.12,
        shadowRadius: 6,
        elevation: 3,
      },
    }),
  },
  card: {
    ...Platform.select({
      web: {
        boxShadow: '0 1px 3px 0 rgba(22, 32, 26, 0.04), 0 1px 2px -1px rgba(22, 32, 26, 0.04)',
      } as any,
      default: {
        shadowColor: '#16201A',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 3,
        elevation: 1,
      },
    }),
  },
  dialog: {
    ...Platform.select({
      web: {
        boxShadow: '0 20px 25px -5px rgba(22, 32, 26, 0.2), 0 8px 10px -6px rgba(22, 32, 26, 0.1)',
      } as any,
      default: {
        shadowColor: '#16201A',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.2,
        shadowRadius: 15,
        elevation: 10,
      },
    }),
  },
  sm: {
    ...Platform.select({
      web: {
        boxShadow: '0 1px 2px 0 rgba(22, 32, 26, 0.05)',
      } as any,
      default: {
        shadowColor: '#16201A',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
      },
    }),
  },
  md: {
    ...Platform.select({
      web: {
        boxShadow: '0 3px 6px -1px rgba(22, 32, 26, 0.08), 0 2px 4px -2px rgba(22, 32, 26, 0.04)',
      } as any,
      default: {
        shadowColor: '#16201A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
        elevation: 2,
      },
    }),
  },
  lg: {
    ...Platform.select({
      web: {
        boxShadow: '0 10px 15px -3px rgba(22, 32, 26, 0.14), 0 4px 6px -4px rgba(22, 32, 26, 0.08)',
      } as any,
      default: {
        shadowColor: '#16201A',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.14,
        shadowRadius: 10,
        elevation: 6,
      },
    }),
  },
  xl: {
    ...Platform.select({
      web: {
        boxShadow: '0 20px 25px -5px rgba(22, 32, 26, 0.2), 0 8px 10px -6px rgba(22, 32, 26, 0.1)',
      } as any,
      default: {
        shadowColor: '#16201A',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.2,
        shadowRadius: 15,
        elevation: 10,
      },
    }),
  },
  modal: {
    ...Platform.select({
      web: {
        boxShadow: '0 20px 25px -5px rgba(22, 32, 26, 0.2), 0 8px 10px -6px rgba(22, 32, 26, 0.1)',
      } as any,
      default: {
        shadowColor: '#16201A',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.2,
        shadowRadius: 15,
        elevation: 10,
      },
    }),
  },
});
