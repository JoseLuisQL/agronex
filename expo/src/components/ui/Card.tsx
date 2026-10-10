// expo/src/components/ui/Card.tsx
// Primitiva de Tarjeta Agronómica - Andean Botanical Precision (Enterprise Agritech OS)
// Borde hairline de 1px constante y elevación táctil sobria sin sombras pesadas o desenfocadas
// Soporte de estados interactivos (hover en web, pulsación de resorte Reanimated, accesibilidad)

import React, { useState, forwardRef, useCallback } from 'react';
import {
  View,
  Pressable,
  StyleSheet,
  Platform,
  type ViewProps,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
  type GestureResponderEvent,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Spacing, Shadows, type RadiusKey, type SpacingKey } from '../../theme/tokens';
import { ScalePresets, getSpringConfig, useReducedMotion } from '../../theme/motion';
import type { ThemeColors } from '../../theme/colors';

export type CardVariant =
  | 'default'
  | 'highlight'
  | 'warning'
  | 'flat'
  | 'sensor'
  | 'interactive'
  | 'elevated'
  | 'outlined';

export interface CardProps extends Omit<ViewProps, 'style'> {
  /** Variante semántica de diseño */
  variant?: CardVariant;
  /** Espaciado interno (token Spacing o número) */
  padding?: SpacingKey | number;
  /** Radio de curvatura (token Radius o número) */
  radius?: RadiusKey | number;
  /** Activar comportamiento interactivo explícito */
  interactive?: boolean;
  /** Callback al presionar (convierte automáticamente la tarjeta en interactiva) */
  onPress?: (event: GestureResponderEvent) => void;
  /** Callback secundario al mantener presionado */
  onLongPress?: (event: GestureResponderEvent) => void;
  /** Estilos personalizados para el contenedor */
  style?: StyleProp<ViewStyle>;
  /** Contenido flexible de la tarjeta */
  children?: React.ReactNode;
  /** Rol de accesibilidad (por defecto 'button' si tiene onPress) */
  accessibilityRole?: PressableProps['accessibilityRole'];
  /** Etiqueta de accesibilidad */
  accessibilityLabel?: string;
  /** Indicación de ayuda de accesibilidad */
  accessibilityHint?: string;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function resolvePadding(p?: SpacingKey | number): number {
  if (p === undefined) return Spacing.md;
  if (typeof p === 'number') return p;
  return Spacing[p] ?? Spacing.md;
}

function resolveRadius(r?: RadiusKey | number): number {
  if (r === undefined) return Radius.md;
  if (typeof r === 'number') return r;
  return Radius[r] ?? Radius.md;
}

interface CardVariantStyles {
  backgroundColor: string;
  borderColor: string;
  borderWidth: number;
  shadow: any;
}

function getVariantStyles(variant: CardVariant, colors: ThemeColors): CardVariantStyles {
  switch (variant) {
    case 'highlight':
      return {
        backgroundColor: colors.surface,
        borderColor: colors.primary,
        borderWidth: 1,
        shadow: Shadows.activeCard,
      };
    case 'warning':
      return {
        backgroundColor: colors.surface,
        borderColor: colors.harvestSoft || '#E7D3B4',
        borderWidth: 1,
        shadow: Shadows.card,
      };
    case 'flat':
      return {
        backgroundColor: colors.surfaceSubtle,
        borderColor: colors.border,
        borderWidth: 1,
        shadow: null,
      };
    case 'sensor':
      return {
        backgroundColor: colors.surface,
        borderColor: colors.primaryBorder,
        borderWidth: 1,
        shadow: Shadows.card,
      };
    case 'elevated':
      return {
        backgroundColor: colors.surface,
        borderColor: colors.border,
        borderWidth: 1,
        shadow: Shadows.tactile2,
      };
    case 'outlined':
      return {
        backgroundColor: colors.surface,
        borderColor: colors.borderStrong,
        borderWidth: 1,
        shadow: null,
      };
    case 'interactive':
      return {
        backgroundColor: colors.surface,
        borderColor: colors.border,
        borderWidth: 1,
        shadow: Shadows.tactile1,
      };
    case 'default':
    default:
      return {
        backgroundColor: colors.surface,
        borderColor: colors.border,
        borderWidth: 1,
        shadow: Shadows.card,
      };
  }
}

export const Card = forwardRef<View, CardProps>(function Card(
  {
    variant = 'default',
    padding,
    radius,
    interactive = false,
    onPress,
    onLongPress,
    style,
    children,
    accessibilityRole,
    accessibilityLabel,
    accessibilityHint,
    ...restProps
  },
  ref
) {
  const { colors, isDark } = useTheme();
  const reducedMotion = useReducedMotion();
  const [isHovered, setIsHovered] = useState(false);

  const isClickable = Boolean(onPress || onLongPress || interactive);
  const pad = resolvePadding(padding);
  const rad = resolveRadius(radius);
  const variantStyle = getVariantStyles(variant, colors);

  // Micro-interacción de pulsación Reanimated
  const scale = useSharedValue<number>(ScalePresets.normal);
  const opacity = useSharedValue<number>(1);

  const animatedStyle = useAnimatedStyle(() => {
    'worklet';
    return {
      transform: [{ scale: scale.value }],
      opacity: opacity.value,
    };
  });

  const handlePressIn = useCallback(() => {
    if (!isClickable) return;
    if (reducedMotion) {
      scale.value = ScalePresets.normal;
      opacity.value = withTiming(0.92, { duration: 0 });
    } else {
      opacity.value = 1;
      scale.value = withSpring(ScalePresets.cardPressed, getSpringConfig('press', false));
    }
  }, [isClickable, reducedMotion, scale, opacity]);

  const handlePressOut = useCallback(() => {
    if (!isClickable) return;
    if (reducedMotion) {
      scale.value = ScalePresets.normal;
      opacity.value = withTiming(1, { duration: 0 });
    } else {
      opacity.value = 1;
      scale.value = withSpring(ScalePresets.normal, getSpringConfig('press', false));
    }
  }, [isClickable, reducedMotion, scale, opacity]);

  const containerBaseStyle: ViewStyle = {
    backgroundColor: variantStyle.backgroundColor,
    borderColor: isHovered && isClickable ? colors.borderStrong : variantStyle.borderColor,
    borderWidth: 1, // 1px hairline border garantizado
    borderRadius: rad,
    padding: pad,
    ...(variantStyle.shadow || {}),
    ...(Platform.OS === 'web' && isClickable
      ? ({
          cursor: 'pointer',
          transition: 'border-color 150ms ease, background-color 150ms ease, box-shadow 150ms ease',
        } as any)
      : {}),
  };

  if (isClickable) {
    return (
      <AnimatedPressable
        ref={ref as any}
        onPress={onPress}
        onLongPress={onLongPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onHoverIn={() => setIsHovered(true)}
        onHoverOut={() => setIsHovered(false)}
        accessibilityRole={accessibilityRole || 'button'}
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        style={[containerBaseStyle, animatedStyle, style]}
        {...restProps}
      >
        {children}
      </AnimatedPressable>
    );
  }

  return (
    <View ref={ref} style={[containerBaseStyle, style]} {...restProps}>
      {children}
    </View>
  );
});

export default Card;
