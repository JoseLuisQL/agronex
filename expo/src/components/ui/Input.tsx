// expo/src/components/ui/Input.tsx
// Primitiva de Entrada de Texto Accesible - Enterprise Agritech OS (Andean Botanical Precision)
// Ergonomía: Etiqueta superior, texto de ayuda inferior, estado de error semántico
// Cero Salto de Diseño: Anillo de foco visible en web (boxShadow) preservando 1px de borde (VAL-DS-005)
// Altura mínima ergonómica de 44px (WCAG 2.5.5)

import React, { useState, forwardRef, useId, useCallback } from 'react';
import {
  View,
  TextInput,
  Pressable,
  StyleSheet,
  Platform,
  type TextInputProps,
  type ViewStyle,
  type TextStyle,
  type NativeSyntheticEvent,
  type TextInputFocusEventData,
} from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Spacing, Typography, Fonts } from '../../theme/tokens';
import { Text } from './Text';
import { Icon } from '../../theme/icons';

export interface InputProps extends Omit<TextInputProps, 'style'> {
  /** Etiqueta superior descriptiva */
  label?: string;
  /** Texto aclaratorio o de ayuda inferior */
  helperText?: string;
  /** Estado de error: booleano o mensaje de error semántico */
  error?: string | boolean;
  /** Mensaje de error explícito alternativo */
  errorMessage?: string;
  /** Marcar el campo como obligatorio con indicador visual */
  required?: boolean;
  /** Icono o accesorio a la izquierda */
  leftIcon?: React.ReactNode;
  /** Icono o accesorio a la derecha */
  rightIcon?: React.ReactNode;
  /** Activar alternador de visualización de contraseña */
  showPasswordToggle?: boolean;
  /** Botón para limpiar contenido rápidamente */
  clearable?: boolean;
  /** Estilos personalizados para el contenedor raíz */
  containerStyle?: ViewStyle;
  /** Estilos personalizados para el marco del campo */
  inputWrapperStyle?: ViewStyle;
  /** Estilos personalizados para el TextInput */
  style?: TextStyle;
}

export const Input = forwardRef<TextInput, InputProps>(function Input(
  {
    label,
    helperText,
    error,
    errorMessage,
    required = false,
    leftIcon,
    rightIcon,
    showPasswordToggle = false,
    clearable = false,
    secureTextEntry,
    editable = true,
    value,
    onChangeText,
    containerStyle,
    inputWrapperStyle,
    style,
    onFocus,
    onBlur,
    accessibilityLabel,
    accessibilityHint,
    ...restProps
  },
  ref
) {
  const { colors, isDark } = useTheme();
  const inputId = useId();

  const [isFocused, setIsFocused] = useState(false);
  const [isPasswordHidden, setIsPasswordHidden] = useState(Boolean(secureTextEntry));

  const resolvedErrorMessage =
    typeof error === 'string' ? error : errorMessage ? errorMessage : null;
  const hasError = Boolean(error || errorMessage);

  const handleFocus = useCallback(
    (e: any) => {
      setIsFocused(true);
      onFocus?.(e);
    },
    [onFocus]
  );

  const handleBlur = useCallback(
    (e: any) => {
      setIsFocused(false);
      onBlur?.(e);
    },
    [onBlur]
  );

  const togglePasswordVisibility = useCallback(() => {
    setIsPasswordHidden((prev) => !prev);
  }, []);

  const handleClear = useCallback(() => {
    onChangeText?.('');
  }, [onChangeText]);

  // Selección de color de borde según estado (reposo: 1px subtle, foco/error: preserva 1px sin layout shift)
  let borderColor = colors.border;
  if (hasError) {
    borderColor = colors.danger;
  } else if (isFocused) {
    borderColor = colors.primary;
  }

  // Anillo de foco en Web sin salto de diseño usando boxShadow (VAL-DS-005)
  const webFocusRingStyle: any =
    Platform.OS === 'web'
      ? {
          outline: 'none',
          boxShadow: isFocused
            ? hasError
              ? isDark
                ? '0 0 0 3px rgba(239, 68, 68, 0.35)'
                : '0 0 0 3px rgba(180, 35, 24, 0.20)'
              : isDark
              ? '0 0 0 3px rgba(31, 107, 67, 0.40)'
              : '0 0 0 3px rgba(31, 107, 67, 0.20)'
            : 'none',
          transition: 'border-color 150ms ease, box-shadow 150ms ease',
        }
      : {};

  const webCursorStyle: any =
    Platform.OS === 'web'
      ? {
          cursor: editable ? 'text' : 'not-allowed',
        }
      : {};

  const effectiveSecureTextEntry = showPasswordToggle
    ? isPasswordHidden
    : secureTextEntry;

  const resolvedAccessibilityLabel =
    accessibilityLabel || label || restProps.placeholder || 'Campo de entrada';

  return (
    <View style={[styles.rootContainer, containerStyle]}>
      {/* Etiqueta superior accesible */}
      {label ? (
        <View style={styles.labelRow}>
          <Text
            variant="bodySm"
            weight="semibold"
            color="secondary"
            accessibilityRole="text"
            style={styles.label}
          >
            {label}
          </Text>
          {required ? (
            <Text variant="bodySm" weight="bold" color="danger" style={styles.requiredAsterisk}>
              *
            </Text>
          ) : null}
        </View>
      ) : null}

      {/* Contenedor interactivo del campo con borde de 1px exacto */}
      <View
        style={[
          styles.inputWrapper,
          {
            backgroundColor: editable ? colors.surfaceSubtle : colors.surface,
            borderColor,
          },
          !editable && styles.disabledWrapper,
          webFocusRingStyle,
          webCursorStyle,
          inputWrapperStyle,
        ]}
      >
        {/* Icono izquierdo */}
        {leftIcon ? <View style={styles.leftAccessory}>{leftIcon}</View> : null}

        {/* Campo de texto nativo */}
        <TextInput
          ref={ref}
          value={value}
          onChangeText={onChangeText}
          editable={editable}
          secureTextEntry={effectiveSecureTextEntry}
          placeholderTextColor={colors.textMuted}
          onFocus={handleFocus}
          onBlur={handleBlur}
          accessibilityLabel={resolvedAccessibilityLabel}
          accessibilityHint={accessibilityHint || helperText}
          accessibilityState={{
            disabled: !editable,
          }}
          aria-invalid={hasError}
          aria-describedby={
            hasError
              ? `${inputId}-error`
              : helperText
              ? `${inputId}-helper`
              : undefined
          }
          style={[
            styles.nativeInput,
            {
              color: colors.text,
            },
            style,
          ]}
          {...restProps}
        />

        {/* Botón de limpiar contenido si tiene texto */}
        {clearable && value && value.length > 0 && editable ? (
          <Pressable
            onPress={handleClear}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Limpiar texto"
            style={styles.accessoryButton}
          >
            <Icon name="x" size={16} color={colors.textMuted} />
          </Pressable>
        ) : null}

        {/* Alternador de contraseña */}
        {showPasswordToggle ? (
          <Pressable
            onPress={togglePasswordVisibility}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={
              isPasswordHidden
                ? 'Mostrar contraseña'
                : 'Ocultar contraseña'
            }
            style={styles.accessoryButton}
          >
            <Icon
              name={isPasswordHidden ? 'eye' : 'eye_off'}
              size={18}
              color={isFocused ? colors.primary : colors.textMuted}
            />
          </Pressable>
        ) : null}

        {/* Icono derecho personalizado */}
        {rightIcon && !showPasswordToggle ? (
          <View style={styles.rightAccessory}>{rightIcon}</View>
        ) : null}
      </View>

      {/* Mensaje de error semántico o texto de ayuda inferior */}
      {hasError && resolvedErrorMessage ? (
        <View style={styles.messageRow} nativeID={`${inputId}-error`}>
          <Icon name="circle_alert" size={14} color={colors.danger} />
          <Text
            variant="caption"
            weight="medium"
            color="danger"
            accessibilityRole="alert"
            style={styles.errorText}
          >
            {resolvedErrorMessage}
          </Text>
        </View>
      ) : helperText ? (
        <View style={styles.messageRow} nativeID={`${inputId}-helper`}>
          <Text variant="caption" color="muted" style={styles.helperText}>
            {helperText}
          </Text>
        </View>
      ) : null}
    </View>
  );
});

Input.displayName = 'Input';

const styles = StyleSheet.create({
  rootContainer: {
    width: '100%',
    gap: Spacing.xs,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 2,
  },
  label: {
    letterSpacing: -0.1,
  },
  requiredAsterisk: {
    marginLeft: 2,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.sm, // 8px estándar para inputs
    borderWidth: 1, // Borde hairline estricto de 1px en todo momento
    minHeight: 44, // 44px ergonómico de campo y accesibilidad táctil
    paddingHorizontal: Spacing.md,
  },
  disabledWrapper: {
    opacity: 0.6,
  },
  leftAccessory: {
    marginRight: Spacing.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rightAccessory: {
    marginLeft: Spacing.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  accessoryButton: {
    padding: 6,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 32,
    minHeight: 32,
  },
  nativeInput: {
    flex: 1,
    height: '100%',
    minHeight: 42,
    fontFamily: Fonts.body,
    fontSize: 14,
    fontWeight: '400',
    paddingVertical: Spacing.xs + 2,
    paddingHorizontal: 0,
    ...Platform.select({
      web: {
        outlineStyle: 'none' as any,
      },
    }),
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  errorText: {
    flex: 1,
    lineHeight: 16,
  },
  helperText: {
    lineHeight: 16,
  },
});
