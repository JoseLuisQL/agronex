// expo/src/components/StatCard.tsx
// Tarjeta de Métrica Agronómica con Valores Tabulares de Alto Contraste

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Card } from './Card';
import { Colors } from '../theme/colors';
import { Spacing, Typography } from '../theme/tokens';

interface StatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  iconName?: keyof typeof MaterialIcons.glyphMap;
  icon?: React.ReactNode | string;
  variant?: 'default' | 'highlight' | 'warning';
}

export function StatCard({ label, value, subtext, iconName, icon, variant = 'default' }: StatCardProps) {
  const iconColor = variant === 'highlight' ? Colors.primary : variant === 'warning' ? Colors.tertiary : Colors.textMuted;

  return (
    <Card variant={variant} style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.label} numberOfLines={1}>{label}</Text>
        {iconName ? (
          <MaterialIcons name={iconName} size={18} color={iconColor} />
        ) : typeof icon === 'string' ? (
          <Text style={styles.icon}>{icon}</Text>
        ) : (
          icon
        )}
      </View>
      <Text style={styles.value}>{value}</Text>
      {subtext ? <Text style={styles.subtext} numberOfLines={1}>{subtext}</Text> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minWidth: 140,
    padding: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  label: {
    ...Typography.bodySmall,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  icon: {
    fontSize: 16,
  },
  value: {
    ...Typography.hero,
    color: Colors.text,
    marginVertical: 2,
  },
  subtext: {
    ...Typography.bodySmall,
    color: Colors.primaryDark,
    fontWeight: '600',
  },
});
