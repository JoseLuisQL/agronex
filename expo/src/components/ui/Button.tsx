// expo/src/components/ui/Button.tsx
// Primitiva de Boton Accesible - Enterprise Agritech OS (Andean Botanical Precision)
// Micro-interaccion: Resorte Reanimated escala 0.97 (VAL-DS-003)
// Retroalimentacion: Haptic ligero en nativo, cursor pointer y hover en web
// Ergonomia: Area tactil minima de 44x44px garantizada (WCAG 2.5.5)

import React, { useState, forwardRef, useCallback } from 'react';
import {
  View,
  Pressable,
  Text,
  ActivityIndicator,
  StyleSheet,
  Platform,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Spacing, Fonts } from '../../theme/tokens';
import {
  ScalePresets,
  getSpringConfig,
  useReducedMotion,
} from '../../theme/motion';
import { Icon, type SemanticIconName } from '../../theme/icons';
import type { ThemeColors } from '../../theme/colors';
import { CalligraphInline } from './CalligraphText';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'harvest'
  | 'danger'
  | 'outline'
  | 'ghost'
  | 'quiet';

export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  /** Texto del boton */
  title?: string;
  /** Variante semantica de diseno */
  variant?: ButtonVariant;
  /** Tamano ergonomico (todos cumplen con >= 44x44px tactiles) */
  size?: ButtonSize;
  /** Estado de carga asincrona */
  loading?: boolean;
  /** Deshabilitar interaccion */
  disabled?: boolean;
  /** Ocupar el 100% del ancho del contenedor */
  fullWidth?: boolean;
  /** Icono izquierdo o general */
  leftIcon?: React.ReactNode;
  /** Icono derecho */
  rightIcon?: React.ReactNode;
  /** Alias para icono principal */
  icon?: React.ReactNode;
  /** Nombre semantico de icono vectorial unificado (Lucide) */
  iconName?: SemanticIconName | string;
  /** Activar retroalimentacion haptica en movil nativo (por defecto true) */
  haptic?: boolean;
  /** Estilos personalizados para el contenedor */
  style?: StyleProp<ViewStyle>;
  /** Estilos personalizados para la etiqueta de texto */
  textStyle?: StyleProp<TextStyle>;
  /** Contenido flexible opcional */
  children?: React.ReactNode;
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
  text: string;
  borderWidth: number;
}

function getVariantColors(
  variant: ButtonVariant,
  colors: ThemeColors
): VariantColors {
  switch (variant) {
    case 'primary':
      return {
        bg: colors.primary,
        hoverBg: colors.primaryDark,
        border: colors.primaryDark,
        hoverBorder: colors.primaryDark,
        text: colors.onPrimary,
        borderWidth: 1,
      };
    case 'secondary':
      return {
        bg: colors.surface,
        hoverBg: colors.surfaceSubtle,
        border: colors.border,
        hoverBorder: colors.borderStrong,
        text: colors.text,
        borderWidth: 1,
      };
    case 'harvest':
      return {
        bg: colors.harvest,
        hoverBg: colors.tertiaryDark,
        border: colors.tertiaryDark,
        hoverBorder: colors.tertiaryDark,
        text: colors.onPrimary,
        borderWidth: 1,
      };
    case 'danger':
      return {
        bg: colors.danger,
        hoverBg: colors.dangerHover,
        border: colors.danger,
        hoverBorder: colors.dangerHover,
        text: colors.onPrimary,
        borderWidth: 1,
      };
    case 'outline':
      return {
        bg: 'transparent',
        hoverBg: colors.primarySoft,
        border: colors.primary,
        hoverBorder: colors.primaryDark,
        text: colors.primary,
        borderWidth: 1,
      };
    case 'ghost':
    case 'quiet':
      return {
        bg: 'transparent',
        hoverBg: colors.surfaceSubtle,
        border: 'transparent',
        hoverBorder: 'transparent',
        text: colors.text,
        borderWidth: 0,
      };
    default:
      return {
        bg: colors.primary,
        hoverBg: colors.primaryDark,
        border: colors.primaryDark,
        hoverBorder: colors.primaryDark,
        text: colors.onPrimary,
        borderWidth: 1,
      };
  }
}

export const Button = forwardRef<any, ButtonProps>(function Button(
  {
    title,
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled = false,
    fullWidth = false,
    leftIcon,
    rightIcon,
    icon,
    iconName,
    haptic = true,
    style,
    textStyle,
    children,
    accessibilityLabel,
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
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();

  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  // Reanimated Spring Scale Physics (ScalePresets.pressed = 0.97)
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
  const variantConfig = getVariantColors(variant, colors);

  const handlePressIn = useCallback(
    (e: GestureResponderEvent) => {
      if (!isDisabled) {
        if (reducedMotion) {
          scale.value = ScalePresets.normal;
          opacity.value = withTiming(0.85, { duration: 0 });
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

  // Background and border selection based on hover state
  const activeBg = isHovered && !isDisabled ? variantConfig.hoverBg : variantConfig.bg;
  const activeBorder =
    isHovered && !isDisabled ? variantConfig.hoverBorder : variantConfig.border;

  // Web focus ring without layout shift (using boxShadow on web)
  const webFocusStyle: any =
    Platform.OS === 'web' && isFocused
      ? {
          outline: 'none',
          boxShadow: `0 0 0 2px ${colors.background}, 0 0 0 4px ${colors.primary}`,
        }
      : {};

  // Cursor style on web
  const webCursorStyle: any =
    Platform.OS === 'web'
      ? {
          cursor: isDisabled ? 'not-allowed' : 'pointer',
          userSelect: 'none',
        }
      : {};

  const sizeStyles = styles[size];

  const containerStyle: ViewStyle = {
    ...styles.base,
    ...sizeStyles,
    backgroundColor: activeBg,
    borderColor: activeBorder,
    borderWidth: variantConfig.borderWidth,
    ...(fullWidth ? styles.fullWidth : {}),
    ...(isDisabled ? styles.disabled : {}),
    ...webFocusStyle,
    ...webCursorStyle,
  };

  const labelColor = isDisabled ? colors.textMuted : variantConfig.text;

  const labelStyles: TextStyle = {
    ...styles.textBase,
    ...styles[`text_${size}` as keyof typeof styles],
    color: labelColor,
  };

  const iconDimension = size === 'sm' ? 16 : size === 'lg' ? 20 : 18;
  const resolvedLeftIcon =
    leftIcon ||
    icon ||
    (iconName ? (
      <Icon
        name={iconName as any}
        size={iconDimension}
        color={labelColor}
      />
    ) : null);
  const computedAccessibilityLabel =
    accessibilityLabel ||
    (typeof title === 'string'
      ? title
      : typeof children === 'string'
      ? children
      : undefined);

  return (
    <AnimatedPressable
      ref={ref}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={computedAccessibilityLabel}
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
          color={variantConfig.text}
          accessibilityLabel="Cargando"
        />
      ) : (
        <>
          {resolvedLeftIcon ? (
            <View style={styles.iconContainer}>{resolvedLeftIcon}</View>
          ) : null}

          {title ? (
            <Text style={[labelStyles, textStyle]}>
              <CalligraphInline variant="text" animation="smooth">
                {title}
              </CalligraphInline>
            </Text>
          ) : null}

          {typeof children === 'string' ? (
            <Text style={[labelStyles, textStyle]}>
              <CalligraphInline variant="text" animation="smooth">
                {children}
              </CalligraphInline>
            </Text>
          ) : (
            children
          )}

          {rightIcon ? (
            <View style={styles.iconContainer}>{rightIcon}</View>
          ) : null}
        </>
      )}
    </AnimatedPressable>
  );
});

Button.displayName = 'Button';

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.md,
    // Minimum touch target of 44x44px for field ergonomics & WCAG 2.5.5
    minHeight: 44,
    minWidth: 44,
    gap: Spacing.sm,
  },
  sm: {
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.xs + 2,
  },
  md: {
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
  },
  lg: {
    minHeight: 52,
    minWidth: 52,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md + 2,
    gap: Spacing.md,
  },
  fullWidth: {
    width: '100%',
  },
  disabled: {
    opacity: 0.5,
  },
  iconContainer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBase: {
    fontFamily: Fonts.body,
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: -0.1,
  },
  text_sm: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
  text_md: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
  },
  text_lg: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
});
