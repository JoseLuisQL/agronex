// expo/src/components/Header.tsx
// Cabecera Oficial Unificada Andean Agritech Field OS (Stitch MCP)
// Compatible con versión Móvil y Web, con diseño responsivo unificado sin redundancia
// REGLA: Cero emojis. Iconografía vectorial estricta con MaterialIcons.

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, useWindowDimensions, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Colors } from '../theme/colors';
import { Radius, Spacing, Typography } from '../theme/tokens';
import { useApp } from '../context/AppProvider';
import { useToast } from '../context/ToastContext';
import { UserAvatar } from './UserAvatar';

interface HeaderProps {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  showTelemetryBand?: boolean;
  showAvatar?: boolean;
  rightAction?: React.ReactNode;
  greeting?: string;
  location?: string;
  campaignBadge?: string;
}

export function Header({
  title,
  subtitle,
  showBack = false,
  showTelemetryBand = true,
  showAvatar = true,
  rightAction,
  greeting,
  location,
  campaignBadge,
}: HeaderProps) {
  const router = useRouter();
  const { user, isOnline, pendingSyncCount, logout, syncNow, isSyncing } = useApp();
  const toast = useToast();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;

  const handleLogout = () => {
    toast.confirm({
      title: 'Cerrar Sesión',
      message:
        '¿Está seguro de que desea salir de Andarapa OS? Los registros guardados en cola offline permanecen seguros en este dispositivo.',
      confirmText: 'Cerrar Sesión',
      cancelText: 'Cancelar',
      variant: 'danger',
      iconName: 'logout',
      onConfirm: async () => {
        await logout();
        toast.success(
          'Sesión Finalizada',
          'Ha cerrado sesión correctamente en Agronex OS.'
        );
        router.replace('/(auth)/login');
      },
    });
  };

  // En móvil, suprimimos la banda técnica para evitar redundancia y maximizar el área útil (en desktop aporta jerarquía institucional)
  const shouldShowTelemetry = showTelemetryBand && isDesktop;

  const displayTitle = greeting || title || 'Andarapa OS';
  const displaySubtext =
    location ||
    subtitle ||
    (user?.role === 'admin' ? 'ADMIN • INVESTIGACIÓN' : 'VALLE AGRÍCOLA • APURÍMAC');

  return (
    <View style={styles.wrapper}>
      {/* 1. Banda Técnica de Telemetría Andina (2,850 msnm) - Solo cuando no es redundante */}
      {shouldShowTelemetry ? (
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

      {/* 2. TopAppBar Principal Unificada (h: 60px) */}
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
            <UserAvatar
              uri={(user as { avatar?: string } | null)?.avatar || null}
              size={38}
              role={user?.role || 'productor'}
              name={user?.name || 'Operador'}
              showOnlinePip={true}
              isOnline={isOnline}
              style={{ marginRight: Spacing.xs }}
            />
          ) : null}

          <View style={styles.brandTitleCol}>
            <Text style={styles.brandTitle} numberOfLines={1}>
              {displayTitle}
            </Text>
            <Text style={styles.brandSubtext} numberOfLines={1}>
              {displaySubtext}
            </Text>
          </View>
        </View>

        {/* Acciones del Extremo Derecho Unificadas */}
        <View style={styles.trailingGroup}>
          {rightAction ? (
            rightAction
          ) : (
            <>
              {campaignBadge && isDesktop ? (
                <View style={styles.campaignPill}>
                  <MaterialIcons name="event" size={12} color={Colors.primary} style={{ marginRight: 4 }} />
                  <Text style={styles.campaignPillText}>{campaignBadge}</Text>
                </View>
              ) : null}

              {isDesktop && (
                <View style={styles.localZeroMsPill}>
                  <View
                    style={[
                      styles.localGreenDot,
                      { backgroundColor: isOnline ? '#187A41' : Colors.tertiary },
                    ]}
                  />
                  <Text style={styles.localZeroMsText}>{isOnline ? 'EN LÍNEA' : 'MODO CAMPO'}</Text>
                </View>
              )}

              <TouchableOpacity
                style={styles.syncIconButton}
                activeOpacity={0.7}
                disabled={isSyncing}
                onPress={async () => {
                  if (user?.role === 'productor') {
                    router.push('/(productor)/offline-queue');
                  } else if (user?.role === 'admin') {
                    if (!isOnline) {
                      toast.warning('Modo Sin Cobertura', 'No hay conexión para sincronizar con el servidor.');
                      return;
                    }
                    toast.info('Sincronizando', 'Consultando actualizaciones del servidor central...');
                    try {
                      await syncNow();
                      toast.success('Sincronización Exitosa', 'Datos actualizados con el servidor.');
                    } catch {
                      toast.error('Error de Sincronización', 'No se pudo conectar con el servidor.');
                    }
                  }
                }}
                accessibilityLabel="Estado de sincronización"
              >
                {isSyncing ? (
                  <ActivityIndicator size="small" color={Colors.primary} />
                ) : (
                  <MaterialIcons
                    name={pendingSyncCount > 0 ? 'sync' : isOnline ? 'cloud-done' : 'cloud-off'}
                    size={20}
                    color={
                      pendingSyncCount > 0
                        ? Colors.secondary
                        : isOnline
                        ? Colors.primary
                        : Colors.tertiary
                    }
                  />
                )}
                {pendingSyncCount > 0 && !isSyncing && (
                  <View style={styles.syncBadgeCount}>
                    <Text style={styles.syncBadgeText}>{pendingSyncCount}</Text>
                  </View>
                )}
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
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginRight: Spacing.xs,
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
    flex: 1,
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 15,
    color: Colors.onSurface,
    fontWeight: '800',
    lineHeight: 19,
    letterSpacing: -0.2,
  },
  brandSubtext: {
    ...Typography.labelMicro,
    color: Colors.onSurfaceVariant,
    letterSpacing: 0.3,
    marginTop: 1,
  },

  trailingGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  campaignPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.secondaryContainer,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  campaignPillText: {
    ...Typography.labelMicro,
    color: Colors.primary,
    fontWeight: '700',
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
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  localZeroMsText: {
    ...Typography.labelMicro,
    color: Colors.onSurface,
    fontWeight: '700',
  },
  syncIconButton: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceContainerLowest,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  syncBadgeCount: {
    position: 'absolute',
    top: -3,
    right: -3,
    backgroundColor: Colors.secondary,
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  syncBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    lineHeight: 12,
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
