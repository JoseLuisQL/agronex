// expo/src/components/Badge.tsx
// Componente de Insignias y Pills de Estado de Alto Contraste con Iconos Vectoriales

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Colors } from '../theme/colors';
import { Radius, Spacing, Typography } from '../theme/tokens';

export type BadgeVariant =
  | 'online'
  | 'offline'
  | 'syncing'
  | 'altitude'
  | 'success'
  | 'warning'
  | 'danger'
  | 'neutral'
  | 'harvest';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  iconName?: keyof typeof MaterialIcons.glyphMap;
  icon?: React.ReactNode | string;
  size?: 'sm' | 'md';
}

export function Badge({ label, variant = 'neutral', iconName, icon, size = 'md' }: BadgeProps) {
  const badgeStyle = [
    styles.base,
    size === 'sm' ? styles.sizeSm : styles.sizeMd,
    styles[variant],
  ];

  const textStyle = [
    styles.textBase,
    size === 'sm' ? styles.textSm : styles.textMd,
    styles[`text_${variant}` as keyof typeof styles],
  ];

  const iconColor = (styles[`text_${variant}` as keyof typeof styles] as { color?: string })?.color || Colors.text;
  const iconSize = size === 'sm' ? 12 : 14;

  return (
    <View style={badgeStyle}>
      {iconName ? (
        <MaterialIcons name={iconName} size={iconSize} color={iconColor} style={styles.iconOffset} />
      ) : typeof icon === 'string' ? (
        <Text style={styles.iconText}>{icon} </Text>
      ) : (
        icon
      )}
      <Text style={textStyle}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.full,
    alignSelf: 'flex-start',
    borderWidth: 1,
  },
  sizeSm: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
  },
  sizeMd: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
  },
  iconOffset: {
    marginRight: 4,
  },
  iconText: {
    fontSize: 11,
    marginRight: 2,
  },
  textBase: {
    ...Typography.badge,
  },
  textSm: {
    fontSize: 10,
  },
  textMd: {
    fontSize: 12,
  },

  // Variantes
  online: {
    backgroundColor: Colors.onlineSoft,
    borderColor: Colors.online,
  },
  text_online: {
    color: '#065F46',
  },

  offline: {
    backgroundColor: Colors.offlineWarningSoft,
    borderColor: Colors.offlineWarning,
  },
  text_offline: {
    color: Colors.offlineWarning,
  },

  syncing: {
    backgroundColor: Colors.syncingSoft,
    borderColor: Colors.syncing,
  },
  text_syncing: {
    color: '#1E40AF',
  },

  altitude: {
    backgroundColor: Colors.altitudeChipBg,
    borderColor: Colors.primaryDark,
  },
  text_altitude: {
    color: Colors.altitudeChipText,
  },

  success: {
    backgroundColor: Colors.successSoft,
    borderColor: Colors.success,
  },
  text_success: {
    color: '#047857',
  },

  warning: {
    backgroundColor: Colors.warningSoft,
    borderColor: Colors.warning,
  },
  text_warning: {
    color: '#B45309',
  },

  danger: {
    backgroundColor: Colors.dangerSoft,
    borderColor: Colors.danger,
  },
  text_danger: {
    color: '#B91C1C',
  },

  neutral: {
    backgroundColor: Colors.surfaceSubtle,
    borderColor: Colors.border,
  },
  text_neutral: {
    color: Colors.textSecondary,
  },

  harvest: {
    backgroundColor: Colors.tertiarySoft,
    borderColor: Colors.tertiary,
  },
  text_harvest: {
    color: Colors.tertiaryDark,
  },
});
