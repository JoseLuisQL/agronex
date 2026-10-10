// expo/src/components/modals/UserProfileModal.tsx
// Modal de Perfil de Usuario con Acceso Directo a la Guía de Primer Uso
// Andean Botanical Precision • Cero Emojis • Cero Em-Dashes • Iconografía Vectorial

import React from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  Pressable,
  Platform,
} from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Spacing, Typography, Fonts } from '../../theme/tokens';
import { Icon } from '../../theme/icons';
import { Button } from '../ui';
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
  const { colors, isDark } = useTheme();

  if (!user) return null;

  const roleLabel = user.role === 'admin' ? 'Administrador' : 'Productor Agrícola';
  const roleBadgeBg = user.role === 'admin' ? colors.primarySoft : colors.harvestSoft;
  const roleBadgeBorder = user.role === 'admin' ? colors.primaryBorder : colors.harvest;
  const roleBadgeText = user.role === 'admin' ? colors.primaryDark : colors.harvest;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.overlay,
          {
            backgroundColor: isDark
              ? 'rgba(0, 0, 0, 0.75)'
              : 'rgba(12, 16, 13, 0.65)',
          },
        ]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel="Cerrar modal de perfil"
        />
        <View
          style={[
            styles.modalCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
          testID="user-profile-modal"
          accessibilityViewIsModal
        >
              {/* Encabezado del Modal */}
              <View
                style={[
                  styles.headerBar,
                  {
                    borderBottomColor: colors.border,
                    backgroundColor: colors.surfaceSubtle,
                  },
                ]}
              >
                <View style={styles.headerLeft}>
                  <Icon name="user" size={18} color={colors.primary} />
                  <Text style={[styles.headerTitle, { color: colors.text }]}>
                    Perfil de Usuario
                  </Text>
                </View>
                <Pressable
                  onPress={onClose}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessibilityRole="button"
                  accessibilityLabel="Cerrar modal de perfil"
                  style={[
                    styles.closeButton,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
                    },
                  ]}
                >
                  <Icon name="x" size={14} color={colors.textSecondary} />
                </Pressable>
              </View>

              {/* Contenido del Perfil */}
              <View style={styles.contentBody}>
                <View style={styles.avatarRow}>
                  <UserAvatar
                    size={56}
                    name={user.name}
                    role={user.role}
                    showOnlinePip={false}
                  />
                  <View style={styles.userInfoCol}>
                    <Text style={[styles.userName, { color: colors.text }]}>
                      {user.name}
                    </Text>
                    <View style={styles.badgeRow}>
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
                      <Text style={[styles.userDni, { color: colors.textSecondary }]}>
                        DNI {user.dni}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Tarjeta de Guía Interactiva */}
                <View
                  style={[
                    styles.tourCard,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.tourCardLeft}>
                    <View
                      style={[
                        styles.tourIconBadge,
                        {
                          backgroundColor: colors.primarySoft,
                          borderColor: colors.primaryBorder,
                        },
                      ]}
                    >
                      <Icon name="book_open" size={18} color={colors.primary} />
                    </View>
                    <View style={styles.tourTextCol}>
                      <Text style={[styles.tourTitle, { color: colors.text }]}>
                        Guía Interactiva de Bienvenida
                      </Text>
                      <Text style={[styles.tourDescription, { color: colors.textSecondary }]}>
                        Repasa el funcionamiento paso a paso del sistema adaptado a tu rol.
                      </Text>
                    </View>
                  </View>
                  <Button
                    variant="outline"
                    size="sm"
                    onPress={() => {
                      onClose();
                      onStartOnboarding();
                    }}
                    testID="profile-start-tour-btn"
                    accessibilityLabel="Iniciar guía de primer uso"
                    style={styles.tourButton}
                  >
                    Ver Guía
                  </Button>
                </View>
              </View>

              {/* Acciones Inferiores */}
              <View
                style={[
                  styles.footerBar,
                  {
                    borderTopColor: colors.border,
                    backgroundColor: colors.surfaceSubtle,
                  },
                ]}
              >
                <Button
                  variant="ghost"
                  size="md"
                  onPress={onClose}
                  accessibilityLabel="Cerrar ventana de perfil"
                >
                  Cerrar
                </Button>
                <Button
                  variant="danger"
                  size="md"
                  onPress={() => {
                    onClose();
                    onLogout();
                  }}
                  accessibilityLabel="Cerrar sesión de usuario"
                >
                  Cerrar Sesión
                </Button>
              </View>
            </View>
        </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.base,
  },
  modalCard: {
    width: '100%',
    maxWidth: 480,
    borderRadius: Radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
    ...Platform.select({
      web: {
        boxShadow: '0 16px 36px rgba(0, 0, 0, 0.22)',
      } as any,
      default: {
        elevation: 8,
      },
    }),
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  headerTitle: {
    fontFamily: Fonts.heading,
    fontSize: 16,
    fontWeight: '700',
  },
  closeButton: {
    padding: 6,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  contentBody: {
    padding: Spacing.lg,
    gap: Spacing.lg,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  userInfoCol: {
    flex: 1,
    gap: 4,
  },
  userName: {
    fontFamily: Fonts.heading,
    fontSize: 16,
    fontWeight: '700',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flexWrap: 'wrap',
  },
  roleBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  roleBadgeText: {
    fontFamily: Fonts.mono,
    fontSize: 11,
    fontWeight: '700',
  },
  userDni: {
    fontFamily: Fonts.mono,
    fontSize: 12,
  },
  tourCard: {
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  tourCardLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  tourIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tourTextCol: {
    flex: 1,
    gap: 2,
  },
  tourTitle: {
    fontFamily: Fonts.body,
    fontSize: 13,
    fontWeight: '700',
  },
  tourDescription: {
    fontFamily: Fonts.body,
    fontSize: 12,
    lineHeight: 16,
  },
  tourButton: {
    alignSelf: 'flex-start',
    minHeight: 36,
  },
  footerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
  },
});
