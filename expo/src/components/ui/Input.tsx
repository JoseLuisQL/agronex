// expo/src/components/ui/Input.tsx
// Primitiva de Entrada de Texto Accesible - Enterprise Agritech OS (Andean Clarity System)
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
import { Icon, type SemanticIconName } from '../../theme/icons';

export interface InputProps extends Omit<TextInputProps, 'style'> {
  /** Etiqueta superior descriptiva */
  label?: string;
  /** Elemento adicional a la derecha de la etiqueta superior (ej. Badge, botón 'Fecha de Hoy') */
  labelAccessory?: React.ReactNode;
  /** Texto aclaratorio o de ayuda inferior */
  helperText?: string;
  /** Estado de error: booleano o mensaje de error semántico */
  error?: string | boolean;
  /** Mensaje de error explícito alternativo */
  errorMessage?: string;
  /** Marcar el campo como obligatorio con indicador visual */
  required?: boolean;
  /** Sufijo de unidad técnica (ej. 'm s.n.m.', 'm²', '%', 'kg') */
  unit?: string;
  /** Mostrar contador de caracteres cuando maxLength está definido */
  showCount?: boolean;
  /** Usar fuente monoespaciada (códigos, DNI, coordenadas, métricas) */
  mono?: boolean;
  /** Icono o accesorio a la izquierda */
  leftIcon?: React.ReactNode;
  /** Nombre de icono semántico a la izquierda */
  leftIconName?: SemanticIconName | string;
  /** Icono o accesorio a la derecha */
  rightIcon?: React.ReactNode;
  /** Nombre de icono semántico a la derecha */
  rightIconName?: SemanticIconName | string;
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
    labelAccessory,
    helperText,
    error,
    errorMessage,
    required = false,
    unit,
    showCount = false,
    mono = false,
    leftIcon,
    leftIconName,
    rightIcon,
    rightIconName,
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
    maxLength,
    ...restProps
  },
  ref
) {
  const { colors } = useTheme();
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

  // Anillo de foco en Web sin salto de diseño usando boxShadow y tokens del tema (VAL-DS-005)
  const webFocusRingStyle: any =
    Platform.OS === 'web'
      ? {
          outline: 'none',
          boxShadow: isFocused
            ? `0 0 0 3px ${hasError ? colors.focusRingDanger : colors.focusRing}`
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

  const labelAlreadyHasAsterisk = Boolean(label && label.trim().endsWith('*'));
  const currentLength = typeof value === 'string' ? value.length : 0;

  const resolvedLeftIcon =
    leftIcon ||
    (leftIconName ? (
      <Icon
        name={leftIconName as SemanticIconName}
        size={16}
        color={isFocused ? colors.primary : colors.textMuted}
      />
    ) : null);

  const resolvedRightIcon =
    rightIcon ||
    (rightIconName ? (
      <Icon
        name={rightIconName as SemanticIconName}
        size={16}
        color={isFocused ? colors.primary : colors.textMuted}
      />
    ) : null);

  return (
    <View style={[styles.rootContainer, containerStyle]}>
      {/* Etiqueta superior accesible */}
      {label ? (
        <View style={styles.labelHeaderRow}>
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
            {required && !labelAlreadyHasAsterisk ? (
              <Text variant="bodySm" weight="bold" color="danger" style={styles.requiredAsterisk}>
                *
              </Text>
            ) : null}
          </View>
          <View style={styles.labelRightRow}>
            {labelAccessory}
            {showCount && maxLength ? (
              <Text variant="caption" mono color="muted">
                {currentLength}/{maxLength}
              </Text>
            ) : null}
          </View>
        </View>
      ) : null}

      {/* Contenedor interactivo del campo con borde de 1px exacto */}
      <View
        style={[
          styles.inputWrapper,
          restProps.multiline && styles.multilineWrapper,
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
        {resolvedLeftIcon ? <View style={styles.leftAccessory}>{resolvedLeftIcon}</View> : null}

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
          maxLength={maxLength}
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
            mono && styles.monoInput,
            restProps.multiline && styles.multilineInput,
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

        {/* Unidad técnica a la derecha */}
        {unit && !showPasswordToggle ? (
          <View
            style={[
              styles.unitBadge,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <Text variant="caption" mono weight="semibold" color="secondary">
              {unit}
            </Text>
          </View>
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
        {resolvedRightIcon && !showPasswordToggle ? (
          <View style={styles.rightAccessory}>{resolvedRightIcon}</View>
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

/**
 * Componente especializado para áreas de texto multilínea (observaciones, motivos de auditoría).
 */
export interface TextAreaProps extends InputProps {
  rows?: number;
}

export const TextArea = forwardRef<TextInput, TextAreaProps>(function TextArea(
  { rows = 3, inputWrapperStyle, style, showCount = true, ...props },
  ref
) {
  const minHeight = Math.max(84, rows * 26);
  return (
    <Input
      ref={ref}
      multiline
      numberOfLines={rows}
      textAlignVertical="top"
      showCount={showCount}
      inputWrapperStyle={{ minHeight, alignItems: 'flex-start', paddingVertical: Spacing.sm, ...inputWrapperStyle }}
      style={{ minHeight: minHeight - 16, textAlignVertical: 'top', ...style }}
      {...props}
    />
  );
});

TextArea.displayName = 'TextArea';

/**
 * Componente especializado para campos numéricos técnicos (DNI, altitud, área, coordenadas, árboles).
 */
export interface NumberInputProps extends InputProps {
  allowDecimal?: boolean;
  allowDecimals?: boolean;
  allowNegative?: boolean;
}

export const NumberInput = forwardRef<TextInput, NumberInputProps>(function NumberInput(
  {
    allowDecimal = false,
    allowDecimals = false,
    allowNegative = false,
    onChangeText,
    keyboardType,
    mono = true,
    ...props
  },
  ref
) {
  const decimalAllowed = Boolean(allowDecimal || allowDecimals);
  const handleNumericChange = useCallback(
    (raw: string) => {
      if (!onChangeText) return;
      let pattern = /[^\d]/g;
      if (decimalAllowed && allowNegative) {
        pattern = /[^\d.-]/g;
      } else if (decimalAllowed) {
        pattern = /[^\d.]/g;
      } else if (allowNegative) {
        pattern = /[^\d-]/g;
      }
      onChangeText(raw.replace(pattern, ''));
    },
    [decimalAllowed, allowNegative, onChangeText]
  );

  return (
    <Input
      ref={ref}
      mono={mono}
      keyboardType={keyboardType || (decimalAllowed || allowNegative ? 'decimal-pad' : 'numeric')}
      onChangeText={handleNumericChange}
      {...props}
    />
  );
});

NumberInput.displayName = 'NumberInput';

/**
 * Componente especializado para contraseñas con alternador accesible de visibilidad.
 */
export const PasswordInput = forwardRef<TextInput, InputProps>(function PasswordInput(
  { secureTextEntry = true, showPasswordToggle = true, autoCapitalize = 'none', ...props },
  ref
) {
  return (
    <Input
      ref={ref}
      secureTextEntry={secureTextEntry}
      showPasswordToggle={showPasswordToggle}
      autoCapitalize={autoCapitalize}
      autoCorrect={false}
      {...props}
    />
  );
});

PasswordInput.displayName = 'PasswordInput';

const styles = StyleSheet.create({
  rootContainer: {
    width: '100%',
    gap: Spacing.xs,
  },
  labelHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.xs,
    marginBottom: 2,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  labelRightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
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
    borderRadius: Radius.md, // 14px Andean Clarity para inputs
    borderWidth: 1, // Borde hairline estricto de 1px en todo momento
    minHeight: 48, // 48px ergonómico de campo y accesibilidad táctil
    paddingHorizontal: Spacing.md,
  },
  multilineWrapper: {
    alignItems: 'flex-start',
    paddingVertical: Spacing.sm,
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
  unitBadge: {
    marginLeft: Spacing.xs,
    paddingHorizontal: Spacing.xs + 2,
    paddingVertical: 2,
    borderRadius: Radius.xs,
    borderWidth: 1,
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
    minHeight: 46,
    fontFamily: Fonts.body,
    fontSize: 16,
    fontWeight: '400',
    paddingVertical: Spacing.xs + 2,
    paddingHorizontal: 0,
    ...Platform.select({
      web: {
        outlineStyle: 'none' as any,
      },
    }),
  },
  monoInput: {
    fontFamily: Fonts.mono,
  },
  multilineInput: {
    minHeight: 72,
    paddingTop: 2,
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
