// expo/app/_layout.tsx
// Layout Raíz de AGRONEX con Providers Globales (ThemeProvider, QueryClient, AppProvider)

import React, { useEffect } from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { Slot } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '../src/sync/engine';
import { AppProvider } from '../src/context/AppProvider';
import { ToastProvider } from '../src/context/ToastContext';
import { ThemeProvider, useTheme } from '../src/theme';

const WEB_FONT_LINK_ID = 'agronex-google-fonts';
const WEB_FONT_HREF =
  'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap';
const WEB_SURFACE_STYLE_ID = 'agronex-web-surfaces';

function ThemedRootContainer() {
  const { colors, isDark } = useTheme();

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      if (!document.getElementById(WEB_FONT_LINK_ID)) {
        const link = document.createElement('link');
        link.id = WEB_FONT_LINK_ID;
        link.rel = 'stylesheet';
        link.href = WEB_FONT_HREF;
        document.head.appendChild(link);
      }
    }
  }, []);

  // Superficies del navegador integradas al sistema: selección, anillo de foco y scrollbars
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') {
      return;
    }
    let styleTag = document.getElementById(WEB_SURFACE_STYLE_ID) as HTMLStyleElement | null;
    if (!styleTag) {
      styleTag = document.createElement('style');
      styleTag.id = WEB_SURFACE_STYLE_ID;
      document.head.appendChild(styleTag);
    }
    styleTag.textContent = `
      ::selection {
        background-color: ${colors.focusRing};
        color: ${colors.text};
      }
      html {
        scrollbar-color: ${colors.borderStrong} transparent;
      }
      ::-webkit-scrollbar {
        width: 10px;
        height: 10px;
      }
      ::-webkit-scrollbar-track {
        background: transparent;
      }
      ::-webkit-scrollbar-thumb {
        background-color: ${colors.borderStrong};
        border-radius: 9999px;
        border: 2px solid ${colors.background};
      }
      ::-webkit-scrollbar-thumb:hover {
        background-color: ${colors.outline};
      }
      :focus-visible {
        outline: 2px solid ${colors.primaryText};
        outline-offset: 2px;
        border-radius: 4px;
      }
      input, textarea, [contenteditable] {
        caret-color: ${colors.primaryText};
      }
    `;
  }, [colors, isDark]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Slot />
    </View>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <QueryClientProvider client={queryClient}>
          <AppProvider>
            <ThemedRootContainer />
          </AppProvider>
        </QueryClientProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
