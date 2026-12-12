// expo/src/components/ui/MotionFadeIn.tsx
// Entrada visual minimalista con opacidad y desplazamiento vertical en el hilo de UI.
// No usa layout animations ni delays para mantener compatibilidad total con Expo SDK 54,
// web, APK y el harness de pruebas de Bun.

import React, { useEffect, type ReactNode } from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { getTimingConfig, useReducedMotion, type DurationKey } from '../../theme/motion';

export interface MotionFadeInProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  distance?: number;
  duration?: DurationKey | number;
  testID?: string;
}

export function MotionFadeIn({
  children,
  style,
  distance = 12,
  duration = 'base',
  testID,
}: MotionFadeInProps) {
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(reducedMotion ? 1 : 0);

  useEffect(() => {
    if (reducedMotion) {
      progress.value = 1;
      return;
    }
    progress.value = withTiming(1, getTimingConfig(duration, false));
  }, [duration, progress, reducedMotion]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * distance }],
  }));

  return (
    <Animated.View testID={testID} style={[animatedStyle, style]}>
      {children}
    </Animated.View>
  );
}

export default MotionFadeIn;
