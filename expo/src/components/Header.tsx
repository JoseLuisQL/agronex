// expo/src/components/Header.tsx
// Cabecera Unificada Profesional con Estado Agroclimático y Sincronización

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors } from '../theme/colors';
import { Radius, Spacing, Typography } from '../theme/tokens';
import { Badge } from './Badge';
import { useApp } from '../context/AppProvider';

interface HeaderProps {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
}

export function Header({ title, subtitle, showBack = false }: HeaderProps) {
  const router = useRouter();
  const { user, isOnline, pendingSyncCount, logout } = useApp();

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View style={styles.brandContainer}>
          {showBack ? (
            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.backButton}
              accessibilityLabel="Volver"
            >
              <Text style={styles.backIcon}>←</Text>
            </TouchableOpacity>
          ) : null}
          <View>
            <View style={styles.logoRow}>
              <Text style={styles.logoText}>AGRONEX</Text>
              <Text style={styles.valleyBadge}>ANDARAPA</Text>
            </View>
            <Text style={styles.valleySubtext}>Valle de Andarapa, Apurímac • 2,850 msnm</Text>
          </View>
        </View>

        <View style={styles.actionsContainer}>
          {/* Badge de Sincronización */}
          {pendingSyncCount > 0 ? (
            <Badge
              size="sm"
              variant="offline"
              icon="⚡"
              label={`${pendingSyncCount} pend.`}
            />
          ) : isOnline ? (
            <Badge size="sm" variant="online" icon="☁️" label="Online" />
          ) : (
            <Badge size="sm" variant="neutral" icon="📡" label="Offline" />
          )}

          {/* Botón Salir */}
          {user ? (
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={handleLogout}
              style={styles.logoutButton}
              accessibilityLabel="Cerrar sesión"
            >
              <Text style={styles.logoutText}>Salir</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {title ? (
        <View style={styles.titleSection}>
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingTop: Platform.OS === 'web' ? Spacing.md : Spacing.lg,
    paddingBottom: Spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.sm,
  },
  backIcon: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  logoText: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.primary,
    letterSpacing: 0.5,
  },
  valleyBadge: {
    backgroundColor: Colors.primaryDark,
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: Radius.sm,
    letterSpacing: 0.5,
  },
  valleySubtext: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '500',
    marginTop: 1,
  },
  actionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  logoutButton: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  logoutText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  titleSection: {
    marginTop: Spacing.md,
  },
  title: {
    ...Typography.title1,
    color: Colors.text,
  },
  subtitle: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    marginTop: 2,
  },
});
