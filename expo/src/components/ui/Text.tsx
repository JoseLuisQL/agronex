// expo/src/components/ui/Text.tsx
// Primitiva Tipográfica Accesible - Enterprise Agritech OS (Andean Clarity System)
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
import { Typography, Fonts, NativeFontFamilies } from '../../theme/tokens';
import type { ThemeColors } from '../../theme/colors';
import {
  CalligraphInline,
  extractPlainText,
  inferCalligraphVariant,
  type CalligraphVariant,
  type CalligraphAnimation,
} from './CalligraphText';

export type TextVariant =
  | 'display'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'bodyLg'
  | 'body'
  | 'bodySm'
  | 'label'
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
  /** Variante tipográfica según escala modular oficial (Andean Clarity System) */
  variant?: TextVariant;
  /** Color semántico o string directo de color */
  color?: TextSemanticColor | (string & {});
  /** Sobrescritura de peso tipográfico */
  weight?: TextWeight;
  /** Alineación del texto */
  align?: 'auto' | 'left' | 'right' | 'center' | 'justify';
  /** Activar números tabulares monoespaciados para telemetría y datos */
  tabularNums?: boolean;
  /** Usar fuente monoespaciada */
  mono?: boolean;
  /**
   * Activa transiciones tipográficas y numéricas fluidas con Calligraph (Motion).
   * - `true`: detección automática ('number' para métricas/dígitos, 'text' para etiquetas)
   * - `'text'`: diffing LCS por grafemas
   * - `'number'`: rodillo vertical de dígitos
   * - `'slots'`: columnas estilo odómetro
   * - `false`: desactiva explícitamente Calligraph en este nodo
   */
  calligraph?: boolean | CalligraphVariant;
  /** Preset de física de animación de Calligraph */
  calligraphAnimation?: CalligraphAnimation;
  /** Dirección vertical de transición para texto (1 = abajo, -1 = arriba, 0 = neutro) */
  calligraphTrend?: 1 | -1 | 0;
  /** Animar caracteres también en el primer montaje */
  calligraphInitial?: boolean;
  /** Animar el ancho del contenedor con ResizeObserver */
  calligraphAutoSize?: boolean;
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

function resolveNativeFontFamily(
  family: string | undefined,
  weightValue: TextStyle['fontWeight']
): string | undefined {
  if (Platform.OS === 'web' || !family) return family;

  if (family === Fonts.body) {
    const numericWeight = typeof weightValue === 'string' ? parseInt(weightValue, 10) : weightValue;
    if ((numericWeight || 400) >= 700) return NativeFontFamilies.bodyBold;
    if ((numericWeight || 400) >= 600) return NativeFontFamilies.bodySemiBold;
    return NativeFontFamilies.body;
  }

  if (family === Fonts.mono) {
    const numericWeight = typeof weightValue === 'string' ? parseInt(weightValue, 10) : weightValue;
    return (numericWeight || 500) >= 600
      ? NativeFontFamilies.monoSemiBold
      : NativeFontFamilies.mono;
  }

  return family;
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
    mono = false,
    calligraph,
    calligraphAnimation,
    calligraphTrend = 0,
    calligraphInitial = false,
    calligraphAutoSize = false,
    maxFontSizeMultiplier = DEFAULT_MAX_FONT_SIZE_MULTIPLIER,
    accessibilityRole,
    style,
    children,
    ...restProps
  },
  ref
) {
  const { colors } = useTheme();

  const variantKey = variant === 'label' ? 'bodySm' : variant;
  const variantStyle = Typography[variantKey] || Typography.body;
  const resolvedColor = resolveTextColor(color, colors);
  const resolvedRole = resolveAccessibilityRole(variant, accessibilityRole);

  const fontVariantArray: TextStyle['fontVariant'] = tabularNums
    ? ['tabular-nums']
    : undefined;

  const effectiveWeight = weight ? WEIGHT_MAP[weight] : variantStyle.fontWeight;
  const baseFontFamily = mono ? Fonts.mono : variantStyle.fontFamily;
  const resolvedFontFamily = resolveNativeFontFamily(baseFontFamily, effectiveWeight);

  const textStyles: TextStyle = {
    ...variantStyle,
    color: resolvedColor,
    ...(resolvedFontFamily ? { fontFamily: resolvedFontFamily } : {}),
    ...(weight ? { fontWeight: WEIGHT_MAP[weight] } : {}),
    ...(align ? { textAlign: align } : {}),
    ...(fontVariantArray ? { fontVariant: fontVariantArray } : {}),
  };

  // Determinación inteligente de Calligraph en Web:
  // Se activa cuando `calligraph` es explícito, o automáticamente para números,
  // métricas tabulares, códigos mono, encabezados cortos y etiquetas de 1 línea.
  const plainText = extractPlainText(children);
  const isCompactSingleLine =
    plainText !== null &&
    plainText.length > 0 &&
    plainText.length <= 48 &&
    !plainText.includes('\n');

  const isNumericMetric =
    isCompactSingleLine &&
    (typeof children === 'number' ||
      tabularNums ||
      /^[+-]?[$S/.\s]*\d[\d.,\s%°a-zA-Z/-]{0,20}$/.test(plainText.trim()));

  const isHeadingOrMono =
    isCompactSingleLine &&
    (variant === 'display' ||
      variant === 'h1' ||
      variant === 'h2' ||
      variant === 'h3' ||
      variant === 'mono' ||
      restProps.numberOfLines === 1);

  const shouldUseCalligraph =
    Platform.OS === 'web' &&
    calligraph !== false &&
    plainText !== null &&
    plainText.length > 0 &&
    !plainText.includes('\n') &&
    (Boolean(calligraph) || isNumericMetric || isHeadingOrMono);

  const explicitVariant: CalligraphVariant | undefined =
    typeof calligraph === 'string'
      ? calligraph
      : isNumericMetric
        ? 'number'
        : undefined;

  return (
    <RNText
      ref={ref}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      accessibilityRole={resolvedRole}
      style={[textStyles, style]}
      {...restProps}
    >
      {shouldUseCalligraph ? (
        <CalligraphInline
          variant={inferCalligraphVariant(plainText, explicitVariant)}
          animation={calligraphAnimation}
          trend={calligraphTrend}
          initial={calligraphInitial}
          autoSize={calligraphAutoSize}
        >
          {plainText}
        </CalligraphInline>
      ) : (
        children
      )}
    </RNText>
  );
});

Text.displayName = 'Text';
