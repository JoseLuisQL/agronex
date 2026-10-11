// expo/app/(productor)/_layout.tsx
// Layout Oficial del Productor Agrícola - Andean Agritech Field OS
// Incluye barra de navegación inferior de 5 pestañas de 64px con iconografía Lucide de 1.5px

import React, { useState, useEffect } from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  Platform,
  useWindowDimensions,
  ActivityIndicator,
} from 'react-native';
import { Slot, useRouter, usePathname, Redirect, type Href } from 'expo-router';
import { useApp } from '../../src/context/AppProvider';
import { useToast } from '../../src/context/ToastContext';
import { useTheme } from '../../src/theme';
import { Radius, Spacing, Fonts } from '../../src/theme/tokens';
import { Icon } from '../../src/theme/icons';
import { TourTarget } from '../../src/components/ui/TourTarget';
import { CalligraphRNText as Text } from '../../src/components/ui';
import { DesktopSidebar } from '../../src/components/DesktopSidebar';
import { ProducerMaintenanceView } from '../../src/components/ProducerMaintenanceView';
import { UserProfileModal } from '../../src/components/modals/UserProfileModal';
import { OnboardingGuideModal } from '../../src/components/modals/OnboardingGuideModal';
import {
  getGlobalTourSession,
  subscribeGlobalTourSession,
  startGlobalTour,
  stopGlobalTour,
} from '../../src/services/onboardingService';

export default function ProductorLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const {
    user,
    isLoadingSession,
    isMaintenanceMode,
    outbox,
    snapshot,
    logout,
    syncNow,
  } = useApp();
  const { colors } = useTheme();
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
  const [isOnboardingVisible, setIsOnboardingVisible] = useState(
    () => getGlobalTourSession().active && getGlobalTourSession().role === 'productor'
  );

  useEffect(() => {
    const unsubscribe = subscribeGlobalTourSession((state) => {
      if (state.role === 'productor') {
        setIsOnboardingVisible(state.active);
      }
    });
    return unsubscribe;
  }, []);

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

  // 4. Guardián en Tiempo Real de Modo de Mantenimiento para Productores
  if (isMaintenanceMode) {
    return <ProducerMaintenanceView onLogout={handleLogoutConfirm} />;
  }

  if (isDesktop) {
    return (
      <View style={[styles.desktopLayoutContainer, { backgroundColor: colors.background }]}>
        <DesktopSidebar forcedRole="productor" />
        <View style={[styles.desktopMainContent, { backgroundColor: colors.background }]}>
          <Slot />
        </View>
        <OnboardingGuideModal
          isGlobalHost
          visible={isOnboardingVisible}
          onClose={() => {
            setIsOnboardingVisible(false);
            stopGlobalTour();
          }}
          role="productor"
        />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Contenedor Central de Contenido */}
      <View style={styles.content}>
        <Slot />
      </View>

      {/* Barra de Navegación Inferior de 64px */}
      <TourTarget id="prod-nav-bar" padding={4} radius={16}>
        <View style={[styles.bottomNav, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
        {/* Tab 1: Inicio */}
        <TouchableOpacity
          activeOpacity={0.7}
          style={styles.tabButton}
          onPress={() => router.push('/(productor)')}
          accessibilityLabel="Inicio"
        >
          <View
            style={[
              styles.tabIndicator,
              { backgroundColor: isInicio ? colors.primary : 'transparent' },
            ]}
          />
          <Icon name="home" size={20} color={isInicio ? colors.primary : colors.textMuted} />
          <Text
            style={[
              styles.tabLabel,
              {
                color: isInicio ? colors.primary : colors.textMuted,
                fontWeight: isInicio ? '600' : '500',
              },
            ]}
          >
            Inicio
          </Text>
        </TouchableOpacity>

        {/* Tab 2: Mi Lote */}
        <TouchableOpacity
          activeOpacity={0.7}
          style={styles.tabButton}
          onPress={() => router.push(`/(productor)/lot/${firstLotId}` as Href)}
          accessibilityLabel="Mi Lote"
        >
          <View
            style={[
              styles.tabIndicator,
              { backgroundColor: isParcelas ? colors.primary : 'transparent' },
            ]}
          />
          <Icon name="qr" size={20} color={isParcelas ? colors.primary : colors.textMuted} />
          <Text
            style={[
              styles.tabLabel,
              {
                color: isParcelas ? colors.primary : colors.textMuted,
                fontWeight: isParcelas ? '600' : '500',
              },
            ]}
          >
            Mi Lote
          </Text>
        </TouchableOpacity>

        {/* Tab 3: Cuaderno */}
        <TouchableOpacity
          activeOpacity={0.7}
          style={styles.tabButton}
          onPress={() => router.push('/(productor)/register-activity')}
          accessibilityLabel="Cuaderno"
        >
          <View
            style={[
              styles.tabIndicator,
              { backgroundColor: isCuaderno ? colors.primary : 'transparent' },
            ]}
          />
          <Icon name="book_open" size={20} color={isCuaderno ? colors.primary : colors.textMuted} />
          <Text
            style={[
              styles.tabLabel,
              {
                color: isCuaderno ? colors.primary : colors.textMuted,
                fontWeight: isCuaderno ? '600' : '500',
              },
            ]}
          >
            Cuaderno
          </Text>
        </TouchableOpacity>

        {/* Tab 4: Sincronizar (Cola Offline) */}
        <TouchableOpacity
          activeOpacity={0.7}
          style={styles.tabButton}
          onPress={() => {
            router.push('/(productor)/offline-queue');
          }}
          accessibilityLabel="Sincronización de Campo"
        >
          <View
            style={[
              styles.tabIndicator,
              { backgroundColor: isAlertas ? colors.primary : 'transparent' },
            ]}
          />
          <View style={styles.alertIconWrapper}>
            <Icon name="sync" size={20} color={isAlertas ? colors.primary : colors.textMuted} />
            {pendingCount > 0 ? (
              <View style={[styles.alertCounterBadge, { backgroundColor: colors.warning }]}>
                <Text style={[styles.alertCounterText, { color: colors.onPrimary }]}>
                  {pendingCount}
                </Text>
              </View>
            ) : null}
          </View>
          <Text
            style={[
              styles.tabLabel,
              {
                color: isAlertas ? colors.primary : colors.textMuted,
                fontWeight: isAlertas ? '600' : '500',
              },
            ]}
          >
            Sincronizar
          </Text>
        </TouchableOpacity>

        {/* Tab 5: Perfil y Sesión */}
        <TouchableOpacity
          activeOpacity={0.7}
          style={styles.tabButton}
          onPress={handleProfilePress}
          accessibilityLabel="Cerrar Sesión"
        >
          <View
            style={[
              styles.tabIndicator,
              { backgroundColor: isProfileModalVisible ? colors.primary : 'transparent' },
            ]}
          />
          <Icon name="user" size={20} color={isProfileModalVisible ? colors.primary : colors.textMuted} />
          <Text
            style={[
              styles.tabLabel,
              {
                color: isProfileModalVisible ? colors.primary : colors.textMuted,
                fontWeight: isProfileModalVisible ? '600' : '500',
              },
            ]}
          >
            Perfil
          </Text>
        </TouchableOpacity>
        </View>
      </TourTarget>

      {/* Modal de Perfil de Usuario con Acceso a Guía */}
      <UserProfileModal
        visible={isProfileModalVisible}
        onClose={() => setIsProfileModalVisible(false)}
        user={user}
        onStartOnboarding={() => {
          setIsOnboardingVisible(true);
          startGlobalTour('productor');
        }}
        onLogout={handleLogoutConfirm}
      />

      {/* Modal de Guía de Primer Uso */}
      <OnboardingGuideModal
        isGlobalHost
        visible={isOnboardingVisible}
        onClose={() => {
          setIsOnboardingVisible(false);
          stopGlobalTour();
        }}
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
        position: 'sticky',
        bottom: 0,
        zIndex: 50,
        width: '100%',
      } as any,
    }),
  },
  tabButton: {
    flex: 1,
    minWidth: 56,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  tabIndicator: {
    width: 20,
    height: 2,
    borderRadius: Radius.full,
    marginBottom: 4,
  },
  tabLabel: {
    fontSize: 10,
    fontFamily: Fonts.body,
    fontWeight: '500',
    marginTop: 3,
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
    fontSize: 9,
    fontFamily: Fonts.mono,
    fontWeight: '700',
  },
});
