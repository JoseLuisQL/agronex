// expo/src/components/Card.tsx
// Componente de Tarjeta Agronómica con Micro-Bordes de Alto Contraste

import React from 'react';
import { View, StyleSheet, type ViewProps, TouchableOpacity, type TouchableOpacityProps } from 'react-native';
import { Colors } from '../theme/colors';
import { Radius, Shadows, Spacing } from '../theme/tokens';

interface CardProps extends ViewProps {
  variant?: 'default' | 'highlight' | 'warning' | 'flat';
  onPress?: () => void;
  children: React.ReactNode;
}

export function Card({ variant = 'default', onPress, style, children, ...props }: CardProps) {
  const containerStyles = [
    styles.base,
    variant === 'default' && styles.default,
    variant === 'highlight' && styles.highlight,
    variant === 'warning' && styles.warning,
    variant === 'flat' && styles.flat,
    style,
  ];

  if (onPress) {
    return (
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={onPress}
        style={containerStyles}
        {...(props as TouchableOpacityProps)}
      >
        {children}
      </TouchableOpacity>
    );
  }

  return (
    <View style={containerStyles} {...props}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  default: {
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  highlight: {
    borderWidth: 2,
    borderColor: Colors.primary,
    backgroundColor: Colors.surface,
    ...Shadows.cardActive,
  },
  warning: {
    borderWidth: 1.5,
    borderColor: Colors.tertiary,
    backgroundColor: Colors.surface,
    ...Shadows.card,
  },
  flat: {
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
  },
});
