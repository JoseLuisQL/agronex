// expo/app/index.tsx
// Despachador Raíz Inteligente y Route Guard Canónico - Andean Agritech Field OS
// Resuelve la navegación inicial y evita desvíos de rol (RBAC) en recargas o retrocesos.
// REGLA: Cero emojis. Iconografía vectorial con MaterialIcons.

import React from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { Redirect } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../src/context/AppProvider';
import { Colors } from '../src/theme/colors';
import { Typography, Spacing, Radius, Fonts } from '../src/theme/tokens';

export default function IndexDispatcher() {
  const { user, isLoadingSession } = useApp();

  if (isLoadingSession) {
    return (
      <View style={styles.loadingContainer}>
        <View style={styles.brandBox}>
          <View style={styles.logoCircle}>
            <MaterialIcons name="eco" size={32} color={Colors.primary} />
          </View>
          <Text style={styles.brandTitle}>AGRONEX</Text>
          <Text style={styles.brandSubtitle}>Andean Agritech Field OS • Andarapa</Text>
        </View>
        <ActivityIndicator size="small" color={Colors.primary} style={styles.spinner} />
        <Text style={styles.loadingText}>Iniciando sesión segura offline...</Text>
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
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  brandBox: {
    alignItems: 'center',
    gap: 6,
  },
  logoCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.primaryLight,
    borderWidth: 2,
    borderColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  brandTitle: {
    fontFamily: Fonts.heading,
    fontSize: 24,
    color: Colors.primary,
    fontWeight: '900',
    letterSpacing: 1,
  },
  brandSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontFamily: Fonts.mono,
  },
  spinner: {
    marginTop: Spacing.xl,
  },
  loadingText: {
    fontSize: 11,
    fontFamily: Fonts.body,
    color: Colors.textMuted,
    marginTop: Spacing.xs,
  },
});
