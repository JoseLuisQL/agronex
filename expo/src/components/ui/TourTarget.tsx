// expo/src/components/ui/TourTarget.tsx
// Ancla de Spotlight y Medición en Vivo para el Recorrido Guiado Vista por Vista
// Integra @edwardloopez/react-native-coachmark con medición multiplataforma (Web DOM + Native measureInWindow)
// Andean Botanical Precision • Cero Emojis • Cero Em-Dashes

import React, { useEffect, useRef } from 'react';
import {
  View,
  Platform,
  type ViewProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import type { SpotlightShape, Rect } from '@edwardloopez/react-native-coachmark';

export interface TourTargetRegistration {
  id: string;
  shape: SpotlightShape;
  padding: number;
  radius: number;
  getRef: () => View | null;
}

const targetRegistry = new Map<string, TourTargetRegistration>();
const registryListeners = new Set<() => void>();

export function registerTourTarget(reg: TourTargetRegistration): void {
  targetRegistry.set(reg.id, reg);
  registryListeners.forEach((fn) => fn());
}

export function unregisterTourTarget(id: string): void {
  targetRegistry.delete(id);
}

export function getRegisteredTourTarget(id: string): TourTargetRegistration | undefined {
  return targetRegistry.get(id);
}

export function subscribeTourTargets(listener: () => void): () => void {
  registryListeners.add(listener);
  return () => {
    registryListeners.delete(listener);
  };
}

/**
 * Mide las coordenadas reales en ventana (x, y, width, height) de un objetivo del tour
 * tanto en Expo Web (getBoundingClientRect) como en iOS/Android (measureInWindow).
 */
export async function measureTourTarget(id: string): Promise<(Rect & { radius: number; shape: SpotlightShape }) | null> {
  // 1. En Web, podemos medir directamente por ID del nodo DOM o por ref
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    const domEl =
      document.getElementById(`tour-target-${id}`) ||
      document.querySelector(`[data-testid="tour-target-${id}"]`);
    if (domEl && typeof domEl.getBoundingClientRect === 'function') {
      const domRect = domEl.getBoundingClientRect();
      if (domRect.width > 4 && domRect.height > 4) {
        const reg = targetRegistry.get(id);
        const pad = reg?.padding ?? 6;
        return {
          x: Math.max(4, Math.round(domRect.left - pad)),
          y: Math.max(4, Math.round(domRect.top - pad)),
          width: Math.round(domRect.width + pad * 2),
          height: Math.round(domRect.height + pad * 2),
          radius: reg?.radius ?? 14,
          shape: reg?.shape ?? 'rect',
        };
      }
    }
  }

  // 2. Medición por referencia registrada (React Native iOS / Android / Web fallback)
  const reg = targetRegistry.get(id);
  if (!reg) return null;
  const node = reg.getRef() as any;
  if (!node) return null;

  if (Platform.OS === 'web' && typeof node.getBoundingClientRect === 'function') {
    const domRect = node.getBoundingClientRect();
    if (domRect.width > 4 && domRect.height > 4) {
      const pad = reg.padding ?? 6;
      return {
        x: Math.max(4, Math.round(domRect.left - pad)),
        y: Math.max(4, Math.round(domRect.top - pad)),
        width: Math.round(domRect.width + pad * 2),
        height: Math.round(domRect.height + pad * 2),
        radius: reg.radius ?? 14,
        shape: reg.shape ?? 'rect',
      };
    }
  }

  if (typeof node.measureInWindow === 'function') {
    return new Promise((resolve) => {
      try {
        node.measureInWindow((x: number, y: number, width: number, height: number) => {
          if (!width || !height || width <= 0 || height <= 0) {
            resolve(null);
            return;
          }
          const pad = reg.padding ?? 6;
          resolve({
            x: Math.max(4, Math.round(x - pad)),
            y: Math.max(4, Math.round(y - pad)),
            width: Math.round(width + pad * 2),
            height: Math.round(height + pad * 2),
            radius: reg.radius ?? 14,
            shape: reg.shape ?? 'rect',
          });
        });
      } catch {
        resolve(null);
      }
    });
  }

  return null;
}

export interface TourTargetProps extends ViewProps {
  id: string;
  shape?: SpotlightShape;
  padding?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export function TourTarget({
  id,
  shape = 'rect',
  padding = 6,
  radius = 14,
  style,
  children,
  ...rest
}: TourTargetProps) {
  const viewRef = useRef<View | null>(null);

  useEffect(() => {
    registerTourTarget({
      id,
      shape,
      padding,
      radius,
      getRef: () => viewRef.current,
    });
    return () => {
      unregisterTourTarget(id);
    };
  }, [id, shape, padding, radius]);

  return (
    <View
      ref={viewRef}
      nativeID={`tour-target-${id}`}
      testID={`tour-target-${id}`}
      collapsable={false}
      style={style}
      {...rest}
    >
      {children}
    </View>
  );
}
