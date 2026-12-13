// expo/src/components/ui/Badge.tsx
// Insignias y Chips Tecnicos de Alto Contraste - Enterprise Agritech OS (Andean Clarity System)
// Cero emojis - Iconografia vectorial unificada con Lucide - Borde hairline 1px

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
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Spacing, Fonts, type RadiusKey } from '../../theme/tokens';
import { Icon, type SemanticIconName } from '../../theme/icons';
import type { ThemeColors } from '../../theme/colors';
import { CalligraphInline } from './CalligraphText';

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
  | 'irrigation'
  | 'info';

export type BadgeSize = 'sm' | 'md' | 'lg';

export interface BadgeProps {
  /** Texto legible de la insignia */
  label?: string;
  /** Contenido alternativo si no se pasa label */
  children?: React.ReactNode;
  /** Variante semantica de diseno */
  variant?: BadgeVariant;
  /** Nombre del icono semantico vectorial (Lucide) */
  iconName?: SemanticIconName | string;
  /** Elemento React personalizado o nombre de icono */
  icon?: React.ReactNode;
  /** Color explicito para el icono */
  iconColor?: string;
  /** Mostrar punto indicador de estado (6x6px) */
  dot?: boolean;
  /** Activar forma de píldora cuando un contexto operativo lo requiera */
  pill?: boolean;
  /** Tamano del chip */
  size?: BadgeSize;
  /** Radio de curvatura (por defecto 'xs' / 6 px; 'pill' solo bajo demanda) */
  radius?: RadiusKey | number;
  /** Estilos personalizados para el contenedor */
  style?: StyleProp<ViewStyle>;
  /** Estilos personalizados para la etiqueta de texto */
  textStyle?: StyleProp<TextStyle>;
  /** Etiqueta de accesibilidad */
  accessibilityLabel?: string;
  /** Identificador de prueba */
  testID?: string;
}

interface BadgeColorTheme {
  bg: string;
  border: string;
  text: string;
}

const DEFAULT_VARIANT_ICONS: Partial<Record<BadgeVariant, SemanticIconName>> = {
  online: 'check_circle',
  success: 'check_circle',
  offline: 'wifi_off',
  syncing: 'sync',
  altitude: 'mountain',
  warning: 'alert_triangle',
  warn: 'alert_triangle',
  danger: 'alert_triangle',
  harvest: 'harvest',
  pruning: 'pruning',
  irrigation: 'irrigation',
  info: 'info',
};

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
        text: isDark ? colors.primary : colors.primaryDark,
      };
    case 'offline':
      return {
        bg: colors.offlineWarningSoft,
        border: colors.borderStrong,
        text: colors.offlineWarning,
      };
    case 'warning':
    case 'warn':
      return {
        bg: colors.warningSoft,
        border: colors.borderStrong,
        text: colors.warning,
      };
    case 'syncing':
      return {
        bg: colors.syncingSoft,
        border: colors.borderStrong,
        text: colors.syncing,
      };
    case 'altitude':
      return {
        bg: colors.altitudeChipBg,
        border: colors.primaryBorder,
        text: colors.altitudeChipText,
      };
    case 'danger':
      return {
        bg: colors.dangerSoft,
        border: colors.borderStrong,
        text: colors.danger,
      };
    case 'harvest':
      return {
        bg: colors.harvestSoft,
        border: colors.borderStrong,
        text: colors.harvest,
      };
    case 'pruning':
      return {
        bg: colors.pruningSoft,
        border: colors.borderStrong,
        text: colors.pruning,
      };
    case 'info':
      return {
        bg: colors.syncingSoft || colors.primarySoft,
        border: colors.borderStrong,
        text: colors.syncing || colors.primary,
      };
    case 'irrigation':
      return {
        bg: colors.irrigationSoft,
        border: colors.borderStrong,
        text: colors.irrigation,
      };
    case 'plain':
      return {
        bg: 'transparent',
        border: colors.border,
        text: colors.textSecondary,
      };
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
  children,
  variant = 'neutral',
  iconName,
  icon,
  iconColor,
  dot = false,
  pill = false,
  size = 'md',
  radius,
  style,
  textStyle,
  accessibilityLabel,
  testID,
}: BadgeProps) {
  const { colors, isDark } = useTheme();
  const themeColors = getBadgeColors(variant, colors, isDark);

  const resolvedRadiusKey = radius !== undefined ? radius : pill ? 'pill' : 'xs';
  const rad =
    typeof resolvedRadiusKey === 'number'
      ? resolvedRadiusKey
      : Radius[resolvedRadiusKey] ?? Radius.pill;

  const sizeMetrics = {
    sm: {
      paddingHorizontal: Spacing.sm,
      paddingVertical: 2,
      fontSize: 11,
      lineHeight: 14,
      iconSize: 12,
    },
    md: {
      paddingHorizontal: Spacing.sm + 2,
      paddingVertical: 3.5,
      fontSize: 12,
      lineHeight: 16,
      iconSize: 13,
    },
    lg: {
      paddingHorizontal: Spacing.md,
      paddingVertical: 5,
      fontSize: 13,
      lineHeight: 18,
      iconSize: 15,
    },
  }[size];

  const renderIcon = () => {
    const effectiveIconName = typeof icon === 'string' ? icon : iconName || DEFAULT_VARIANT_ICONS[variant];
    if (icon && typeof icon !== 'string') {
      return <View style={styles.iconMargin}>{icon}</View>;
    }
    if (!effectiveIconName) return null;

    const extractedTextColor =
      textStyle && typeof textStyle === 'object' && !Array.isArray(textStyle)
        ? (textStyle as TextStyle).color
        : undefined;
    const effectiveColor =
      iconColor ||
      (typeof extractedTextColor === 'string' ? extractedTextColor : undefined) ||
      themeColors.text;

    return (
      <View style={styles.iconMargin}>
        <Icon
          name={effectiveIconName}
          size={sizeMetrics.iconSize}
          color={effectiveColor}
        />
      </View>
    );
  };

  const resolvedTextContent = label !== undefined ? label : children;
  const defaultA11yLabel =
    accessibilityLabel ||
    label ||
    (typeof children === 'string' ? children : 'Insignia de estado');

  return (
    <View
      testID={testID}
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
      accessibilityLabel={defaultA11yLabel}
    >
      {dot ? (
        <View
          style={[
            styles.dotIndicator,
            { backgroundColor: iconColor || themeColors.text },
          ]}
        />
      ) : null}
      {renderIcon()}
      {typeof resolvedTextContent === 'string' || typeof resolvedTextContent === 'number' ? (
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
          <CalligraphInline>{resolvedTextContent}</CalligraphInline>
        </Text>
      ) : (
        resolvedTextContent
      )}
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
  dotIndicator: {
    width: 6,
    height: 6,
    borderRadius: Radius.pill,
    marginRight: 5,
  },
  iconMargin: {
    marginRight: 4,
  },
  text: {
    fontFamily: Fonts.body,
    fontWeight: '600',
    letterSpacing: 0.1,
    ...(Platform.OS === 'web' ? ({ userSelect: 'none' } as any) : {}),
  },
});

export default Badge;
