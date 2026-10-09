// expo/src/components/ui/Box.tsx
// Primitiva de Contenedor y Espaciado Estructural - Enterprise Agritech OS
// Soporta tokens de espaciado (Spacing), radios (Radius) y colores semánticos activos

import React, { forwardRef } from 'react';
import {
  View,
  type ViewProps,
  type ViewStyle,
  type DimensionValue,
} from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Spacing, Radius, type SpacingKey, type RadiusKey } from '../../theme/tokens';
import type { ThemeColors } from '../../theme/colors';

export type SpacingProp = SpacingKey | number;
export type RadiusProp = RadiusKey | number;

export interface BoxProps extends ViewProps {
  // Espaciado interno (Padding)
  p?: SpacingProp;
  px?: SpacingProp;
  py?: SpacingProp;
  pt?: SpacingProp;
  pr?: SpacingProp;
  pb?: SpacingProp;
  pl?: SpacingProp;

  // Espaciado externo (Margen)
  m?: SpacingProp;
  mx?: SpacingProp;
  my?: SpacingProp;
  mt?: SpacingProp;
  mr?: SpacingProp;
  mb?: SpacingProp;
  ml?: SpacingProp;

  // Espaciado entre hijos (Gap)
  gap?: SpacingProp;

  // Layout y Flexbox
  flex?: number | boolean;
  direction?: ViewStyle['flexDirection'];
  align?: ViewStyle['alignItems'];
  justify?: ViewStyle['justifyContent'];
  wrap?: ViewStyle['flexWrap'];

  // Dimensiones
  width?: DimensionValue;
  height?: DimensionValue;
  minWidth?: DimensionValue;
  minHeight?: DimensionValue;
  maxWidth?: DimensionValue;
  maxHeight?: DimensionValue;

  // Superficie y bordes
  bg?: keyof ThemeColors | (string & {});
  borderColor?: keyof ThemeColors | (string & {});
  borderWidth?: number;
  border?: boolean | keyof ThemeColors | (string & {});
  radius?: RadiusProp;
  overflow?: ViewStyle['overflow'];
  position?: ViewStyle['position'];

  children?: React.ReactNode;
}

function resolveSpacing(value: SpacingProp | undefined): number | undefined {
  if (value === undefined) return undefined;
  if (typeof value === 'number') return value;
  return Spacing[value];
}

function resolveRadius(value: RadiusProp | undefined): number | undefined {
  if (value === undefined) return undefined;
  if (typeof value === 'number') return value;
  return Radius[value];
}

function resolveColor(
  color: keyof ThemeColors | string | undefined,
  colors: ThemeColors
): string | undefined {
  if (!color) return undefined;
  if (color in colors) {
    return colors[color as keyof ThemeColors] as string;
  }
  return color;
}

export const Box = forwardRef<View, BoxProps>(function Box(
  {
    p,
    px,
    py,
    pt,
    pr,
    pb,
    pl,
    m,
    mx,
    my,
    mt,
    mr,
    mb,
    ml,
    gap,
    flex,
    direction,
    align,
    justify,
    wrap,
    width,
    height,
    minWidth,
    minHeight,
    maxWidth,
    maxHeight,
    bg,
    borderColor,
    borderWidth,
    border,
    radius,
    overflow,
    position,
    style,
    children,
    ...restProps
  },
  ref
) {
  const { colors } = useTheme();

  const resolvedBg = resolveColor(bg, colors);
  let resolvedBorderColor = resolveColor(borderColor, colors);
  let resolvedBorderWidth = borderWidth;

  if (border !== undefined) {
    if (typeof border === 'boolean') {
      if (border) {
        resolvedBorderWidth = borderWidth ?? 1;
        resolvedBorderColor = resolvedBorderColor ?? colors.border;
      }
    } else {
      resolvedBorderWidth = borderWidth ?? 1;
      resolvedBorderColor = resolveColor(border, colors);
    }
  }

  const computedStyle: ViewStyle = {
    padding: resolveSpacing(p),
    paddingHorizontal: resolveSpacing(px),
    paddingVertical: resolveSpacing(py),
    paddingTop: resolveSpacing(pt),
    paddingRight: resolveSpacing(pr),
    paddingBottom: resolveSpacing(pb),
    paddingLeft: resolveSpacing(pl),

    margin: resolveSpacing(m),
    marginHorizontal: resolveSpacing(mx),
    marginVertical: resolveSpacing(my),
    marginTop: resolveSpacing(mt),
    marginRight: resolveSpacing(mr),
    marginBottom: resolveSpacing(mb),
    marginLeft: resolveSpacing(ml),

    gap: resolveSpacing(gap),

    flex: typeof flex === 'boolean' ? (flex ? 1 : undefined) : flex,
    flexDirection: direction,
    alignItems: align,
    justifyContent: justify,
    flexWrap: wrap,

    width,
    height,
    minWidth,
    minHeight,
    maxWidth,
    maxHeight,

    backgroundColor: resolvedBg,
    borderColor: resolvedBorderColor,
    borderWidth: resolvedBorderWidth,
    borderRadius: resolveRadius(radius),
    overflow,
    position,
  };

  return (
    <View ref={ref} style={[computedStyle, style]} {...restProps}>
      {children}
    </View>
  );
});

Box.displayName = 'Box';
