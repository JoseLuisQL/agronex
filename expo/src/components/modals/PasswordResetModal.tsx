// expo/src/components/modals/PasswordResetModal.tsx
// Modal de Restablecimiento Rápido de Contraseña y Credenciales
// Andean Botanical Precision • Cero Emojis • Cero Em-Dashes • Lucide Icons
// Patrón: Offline-First Radical • 0 ms de latencia • WCAG AA/AAA

import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  Pressable,
  TouchableWithoutFeedback,
  useWindowDimensions,
} from 'react-native';
import {
  KeyRound,
  Lock,
  Sparkles,
  AlertCircle,
  X,
  Check,
  Shield,
  Sprout,
  BadgeCheck,
} from 'lucide-react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Spacing, Typography, Shadows, Fonts } from '../../theme/tokens';
import { Button, Input, Badge } from '../ui';
import { useApp } from '../../context/AppProvider';
import { useToast } from '../../context/ToastContext';
import { errorMessage, type ClientAction, type User } from '../../../../packages/contracts/src';
import { isValidPassword } from '../../utils/formValidation';

export interface PasswordResetModalProps {
  visible: boolean;
  onClose: () => void;
  user: User | null;
}

export function PasswordResetModal({
  visible,
  onClose,
  user,
}: PasswordResetModalProps) {
  const { colors, isDark } = useTheme();
  const { snapshot, dispatch } = useApp();
  const toast = useToast();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const generateRandomPassword = () => {
    const randomDigits = Math.floor(1000 + Math.random() * 9000);
    const suggested = `Andarapa${randomDigits}!`;
    setPassword(suggested);
  };

  const handleReset = async () => {
    if (!user) return;
    setErrorMsg(null);

    const cleanPassword = password.trim();
    if (!isValidPassword(cleanPassword)) {
      const msg = 'La nueva contraseña debe tener al menos 8 caracteres.';
      setErrorMsg(msg);
      toast.warning('Contraseña Débil', msg);
      return;
    }

    try {
      setIsSubmitting(true);
      const userAction: ClientAction = {
        id: crypto.randomUUID(),
        type: 'USER_UPDATE',
        payload: {
          id: user.id,
          changes: {
            password: cleanPassword,
          },
        },
      };
      await dispatch(userAction);

      const prod = snapshot?.producers.find(
        (p) => p.userId === user.id || p.dni === user.dni
      );
      if (prod) {
        const prodAction: ClientAction = {
          id: crypto.randomUUID(),
          type: 'PRODUCER_UPDATE',
          payload: {
            id: prod.id,
            changes: {
              password: cleanPassword,
            },
          },
        };
        await dispatch(prodAction);
      }

      toast.success(
        'Contraseña Restablecida',
        `Se actualizó la clave de acceso para ${user.name} (DNI ${user.dni}) correctamente.`
      );
      setPassword('');
      onClose();
    } catch (err) {
      const msg = errorMessage(err) || 'Error al restablecer la contraseña';
      setErrorMsg(msg);
      toast.error('Error al Restablecer', msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!user) return null;

  const isAdmin = user.role === 'admin';

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={[styles.modalOverlay, { backgroundColor: isDark ? 'rgba(0,0,0,0.75)' : 'rgba(10,36,20,0.6)' }]}>
          <TouchableWithoutFeedback>
            <View
              style={[
                styles.modalCard,
                isDesktop && styles.modalCardDesktop,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              {/* Header */}
              <View
                style={[
                  styles.header,
                  {
                    backgroundColor: colors.surface,
                    borderBottomColor: colors.border,
                  },
                ]}
              >
                <View style={styles.headerLeft}>
                  <View
                    style={[
                      styles.headerIconBox,
                      {
                        backgroundColor: isDark ? 'rgba(56, 189, 248, 0.15)' : '#E0F2FE',
                        borderColor: isDark ? 'rgba(56, 189, 248, 0.3)' : '#BAE6FD',
                      },
                    ]}
                  >
                    <KeyRound size={18} color="#0284C7" strokeWidth={1.5} />
                  </View>
                  <View>
                    <Text style={[styles.headerTitle, { color: colors.text }]}>
                      Restablecer Contraseña
                    </Text>
                    <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
                      {user.name} (DNI {user.dni})
                    </Text>
                  </View>
                </View>

                <Pressable
                  onPress={onClose}
                  style={({ pressed }) => [
                    styles.closeBtn,
                    {
                      backgroundColor: pressed ? colors.border : colors.surfaceSubtle,
                      borderColor: colors.border,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Cerrar ventana"
                >
                  <X size={16} color={colors.textSecondary} strokeWidth={1.5} />
                </Pressable>
              </View>

              {/* Error Banner */}
              {errorMsg && (
                <View
                  style={[
                    styles.errorBanner,
                    {
                      backgroundColor: isDark ? 'rgba(239, 68, 68, 0.15)' : '#FEE2E2',
                      borderColor: colors.danger,
                    },
                  ]}
                >
                  <AlertCircle size={16} color={colors.danger} strokeWidth={1.5} />
                  <Text style={[styles.errorText, { color: colors.danger }]}>{errorMsg}</Text>
                </View>
              )}

              {/* Content Body */}
              <View style={styles.content}>
                {/* User Summary Card */}
                <View
                  style={[
                    styles.userSummaryCard,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.summaryRow}>
                    <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>
                      USUARIO:
                    </Text>
                    <Text style={[styles.summaryValue, { color: colors.text }]}>
                      {user.name}
                    </Text>
                  </View>

                  <View style={styles.summaryRow}>
                    <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>
                      DNI (LOGIN):
                    </Text>
                    <Text style={[styles.summaryValue, styles.summaryMono, { color: colors.primary }]}>
                      {user.dni}
                    </Text>
                  </View>

                  <View style={styles.summaryRow}>
                    <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>
                      ROL ASIGNADO:
                    </Text>
                    <View
                      style={[
                        styles.roleTag,
                        {
                          backgroundColor: isAdmin
                            ? isDark
                              ? 'rgba(56, 189, 248, 0.15)'
                              : '#E0F2FE'
                            : colors.primarySoft,
                          borderColor: isAdmin ? '#0284C7' : colors.primaryBorder,
                        },
                      ]}
                    >
                      {isAdmin ? (
                        <Shield size={12} color="#0284C7" strokeWidth={1.5} />
                      ) : (
                        <Sprout size={12} color={colors.primary} strokeWidth={1.5} />
                      )}
                      <Text
                        style={[
                          styles.roleTagText,
                          {
                            color: isAdmin ? '#0284C7' : colors.primary,
                          },
                        ]}
                      >
                        {isAdmin ? 'ADMINISTRADOR' : 'PRODUCTOR HASS'}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Password Input Section */}
                <View style={styles.passwordSection}>
                  <View style={styles.inputHeader}>
                    <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                      NUEVA CONTRASEÑA *
                    </Text>
                    <Pressable
                      style={({ pressed }) => [
                        styles.genBtn,
                        {
                          backgroundColor: pressed ? colors.border : colors.primarySoft,
                          borderColor: colors.primaryBorder,
                        },
                      ]}
                      onPress={generateRandomPassword}
                      accessibilityRole="button"
                      accessibilityLabel="Generar clave segura aleatoria"
                    >
                      <Sparkles size={12} color={colors.primary} strokeWidth={1.5} />
                      <Text style={[styles.genBtnText, { color: colors.primary }]}>
                        Generar Segura
                      </Text>
                    </Pressable>
                  </View>

                  <Input
                    placeholder="Mínimo 8 caracteres (ej: Andarapa2026!)"
                    secureTextEntry
                    showPasswordToggle
                    value={password}
                    onChangeText={setPassword}
                    autoFocus
                    helperText="Comunique esta nueva contraseña al usuario para que pueda acceder a su cuenta."
                    leftIcon={<Lock size={16} color={colors.textMuted} strokeWidth={1.5} />}
                  />
                </View>
              </View>

              {/* Footer */}
              <View
                style={[
                  styles.footer,
                  {
                    backgroundColor: colors.surface,
                    borderTopColor: colors.border,
                  },
                ]}
              >
                <Button
                  title="Cancelar"
                  variant="outline"
                  size="md"
                  onPress={onClose}
                  disabled={isSubmitting}
                />
                <Button
                  title="Confirmar Clave"
                  variant="primary"
                  size="md"
                  leftIcon={<Check size={16} color="#FFFFFF" strokeWidth={1.5} />}
                  onPress={handleReset}
                  loading={isSubmitting}
                />
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  modalCard: {
    width: '100%',
    borderRadius: Radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
    ...Shadows.tactile2,
  },
  modalCardDesktop: {
    maxWidth: 480,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 4,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  headerIconBox: {
    width: 36,
    height: 36,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 15,
    fontFamily: Fonts.heading,
    fontWeight: '800',
  },
  headerSubtitle: {
    fontSize: 11,
    fontFamily: Fonts.body,
    marginTop: 1,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBanner: {
    borderWidth: 1,
    borderRadius: Radius.sm,
    padding: 10,
    marginHorizontal: Spacing.md,
    marginTop: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  errorText: {
    fontSize: 12,
    fontFamily: Fonts.body,
    flex: 1,
  },
  content: {
    padding: Spacing.md,
    gap: Spacing.sm + 4,
  },
  userSummaryCard: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.sm + 2,
    gap: 8,
    ...Shadows.tactile1,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryLabel: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  summaryValue: {
    fontSize: 12,
    fontFamily: Fonts.body,
    fontWeight: '700',
  },
  summaryMono: {
    fontFamily: Fonts.mono,
  },
  roleTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.xs,
    borderWidth: 1,
  },
  roleTagText: {
    fontSize: 9,
    fontFamily: Fonts.mono,
    fontWeight: '800',
  },
  passwordSection: {
    gap: 4,
  },
  inputHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  inputLabel: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  genBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.xs,
    borderWidth: 1,
    minHeight: 28,
  },
  genBtnText: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '800',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 4,
    borderTopWidth: 1,
  },
});
