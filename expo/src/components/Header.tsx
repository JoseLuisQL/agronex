// expo/src/components/Header.tsx
// Cabecera Oficial Unificada Andean Agritech Field OS (Stitch MCP)
// Compatible con versión Móvil y Web, con banda técnica de telemetría y avatar de campo

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Colors } from '../theme/colors';
import { Radius, Spacing, Typography } from '../theme/tokens';
import { useApp } from '../context/AppProvider';

const AVATAR_FORTUNATO =
  'https://lh3.googleusercontent.com/aida/AEtjO1WxLk_6jBkzbPkAqjaqo6revmqbLzTMyNwewpWw6BsDRobMr-LDcX0Agd_RZ-ltaAsVYv1wbKH6yWhjW2rbz1jYrQdVgPki_GC_Yu9K__Lkni24VOxwyvNH-o6AiBINXhY3BqX85LfeJgv0CPFZuEdQw2pq6ux1eBYY5ED0xgg4SvcuKwEKWwmKMt3T76kDO0MPTNu50VuVSWtmZnMW9369Sf754YMUuOC1cOWbYycqPQkQI-xcfElxLLo';

interface HeaderProps {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  showTelemetryBand?: boolean;
  showAvatar?: boolean;
  rightAction?: React.ReactNode;
}

export function Header({
  title,
  subtitle,
  showBack = false,
  showTelemetryBand = true,
  showAvatar = true,
  rightAction,
}: HeaderProps) {
  const router = useRouter();
  const { user, isOnline, pendingSyncCount, logout } = useApp();

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  return (
    <View style={styles.wrapper}>
      {/* 1. Banda Técnica de Telemetría Andina (2,850 msnm) */}
      {showTelemetryBand ? (
        <View style={styles.telemetryBand}>
          <View style={styles.telemetryLeft}>
            <View style={styles.pulseDot} />
            <Text style={styles.telemetryTextAlt}>ANDARAPA • 2,850 MSNM</Text>
          </View>
          <View style={styles.telemetryRight}>
            <View style={styles.certPill}>
              <Text style={styles.certPillText}>SENASA / INIA</Text>
            </View>
            <View style={styles.syncStatusRow}>
              <MaterialIcons
                name={isOnline ? 'cloud-done' : 'cloud-off'}
                size={12}
                color={isOnline ? Colors.primaryFixed : Colors.tertiaryFixedDim}
              />
              <Text
                style={[
                  styles.syncStatusText,
                  { color: isOnline ? Colors.primaryFixed : Colors.tertiaryFixedDim },
                ]}
              >
                {pendingSyncCount > 0 ? `${pendingSyncCount} PEND.` : isOnline ? 'SYNC OK' : 'LOCAL'}
              </Text>
            </View>
          </View>
        </View>
      ) : null}

      {/* 2. TopAppBar Principal (h: 60px) */}
      <View style={styles.topAppBar}>
        <View style={styles.leadingGroup}>
          {showBack ? (
            <TouchableOpacity
              onPress={() => {
                if (router.canGoBack()) {
                  router.back();
                } else if (user?.role === 'admin') {
                  router.replace('/(admin)');
                } else {
                  router.replace('/(productor)');
                }
              }}
              style={styles.backButton}
              accessibilityLabel="Volver"
              activeOpacity={0.7}
            >
              <MaterialIcons name="arrow-back" size={22} color={Colors.primary} />
            </TouchableOpacity>
          ) : showAvatar ? (
            <View style={styles.avatarContainer}>
              <Image
                source={{ uri: AVATAR_FORTUNATO }}
                style={styles.avatarImage}
                resizeMode="cover"
              />
              <View style={styles.avatarOnlinePip} />
            </View>
          ) : null}

          <View style={styles.brandTitleCol}>
            <Text style={styles.brandTitle}>Andarapa OS</Text>
            <Text style={styles.brandSubtext}>
              {user?.role === 'admin'
                ? 'ADMIN • INVESTIGACIÓN'
                : 'VALLE AGRÍCOLA • APURÍMAC'}
            </Text>
          </View>
        </View>

        {/* Acciones del Extremo Derecho */}
        <View style={styles.trailingGroup}>
          {rightAction ? (
            rightAction
          ) : (
            <>
              <View style={styles.localZeroMsPill}>
                <View style={styles.localGreenDot} />
                <Text style={styles.localZeroMsText}>LOCAL 0ms</Text>
              </View>

              <TouchableOpacity
                style={styles.syncIconButton}
                activeOpacity={0.7}
                onPress={() => {
                  if (user?.role === 'productor') {
                    router.push('/(productor)/offline-queue');
                  }
                }}
                accessibilityLabel="Estado de sincronización"
              >
                <MaterialIcons
                  name={pendingSyncCount > 0 ? 'sync' : 'cloud-done'}
                  size={22}
                  color={Colors.primary}
                />
              </TouchableOpacity>

              {user ? (
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={handleLogout}
                  style={styles.logoutButton}
                  accessibilityLabel="Cerrar sesión"
                >
                  <MaterialIcons name="logout" size={16} color={Colors.textSecondary} />
                </TouchableOpacity>
              ) : null}
            </>
          )}
        </View>
      </View>

      {/* 3. Sección Opcional de Título y Subtítulo de Pantalla */}
      {title ? (
        <View style={styles.screenHeader}>
          <Text style={styles.screenTitle}>{title}</Text>
          {subtitle ? <Text style={styles.screenSubtitle}>{subtitle}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderBottomWidth: 1,
    borderBottomColor: Colors.outlineVariant,
    zIndex: 40,
  },
  telemetryBand: {
    backgroundColor: Colors.inverseSurface,
    paddingHorizontal: Spacing.md,
    paddingVertical: 5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  telemetryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primaryFixed,
  },
  telemetryTextAlt: {
    ...Typography.labelMicro,
    color: Colors.inverseOnSurface,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  telemetryRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  certPill: {
    backgroundColor: Colors.primaryContainer,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: Radius.sm,
  },
  certPillText: {
    ...Typography.labelMicro,
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 9,
  },
  syncStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  syncStatusText: {
    ...Typography.labelMicro,
    fontWeight: '700',
  },

  topAppBar: {
    height: 60,
    paddingHorizontal: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surfaceContainerLowest,
  },
  leadingGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: Radius.DEFAULT,
    backgroundColor: Colors.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  avatarContainer: {
    position: 'relative',
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: Colors.primaryContainer,
    overflow: 'visible',
    backgroundColor: Colors.surfaceContainerHighest,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 19,
  },
  avatarOnlinePip: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.primary,
    borderWidth: 1.5,
    borderColor: Colors.surfaceContainerLowest,
  },
  brandTitleCol: {
    justifyContent: 'center',
  },
  brandTitle: {
    ...Typography.headlineSm,
    color: Colors.primary,
    fontWeight: '800',
    lineHeight: 20,
    letterSpacing: -0.3,
  },
  brandSubtext: {
    ...Typography.labelMicro,
    color: Colors.onSurfaceVariant,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: 1,
  },

  trailingGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  localZeroMsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surfaceContainerLow,
    paddingHorizontal: 7,
    paddingVertical: 3.5,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  localGreenDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: Colors.primaryContainer,
  },
  localZeroMsText: {
    ...Typography.labelMicro,
    color: Colors.onSurface,
    fontWeight: '700',
  },
  syncIconButton: {
    width: 38,
    height: 38,
    borderRadius: Radius.DEFAULT,
    backgroundColor: Colors.surfaceContainerLowest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutButton: {
    width: 34,
    height: 34,
    borderRadius: Radius.DEFAULT,
    backgroundColor: Colors.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },

  screenHeader: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.xs,
    paddingBottom: Spacing.sm,
    backgroundColor: Colors.surfaceContainerLowest,
  },
  screenTitle: {
    ...Typography.headlineLg,
    color: Colors.onSurface,
    fontWeight: '700',
  },
  screenSubtitle: {
    ...Typography.bodySmall,
    color: Colors.onSurfaceVariant,
    marginTop: 2,
  },
});
