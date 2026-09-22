// expo/src/components/Button.tsx
// Botón Táctil de Alta Visibilidad y Ergonomía para Campo y Web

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
import { Radius, Spacing, Typography } from '../theme/tokens';

export type ButtonVariant = 'primary' | 'secondary' | 'harvest' | 'danger' | 'outline' | 'ghost';

interface ButtonProps extends TouchableOpacityProps {
  title: string;
  variant?: ButtonVariant;
  iconName?: keyof typeof MaterialIcons.glyphMap;
  icon?: React.ReactNode | string;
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
    variant === 'outline' || variant === 'ghost'
      ? Colors.primary
      : variant === 'secondary'
      ? Colors.text
      : '#FFFFFF';

  const iconSize = size === 'sm' ? 16 : size === 'lg' ? 22 : 18;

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
          ) : typeof icon === 'string' ? (
            <Text style={styles.icon}>{icon} </Text>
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
  },
  sm: {
    minHeight: 44,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  md: {
    minHeight: 48,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  lg: {
    minHeight: 54, // Cumple con los 52-54px requeridos en Andean Agritech OS
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
  },
  fullWidth: {
    width: '100%',
  },
  disabled: {
    opacity: 0.5,
  },
  icon: {
    fontSize: 18,
    marginRight: Spacing.xs,
  },
  iconOffset: {
    marginRight: Spacing.sm,
  },
  textBase: {
    ...Typography.title3,
    textAlign: 'center',
  },
  text_sm: {
    fontSize: 13,
  },
  text_md: {
    fontSize: 15,
  },
  text_lg: {
    fontSize: 17,
    fontWeight: '700',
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
    backgroundColor: Colors.surfaceSubtle,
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
    borderColor: '#B91C1C',
  },
  text_danger: {
    color: '#FFFFFF',
  },

  outline: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  text_outline: {
    color: Colors.primary,
  },

  ghost: {
    backgroundColor: 'transparent',
  },
  text_ghost: {
    color: Colors.primary,
  },

  text_disabled: {
    color: '#9CA3AF',
  },
});
