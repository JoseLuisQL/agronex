// expo/src/components/Button.tsx
// Botón Táctil de Alta Visibilidad y Ergonomía para Campo y Web - Enterprise Agritech OS
// Cero emojis • Iconografía vectorial con MaterialIcons • Dimensiones de campo táctiles

import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  type TouchableOpacityProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Colors } from '../theme/colors';
import { Radius, Spacing, Typography, Fonts } from '../theme/tokens';

export type ButtonVariant = 'primary' | 'secondary' | 'harvest' | 'danger' | 'outline' | 'ghost' | 'quiet';

interface ButtonProps extends TouchableOpacityProps {
  title: string;
  variant?: ButtonVariant;
  iconName?: keyof typeof MaterialIcons.glyphMap;
  icon?: React.ReactNode;
  loading?: boolean;
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export function Button({
  title,
  variant = 'primary',
  iconName,
  icon,
  loading = false,
  size = 'md',
  fullWidth = false,
  disabled,
  style,
  textStyle,
  ...props
}: ButtonProps) {
  const buttonStyles = [
    styles.base,
    styles[size],
    styles[variant],
    fullWidth && styles.fullWidth,
    (disabled || loading) && styles.disabled,
    style,
  ];

  const labelStyles = [
    styles.textBase,
    styles[`text_${size}` as keyof typeof styles],
    styles[`text_${variant}` as keyof typeof styles],
    disabled && styles.text_disabled,
    textStyle,
  ];

  const iconColor =
    variant === 'outline' || variant === 'quiet'
      ? Colors.primary
      : variant === 'secondary' || variant === 'ghost'
      ? Colors.text
      : '#FFFFFF';

  const iconSize = size === 'sm' ? 16 : size === 'lg' ? 20 : 18;

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      accessibilityLabel={props.accessibilityLabel || title}
      style={buttonStyles}
      {...props}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={iconColor}
        />
      ) : (
        <>
          {iconName ? (
            <MaterialIcons name={iconName} size={iconSize} color={iconColor} style={styles.iconOffset} />
          ) : (
            icon
          )}
          <Text style={labelStyles}>{title}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.md,
    gap: 8,
  },
  sm: {
    minHeight: 40,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  md: {
    minHeight: 48,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  lg: {
    minHeight: 52, // Cumple con los 52-54px ergonómicos de campo
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm + 2,
  },
  fullWidth: {
    width: '100%',
  },
  disabled: {
    opacity: 0.5,
  },
  iconOffset: {
    marginRight: 2,
  },
  textBase: {
    fontFamily: Fonts.body,
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: -0.1,
  },
  text_sm: {
    fontSize: 13,
    fontWeight: '600',
  },
  text_md: {
    fontSize: 15,
    fontWeight: '600',
  },
  text_lg: {
    fontSize: 16,
    fontWeight: '600',
  },

  // Variantes
  primary: {
    backgroundColor: Colors.primary,
    borderWidth: 1,
    borderColor: Colors.primaryDark,
  },
  text_primary: {
    color: '#FFFFFF',
  },

  secondary: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  text_secondary: {
    color: Colors.text,
  },

  harvest: {
    backgroundColor: Colors.tertiary,
    borderWidth: 1,
    borderColor: Colors.tertiaryDark,
  },
  text_harvest: {
    color: '#FFFFFF',
  },

  danger: {
    backgroundColor: Colors.danger,
    borderWidth: 1,
    borderColor: '#991B1B',
  },
  text_danger: {
    color: '#FFFFFF',
  },

  outline: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  text_outline: {
    color: Colors.primary,
  },

  ghost: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  text_ghost: {
    color: Colors.text,
  },

  quiet: {
    backgroundColor: 'transparent',
    borderWidth: 0,
    paddingHorizontal: Spacing.sm,
  },
  text_quiet: {
    color: Colors.primaryDark,
  },

  text_disabled: {
    color: '#8A948C',
  },
});
