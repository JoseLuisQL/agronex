// expo/src/components/Badge.tsx
// Insignias y Chips Técnicos de Alto Contraste - Enterprise Agritech OS (OpenDesign / Stitch)
// Cero emojis • Iconografía vectorial con MaterialIcons • Tipografía nítida para campo

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Colors } from '../theme/colors';
import { Radius, Spacing, Typography, Fonts } from '../theme/tokens';

export type BadgeVariant =
  | 'online'
  | 'offline'
  | 'syncing'
  | 'altitude'
  | 'success'
  | 'warning'
  | 'danger'
  | 'neutral'
  | 'harvest'
  | 'brand'
  | 'plain'
  | 'warn';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  iconName?: keyof typeof MaterialIcons.glyphMap;
  icon?: React.ReactNode;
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
    borderRadius: Radius.pill,
    alignSelf: 'flex-start',
    borderWidth: 1,
  },
  sizeSm: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
  },
  sizeMd: {
    paddingHorizontal: Spacing.md - 4,
    paddingVertical: 3.5,
  },
  iconOffset: {
    marginRight: 4,
  },
  textBase: {
    fontFamily: Fonts.body,
    fontWeight: '600',
    letterSpacing: 0.15,
  },
  textSm: {
    fontSize: 10,
    lineHeight: 14,
  },
  textMd: {
    fontSize: 11,
    lineHeight: 15,
  },

  // Variantes
  online: {
    backgroundColor: Colors.onlineSoft,
    borderColor: Colors.primaryLine,
  },
  text_online: {
    color: Colors.primaryDark,
  },

  brand: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.primaryLine,
  },
  text_brand: {
    color: Colors.primaryDark,
  },

  offline: {
    backgroundColor: Colors.offlineWarningSoft,
    borderColor: '#E8D3BB',
  },
  text_offline: {
    color: Colors.offlineWarning,
  },

  syncing: {
    backgroundColor: Colors.syncingSoft,
    borderColor: '#C6DDE8',
  },
  text_syncing: {
    color: Colors.syncing,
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
    borderColor: Colors.primaryLine,
  },
  text_success: {
    color: Colors.primaryDark,
  },

  warning: {
    backgroundColor: Colors.warningSoft,
    borderColor: '#E7D3B4',
  },
  text_warning: {
    color: Colors.warning,
  },

  warn: {
    backgroundColor: Colors.warningSoft,
    borderColor: '#E7D3B4',
  },
  text_warn: {
    color: Colors.warning,
  },

  danger: {
    backgroundColor: Colors.dangerSoft,
    borderColor: '#F3C5C0',
  },
  text_danger: {
    color: Colors.danger,
  },

  neutral: {
    backgroundColor: Colors.surfaceSubtle,
    borderColor: Colors.border,
  },
  text_neutral: {
    color: Colors.textSecondary,
  },

  plain: {
    backgroundColor: Colors.surfaceSubtle,
    borderColor: Colors.border,
  },
  text_plain: {
    color: Colors.textSecondary,
  },

  harvest: {
    backgroundColor: Colors.tertiarySoft,
    borderColor: '#E8D3BB',
  },
  text_harvest: {
    color: Colors.tertiaryDark,
  },
});
