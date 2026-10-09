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

export const Motion = {
  durations: Durations,
  springs: SpringPresets,
  scales: ScalePresets,
  getSpringConfig,
  useReducedMotion,
};
