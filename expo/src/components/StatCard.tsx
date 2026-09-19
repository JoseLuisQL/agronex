// expo/src/components/StatCard.tsx
// Tarjeta de Métrica Agronómica con Valores Tabulares de Alto Contraste

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Card } from './Card';
import { Colors } from '../theme/colors';
import { Spacing, Typography } from '../theme/tokens';

interface StatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  icon?: string;
  variant?: 'default' | 'highlight' | 'warning';
}

export function StatCard({ label, value, subtext, icon, variant = 'default' }: StatCardProps) {
  return (
    <Card variant={variant} style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.label} numberOfLines={1}>{label}</Text>
        {icon ? <Text style={styles.icon}>{icon}</Text> : null}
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
