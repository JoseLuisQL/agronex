// expo/src/components/ui/Switch.tsx
// Primitiva de Interruptor Accesible (Switch) - Andean Clarity System (Enterprise Agritech OS)
// Borde hairline de 1px, transiciones de resorte en el hilo de UI con Reanimated (VAL-DS-003)
// Retroalimentación táctil de campo (haptic en móvil, cursor pointer en web)
// Área táctil mínima de 48x48px garantizada (WCAG 2.5.5) y respeto a useReducedMotion()

import React, { useEffect, useCallback, useState } from 'react';
import {
  View,
  Pressable,
  StyleSheet,
  Platform,
  type StyleProp,
  type ViewStyle,
  type GestureResponderEvent,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  interpolateColor,
} from 'react-native-reanimated';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Spacing, Typography, Fonts } from '../../theme/tokens';
import { getSpringConfig, useReducedMotion } from '../../theme/motion';
import { Text } from './Text';

export interface SwitchProps {
  /** Valor booleano del interruptor */
  value: boolean;
  /** Callback al cambiar el estado */
  onValueChange?: (value: boolean) => void;
  /** Deshabilitar la interacción */
  disabled?: boolean;
  /** Etiqueta descriptiva superior o lateral */
  label?: string;
  /** Subtítulo o descripción explicativa inferior */
  description?: string;
  /** Tamaño del interruptor ('sm' o 'md') */
  size?: 'sm' | 'md';
  /** Color personalizado del riel activo / inactivo */
  trackColor?: {
    false?: string;
    true?: string;
  };
  /** Color del botón deslizante (thumb) */
  thumbColor?: string;
  /** Etiqueta de accesibilidad */
  accessibilityLabel?: string;
  /** Indicación de accesibilidad */
  accessibilityHint?: string;
  /** Identificador de prueba */
  testID?: string;
  /** Estilos personalizados para el contenedor */
  style?: StyleProp<ViewStyle>;
}

function triggerLightHaptic() {
  if (Platform.OS === 'web') return;
  try {
    const Haptics = require('expo-haptics');
    if (Haptics && Haptics.impactAsync && Haptics.ImpactFeedbackStyle) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  } catch {
    // Fallback defensivo
  }
}

export function Switch({
  value,
  onValueChange,
  disabled = false,
  label,
  description,
  size = 'md',
  trackColor,
  thumbColor,
  accessibilityLabel,
  accessibilityHint,
  testID,
  style,
}: SwitchProps) {
  const { colors, isDark } = useTheme();
  const reducedMotion = useReducedMotion();

  // Dimensiones según tamaño
  const isSm = size === 'sm';
  const trackWidth = isSm ? 44 : 52;
  const trackHeight = isSm ? 26 : 32;
  const thumbSize = isSm ? 18 : 24;
  const padding = 4;
  const travelDistance = trackWidth - thumbSize - padding * 2;

  // Valor animado: 0 = inactivo, 1 = activo
  const progress = useSharedValue(value ? 1 : 0);

  useEffect(() => {
    if (reducedMotion) {
      progress.value = withTiming(value ? 1 : 0, { duration: 0 });
    } else {
      progress.value = withSpring(value ? 1 : 0, getSpringConfig('gentle', false));
    }
  }, [value, reducedMotion, progress]);

  const handlePress = useCallback(
    (e: GestureResponderEvent) => {
      if (disabled || !onValueChange) return;
      triggerLightHaptic();
      onValueChange(!value);
    },
    [disabled, onValueChange, value]
  );

  // Colores del riel (100% tokens de tema, cero hex mágicos)
  const activeTrackColor = trackColor?.true || colors.primary;
  const inactiveTrackColor =
    trackColor?.false || (isDark ? colors.surfaceSubtle : colors.borderStrong);
  const activeBorderColor = isDark ? colors.primaryBorder : colors.primaryDark;
  const inactiveBorderColor = colors.border;
  const inactiveThumbColor = thumbColor || (isDark ? colors.textSecondary : colors.surface);
  const activeThumbColor = thumbColor || colors.onPrimary;

  // Animación del thumb (desplazamiento horizontal)
  const thumbAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateX: progress.value * travelDistance }],
      backgroundColor: interpolateColor(
        progress.value,
        [0, 1],
        [inactiveThumbColor, activeThumbColor]
      ),
    };
  });

  // Animación del riel (color de fondo)
  const trackAnimatedStyle = useAnimatedStyle(() => {
    const bg = interpolateColor(
      progress.value,
      [0, 1],
      [inactiveTrackColor, activeTrackColor]
    );
    const bc = interpolateColor(
      progress.value,
      [0, 1],
      [inactiveBorderColor, activeBorderColor]
    );
    return {
      backgroundColor: bg,
      borderColor: bc,
    };
  });

  const [isFocused, setIsFocused] = useState(false);

  const switchControl = (
    <Pressable
      testID={testID}
      role="switch"
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      accessibilityLabel={accessibilityLabel || label || 'Interruptor'}
      accessibilityHint={accessibilityHint}
      disabled={disabled}
      onPress={handlePress}
      onFocus={() => setIsFocused(true)}
      onBlur={() => setIsFocused(false)}
      style={[
        styles.touchTarget,
        {
          opacity: disabled ? 0.5 : 1,
          ...(Platform.OS === 'web'
            ? ({
                cursor: disabled ? 'not-allowed' : 'pointer',
                outline: 'none',
              } as any)
            : {}),
        },
        Platform.OS === 'web' && isFocused
          ? ({
              boxShadow: `0 0 0 3px ${colors.focusRing}`,
            } as any)
          : null,
      ]}
    >
      <Animated.View
        style={[
          styles.track,
          {
            width: trackWidth,
            height: trackHeight,
            borderRadius: trackHeight / 2,
            padding,
          },
          trackAnimatedStyle,
        ]}
      >
        <Animated.View
          style={[
            styles.thumb,
            {
              width: thumbSize,
              height: thumbSize,
              borderRadius: thumbSize / 2,
              shadowColor: colors.text,
            },
            thumbAnimatedStyle,
          ]}
        />
      </Animated.View>
    </Pressable>
  );

  if (!label && !description) {
    return <View style={style}>{switchControl}</View>;
  }

  return (
    <View style={[styles.containerRow, style]}>
      <Pressable
        disabled={disabled}
        onPress={handlePress}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={[
          styles.textContainer,
          Platform.OS === 'web' ? ({ cursor: disabled ? 'not-allowed' : 'pointer' } as any) : null,
        ]}
      >
        {label ? (
          <Text variant="body" weight="medium" style={{ color: colors.text }}>
            {label}
          </Text>
        ) : null}
        {description ? (
          <Text
            variant="bodySm"
            style={{ color: colors.textSecondary, marginTop: Spacing.xs / 2 }}
          >
            {description}
          </Text>
        ) : null}
      </Pressable>
      <View style={styles.controlContainer}>{switchControl}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  containerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.xs,
  },
  textContainer: {
    flex: 1,
    paddingRight: Spacing.md,
  },
  controlContainer: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  touchTarget: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.pill,
  },
  track: {
    borderWidth: 1,
    justifyContent: 'center',
  },
  thumb: {
    elevation: 2,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.18,
    shadowRadius: 2,
  },
});
