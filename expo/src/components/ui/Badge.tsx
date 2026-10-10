// expo/src/components/ui/Badge.tsx
// Insignias y Chips Técnicos de Alto Contraste - Enterprise Agritech OS (Andean Botanical Precision)
// Cero emojis • Iconografía vectorial con Lucide (y fallback MaterialIcons) • Borde hairline 1px

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Platform,
  type StyleProp,
  type ViewStyle,
  type TextStyle,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Spacing, Fonts, type RadiusKey } from '../../theme/tokens';
import { Icon, isSemanticIconName, type SemanticIconName } from '../../theme/icons';
import type { ThemeColors } from '../../theme/colors';

export type BadgeVariant =
  | 'online'
  | 'offline'
  | 'syncing'
  | 'altitude'
  | 'success'
  | 'warning'
  | 'warn'
  | 'danger'
  | 'neutral'
  | 'plain'
  | 'harvest'
  | 'brand'
  | 'pruning'
  | 'irrigation';

export type BadgeSize = 'sm' | 'md' | 'lg';

export interface BadgeProps {
  /** Texto legible de la insignia */
  label: string;
  /** Variante semántica de diseño */
  variant?: BadgeVariant;
  /** Nombre del icono (semántico Lucide o glifo de MaterialIcons) */
  iconName?: SemanticIconName | keyof typeof MaterialIcons.glyphMap | string;
  /** Elemento React personalizado para el icono */
  icon?: React.ReactNode;
  /** Color explícito para el icono */
  iconColor?: string;
  /** Tamaño del chip */
  size?: BadgeSize;
  /** Radio de curvatura (por defecto 'pill' / 9999) */
  radius?: RadiusKey | number;
  /** Estilos personalizados para el contenedor */
  style?: StyleProp<ViewStyle>;
  /** Estilos personalizados para la etiqueta de texto */
  textStyle?: StyleProp<TextStyle>;
  /** Etiqueta de accesibilidad */
  accessibilityLabel?: string;
}

interface BadgeColorTheme {
  bg: string;
  border: string;
  text: string;
}

function getBadgeColors(variant: BadgeVariant, colors: ThemeColors, isDark: boolean): BadgeColorTheme {
  switch (variant) {
    case 'online':
    case 'success':
      return {
        bg: colors.onlineSoft || colors.primarySoft,
        border: colors.primaryBorder,
        text: isDark ? colors.online : colors.primaryDark,
      };
    case 'brand':
      return {
        bg: colors.primarySoft,
        border: colors.primaryBorder,
        text: isDark ? '#BCE8D0' : colors.primaryDark,
      };
    case 'offline':
      return {
        bg: colors.offlineWarningSoft || (isDark ? '#332005' : '#F6EDE3'),
        border: isDark ? '#5C3100' : '#E8D3BB',
        text: colors.offlineWarning,
      };
    case 'warning':
    case 'warn':
      return {
        bg: colors.warningSoft,
        border: isDark ? '#5C3100' : '#E7D3B4',
        text: colors.warning,
      };
    case 'syncing':
      return {
        bg: colors.syncingSoft,
        border: isDark ? '#0F384C' : '#C6DDE8',
        text: colors.syncing,
      };
    case 'altitude':
      return {
        bg: colors.altitudeChipBg,
        border: isDark ? '#2D593E' : colors.primaryDark,
        text: colors.altitudeChipText,
      };
    case 'danger':
      return {
        bg: colors.dangerSoft,
        border: isDark ? '#5C1A1A' : '#F3C5C0',
        text: colors.danger,
      };
    case 'harvest':
      return {
        bg: colors.harvestSoft,
        border: isDark ? '#5C3100' : '#E8D3BB',
        text: colors.harvest,
      };
    case 'pruning':
      return {
        bg: colors.pruningSoft,
        border: isDark ? '#4A1D6D' : '#DBC8EE',
        text: colors.pruning,
      };
    case 'irrigation':
      return {
        bg: colors.irrigationSoft,
        border: isDark ? '#0F384C' : '#C6DDE8',
        text: colors.irrigation,
      };
    case 'plain':
    case 'neutral':
    default:
      return {
        bg: colors.surfaceSubtle,
        border: colors.border,
        text: colors.textSecondary,
      };
  }
}

export function Badge({
  label,
  variant = 'neutral',
  iconName,
  icon,
  iconColor,
  size = 'md',
  radius = 'pill',
  style,
  textStyle,
  accessibilityLabel,
}: BadgeProps) {
  const { colors, isDark } = useTheme();
  const themeColors = getBadgeColors(variant, colors, isDark);

  const rad = typeof radius === 'number' ? radius : Radius[radius] ?? Radius.pill;

  const sizeMetrics = {
    sm: {
      paddingHorizontal: Spacing.sm,
      paddingVertical: 2,
      fontSize: 10,
      lineHeight: 14,
      iconSize: 12,
    },
    md: {
      paddingHorizontal: Spacing.md - 4,
      paddingVertical: 3.5,
      fontSize: 11,
      lineHeight: 15,
      iconSize: 14,
    },
    lg: {
      paddingHorizontal: Spacing.md,
      paddingVertical: 5,
      fontSize: 12,
      lineHeight: 16,
      iconSize: 16,
    },
  }[size];

  const renderIcon = () => {
    const effectiveIconName = typeof icon === 'string' ? icon : iconName;
    if (icon && typeof icon !== 'string') {
      return <View style={styles.iconMargin}>{icon}</View>;
    }
    if (!effectiveIconName) return null;

    const extractedTextColor =
      textStyle && typeof textStyle === 'object' && !Array.isArray(textStyle)
        ? (textStyle as any).color
        : undefined;
    const effectiveColor = iconColor || extractedTextColor || themeColors.text;

    // Si es un icono semántico de Lucide
    if (isSemanticIconName(effectiveIconName)) {
      return (
        <View style={styles.iconMargin}>
          <Icon name={effectiveIconName as SemanticIconName} size={sizeMetrics.iconSize} color={effectiveColor} />
        </View>
      );
    }

    // Fallback defensivo: MaterialIcons para glifos heredados
    return (
      <View style={styles.iconMargin}>
        <MaterialIcons
          name={effectiveIconName as keyof typeof MaterialIcons.glyphMap}
          size={sizeMetrics.iconSize}
          color={effectiveColor}
        />
      </View>
    );
  };

  return (
    <View
      style={[
        styles.base,
        {
          backgroundColor: themeColors.bg,
          borderColor: themeColors.border,
          borderWidth: 1, // 1px hairline border
          borderRadius: rad,
          paddingHorizontal: sizeMetrics.paddingHorizontal,
          paddingVertical: sizeMetrics.paddingVertical,
        },
        style,
      ]}
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel || label}
    >
      {renderIcon()}
      <Text
        style={[
          styles.text,
          {
            color: themeColors.text,
            fontSize: sizeMetrics.fontSize,
            lineHeight: sizeMetrics.lineHeight,
          },
          textStyle,
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    ...(Platform.OS === 'web' ? ({ userSelect: 'none' } as any) : {}),
  },
  iconMargin: {
    marginRight: 4,
  },
  text: {
    fontFamily: Fonts.body,
    fontWeight: '600',
    letterSpacing: 0.15,
    ...(Platform.OS === 'web' ? ({ userSelect: 'none' } as any) : {}),
  },
});

export default Badge;
