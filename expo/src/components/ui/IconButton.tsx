// expo/src/components/ui/IconButton.tsx
// Primitiva de Botón de Icono Accesible - Enterprise Agritech OS (Andean Botanical Precision)
// Micro-interacción: Resorte Reanimated escala 0.97 (VAL-DS-003)
// Retroalimentación: Haptic ligero en nativo, cursor pointer y hover en web
// Ergonomía: Área táctil mínima de 44x44px garantizada (WCAG 2.5.5) y accessibilityLabel obligatorio

import React, { useState, forwardRef, useCallback } from 'react';
import {
  Pressable,
  ActivityIndicator,
  StyleSheet,
  Platform,
  type GestureResponderEvent,
  type PressableProps,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Spacing } from '../../theme/tokens';
import {
  ScalePresets,
  getSpringConfig,
  useReducedMotion,
} from '../../theme/motion';
import { Icon, type SemanticIconName } from '../../theme/icons';
import type { ThemeColors } from '../../theme/colors';

export type IconButtonVariant =
  | 'primary'
  | 'secondary'
  | 'harvest'
  | 'danger'
  | 'outline'
  | 'ghost';

export type IconButtonSize = 'sm' | 'md' | 'lg';
export type IconButtonShape = 'rounded' | 'circle' | 'square';

export interface IconButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  /**
   * Etiqueta de accesibilidad OBLIGATORIA para lectores de pantalla (WCAG 4.1.2)
   */
  accessibilityLabel: string;
  /** Icono personalizado como elemento React; para texto semántico usar `name` */
  icon?: React.ReactElement | null;
  /** Nombre semántico unificado de icono (Lucide) */
  name?: SemanticIconName;
  /** Variante semántica visual */
  variant?: IconButtonVariant;
  /** Tamaño del botón táctil (siempre >= 44x44px) */
  size?: IconButtonSize;
  /** Geometría del contenedor */
  shape?: IconButtonShape;
  /** Estado de carga asíncrona */
  loading?: boolean;
  /** Deshabilitar interacción */
  disabled?: boolean;
  /** Activar retroalimentación háptica en móvil nativo */
  haptic?: boolean;
  /** Estilos personalizados para el contenedor */
  style?: ViewStyle | ViewStyle[];
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function triggerLightHaptic() {
  if (Platform.OS === 'web') return;
  try {
    const Haptics = require('expo-haptics');
    if (Haptics && Haptics.impactAsync && Haptics.ImpactFeedbackStyle) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  } catch {
    // Fallback defensivo en entornos sin soporte de haptics
  }
}

interface VariantColors {
  bg: string;
  hoverBg: string;
  border: string;
  hoverBorder: string;
  iconColor: string;
  borderWidth: number;
}

function getVariantColors(
  variant: IconButtonVariant,
  colors: ThemeColors,
  isDark: boolean
): VariantColors {
  switch (variant) {
    case 'primary':
      return {
        bg: colors.primary,
        hoverBg: colors.primaryDark,
        border: colors.primaryDark,
        hoverBorder: colors.primaryDark,
        iconColor: colors.onPrimary,
        borderWidth: 1,
      };
    case 'secondary':
      return {
        bg: colors.surface,
        hoverBg: colors.surfaceSubtle,
        border: colors.border,
        hoverBorder: colors.borderStrong,
        iconColor: colors.text,
        borderWidth: 1,
      };
    case 'harvest':
      return {
        bg: colors.harvest,
        hoverBg: colors.tertiaryDark,
        border: colors.tertiaryDark,
        hoverBorder: colors.tertiaryDark,
        iconColor: colors.onPrimary,
        borderWidth: 1,
      };
    case 'danger':
      return {
        bg: colors.danger,
        hoverBg: isDark ? '#DC2626' : '#991B1B',
        border: isDark ? '#DC2626' : '#991B1B',
        hoverBorder: isDark ? '#DC2626' : '#991B1B',
        iconColor: colors.onPrimary,
        borderWidth: 1,
      };
    case 'outline':
      return {
        bg: 'transparent',
        hoverBg: colors.primarySoft,
        border: colors.primary,
        hoverBorder: colors.primaryDark,
        iconColor: colors.primary,
        borderWidth: 1.5,
      };
    case 'ghost':
    default:
      return {
        bg: 'transparent',
        hoverBg: colors.surfaceSubtle,
        border: 'transparent',
        hoverBorder: 'transparent',
        iconColor: colors.text,
        borderWidth: 0,
      };
  }
}

const SIZE_CONFIG: Record<
  IconButtonSize,
  { dimension: number; iconSize: number; defaultRadius: number }
> = {
  sm: { dimension: 44, iconSize: 18, defaultRadius: Radius.md },
  md: { dimension: 48, iconSize: 20, defaultRadius: Radius.md },
  lg: { dimension: 52, iconSize: 24, defaultRadius: Radius.lg },
};

export const IconButton = forwardRef<any, IconButtonProps>(function IconButton(
  {
    accessibilityLabel,
    icon,
    name,
    variant = 'ghost',
    size = 'md',
    shape = 'rounded',
    loading = false,
    disabled = false,
    haptic = true,
    style,
    onPressIn,
    onPressOut,
    onHoverIn,
    onHoverOut,
    onFocus,
    onBlur,
    ...restProps
  },
  ref
) {
  const { colors, isDark } = useTheme();
  const reducedMotion = useReducedMotion();

  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  // Reanimated Spring Scale Physics (0.97)
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => {
    'worklet';
    return {
      transform: [{ scale: scale.value }],
      opacity: opacity.value,
    };
  });

  const isDisabled = disabled || loading;
  const variantConfig = getVariantColors(variant, colors, isDark);
  const sizeConfig = SIZE_CONFIG[size];

  const handlePressIn = useCallback(
    (e: GestureResponderEvent) => {
      if (!isDisabled) {
        if (reducedMotion) {
          scale.value = ScalePresets.normal;
          opacity.value = withTiming(0.82, { duration: 0 });
        } else {
          scale.value = withSpring(
            ScalePresets.pressed,
            getSpringConfig('press', false)
          );
          opacity.value = 1;
        }
        if (haptic) {
          triggerLightHaptic();
        }
      }
      onPressIn?.(e);
    },
    [isDisabled, reducedMotion, haptic, scale, opacity, onPressIn]
  );

  const handlePressOut = useCallback(
    (e: GestureResponderEvent) => {
      if (reducedMotion) {
        scale.value = ScalePresets.normal;
        opacity.value = withTiming(1, { duration: 0 });
      } else {
        scale.value = withSpring(
          ScalePresets.normal,
          getSpringConfig('press', false)
        );
        opacity.value = 1;
      }
      onPressOut?.(e);
    },
    [reducedMotion, scale, opacity, onPressOut]
  );

  const handleHoverIn = useCallback(
    (e: any) => {
      if (!isDisabled) {
        setIsHovered(true);
      }
      onHoverIn?.(e);
    },
    [isDisabled, onHoverIn]
  );

  const handleHoverOut = useCallback(
    (e: any) => {
      setIsHovered(false);
      onHoverOut?.(e);
    },
    [onHoverOut]
  );

  const handleFocus = useCallback(
    (e: any) => {
      if (!isDisabled) {
        setIsFocused(true);
      }
      onFocus?.(e);
    },
    [isDisabled, onFocus]
  );

  const handleBlur = useCallback(
    (e: any) => {
      setIsFocused(false);
      onBlur?.(e);
    },
    [onBlur]
  );

  const activeBg = isHovered && !isDisabled ? variantConfig.hoverBg : variantConfig.bg;
  const activeBorder =
    isHovered && !isDisabled ? variantConfig.hoverBorder : variantConfig.border;

  // Web focus ring without layout shift
  const webFocusStyle: any =
    Platform.OS === 'web' && isFocused
      ? {
          outline: 'none',
          boxShadow: isDark
            ? '0 0 0 2px #0C100D, 0 0 0 4px #1F6B43'
            : '0 0 0 2px #FFFFFF, 0 0 0 4px #1F6B43',
        }
      : {};

  const webCursorStyle: any =
    Platform.OS === 'web'
      ? {
          cursor: isDisabled ? 'not-allowed' : 'pointer',
          userSelect: 'none',
        }
      : {};

  const borderRadius =
    shape === 'circle'
      ? Radius.full
      : shape === 'square'
      ? Radius.sm
      : sizeConfig.defaultRadius;

  const containerStyle: ViewStyle = {
    width: sizeConfig.dimension,
    height: sizeConfig.dimension,
    minWidth: 44,
    minHeight: 44,
    borderRadius,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: activeBg,
    borderColor: activeBorder,
    borderWidth: variantConfig.borderWidth,
    ...(isDisabled ? styles.disabled : {}),
    ...webFocusStyle,
    ...webCursorStyle,
  };

  const resolvedIcon = icon
    ? icon
    : name
    ? (
        <Icon
          name={name}
          size={sizeConfig.iconSize}
          color={isDisabled ? colors.textMuted : variantConfig.iconColor}
        />
      )
    : null;

  return (
    <AnimatedPressable
      ref={ref}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{
        disabled: isDisabled,
        busy: !!loading,
      }}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onHoverIn={handleHoverIn}
      onHoverOut={handleHoverOut}
      onFocus={handleFocus}
      onBlur={handleBlur}
      style={[containerStyle, animatedStyle, style]}
      {...restProps}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variantConfig.iconColor}
          accessibilityLabel="Cargando"
        />
      ) : (
        resolvedIcon
      )}
    </AnimatedPressable>
  );
});

IconButton.displayName = 'IconButton';

const styles = StyleSheet.create({
  disabled: {
    opacity: 0.5,
  },
});
