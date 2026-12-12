// expo/src/components/modals/UserProfileModal.tsx
// Modal Profesional de Perfil de Usuario con Acceso Directo a la Guía Interactiva
// Refactorizado con Modal, ModalHeader, ModalBody y ModalFooter
// Andean Botanical Precision - Cero Emojis - Cero Em-Dashes - Auto-ajuste sin truncamiento

import React, { useEffect, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Spacing, Fonts } from '../../theme/tokens';
import { Icon } from '../../theme/icons';
import {
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
  Switch,
  CalligraphRNText as Text,
} from '../ui';
import { UserAvatar } from '../UserAvatar';
import {
  cancelAgronomicScheduleReminders,
  cancelOutboxReminder,
  getNativeNotificationPermissionState,
  getNativeNotificationsPreference,
  initializeNativeNotifications,
  setNativeNotificationsPreference,
  type NativeNotificationPermissionState,
} from '../../services/nativeNotificationService';
import type { User } from '../../../../packages/contracts/src';

export interface UserProfileModalProps {
  visible: boolean;
  onClose: () => void;
  user: User | null;
  onStartOnboarding: () => void;
  onLogout: () => void;
}

export function UserProfileModal({
  visible,
  onClose,
  user,
  onStartOnboarding,
  onLogout,
}: UserProfileModalProps) {
  const { colors } = useTheme();
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [notificationPermission, setNotificationPermission] =
    useState<NativeNotificationPermissionState>('undetermined');
  const [notificationsBusy, setNotificationsBusy] = useState(false);

  const notificationsFeatureVisible = user?.role === 'productor';
  const nativeNotificationsSupported =
    notificationsFeatureVisible && (Platform.OS === 'android' || Platform.OS === 'ios');

  useEffect(() => {
    if (!visible || !user?.dni || !notificationsFeatureVisible || !nativeNotificationsSupported) return;
    let mounted = true;
    void (async () => {
      const [enabled, permission] = await Promise.all([
        getNativeNotificationsPreference(user.dni),
        getNativeNotificationPermissionState(),
      ]);
      if (!mounted) return;
      setNotificationsEnabled(enabled);
      setNotificationPermission(permission);
    })();
    return () => {
      mounted = false;
    };
  }, [visible, user?.dni, notificationsFeatureVisible, nativeNotificationsSupported]);

  if (!user) return null;

  const handleNotificationsChange = async (nextEnabled: boolean) => {
    if (!nativeNotificationsSupported || notificationsBusy) return;
    setNotificationsBusy(true);
    setNotificationsEnabled(nextEnabled);
    try {
      await setNativeNotificationsPreference(user.dni, nextEnabled);
      if (nextEnabled) {
        const status = await initializeNativeNotifications(user.dni, { forcePermissionPrompt: true });
        setNotificationPermission(status.permission);
      } else {
        await Promise.all([
          cancelOutboxReminder(),
          cancelAgronomicScheduleReminders(user.dni),
        ]);
        setNotificationPermission(await getNativeNotificationPermissionState());
      }
    } finally {
      setNotificationsBusy(false);
    }
  };

  const notificationDescription = !nativeNotificationsSupported
    ? 'Disponible en la aplicación móvil instalada'
    : notificationPermission === 'granted'
      ? 'Avisos de labores, sincronización, rechazos y evidencias'
      : notificationPermission === 'denied'
        ? 'Permiso bloqueado por el sistema operativo'
        : 'Se solicitará permiso al activar el servicio';
  const effectiveNotificationsEnabled = nativeNotificationsSupported && notificationsEnabled;

  const roleLabel = user.role === 'admin' ? 'Administrador' : 'Productor Agrícola';
  const roleBadgeBg = user.role === 'admin' ? colors.primarySoft : colors.harvestSoft;
  const roleBadgeBorder = user.role === 'admin' ? colors.primaryBorder : colors.harvest;
  const roleBadgeText = user.role === 'admin' ? colors.primary : colors.harvest;

  return (
    <Modal
      visible={visible}
      onClose={onClose}
      size="sm"
      testID="user-profile-modal"
    >
      {/* 1. Encabezado Unificado */}
      <ModalHeader
        title="Perfil de Usuario"
        iconName="user"
        onClose={onClose}
        closeButtonTestID="profile-close-btn"
      />

      {/* 2. Cuerpo Auto-ajustable del Perfil */}
      <ModalBody scrollable={false} contentContainerStyle={styles.contentBody}>
        {/* Tarjeta de Identidad */}
        <View
          style={[
            styles.identityCard,
            {
              backgroundColor: colors.surfaceSubtle,
              borderColor: colors.border,
            },
          ]}
        >
          <UserAvatar
            size={46}
            name={user.name}
            role={user.role}
            showOnlinePip={false}
          />

          <View style={styles.userInfoCol}>
            <Text style={[styles.userName, { color: colors.text }]}>
              {user.name}
            </Text>

            <View style={styles.identityMetaRow}>
              <View
                style={[
                  styles.roleBadge,
                  {
                    backgroundColor: roleBadgeBg,
                    borderColor: roleBadgeBorder,
                  },
                ]}
              >
                <Text style={[styles.roleBadgeText, { color: roleBadgeText }]}>
                  {roleLabel}
                </Text>
              </View>

              <View
                style={[
                  styles.dniBadge,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text style={[styles.userDni, { color: colors.textSecondary }]}>
                  DNI {user.dni}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Centro compacto de notificaciones nativas del productor */}
        {notificationsFeatureVisible ? (
        <View
          style={[
            styles.tourRowCard,
            {
              backgroundColor: colors.surfaceSubtle,
              borderColor: colors.border,
            },
          ]}
        >
          <View style={styles.tourRowLeft}>
            <View
              style={[
                styles.tourIconBadge,
                {
                  backgroundColor: effectiveNotificationsEnabled ? colors.primarySoft : colors.surface,
                  borderColor: effectiveNotificationsEnabled ? colors.primaryBorder : colors.border,
                },
              ]}
            >
              <Icon
                name="bell"
                size={16}
                color={effectiveNotificationsEnabled ? colors.primary : colors.textMuted}
              />
            </View>
            <View style={styles.tourTextCol}>
              <Text style={[styles.tourTitle, { color: colors.text }]}>
                Notificaciones móviles
              </Text>
              <Text style={[styles.tourDescription, { color: colors.textSecondary }]}>
                {notificationDescription}
              </Text>
              {nativeNotificationsSupported && notificationPermission === 'denied' ? (
                <Pressable
                  onPress={() => {
                    void Linking.openSettings().catch(() => undefined);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Abrir ajustes de notificaciones del sistema"
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  style={styles.settingsLinkTarget}
                >
                  <Text style={[styles.settingsLinkText, { color: colors.primaryText }]}>
                    Abrir ajustes del sistema
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </View>

          <Switch
            value={effectiveNotificationsEnabled}
            onValueChange={(next) => {
              void handleNotificationsChange(next);
            }}
            disabled={!nativeNotificationsSupported || notificationsBusy}
            size="sm"
            accessibilityLabel="Activar o desactivar notificaciones móviles"
            testID="profile-native-notifications-switch"
          />
        </View>
        ) : null}

        {/* Fila Horizontal de Guía Interactiva */}
        <View
          style={[
            styles.tourRowCard,
            {
              backgroundColor: colors.surfaceSubtle,
              borderColor: colors.border,
            },
          ]}
        >
          <View style={styles.tourRowLeft}>
            <View
              style={[
                styles.tourIconBadge,
                {
                  backgroundColor: colors.primarySoft,
                  borderColor: colors.primaryBorder,
                },
              ]}
            >
              <Icon name="book_open" size={16} color={colors.primary} />
            </View>
            <View style={styles.tourTextCol}>
              <Text style={[styles.tourTitle, { color: colors.text }]}>
                Guía Interactiva de Uso
              </Text>
              <Text style={[styles.tourDescription, { color: colors.textSecondary }]}>
                Tutorial paso a paso del sistema
              </Text>
            </View>
          </View>

          <Button
            variant="outline"
            size="sm"
            iconName="compass"
            onPress={() => {
              onClose();
              onStartOnboarding();
            }}
            testID="profile-start-onboarding-btn"
            accessibilityLabel="Iniciar guía de primer uso"
            style={styles.tourButton}
          >
            Ver Guía
          </Button>
        </View>
      </ModalBody>

      {/* 3. Pie Simétrico en 2 Columnas Iguales */}
      <ModalFooter align="between">
        <Button
          variant="outline"
          size="sm"
          onPress={onClose}
          style={styles.footerBtn}
          accessibilityLabel="Cerrar ventana de perfil"
        >
          Cerrar
        </Button>
        <Button
          variant="danger"
          size="sm"
          iconName="logout"
          testID="profile-logout-btn"
          onPress={() => {
            onClose();
            onLogout();
          }}
          style={styles.footerBtn}
          accessibilityLabel="Cerrar sesión de usuario"
        >
          Cerrar Sesión
        </Button>
      </ModalFooter>
    </Modal>
  );
}

const styles = StyleSheet.create({
  contentBody: {
    gap: 10,
  },
  identityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: 12,
  },
  userInfoCol: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  userName: {
    fontFamily: Fonts.heading,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  identityMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  roleBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  roleBadgeText: {
    fontFamily: Fonts.mono,
    fontSize: 11,
    fontWeight: '700',
  },
  dniBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  userDni: {
    fontFamily: Fonts.mono,
    fontSize: 11,
    fontWeight: '600',
  },
  tourRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: 10,
  },
  tourRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  tourIconBadge: {
    width: 34,
    height: 34,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tourTextCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  tourTitle: {
    fontFamily: Fonts.heading,
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '700',
  },
  tourDescription: {
    fontFamily: Fonts.body,
    fontSize: 11.5,
    lineHeight: 15,
  },
  settingsLinkTarget: {
    alignSelf: 'flex-start',
    minHeight: 28,
    justifyContent: 'center',
    marginTop: 2,
  },
  settingsLinkText: {
    fontFamily: Fonts.body,
    fontSize: 11.5,
    lineHeight: 15,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  tourButton: {
    minHeight: 38,
    paddingHorizontal: 10,
    flexShrink: 0,
  },
  footerBtn: {
    flex: 1,
    minHeight: 40,
  },
});
