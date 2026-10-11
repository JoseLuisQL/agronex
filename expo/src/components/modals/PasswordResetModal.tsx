// expo/src/components/modals/PasswordResetModal.tsx
// Modal Profesional de Restablecimiento de Contraseña Institucional
// Refactorizado sobre FormModal, Form, PasswordInput y validación onBlur/onSubmit
// Andean Botanical Precision - Cero Emojis - Cero Em-Dashes - Lucide Icons

import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Spacing, Fonts } from '../../theme/tokens';
import { Icon } from '../../theme/icons';
import {
  FormModal,
  Form,
  FormField,
  PasswordInput,
  CalligraphRNText as Text,
} from '../ui';
import { useApp } from '../../context/AppProvider';
import { useToast } from '../../context/ToastContext';
import { errorMessage, type ClientAction, type User } from '../../../../packages/contracts/src';
import {
  isValidPassword,
  validatePasswordField,
  generateSecurePassword,
} from '../../utils/formValidation';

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
  const { colors } = useTheme();
  const { snapshot, dispatch } = useApp();
  const toast = useToast();

  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      setPassword('');
      setTouched(false);
      setErrorMsg(null);
    }
  }, [visible, user?.id]);

  const generateRandomPassword = () => {
    setPassword(generateSecurePassword('Andarapa'));
    setTouched(true);
    setErrorMsg(null);
  };

  const handleReset = async () => {
    if (!user) return;
    setTouched(true);
    setErrorMsg(null);

    const cleanPassword = password.trim();
    if (!isValidPassword(cleanPassword)) {
      const msg =
        validatePasswordField(cleanPassword, true) ||
        'La nueva contraseña debe tener al menos 8 caracteres.';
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
  const fieldError = touched ? validatePasswordField(password, true) : undefined;

  return (
    <FormModal
      visible={visible}
      onClose={onClose}
      title="Restablecer Contraseña"
      subtitle="Credencial de acceso institucional por DNI"
      iconName="lock"
      size="sm"
      isDirty={password.trim().length > 0}
      loading={isSubmitting}
      submitLabel="Confirmar Clave"
      onSubmit={handleReset}
    >
      <Form errors={[errorMsg]}>
        {/* Resumen compacto del usuario */}
        <View
          style={[
            styles.userSummaryBar,
            {
              backgroundColor: colors.surfaceSubtle,
              borderColor: colors.border,
            },
          ]}
        >
          <View style={styles.userSummaryLeft}>
            <Text style={[styles.userNameText, { color: colors.text }]} numberOfLines={1}>
              {user.name}
            </Text>
            <Text style={[styles.userDniText, { color: colors.primary }]}>
              DNI {user.dni}
            </Text>
          </View>
          <View
            style={[
              styles.roleTag,
              {
                backgroundColor: isAdmin ? colors.infoSoft : colors.primarySoft,
                borderColor: isAdmin ? colors.info : colors.primaryBorder,
              },
            ]}
          >
            <Icon
              name={isAdmin ? 'shield' : 'sprout'}
              size={11}
              color={isAdmin ? colors.info : colors.primary}
            />
            <Text
              style={[
                styles.roleTagText,
                { color: isAdmin ? colors.info : colors.primary },
              ]}
            >
              {isAdmin ? 'ADMIN' : 'PRODUCTOR'}
            </Text>
          </View>
        </View>

        {/* Campo de Nueva Contraseña */}
        <FormField
          label="NUEVA CONTRASEÑA *"
          rightLabelAccessory={
            <Pressable
              hitSlop={8}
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
              <Icon name="sparkles" size={12} color={colors.primary} />
              <Text style={[styles.genBtnText, { color: colors.primary }]}>
                Generar Segura
              </Text>
            </Pressable>
          }
        >
          <PasswordInput
            placeholder="Mínimo 8 caracteres (ej: Andarapa2026!)"
            value={password}
            onChangeText={setPassword}
            onBlur={() => setTouched(true)}
            autoFocus
            error={fieldError}
            helperText="La clave reemplazará el acceso anterior en el próximo inicio de sesión."
            leftIcon={<Icon name="lock" size={16} color={colors.textMuted} />}
          />
        </FormField>
      </Form>
    </FormModal>
  );
}

const styles = StyleSheet.create({
  userSummaryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    gap: 8,
  },
  userSummaryLeft: {
    flex: 1,
    gap: 2,
  },
  userNameText: {
    fontSize: 13,
    fontFamily: Fonts.heading,
    fontWeight: '700',
  },
  userDniText: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    fontWeight: '700',
  },
  roleTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.xs,
    borderWidth: 1,
  },
  roleTagText: {
    fontSize: 9,
    fontFamily: Fonts.mono,
    fontWeight: '800',
  },
  genBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.xs,
    borderWidth: 1,
    minHeight: 32,
  },
  genBtnText: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '800',
  },
});
