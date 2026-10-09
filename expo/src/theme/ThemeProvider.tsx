// expo/src/theme/ThemeProvider.tsx
// AGRONEX Enterprise Agritech OS - Proveedor de Tema y Conmutación Light/Dark
// Persistencia segura en AsyncStorage (@agronex/theme_mode) y adaptabilidad al sistema

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
  type ReactNode,
} from 'react';
import { useColorScheme } from 'react-native';
import { lightColors, darkColors, type ThemeColors } from './colors';
import { Spacing, Radius, Typography, Shadows, Breakpoints } from './tokens';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface ThemeTokens {
  spacing: typeof Spacing;
  radius: typeof Radius;
  typography: typeof Typography;
  shadows: typeof Shadows;
  breakpoints: typeof Breakpoints;
}

export interface ThemeContextValue {
  mode: ThemeMode;
  isDark: boolean;
  colors: ThemeColors;
  tokens: ThemeTokens;
  spacing: typeof Spacing;
  radius: typeof Radius;
  typography: typeof Typography;
  shadows: typeof Shadows;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  toggleTheme: () => Promise<void>;
}

export const THEME_STORAGE_KEY = '@agronex/theme_mode';

const defaultTokens: ThemeTokens = {
  spacing: Spacing,
  radius: Radius,
  typography: Typography,
  shadows: Shadows,
  breakpoints: Breakpoints,
};

export const defaultThemeValue: ThemeContextValue = {
  mode: 'light',
  isDark: false,
  colors: lightColors,
  tokens: defaultTokens,
  spacing: Spacing,
  radius: Radius,
  typography: Typography,
  shadows: Shadows,
  setThemeMode: async () => {},
  toggleTheme: async () => {},
};

const ThemeContext = createContext<ThemeContextValue>(defaultThemeValue);

// Storage helper con fallback a memoria para testing y entornos headless
const memoryStore = new Map<string, string>();

async function getStoredTheme(): Promise<string | null> {
  try {
    const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
    const item = await AsyncStorage.getItem(THEME_STORAGE_KEY);
    if (item) return item;
  } catch {
    // AsyncStorage fallback
  }
  if (typeof window !== 'undefined' && window?.localStorage) {
    try {
      const item = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (item) return item;
    } catch {
      // Web storage fallback
    }
  }
  return memoryStore.get(THEME_STORAGE_KEY) || null;
}

async function setStoredTheme(value: string): Promise<void> {
  memoryStore.set(THEME_STORAGE_KEY, value);
  if (typeof window !== 'undefined' && window?.localStorage) {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, value);
    } catch {
      // Web storage fallback
    }
  }
  try {
    const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
    await AsyncStorage.setItem(THEME_STORAGE_KEY, value);
  } catch {
    // Handled by memoryStore
  }
}

export interface ThemeProviderProps {
  children: ReactNode;
  initialMode?: ThemeMode;
}

/**
 * Proveedor principal de tema que expone tokens, colores activos y mutador persistente de tema.
 * Inicializa por defecto en modo claro ('light') conforme al estándar agronómico andino.
 */
export function ThemeProvider({ children, initialMode }: ThemeProviderProps) {
  const systemColorScheme = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>(initialMode ?? 'light');

  useEffect(() => {
    if (initialMode) return;
    let isMounted = true;
    getStoredTheme().then((stored) => {
      if (isMounted && stored && (stored === 'light' || stored === 'dark' || stored === 'system')) {
        setModeState(stored as ThemeMode);
      }
    });
    return () => {
      isMounted = false;
    };
  }, [initialMode]);

  const setThemeMode = useCallback(async (newMode: ThemeMode) => {
    setModeState(newMode);
    await setStoredTheme(newMode);
  }, []);

  const isDark = useMemo(() => {
    if (mode === 'dark') return true;
    if (mode === 'light') return false;
    return systemColorScheme === 'dark';
  }, [mode, systemColorScheme]);

  const colors = useMemo(() => (isDark ? darkColors : lightColors), [isDark]);

  const toggleTheme = useCallback(async () => {
    const nextMode: ThemeMode = isDark ? 'light' : 'dark';
    await setThemeMode(nextMode);
  }, [isDark, setThemeMode]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      isDark,
      colors,
      tokens: defaultTokens,
      spacing: Spacing,
      radius: Radius,
      typography: Typography,
      shadows: Shadows,
      setThemeMode,
      toggleTheme,
    }),
    [mode, isDark, colors, setThemeMode, toggleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/**
 * Hook de acceso al tema activo.
 */
export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  return context ?? defaultThemeValue;
}
