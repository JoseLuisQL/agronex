// expo/src/components/ui/Text.tsx
// Primitiva Tipográfica Accesible - Enterprise Agritech OS (Andean Botanical Precision)
// Enforces modular scale (tokens.ts) and maxFontSizeMultiplier constraint (1.3)
// Automatic accessibility role assignment and dynamic theme colors

import React, { forwardRef } from 'react';
import {
  Text as RNText,
  type TextProps as RNTextProps,
  type TextStyle,
  type AccessibilityRole,
  StyleSheet,
  Platform,
} from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Typography, Fonts } from '../../theme/tokens';
import type { ThemeColors } from '../../theme/colors';

export type TextVariant =
  | 'display'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'bodyLg'
  | 'body'
  | 'bodySm'
  | 'caption'
  | 'mono';

export type TextWeight = 'regular' | 'medium' | 'semibold' | 'bold';

export type TextSemanticColor =
  | 'text'
  | 'secondary'
  | 'muted'
  | 'inverse'
  | 'primary'
  | 'harvest'
  | 'danger'
  | 'success'
  | 'warning'
  | 'info';

export interface TextProps extends RNTextProps {
  /** Variante tipográfica según escala modular oficial (Andean Botanical Precision) */
  variant?: TextVariant;
  /** Color semántico o string directo de color */
  color?: TextSemanticColor | (string & {});
  /** Sobrescritura de peso tipográfico */
  weight?: TextWeight;
  /** Alineación del texto */
  align?: 'auto' | 'left' | 'right' | 'center' | 'justify';
  /** Activar números tabulares monoespaciados para telemetría y datos */
  tabularNums?: boolean;
  /**
   * Límite superior de escalado de Dynamic Type para preservar la integridad visual en campo.
   * Por defecto 1.3 (30% máximo sobre el tamaño base).
   */
  maxFontSizeMultiplier?: number;
}

export const DEFAULT_MAX_FONT_SIZE_MULTIPLIER = 1.3;

const WEIGHT_MAP: Record<TextWeight, TextStyle['fontWeight']> = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
};

function resolveTextColor(
  colorProp: TextProps['color'],
  themeColors: ThemeColors
): string {
  if (!colorProp) return themeColors.text;

  switch (colorProp) {
    case 'text':
      return themeColors.text;
    case 'secondary':
      return themeColors.textSecondary;
    case 'muted':
      return themeColors.textMuted;
    case 'inverse':
      return themeColors.textInverse;
    case 'primary':
      return themeColors.primary;
    case 'harvest':
      return themeColors.harvest;
    case 'danger':
      return themeColors.danger;
    case 'success':
      return themeColors.success;
    case 'warning':
      return themeColors.warning;
    case 'info':
      return themeColors.info;
    default:
      if (colorProp in themeColors) {
        return themeColors[colorProp as keyof ThemeColors] as string;
      }
      return colorProp;
  }
}

function resolveAccessibilityRole(
  variant: TextVariant,
  explicitRole?: AccessibilityRole
): AccessibilityRole | undefined {
  if (explicitRole) return explicitRole;
  if (variant === 'display' || variant === 'h1' || variant === 'h2' || variant === 'h3') {
    return 'header';
  }
  return undefined;
}

export const Text = forwardRef<RNText, TextProps>(function Text(
  {
    variant = 'body',
    color,
    weight,
    align,
    tabularNums = false,
    maxFontSizeMultiplier = DEFAULT_MAX_FONT_SIZE_MULTIPLIER,
    accessibilityRole,
    style,
    children,
    ...restProps
  },
  ref
) {
  const { colors } = useTheme();

  const variantStyle = Typography[variant] || Typography.body;
  const resolvedColor = resolveTextColor(color, colors);
  const resolvedRole = resolveAccessibilityRole(variant, accessibilityRole);

  const fontVariantArray: TextStyle['fontVariant'] = tabularNums
    ? ['tabular-nums']
    : undefined;

  const textStyles: TextStyle = {
    ...variantStyle,
    color: resolvedColor,
    ...(weight ? { fontWeight: WEIGHT_MAP[weight] } : {}),
    ...(align ? { textAlign: align } : {}),
    ...(fontVariantArray ? { fontVariant: fontVariantArray } : {}),
  };

  return (
    <RNText
      ref={ref}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      accessibilityRole={resolvedRole}
      style={[textStyles, style]}
      {...restProps}
    >
      {children}
    </RNText>
  );
});

Text.displayName = 'Text';
