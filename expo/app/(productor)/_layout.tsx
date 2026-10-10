// expo/app/(productor)/_layout.tsx
// Layout Oficial del Productor Agrícola - Andean Agritech Field OS (Stitch MCP)
// Incluye barra de navegación inferior de 5 pestañas de 64px con soporte ergonómico para guantes de campo

import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, useWindowDimensions, ActivityIndicator } from 'react-native';
import { Slot, useRouter, usePathname, Redirect, type Href } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../../src/context/AppProvider';
import { useToast } from '../../src/context/ToastContext';
import { useTheme } from '../../src/theme';
import { Radius, Spacing, Typography, Fonts } from '../../src/theme/tokens';
import { DesktopSidebar } from '../../src/components/DesktopSidebar';
import { AgroIcon } from '../../src/components/AgroIcon';
import { UserProfileModal } from '../../src/components/modals/UserProfileModal';
import { OnboardingGuideModal } from '../../src/components/modals/OnboardingGuideModal';

export default function ProductorLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isLoadingSession, outbox, snapshot, logout, syncNow } = useApp();
  const { colors, isDark } = useTheme();
  const toast = useToast();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;

  const pendingCount = outbox.length;
  const firstLotId = snapshot?.lots[0]?.id || '1';

  const isInicio = pathname === '/(productor)' || pathname === '/';
  const isParcelas = pathname.includes('/lot/');
  const isCuaderno = pathname.includes('register-activity');
  const isAlertas = pathname.includes('offline-queue');

  const [isProfileModalVisible, setIsProfileModalVisible] = useState(false);
  const [isOnboardingVisible, setIsOnboardingVisible] = useState(false);

  const handleLogoutConfirm = () => {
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

  const handleProfilePress = () => {
    setIsProfileModalVisible(true);
  };

  // 1. Guardián de Carga de Sesión
  if (isLoadingSession) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="small" color={colors.primary} />
      </View>
    );
  }

  // 2. Guardián de Autenticación
  if (!user) {
    return <Redirect href="/(auth)/login" />;
  }

  // 3. Guardián RBAC Estricto: Si el rol es admin, desviar a su módulo
  if (user.role !== 'productor') {
    return <Redirect href="/(admin)" />;
  }

  if (isDesktop) {
    return (
      <View style={[styles.desktopLayoutContainer, { backgroundColor: colors.background }]}>
        <DesktopSidebar forcedRole="productor" />
        <View style={[styles.desktopMainContent, { backgroundColor: colors.background }]}>
          <Slot />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Contenedor Central de Contenido */}
      <View style={styles.content}>
        <Slot />
      </View>

      {/* Barra de Navegación Inferior (Shared Bottom Navigation Bar - Stitch MCP) */}
      <View style={[styles.bottomNav, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
        {/* Tab 1: Inicio */}
        <TouchableOpacity
          activeOpacity={0.7}
          style={[styles.tabButton, isInicio && { backgroundColor: colors.primarySoft }]}
          onPress={() => router.push('/(productor)')}
          accessibilityLabel="Inicio"
        >
          <AgroIcon name="palta_fruto" size={24} />
          <Text
            style={[
              styles.tabLabel,
              { color: colors.textSecondary },
              isInicio && { color: colors.primaryDark, fontWeight: '800' },
            ]}
          >
            Inicio
          </Text>
        </TouchableOpacity>

        {/* Tab 2: Mi Lote */}
        <TouchableOpacity
          activeOpacity={0.7}
          style={[styles.tabButton, isParcelas && { backgroundColor: colors.primarySoft }]}
          onPress={() => router.push(`/(productor)/lot/${firstLotId}` as Href)}
          accessibilityLabel="Mi Lote"
        >
          <AgroIcon name="lote_qr" size={24} />
          <Text
            style={[
              styles.tabLabel,
              { color: colors.textSecondary },
              isParcelas && { color: colors.primaryDark, fontWeight: '800' },
            ]}
          >
            Mi Lote
          </Text>
        </TouchableOpacity>

        {/* Tab 3: Cuaderno */}
        <TouchableOpacity
          activeOpacity={0.7}
          style={[styles.tabButton, isCuaderno && { backgroundColor: colors.primarySoft }]}
          onPress={() => router.push('/(productor)/register-activity')}
          accessibilityLabel="Cuaderno"
        >
          <AgroIcon name="cosecha" size={24} />
          <Text
            style={[
              styles.tabLabel,
              { color: colors.textSecondary },
              isCuaderno && { color: colors.primaryDark, fontWeight: '800' },
            ]}
          >
            Cuaderno
          </Text>
        </TouchableOpacity>

        {/* Tab 4: Sincronización (Cola Offline) */}
        <TouchableOpacity
          activeOpacity={0.7}
          style={[styles.tabButton, isAlertas && { backgroundColor: colors.primarySoft }]}
          onPress={async () => {
            router.push('/(productor)/offline-queue');
            const res = await syncNow();
            if (res.ok) {
              toast.success(
                'Sincronización Exitosa',
                'Cola de acciones procesada y datos actualizados.'
              );
            } else if (!res.ok && res.status !== 401) {
              toast.warning(
                'Modo Local Activo',
                res.error || 'No se pudo conectar con el servidor. Datos resguardados localmente.'
              );
            }
          }}
          accessibilityLabel="Sincronización de Campo"
        >
          <View style={styles.alertIconWrapper}>
            <AgroIcon name="offline_sync" size={24} />
            {pendingCount > 0 ? (
              <View style={[styles.alertCounterBadge, { backgroundColor: colors.warning }]}>
                <Text style={styles.alertCounterText}>{pendingCount}</Text>
              </View>
            ) : null}
          </View>
          <Text
            style={[
              styles.tabLabel,
              { color: colors.textSecondary },
              isAlertas && { color: colors.primaryDark, fontWeight: '800' },
            ]}
          >
            Sincronizar
          </Text>
        </TouchableOpacity>

        {/* Tab 5: Sesión */}
        <TouchableOpacity
          activeOpacity={0.7}
          style={styles.tabButton}
          onPress={handleProfilePress}
          accessibilityLabel="Cerrar Sesión"
        >
          <MaterialIcons name="logout" size={24} color={colors.textSecondary} />
          <Text style={[styles.tabLabel, { color: colors.textSecondary }]}>Salir</Text>
        </TouchableOpacity>
      </View>

      {/* Modal de Perfil de Usuario con Acceso a Guía */}
      <UserProfileModal
        visible={isProfileModalVisible}
        onClose={() => setIsProfileModalVisible(false)}
        user={user}
        onStartOnboarding={() => setIsOnboardingVisible(true)}
        onLogout={handleLogoutConfirm}
      />

      {/* Modal de Guía de Primer Uso */}
      <OnboardingGuideModal
        visible={isOnboardingVisible}
        onClose={() => setIsOnboardingVisible(false)}
        role="productor"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  desktopLayoutContainer: {
    flex: 1,
    flexDirection: 'row',
    ...Platform.select({
      web: {
        height: '100vh',
        overflow: 'hidden',
      } as any,
      default: {
        height: '100%',
      },
    }),
  },
  desktopMainContent: {
    flex: 1,
    height: '100%',
  },
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  bottomNav: {
    height: 64,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: Spacing.xs,
    paddingBottom: Platform.OS === 'web' ? 0 : 4,
    ...Platform.select({
      web: {
        boxShadow: '0 -2px 10px rgba(0,0,0,0.03)',
        position: 'sticky',
        bottom: 0,
        zIndex: 50,
        width: '100%',
      } as any,
    }),
  },
  tabButton: {
    minWidth: 56,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  tabLabel: {
    fontSize: 10,
    fontFamily: Fonts.body,
    fontWeight: '600',
    marginTop: 2,
  },
  alertIconWrapper: {
    position: 'relative',
  },
  alertCounterBadge: {
    position: 'absolute',
    top: -3,
    right: -6,
    minWidth: 16,
    height: 16,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  alertCounterText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontFamily: Fonts.mono,
    fontWeight: '800',
  },
});
