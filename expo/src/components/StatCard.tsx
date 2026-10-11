// expo/src/components/StatCard.tsx
// Tarjeta Compacta de Métrica Agronómica con Valores Tabulares - AGRONEX OS
// Cero emojis - Iconografía vectorial unificada con Lucide - Números tabulares nítidos

import React from 'react';
import { View, Text, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { Card } from './Card';
import { useTheme } from '../theme/ThemeProvider';
import { Fonts } from '../theme/tokens';
import { Icon, type SemanticIconName } from '../theme/icons';
import { CalligraphInline } from './ui/CalligraphText';

interface StatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  iconName?: SemanticIconName | string;
  icon?: React.ReactNode;
  variant?: 'default' | 'highlight' | 'warning' | 'flat' | 'sensor' | 'interactive';
  style?: StyleProp<ViewStyle>;
}

export function StatCard({
  label,
  value,
  subtext,
  iconName,
  icon,
  variant = 'default',
  style,
}: StatCardProps) {
  const { colors } = useTheme();

  const iconColor =
    variant === 'highlight'
      ? colors.primary
      : variant === 'warning'
      ? colors.warning
      : colors.textMuted;

  return (
    <Card variant={variant} style={[styles.container, style]}>
      <View style={styles.header}>
        <Text
          style={[styles.label, { color: colors.textMuted }]}
          numberOfLines={1}
        >
          <CalligraphInline variant="text" animation="smooth">
            {label}
          </CalligraphInline>
        </Text>
        {iconName ? (
          <Icon
            name={iconName as SemanticIconName}
            size={15}
            color={iconColor}
          />
        ) : (
          icon
        )}
      </View>
      <Text
        style={[styles.value, { color: colors.text }]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        <CalligraphInline variant="number" animation="snappy">
          {value}
        </CalligraphInline>
      </Text>
      {subtext ? (
        <Text
          style={[styles.subtext, { color: colors.primary }]}
          numberOfLines={1}
        >
          <CalligraphInline variant="text" animation="smooth">
            {subtext}
          </CalligraphInline>
        </Text>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minWidth: 160,
    padding: 14,
    gap: 4,
    justifyContent: 'space-between',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontFamily: Fonts.mono,
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    flex: 1,
    marginRight: 4,
  },
  value: {
    fontFamily: Fonts.mono,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginTop: 2,
  },
  subtext: {
    fontFamily: Fonts.body,
    fontSize: 11,
    fontWeight: '600',
  },
});
