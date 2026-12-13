// expo/src/components/ui/AdminKpiTile.tsx
// Tarjeta KPI administrativa compacta del Andean Clarity System.
// Combina pictograma semántico, valor tabular y etiqueta operativa sin ruido visual.

import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Fonts, Radius, Spacing } from '../../theme/tokens';
import type { SemanticIconName } from '../../theme/icons';
import { IconPlate, type IconPlateTone } from './IconPlate';
import { CalligraphRNText as Text } from './CalligraphText';

export interface AdminKpiTileProps {
  iconName: SemanticIconName | string;
  tone?: IconPlateTone;
  value: React.ReactNode;
  label: string;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export function AdminKpiTile({
  iconName,
  tone = 'primary',
  value,
  label,
  style,
  accessibilityLabel,
}: AdminKpiTileProps) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.tile,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        style,
      ]}
      accessibilityRole="summary"
      accessibilityLabel={accessibilityLabel || `${label}: ${String(value)}`}
    >
      <IconPlate iconName={iconName} tone={tone} size="sm" bordered={false} />
      <View style={styles.textColumn}>
        <Text style={[styles.value, { color: colors.text }]} numberOfLines={1}>
          {value}
        </Text>
        <Text style={[styles.label, { color: colors.textMuted }]} numberOfLines={1}>
          {label}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    minWidth: '47%',
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: 64,
  },
  textColumn: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  value: {
    fontSize: 19,
    lineHeight: 23,
    fontFamily: Fonts.mono,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  label: {
    fontSize: 12,
    lineHeight: 15,
    fontFamily: Fonts.body,
    fontWeight: '600',
  },
});
