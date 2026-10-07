// expo/src/theme/tokens.ts
// AGRONEX Enterprise Agritech OS - Tokens Estructurales y Tipográficos Refactorizados
// Inspirado en el sistema de diseño de OpenDesign y Stitch MCP

import { Platform, StyleSheet } from 'react-native';

export const Spacing = {
  xs: 4, // 4px
  sm: 8, // 8px
  md: 16, // 16px (gutter oficial)
  lg: 24, // 24px
  xl: 32, // 32px
  xxl: 48, // 48px
};

export const Radius = {
  xs: 4,
  sm: 8,
  DEFAULT: 12,
  md: 14,
  lg: 18,
  xl: 24,
  full: 9999,
  pill: 9999,
};

const fontDisplay = Platform.select({
  web: '"Space Grotesk", "Chivo", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  default: 'sans-serif',
});

const fontBody = Platform.select({
  web: '"Inter", "Source Sans 3", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  default: 'sans-serif',
});

const fontMono = Platform.select({
  web: '"JetBrains Mono", Menlo, Monaco, Consolas, monospace',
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
  // Display & Heroes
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

  // Body Copy
  bodyLg: {
    fontFamily: fontBody,
    fontSize: 16,
    fontWeight: '600' as const,
    lineHeight: 23,
  },
  body: {
    fontFamily: fontBody,
    fontSize: 15,
    fontWeight: '500' as const,
    lineHeight: 22,
  },
  bodySmall: {
    fontFamily: fontBody,
    fontSize: 13,
    fontWeight: '500' as const,
    lineHeight: 18,
  },

  // Technical Metrics & Badges (Tabular Nums)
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

  // Aliases de compatibilidad total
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
  mono: {
    fontFamily: fontMono,
    fontSize: 14,
    fontWeight: '700' as const,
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
  bodySm: {
    fontFamily: fontBody,
    fontSize: 13,
    fontWeight: '500' as const,
    lineHeight: 18,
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
});
