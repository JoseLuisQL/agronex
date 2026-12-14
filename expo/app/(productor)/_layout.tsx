// expo/app/(productor)/_layout.tsx
// Layout Oficial del Productor Agrícola - Andean Agritech Field OS
// Incluye navegación inferior flotante de 5 destinos con acción principal de campo

import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Platform,
  useWindowDimensions,
  ActivityIndicator,
} from 'react-native';
import { Slot, useRouter, Redirect } from 'expo-router';
import { useApp } from '../../src/context/AppProvider';
import { useToast } from '../../src/context/ToastContext';
import { useTheme } from '../../src/theme';
import { TourTarget } from '../../src/components/ui/TourTarget';
import { ProducerBottomNav } from '../../src/components/ui/ProducerBottomNav';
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

      {/* Navegación inferior flotante orientada a la acción principal de campo */}
      <TourTarget id="prod-nav-bar" padding={5} radius={28}>
        <ProducerBottomNav
          firstLotId={firstLotId}
          pendingCount={pendingCount}
          isProfileActive={isProfileModalVisible}
          onProfilePress={handleProfilePress}
        />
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
});
