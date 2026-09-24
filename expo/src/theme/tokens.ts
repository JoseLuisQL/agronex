// expo/src/theme/tokens.ts
// Andean Agritech Field OS - Tokens Estructurales y Tipograficos Oficiales de Stitch MCP

import { Platform, StyleSheet } from 'react-native';

export const Spacing = {
  xs: 4, // space-xs (0.25rem)
  sm: 8, // space-sm (0.5rem)
  md: 16, // space-md / gutter / margin (1rem)
  lg: 24, // space-lg (1.5rem)
  xl: 36, // space-xl (2.25rem)
  xxl: 48,
};

export const Radius = {
  xs: 2,
  sm: 4, // 0.25rem
  DEFAULT: 8, // 0.5rem
  md: 8,
  lg: 12, // 0.75rem
  xl: 16, // 1rem
  full: 9999,
  pill: 9999,
};

const fontChivo = Platform.select({
  web: 'Chivo, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  default: 'sans-serif',
});

const fontSourceSans = Platform.select({
  web: '"Source Sans 3", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  default: 'sans-serif',
});

const fontJetBrainsMono = Platform.select({
  web: '"JetBrains Mono", Menlo, Monaco, Consolas, monospace',
  default: 'monospace',
});

export const Fonts = {
  heading: fontChivo,
  body: fontSourceSans,
  mono: fontJetBrainsMono,
};

export const Typography = {
  fonts: {
    heading: fontChivo,
    body: fontSourceSans,
    mono: fontJetBrainsMono,
  },
  // Display & Heroes (Chivo)
  displayHero: {
    fontFamily: fontChivo,
    fontSize: 32,
    fontWeight: '800' as const,
    lineHeight: 38,
    letterSpacing: -0.5,
  },
  headlineLg: {
    fontFamily: fontChivo,
    fontSize: 24,
    fontWeight: '700' as const,
    lineHeight: 30,
  },
  headlineMd: {
    fontFamily: fontChivo,
    fontSize: 20,
    fontWeight: '700' as const,
    lineHeight: 26,
  },
  headlineSm: {
    fontFamily: fontChivo,
    fontSize: 18,
    fontWeight: '600' as const,
    lineHeight: 24,
  },

  // Body Copy (Source Sans 3)
  bodyLg: {
    fontFamily: fontSourceSans,
    fontSize: 17,
    fontWeight: '600' as const,
    lineHeight: 24,
  },
  body: {
    fontFamily: fontSourceSans,
    fontSize: 15,
    fontWeight: '500' as const,
    lineHeight: 22,
  },
  bodySmall: {
    fontFamily: fontSourceSans,
    fontSize: 13,
    fontWeight: '500' as const,
    lineHeight: 18,
  },

  // Technical Metrics & Badges (JetBrains Mono)
  labelNumeric: {
    fontFamily: fontJetBrainsMono,
    fontSize: 16,
    fontWeight: '700' as const,
    lineHeight: 20,
  },
  labelBadge: {
    fontFamily: fontJetBrainsMono,
    fontSize: 12,
    fontWeight: '700' as const,
    lineHeight: 16,
    letterSpacing: 0.5,
  },
  labelMicro: {
    fontFamily: fontJetBrainsMono,
    fontSize: 10,
    fontWeight: '600' as const,
    lineHeight: 12,
    letterSpacing: 0.6,
  },

  // Aliases de compatibilidad
  hero: {
    fontFamily: fontChivo,
    fontSize: 28,
    fontWeight: '800' as const,
    lineHeight: 34,
  },
  title1: {
    fontFamily: fontChivo,
    fontSize: 22,
    fontWeight: '700' as const,
    lineHeight: 28,
  },
  title2: {
    fontFamily: fontChivo,
    fontSize: 18,
    fontWeight: '700' as const,
    lineHeight: 24,
  },
  title3: {
    fontFamily: fontChivo,
    fontSize: 16,
    fontWeight: '600' as const,
    lineHeight: 22,
  },
  mono: {
    fontFamily: fontJetBrainsMono,
    fontSize: 14,
    fontWeight: '700' as const,
  },
  badge: {
    fontFamily: fontJetBrainsMono,
    fontSize: 12,
    fontWeight: '700' as const,
  },
  titleMedium: {
    fontFamily: fontChivo,
    fontSize: 16,
    fontWeight: '700' as const,
    lineHeight: 22,
  },
  titleSmall: {
    fontFamily: fontChivo,
    fontSize: 14,
    fontWeight: '700' as const,
    lineHeight: 20,
  },
  headlineSmall: {
    fontFamily: fontChivo,
    fontSize: 18,
    fontWeight: '700' as const,
    lineHeight: 24,
  },
  headlineMedium: {
    fontFamily: fontChivo,
    fontSize: 20,
    fontWeight: '700' as const,
    lineHeight: 26,
  },
  labelMedium: {
    fontFamily: fontSourceSans,
    fontSize: 14,
    fontWeight: '600' as const,
    lineHeight: 18,
  },
  labelSmall: {
    fontFamily: fontSourceSans,
    fontSize: 12,
    fontWeight: '600' as const,
    lineHeight: 16,
  },
  bodySm: {
    fontFamily: fontSourceSans,
    fontSize: 13,
    fontWeight: '500' as const,
    lineHeight: 18,
  },
  bodyXs: {
    fontFamily: fontSourceSans,
    fontSize: 11,
    fontWeight: '500' as const,
    lineHeight: 15,
  },
  labelSm: {
    fontFamily: fontSourceSans,
    fontSize: 12,
    fontWeight: '600' as const,
    lineHeight: 16,
  },
};

export const Shadows = StyleSheet.create({
  // Elevaciones táctiles de campo para alta radiación solar (sin desenfoques lavados)
  tactile1: {
    ...Platform.select({
      web: {
        boxShadow: '0 2px 0 0 #CBD5CF',
      } as any,
      default: {
        shadowColor: '#062011',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 0,
        elevation: 2,
      },
    }),
  },
  tactile2: {
    ...Platform.select({
      web: {
        boxShadow: '0 3px 0 0 #005227',
      } as any,
      default: {
        shadowColor: '#005227',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.25,
        shadowRadius: 0,
        elevation: 3,
      },
    }),
  },
  activeCard: {
    ...Platform.select({
      web: {
        boxShadow: '0 4px 6px -1px rgba(10, 36, 20, 0.12)',
      } as any,
      default: {
        shadowColor: '#005F2F',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 6,
        elevation: 4,
      },
    }),
  },
  card: {
    ...Platform.select({
      web: {
        boxShadow: '0 2px 0 0 #D0D8D2',
      } as any,
      default: {
        shadowColor: '#062011',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 0,
        elevation: 2,
      },
    }),
  },
});
