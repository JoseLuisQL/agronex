// expo/src/components/Header.tsx
// Cabecera Oficial Unificada Andean Agritech Field OS (Stitch MCP / OpenDesign)
// Compatible con versión Móvil y Web, con diseño responsivo unificado sin redundancia
// REGLA: Cero emojis. Iconografía vectorial estricta con MaterialIcons.

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, useWindowDimensions, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Colors } from '../theme/colors';
import { Radius, Spacing, Typography, Fonts } from '../theme/tokens';
import { useApp } from '../context/AppProvider';
import { useToast } from '../context/ToastContext';
import { UserAvatar } from './UserAvatar';
import { AgronexLogo } from './AgronexLogo';

interface HeaderProps {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  showTelemetryBand?: boolean;
  showAvatar?: boolean;
  showLogo?: boolean;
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
  showLogo = false,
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
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <MaterialIcons name="arrow-back" size={22} color={Colors.primary} />
            </TouchableOpacity>
          ) : showLogo ? (
            <AgronexLogo variant="symbol" height={36} width={36} style={{ marginRight: Spacing.xs }} />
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
                <View style={styles.networkStatusPill}>
                  <View
                    style={[
                      styles.networkDot,
                      { backgroundColor: isOnline ? Colors.primary : Colors.tertiary },
                    ]}
                  />
                  <Text style={styles.networkStatusText}>{isOnline ? 'CONECTADO' : 'MODO CAMPO'}</Text>
                </View>
              )}

              <TouchableOpacity
                style={styles.syncIconButton}
                activeOpacity={0.7}
                disabled={isSyncing}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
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
                        ? Colors.tertiary
                        : isOnline
                        ? Colors.primary
                        : Colors.textMuted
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
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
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
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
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
    fontFamily: Fonts.mono,
    fontSize: 10,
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
    borderRadius: Radius.xs,
  },
  certPillText: {
    fontFamily: Fonts.body,
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 9,
    letterSpacing: 0.3,
  },
  syncStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  syncStatusText: {
    fontFamily: Fonts.mono,
    fontSize: 10,
    fontWeight: '700',
  },

  topAppBar: {
    height: 60,
    paddingHorizontal: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
  },
  leadingGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginRight: Spacing.xs,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  brandTitleCol: {
    flex: 1,
    justifyContent: 'center',
  },
  brandTitle: {
    fontFamily: Fonts.heading,
    fontSize: 15,
    color: Colors.ink,
    fontWeight: '700',
    lineHeight: 19,
    letterSpacing: -0.2,
  },
  brandSubtext: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.textSecondary,
    letterSpacing: 0.2,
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
    borderWidth: 1,
    borderColor: Colors.primaryLine,
  },
  campaignPillText: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.primaryDark,
    fontWeight: '700',
  },
  networkStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.surfaceSubtle,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  networkDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  networkStatusText: {
    fontFamily: Fonts.mono,
    fontSize: 10,
    color: Colors.ink,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  syncIconButton: {
    width: 38,
    height: 38,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  syncBadgeCount: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: Colors.tertiary,
    borderRadius: Radius.full,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  syncBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    lineHeight: 11,
  },
  logoutButton: {
    width: 38,
    height: 38,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
});
