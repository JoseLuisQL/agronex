// expo/src/components/Header.tsx
// Cabecera Unificada AGRONEX (Minimalista y sin elementos redundantes)
// REGLA: Cero emojis. Iconografía vectorial estricta con MaterialIcons.

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, useWindowDimensions, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Colors } from '../theme/colors';
import { Radius, Spacing, Fonts } from '../theme/tokens';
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
  showAvatar = true,
  showLogo = false,
  rightAction,
  greeting,
  location,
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
        '¿Está seguro de que desea cerrar su sesión? Los registros pendientes permanecen guardados en este dispositivo.',
      confirmText: 'Cerrar Sesión',
      cancelText: 'Cancelar',
      variant: 'danger',
      iconName: 'logout',
      onConfirm: async () => {
        await logout();
        toast.success('Sesión Finalizada', 'Ha cerrado sesión correctamente.');
        router.replace('/(auth)/login');
      },
    });
  };

  const displayTitle = greeting || title || 'AGRONEX';
  const displaySubtext = subtitle || location || '';

  return (
    <View style={styles.wrapper}>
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
              <MaterialIcons name="arrow-back" size={20} color={Colors.primary} />
            </TouchableOpacity>
          ) : showLogo ? (
            <AgronexLogo variant="symbol" height={34} width={34} style={{ marginRight: Spacing.xs }} />
          ) : showAvatar && !isDesktop ? (
            <UserAvatar
              uri={(user as { avatar?: string } | null)?.avatar || null}
              size={36}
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
            {displaySubtext ? (
              <Text style={styles.brandSubtext} numberOfLines={1}>
                {displaySubtext}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.trailingGroup}>
          {rightAction ? (
            rightAction
          ) : !isDesktop ? (
            <>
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
                      toast.warning('Sin Conexión', 'No hay red disponible para sincronizar.');
                      return;
                    }
                    try {
                      await syncNow();
                      toast.success('Sincronizado', 'Datos actualizados con el servidor.');
                    } catch {
                      toast.error('Error', 'No se pudo sincronizar con el servidor.');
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
                    size={19}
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
          ) : null}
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
  topAppBar: {
    height: 58,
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
    width: 36,
    height: 36,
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
    fontSize: 16,
    color: Colors.ink,
    fontWeight: '700',
    lineHeight: 20,
    letterSpacing: -0.2,
  },
  brandSubtext: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  trailingGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  syncIconButton: {
    width: 36,
    height: 36,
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
    width: 36,
    height: 36,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
});
