// expo/src/theme/useResponsive.ts
// AGRONEX Enterprise Agritech OS - Hook Responsivo Centralizado
// Detección de pantallas y breakpoints para simetría multiplataforma (Móvil, Tablet, Escritorio)

import { useWindowDimensions } from 'react-native';
import { Breakpoints, type BreakpointKey } from './tokens';

export interface ResponsiveInfo {
  width: number;
  height: number;
  isMobile: boolean;     // < 768px (dispositivos táctiles de campo)
  isTablet: boolean;     // >= 768px && < 1024px (tablets agrícolas en campo)
  isDesktop: boolean;    // >= 1024px (consola administrativa y pantallas de escritorio)
  isWidescreen: boolean; // >= 1280px (monitores ultra-panorámicos)
  breakpoint: 'xs' | BreakpointKey;
}

/**
 * Hook para consultar dimensiones y estado responsivo del viewport actual.
 * Provee flags booleanos ergonómicos y el breakpoint activo.
 */
export function useResponsive(): ResponsiveInfo {
  const { width, height } = useWindowDimensions();

  const isMobile = width < Breakpoints.md;
  const isTablet = width >= Breakpoints.md && width < Breakpoints.lg;
  const isDesktop = width >= Breakpoints.lg;
  const isWidescreen = width >= Breakpoints.xl;

  let breakpoint: 'xs' | BreakpointKey = 'xs';
  if (width >= Breakpoints.xl) {
    breakpoint = 'xl';
  } else if (width >= Breakpoints.lg) {
    breakpoint = 'lg';
  } else if (width >= Breakpoints.md) {
    breakpoint = 'md';
  } else if (width >= Breakpoints.sm) {
    breakpoint = 'sm';
  }

  return {
    width,
    height,
    isMobile,
    isTablet,
    isDesktop,
    isWidescreen,
    breakpoint,
  };
}
