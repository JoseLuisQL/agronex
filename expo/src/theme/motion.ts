// expo/src/theme/motion.ts
// AGRONEX Enterprise Agritech OS - Presets de Animación y Resorte (Andean Botanical Precision)
// Micro-interacciones táctiles ligeras ejecutadas exclusivamente en el hilo de UI (worklets)
// Respeto estricto de la accesibilidad del sistema (useReducedMotion)

import { useReducedMotion as useReanimatedReducedMotion } from 'react-native-reanimated';

/**
 * Duraciones estándar de transiciones (ms)
 */
export const Durations = {
  instant: 0,
  fast: 150,
  base: 220,
  slow: 320,
} as const;

export type DurationKey = keyof typeof Durations;

/**
 * Presets de física de resorte calibrados para retroalimentación táctil de campo
 */
export const SpringPresets = {
  // Presionado de botones y tarjetas (escala 0.97)
  press: {
    damping: 18,
    stiffness: 240,
    mass: 1,
  },
  // Despliegue de hojas y modales inferiores
  sheet: {
    damping: 24,
    stiffness: 200,
    mass: 1,
  },
  // Transiciones suaves entre estados
  gentle: {
    damping: 20,
    stiffness: 150,
    mass: 1,
  },
  // Resorte con rebote perceptible
  bouncy: {
    damping: 15,
    stiffness: 180,
    mass: 1,
  },
} as const;

export type SpringPresetKey = keyof typeof SpringPresets;

/**
 * Escalas de micro-interacción de pulsación
 */
export const ScalePresets = {
  pressed: 0.97,
  active: 0.98,
  cardPressed: 0.985,
  normal: 1.0,
} as const;

/**
 * Hook de accesibilidad para detectar si el usuario ha solicitado reducción de movimiento
 */
export function useReducedMotion(): boolean {
  try {
    return useReanimatedReducedMotion();
  } catch {
    return false;
  }
}

/**
 * Genera la configuración de spring adecuada para Reanimated.
 * Si reducedMotion es true, retorna una animación instantánea para accesibilidad.
 */
export function getSpringConfig(
  preset: SpringPresetKey = 'press',
  reducedMotion = false
) {
  'worklet';
  if (reducedMotion) {
    return {
      damping: 100,
      stiffness: 1000,
      mass: 0.1,
    };
  }
  return SpringPresets[preset];
}

/**
 * Retorna la configuración de temporización para withTiming.
 * Si reducedMotion es true, colapsa la duración a 0 ms para accesibilidad.
 */
export function getTimingConfig(
  duration: DurationKey | number = 'base',
  reducedMotion = false
) {
  'worklet';
  if (reducedMotion) {
    return { duration: 0 };
  }
  return {
    duration: typeof duration === 'number' ? duration : Durations[duration],
  };
}

/**
 * Retorna la duración en ms respetando la preferencia de reducción de movimiento.
 * Si reducedMotion es true, retorna 0 ms.
 */
export function getMotionDuration(
  duration: DurationKey | number = 'base',
  reducedMotion = false
): number {
  if (reducedMotion) return 0;
  return typeof duration === 'number' ? duration : Durations[duration];
}

/**
 * Retorna la configuración de transición de opacidad respetando reducción de movimiento.
 * Si reducedMotion es true, retorna duración 0 ms (cambio instantáneo de opacidad).
 */
export function getOpacityTransition(
  duration: DurationKey | number = 'fast',
  reducedMotion = false
) {
  'worklet';
  return {
    duration: reducedMotion ? 0 : typeof duration === 'number' ? duration : Durations[duration],
  };
}

/**
 * Retorna la duración en ms respetando la preferencia de reducción de movimiento.
 * Si reducedMotion es true, retorna 0 ms.
 */
export function getTransitionDuration(
  duration: DurationKey | number = 'base',
  reducedMotion = false
): number {
  if (reducedMotion) return 0;
  return typeof duration === 'number' ? duration : Durations[duration];
}

export const Motion = {
  durations: Durations,
  springs: SpringPresets,
  scales: ScalePresets,
  getSpringConfig,
  getTimingConfig,
  getMotionDuration,
  getTransitionDuration,
  getOpacityTransition,
  useReducedMotion,
};
