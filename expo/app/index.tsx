// expo/app/index.tsx
// Despachador Raíz Inteligente y Route Guard Canónico - Andean Agritech Field OS
// Resuelve la navegación inicial y evita desvíos de rol (RBAC) en recargas o retrocesos.
// REGLA: Cero emojis. Iconografía vectorial con Lucide.

import React from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { Redirect } from 'expo-router';
import { useApp } from '../src/context/AppProvider';
import { useTheme, Spacing, Fonts } from '../src/theme';
import { AgronexLogo } from '../src/components/AgronexLogo';

export default function IndexDispatcher() {
  const { user, isLoadingSession } = useApp();
  const { colors, isDark } = useTheme();

  if (isLoadingSession) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <View style={styles.brandBox}>
          <AgronexLogo
            variant="principal"
            theme={isDark ? 'dark' : 'light'}
            height={76}
            showTagline
          />
        </View>
        <ActivityIndicator size="small" color={colors.primary} style={styles.spinner} />
        <Text style={[styles.loadingText, { color: colors.textMuted }]}>
          Iniciando sesión segura offline...
        </Text>
      </View>
    );
  }

  if (!user) {
    return <Redirect href="/(auth)/login" />;
  }

  if (user.role === 'admin') {
    return <Redirect href="/(admin)" />;
  }

  if (user.role === 'productor') {
    return <Redirect href="/(productor)" />;
  }

  return <Redirect href="/(auth)/login" />;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  brandBox: {
    alignItems: 'center',
    gap: 6,
  },
  spinner: {
    marginTop: Spacing.xl,
  },
  loadingText: {
    fontSize: 11,
    fontFamily: Fonts.body,
    marginTop: Spacing.xs,
  },
});
