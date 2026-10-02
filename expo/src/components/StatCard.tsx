// expo/src/components/StatCard.tsx
// Tarjeta de Métrica Agronómica con Valores Tabulares de Alto Contraste - Enterprise Agritech OS
// Cero emojis • Iconografía vectorial con MaterialIcons • Números tabulares nítidos

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Card } from './Card';
import { Colors } from '../theme/colors';
import { Spacing, Typography, Fonts } from '../theme/tokens';

interface StatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  iconName?: keyof typeof MaterialIcons.glyphMap;
  icon?: React.ReactNode;
  variant?: 'default' | 'highlight' | 'warning' | 'flat' | 'sensor' | 'interactive';
}

export function StatCard({ label, value, subtext, iconName, icon, variant = 'default' }: StatCardProps) {
  const iconColor =
    variant === 'highlight'
      ? Colors.primary
      : variant === 'warning'
      ? Colors.tertiary
      : Colors.textMuted;

  return (
    <Card variant={variant} style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
        {iconName ? (
          <MaterialIcons name={iconName} size={18} color={iconColor} />
        ) : (
          icon
        )}
      </View>
      <Text style={styles.value}>{value}</Text>
      {subtext ? (
        <Text style={styles.subtext} numberOfLines={1}>
          {subtext}
        </Text>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minWidth: 140,
    padding: Spacing.md,
    justifyContent: 'space-between',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  label: {
    fontFamily: Fonts.body,
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  value: {
    fontFamily: Fonts.mono,
    fontSize: 26,
    fontWeight: '700',
    color: Colors.ink,
    letterSpacing: -0.5,
    marginVertical: 4,
  },
  subtext: {
    fontFamily: Fonts.body,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.primaryDark,
    letterSpacing: -0.1,
  },
});
