// expo/src/components/Card.tsx
// Componente de Tarjeta Agronómica Refactorizado - Enterprise Agritech OS
// Estilo pulido con micro-bordes, superficies blancas y elevación táctil sobria

import React from 'react';
import { View, StyleSheet, type ViewProps, TouchableOpacity, type TouchableOpacityProps } from 'react-native';
import { Colors } from '../theme/colors';
import { Radius, Shadows, Spacing } from '../theme/tokens';

export interface CardProps extends ViewProps {
  variant?: 'default' | 'highlight' | 'warning' | 'flat' | 'sensor' | 'interactive';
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
    variant === 'sensor' && styles.sensor,
    variant === 'interactive' && styles.interactive,
    style,
  ];

  if (onPress) {
    return (
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={onPress}
        style={containerStyles}
        accessibilityRole="button"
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
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  default: {
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  highlight: {
    borderWidth: 1.5,
    borderColor: Colors.primary,
    backgroundColor: Colors.surface,
    ...Shadows.activeCard,
  },
  warning: {
    borderWidth: 1,
    borderColor: '#E7D3B4',
    backgroundColor: Colors.surface,
    ...Shadows.card,
  },
  flat: {
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
  },
  sensor: {
    borderWidth: 1.5,
    borderColor: Colors.primaryLine,
    backgroundColor: Colors.surface,
    ...Shadows.card,
  },
  interactive: {
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    ...Shadows.tactile1,
  },
});
