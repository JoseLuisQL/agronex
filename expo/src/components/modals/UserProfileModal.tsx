// expo/src/components/modals/UserProfileModal.tsx
// Modal Profesional de Perfil de Usuario con Acceso Directo a la Guía Interactiva
// Refactorizado con Modal, ModalHeader, ModalBody y ModalFooter
// Andean Botanical Precision - Cero Emojis - Cero Em-Dashes - Auto-ajuste sin truncamiento

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Spacing, Fonts } from '../../theme/tokens';
import { Icon } from '../../theme/icons';
import {
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
  CalligraphRNText as Text,
} from '../ui';
import { UserAvatar } from '../UserAvatar';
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

  if (!user) return null;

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
