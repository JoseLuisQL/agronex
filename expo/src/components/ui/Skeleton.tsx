// expo/src/components/ui/Skeleton.tsx
// Cargador Geométrico Reanimated (Skeleton Loader) - Andean Botanical Precision
// Cumple VAL-DS-004: Efecto shimmer en el hilo de UI sin layout shift
// Accesibilidad: Colapsa a fade estático bajo preferencia de movimiento reducido (useReducedMotion)

import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  type DimensionValue,
  type StyleProp,
  type ViewStyle,
  type LayoutChangeEvent,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
  interpolate,
  cancelAnimation,
} from 'react-native-reanimated';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Spacing, type RadiusKey } from '../../theme/tokens';
import { useReducedMotion } from '../../theme/motion';

export interface SkeletonProps {
  /** Ancho del elemento (por defecto '100%') */
  width?: DimensionValue;
  /** Alto del elemento (por defecto 16) */
  height?: DimensionValue;
  /** Radio de curvatura (token Radius o número) */
  borderRadius?: RadiusKey | number;
  /** Forma geométrica */
  shape?: 'rect' | 'circle' | 'pill';
  /** Activar efecto de brillo / shimmer animado (por defecto true) */
  shimmer?: boolean;
  /** Duración de la pasada de shimmer en milisegundos (por defecto 1200ms) */
  speed?: number;
  /** Estilos personalizados adicionales */
  style?: StyleProp<ViewStyle>;
  /** Elementos hijos opcionales dentro del marco */
  children?: React.ReactNode;
}

export function Skeleton({
  width = '100%',
  height = 16,
  borderRadius = 'sm',
  shape = 'rect',
  shimmer = true,
  speed = 1200,
  style,
  children,
}: SkeletonProps) {
  const { colors, isDark } = useTheme();
  const reducedMotion = useReducedMotion();
  const [measuredWidth, setMeasuredWidth] = useState(0);

  // Valor compartido para animación continua en el hilo de UI
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion || !shimmer) {
      cancelAnimation(progress);
      progress.value = 0;
      return;
    }

    progress.value = 0;
    progress.value = withRepeat(
      withTiming(1, {
        duration: speed,
        easing: Easing.bezier(0.4, 0.0, 0.2, 1),
      }),
      -1,
      false
    );

    return () => {
      cancelAnimation(progress);
    };
  }, [reducedMotion, shimmer, speed, progress]);

  // Manejador para medir el ancho real del contenedor
  const handleLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && w !== measuredWidth) {
      setMeasuredWidth(w);
    }
  };

  // Cálculo del radio según la forma
  let rad = typeof borderRadius === 'number' ? borderRadius : Radius[borderRadius] ?? Radius.sm;
  if (shape === 'circle') {
    rad = 9999;
  } else if (shape === 'pill') {
    rad = Radius.pill;
  }

  // Estilo animado de opacidad de fondo
  const baseAnimatedStyle = useAnimatedStyle(() => {
    'worklet';
    if (reducedMotion) {
      // Colapso a fade estático sin oscilación continua (VAL-DS-004)
      return {
        opacity: 0.65,
      };
    }
    const opacity = interpolate(progress.value, [0, 0.5, 1], [0.55, 0.95, 0.55]);
    return {
      opacity,
    };
  });

  // Estilo animado de la barra de barrido de brillo (shimmer wave)
  const shimmerWaveStyle = useAnimatedStyle(() => {
    'worklet';
    if (reducedMotion || !shimmer || measuredWidth <= 0) {
      return {
        opacity: 0,
        transform: [{ translateX: -100 }],
      };
    }
    const translateX = interpolate(
      progress.value,
      [0, 1],
      [-measuredWidth * 0.8, measuredWidth * 1.4]
    );
    return {
      opacity: 0.7,
      transform: [{ translateX }],
    };
  });

  const baseBg = colors.surfaceSubtle;
  const highlightBg = isDark
    ? 'rgba(255, 255, 255, 0.08)'
    : 'rgba(255, 255, 255, 0.7)';

  return (
    <View
      onLayout={handleLayout}
      style={[
        styles.container,
        {
          width: shape === 'circle' ? height : width,
          height,
          borderRadius: rad,
          backgroundColor: baseBg,
        },
        style,
      ]}
      accessibilityRole="none"
      accessibilityLabel="Cargando..."
    >
      {/* 1. Capa de pulso base */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: baseBg,
            borderRadius: rad,
          },
          baseAnimatedStyle,
        ]}
      />

      {/* 2. Barra de brillo que se desplaza horizontalmente si no hay reducedMotion */}
      {!reducedMotion && shimmer && measuredWidth > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.shimmerBar,
            {
              width: measuredWidth * 0.6,
              backgroundColor: highlightBg,
              borderRadius: rad,
            },
            shimmerWaveStyle,
          ]}
        />
      )}

      {children}
    </View>
  );
}

// Subcomponente especializado: Línea o párrafo de texto
export interface SkeletonTextProps {
  lines?: number;
  lineHeight?: number;
  spacing?: number;
  lastLineWidth?: DimensionValue;
  style?: StyleProp<ViewStyle>;
}

export function SkeletonText({
  lines = 1,
  lineHeight = 14,
  spacing = 8,
  lastLineWidth = '65%',
  style,
}: SkeletonTextProps) {
  if (lines === 1) {
    return <Skeleton height={lineHeight} borderRadius="xs" style={style} />;
  }

  return (
    <View style={[styles.textGroup, style]}>
      {Array.from({ length: lines }).map((_, index) => {
        const isLast = index === lines - 1;
        return (
          <Skeleton
            key={index}
            height={lineHeight}
            width={isLast ? lastLineWidth : '100%'}
            borderRadius="xs"
            style={index > 0 ? { marginTop: spacing } : undefined}
          />
        );
      })}
    </View>
  );
}

// Subcomponente especializado: Avatar o círculo
export interface SkeletonCircleProps {
  size?: number;
  style?: StyleProp<ViewStyle>;
}

export function SkeletonCircle({ size = 40, style }: SkeletonCircleProps) {
  return <Skeleton width={size} height={size} shape="circle" style={style} />;
}

// Subcomponente especializado: Tarjeta geométrica con borde hairline
export interface SkeletonCardProps {
  height?: number;
  padding?: number;
  borderRadius?: RadiusKey | number;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

export function SkeletonCard({
  height = 140,
  padding = Spacing.md,
  borderRadius = 'md',
  style,
  children,
}: SkeletonCardProps) {
  const { colors } = useTheme();
  const rad = typeof borderRadius === 'number' ? borderRadius : Radius[borderRadius] ?? Radius.md;

  return (
    <View
      style={[
        styles.cardContainer,
        {
          minHeight: height,
          padding,
          borderRadius: rad,
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        style,
      ]}
    >
      {children || (
        <View style={styles.cardDefaultContent}>
          <Skeleton width="40%" height={16} borderRadius="xs" />
          <SkeletonText lines={2} lineHeight={12} spacing={6} style={{ marginTop: 12 }} />
          <View style={styles.cardFooterRow}>
            <Skeleton width={80} height={24} shape="pill" />
            <Skeleton width={32} height={32} shape="circle" />
          </View>
        </View>
      )}
    </View>
  );
}

// Subcomponente especializado: Botón placeholder
export interface SkeletonButtonProps {
  width?: DimensionValue;
  height?: number;
  style?: StyleProp<ViewStyle>;
}

export function SkeletonButton({
  width = 120,
  height = 44,
  style,
}: SkeletonButtonProps) {
  return <Skeleton width={width} height={height} borderRadius="sm" style={style} />;
}

// Subcomponente especializado: Grupo organizador
export function SkeletonGroup({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={style}>{children}</View>;
}

// Conexión de subcomponentes como propiedades estáticas
Skeleton.Text = SkeletonText;
Skeleton.Circle = SkeletonCircle;
Skeleton.Card = SkeletonCard;
Skeleton.Button = SkeletonButton;
Skeleton.Group = SkeletonGroup;

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    position: 'relative',
  },
  shimmerBar: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
  },
  textGroup: {
    width: '100%',
  },
  cardContainer: {
    width: '100%',
    borderWidth: 1, // 1px hairline border
    marginBottom: Spacing.md,
  },
  cardDefaultContent: {
    flex: 1,
    justifyContent: 'space-between',
  },
  cardFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
  },
});

export default Skeleton;
