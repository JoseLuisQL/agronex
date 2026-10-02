// expo/src/components/modals/PasswordResetModal.tsx
// Modal de Restablecimiento Rápido de Contraseña y Credenciales
// Patrón: Offline-First Radical • 0 ms de latencia • REGLA: Cero Emojis (MaterialIcons)

import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  TouchableWithoutFeedback,
  useWindowDimensions,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Colors } from '../../theme/colors';
import { Radius, Spacing, Typography, Shadows, Fonts } from '../../theme/tokens';
import { useApp } from '../../context/AppProvider';
import { useToast } from '../../context/ToastContext';
import { errorMessage, type ClientAction, type User } from '../../../../packages/contracts/src';
import { isValidPassword } from '../../utils/formValidation';

interface PasswordResetModalProps {
  visible: boolean;
  onClose: () => void;
  user: User | null;
}

export function PasswordResetModal({
  visible,
  onClose,
  user,
}: PasswordResetModalProps) {
  const { snapshot, dispatch } = useApp();
  const toast = useToast();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const generateRandomPassword = () => {
    const randomDigits = Math.floor(1000 + Math.random() * 9000);
    const suggested = `Andarapa${randomDigits}!`;
    setPassword(suggested);
    setShowPassword(true);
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
      // Dispatch USER_UPDATE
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

      // Si es productor, dispatch PRODUCER_UPDATE también si existe en padrón
      const prod = snapshot?.producers.find((p) => p.userId === user.id || p.dni === user.dni);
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
        `0 ms de latencia: Se actualizó la clave de acceso para ${user.name} (DNI ${user.dni}).`
      );
      setPassword('');
      onClose();
    } catch (err) {
      const msg = errorMessage(err) || 'Error al restablecer la contraseña';
      setErrorMsg(msg);
      toast.error('Error al Restablecer', msg);
    }
  };

  if (!user) return null;

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.modalOverlay}>
          <TouchableWithoutFeedback>
            <View style={[styles.modalCard, isDesktop && styles.modalCardDesktop]}>
              {/* Header */}
              <View style={styles.header}>
                <View style={styles.headerLeft}>
                  <View style={styles.headerIconBox}>
                    <MaterialIcons name="lock-reset" size={22} color="#0D47A1" />
                  </View>
                  <View>
                    <Text style={styles.headerTitle}>Restablecer Contraseña</Text>
                    <Text style={styles.headerSubtitle}>
                      {user.name} • DNI {user.dni}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                  <MaterialIcons name="close" size={20} color={Colors.textMuted} />
                </TouchableOpacity>
              </View>

              {/* Mensaje de Error */}
              {errorMsg && (
                <View style={styles.errorBanner}>
                  <MaterialIcons name="error-outline" size={18} color="#BA1A1A" />
                  <Text style={styles.errorText}>{errorMsg}</Text>
                </View>
              )}

              <View style={styles.content}>
                {/* Info Card */}
                <View style={styles.userSummaryCard}>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>USUARIO:</Text>
                    <Text style={styles.summaryValue}>{user.name}</Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>DNI (LOGIN):</Text>
                    <Text style={[styles.summaryValue, styles.summaryMono]}>{user.dni}</Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>ROL ASIGNADO:</Text>
                    <View style={[styles.roleTag, user.role === 'admin' ? styles.roleTagAdmin : styles.roleTagProd]}>
                      <Text style={[styles.roleTagText, user.role === 'admin' ? styles.roleTagAdminText : styles.roleTagProdText]}>
                        {user.role === 'admin' ? 'ADMINISTRADOR' : 'PRODUCTOR HASS'}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Input Clave */}
                <View style={styles.inputGroup}>
                  <View style={styles.inputHeader}>
                    <Text style={styles.inputLabel}>NUEVA CONTRASEÑA *</Text>
                    <TouchableOpacity
                      style={styles.genBtn}
                      onPress={generateRandomPassword}
                      activeOpacity={0.7}
                    >
                      <MaterialIcons name="auto-fix-high" size={13} color={Colors.primary} />
                      <Text style={styles.genBtnText}>Generar Segura</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.inputWrapper}>
                    <MaterialIcons
                      name="vpn-key"
                      size={18}
                      color={Colors.textMuted}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={[styles.textInput, { paddingRight: 42 }]}
                      placeholder="Mínimo 4 caracteres (ej: Andarapa2026!)"
                      placeholderTextColor={Colors.textMuted}
                      secureTextEntry={!showPassword}
                      value={password}
                      onChangeText={setPassword}
                      autoFocus
                    />
                    <TouchableOpacity
                      style={styles.inputActionIcon}
                      onPress={() => setShowPassword(!showPassword)}
                    >
                      <MaterialIcons
                        name={showPassword ? 'visibility-off' : 'visibility'}
                        size={18}
                        color={Colors.textMuted}
                      />
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.helperText}>
                    Comunique esta nueva contraseña al usuario para que pueda acceder a su cuenta.
                  </Text>
                </View>
              </View>

              {/* Footer */}
              <View style={styles.footer}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={onClose}
                  activeOpacity={0.8}
                >
                  <Text style={styles.cancelBtnText}>Cancelar</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.submitBtn}
                  onPress={handleReset}
                  activeOpacity={0.85}
                >
                  <MaterialIcons name="check" size={18} color="#FFFFFF" />
                  <Text style={styles.submitBtnText}>Confirmar Restablecimiento</Text>
                </TouchableOpacity>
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
    backgroundColor: 'rgba(10, 36, 20, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  modalCard: {
    width: '100%',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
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
    padding: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerIconBox: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 15,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    color: Colors.ink,
  },
  headerSubtitle: {
    fontSize: 11,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
  },
  closeBtn: {
    padding: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceContainerLow,
  },
  errorBanner: {
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1,
    borderColor: Colors.danger,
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
    color: Colors.danger,
    flex: 1,
  },
  content: {
    padding: Spacing.md,
    gap: Spacing.md,
  },
  userSummaryCard: {
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: Spacing.sm + 4,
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
    color: Colors.textSecondary,
  },
  summaryValue: {
    fontSize: 12,
    fontFamily: Fonts.body,
    fontWeight: '700',
    color: Colors.ink,
  },
  summaryMono: {
    fontFamily: Fonts.mono,
    color: Colors.primary,
  },
  roleTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
  },
  roleTagProd: {
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  roleTagAdmin: {
    backgroundColor: Colors.primaryDark,
  },
  roleTagText: {
    fontSize: 9,
    fontFamily: Fonts.mono,
    fontWeight: '800',
  },
  roleTagProdText: {
    color: Colors.primaryDark,
  },
  roleTagAdminText: {
    color: '#FFFFFF',
  },
  inputGroup: {
    gap: 6,
  },
  inputHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inputLabel: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    color: Colors.textSecondary,
    letterSpacing: 0.5,
  },
  genBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.xs,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  genBtnText: {
    fontSize: 10,
    fontFamily: Fonts.body,
    fontWeight: '800',
    color: Colors.primaryDark,
  },
  inputWrapper: {
    position: 'relative',
    width: '100%',
  },
  inputIcon: {
    position: 'absolute',
    left: 12,
    top: 13,
    zIndex: 1,
  },
  inputActionIcon: {
    position: 'absolute',
    right: 10,
    top: 10,
    zIndex: 2,
    padding: 4,
  },
  textInput: {
    width: '100%',
    height: 44,
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    paddingLeft: 38,
    paddingRight: 12,
    fontSize: 13,
    fontFamily: Fonts.body,
    color: Colors.ink,
    fontWeight: '600',
  },
  helperText: {
    fontSize: 10,
    fontFamily: Fonts.body,
    color: Colors.textMuted,
    fontStyle: 'italic',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 12,
    padding: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceContainerLow,
  },
  cancelBtnText: {
    fontSize: 12,
    fontFamily: Fonts.body,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: Radius.sm,
    backgroundColor: Colors.primary,
    ...Shadows.tactile1,
  },
  submitBtnText: {
    fontSize: 12,
    fontFamily: Fonts.body,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
