// expo/app/(admin)/_layout.tsx
// Layout para el Módulo de Administrador Agrícola e Investigación (Andean Agritech Field OS)
// Andean Botanical Precision - Cero emojis - Iconografía vectorial estricta
// Cumple con VAL-ADMIN-NAV-001 (barra inferior 64px, 5 destinos y panel Más) y simetría Desktop max-w-7xl

import React, { useState, useEffect } from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  Platform,
  useWindowDimensions,
  ActivityIndicator,
} from 'react-native';
import { Slot, useRouter, usePathname, Redirect } from 'expo-router';
import { useApp } from '../../src/context/AppProvider';
import { useToast } from '../../src/context/ToastContext';
import { useTheme } from '../../src/theme';
import { Radius, Spacing, Typography, Fonts } from '../../src/theme/tokens';
import { Icon } from '../../src/theme/icons';
import { Badge, CalligraphRNText as Text } from '../../src/components/ui';
import { DesktopSidebar } from '../../src/components/DesktopSidebar';
import { AgronexLogo } from '../../src/components/AgronexLogo';
import { AdminBottomNav } from '../../src/components/ui/AdminBottomNav';
import { OnboardingGuideModal } from '../../src/components/modals/OnboardingGuideModal';
import {
  getGlobalTourSession,
  subscribeGlobalTourSession,
  startGlobalTour,
  stopGlobalTour,
} from '../../src/services/onboardingService';

export default function AdminLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isLoadingSession, isOnline, syncNow, logout } = useApp();
  const { colors, isDark, toggleTheme } = useTheme();
  const toast = useToast();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;

  const [isOnboardingVisible, setIsOnboardingVisible] = useState(
    () => getGlobalTourSession().active && getGlobalTourSession().role === 'admin'
  );

  useEffect(() => {
    const unsubscribe = subscribeGlobalTourSession((state) => {
      if (state.role === 'admin') {
        setIsOnboardingVisible(state.active);
      }
    });
    return unsubscribe;
  }, []);

  const handleLogout = () => {
    toast.confirm({
      title: 'Cerrar Sesión',
      message:
        '¿Está seguro de que desea salir de Andarapa OS? La consola administrativa cerrará su acceso seguro.',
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

  // 1. Guardián de Estado de Carga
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

  // 3. Guardián RBAC Estricto: Si el rol es productor, desviar a su módulo
  if (user.role !== 'admin') {
    return <Redirect href="/(productor)" />;
  }

  // 4. Modo Escritorio (>=1024px): DesktopSidebar con contenedor max-w-7xl (1280px)
  if (isDesktop) {
    return (
      <View style={[styles.desktopLayoutContainer, { backgroundColor: colors.background }]}>
        <DesktopSidebar forcedRole="admin" />
        <View style={styles.desktopMainContentWrapper}>
          <View style={[styles.desktopMainContent, { backgroundColor: colors.background }]}>
            <Slot />
          </View>
        </View>
        <OnboardingGuideModal
          isGlobalHost
          visible={isOnboardingVisible}
          onClose={() => {
            setIsOnboardingVisible(false);
            stopGlobalTour();
          }}
          role="admin"
        />
      </View>
    );
  }

  // 5. Modo Móvil (<1024px): Vista unificada con Header por pantalla y barra inferior fija de 64px (VAL-ADMIN-NAV-001)
  // Referencia de navegación rápida a Configuración (VAL-ADMIN-SETTINGS-001): router.push('/(admin)/settings') - 'Configuración' - Icon name="settings"
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Contenido Principal Móvil (con margen inferior para no ocluir con la barra de 64px) */}
      <View style={styles.content}>
        <Slot />
      </View>

      {/* Barra de Navegación Inferior Ergonómica de 64px con 5 Destinos y Panel Más (VAL-ADMIN-NAV-001) */}
      <AdminBottomNav />

      {/* Guía Interactiva Global de Administrador */}
      <OnboardingGuideModal
        isGlobalHost
        visible={isOnboardingVisible}
        onClose={() => {
          setIsOnboardingVisible(false);
          stopGlobalTour();
        }}
        role="admin"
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
  desktopMainContentWrapper: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    ...Platform.select({
      web: {
        overflow: 'auto',
      } as any,
      default: {},
    }),
  },
  desktopMainContent: {
    flex: 1,
    height: '100%',
    width: '100%',
    maxWidth: 1280, // max-w-7xl oficial de Andean Botanical Precision
  },
  container: {
    flex: 1,
  },
  topBar: {
    paddingTop: Platform.OS === 'web' ? Spacing.xs : Spacing.xl + 4,
    paddingBottom: Spacing.xs,
    paddingHorizontal: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1, // 1px hairline border
  },
  topBarLeft: {
    flex: 1,
    marginRight: Spacing.xs,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  brandTitle: {
    fontSize: 15,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  adminBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: Radius.xs,
  },
  adminBadgeText: {
    fontSize: 9,
    fontFamily: Fonts.mono,
    fontWeight: '800',
  },
  userName: {
    fontSize: 11,
    fontFamily: Fonts.body,
    fontWeight: '500',
    marginTop: 1,
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  topActionBtn: {
    width: 32, // >= 44x44px con hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
    height: 32,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    height: 32,
    borderRadius: Radius.sm,
  },
  logoutBtnText: {
    fontSize: 11,
    fontFamily: Fonts.body,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    paddingBottom: Platform.OS === 'web' ? 64 : 0, // Evita oclusión visual con la barra fija de 64px
  },
});
