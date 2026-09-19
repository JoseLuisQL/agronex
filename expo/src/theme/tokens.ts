// expo/src/theme/tokens.ts
// Tokens Estructurales de Diseño (Andean Agritech Field OS)

import { Platform, StyleSheet } from 'react-native';

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const Radius = {
  sm: 6,
  md: 10,
  lg: 16,
  xl: 24,
  full: 9999,
};

export const Typography = {
  hero: {
    fontSize: 28,
    fontWeight: '800' as const,
    lineHeight: 34,
    letterSpacing: -0.5,
  },
  title1: {
    fontSize: 22,
    fontWeight: '700' as const,
    lineHeight: 28,
  },
  title2: {
    fontSize: 18,
    fontWeight: '700' as const,
    lineHeight: 24,
  },
  title3: {
    fontSize: 16,
    fontWeight: '600' as const,
    lineHeight: 22,
  },
  body: {
    fontSize: 15,
    fontWeight: '500' as const,
    lineHeight: 22,
  },
  bodySmall: {
    fontSize: 13,
    fontWeight: '500' as const,
    lineHeight: 18,
  },
  mono: {
    fontSize: 14,
    fontWeight: '700' as const,
    fontFamily: Platform.select({ ios: 'Courier', default: 'monospace' }),
  },
  badge: {
    fontSize: 12,
    fontWeight: '700' as const,
    letterSpacing: 0.5,
  },
};

export const Shadows = StyleSheet.create({
  card: {
    ...Platform.select({
      web: {
        boxShadow: '0 2px 0 0 #D0D8D2, 0 1px 3px 0 rgba(10, 36, 20, 0.05)',
      } as any,
      default: {
        shadowColor: '#0A2414',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
        elevation: 2,
      },
    }),
  },
  cardActive: {
    ...Platform.select({
      web: {
        boxShadow: '0 4px 12px -2px rgba(24, 122, 65, 0.18)',
      } as any,
      default: {
        shadowColor: '#187A41',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.16,
        shadowRadius: 8,
        elevation: 4,
      },
    }),
  },
  modal: {
    ...Platform.select({
      web: {
        boxShadow: '0 12px 32px -4px rgba(10, 36, 20, 0.24)',
      } as any,
      default: {
        shadowColor: '#0A2414',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.24,
        shadowRadius: 16,
        elevation: 8,
      },
    }),
  },
});
