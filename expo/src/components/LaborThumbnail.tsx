// expo/src/components/LaborThumbnail.tsx
// Componente Oficial de Miniatura y Evidencia de Labores Agronómicas
// Fallback profesional a iconografía vectorial según tipo de labor (Palto Hass Andarapa)
// Resiliente a modo campo offline sin cobertura de red • Cero Emojis

import React, { useState, useEffect } from 'react';
import {
  View,
  Image,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
  type ImageStyle,
  type DimensionValue,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Colors } from '../theme/colors';
import { Radius } from '../theme/tokens';
import type { ActivityType } from '../../../packages/contracts/src';

export interface LaborVisualConfig {
  icon: keyof typeof MaterialIcons.glyphMap;
  color: string;
  bgColor: string;
  borderColor: string;
  title: string;
}

export const LABOR_VISUAL_MAP: Record<string, LaborVisualConfig> = {
  COSECHA: {
    icon: 'shopping-basket',
    color: '#A25700',
    bgColor: '#FFE8D8',
    borderColor: '#A25700',
    title: 'Cosecha & Acopio',
  },
  RIEGO: {
    icon: 'water-drop',
    color: '#0284C7',
    bgColor: '#E0F2FE',
    borderColor: '#0284C7',
    title: 'Riego Tecnificado',
  },
  FERTILIZACION: {
    icon: 'eco',
    color: '#187A41',
    bgColor: '#DCFCE7',
    borderColor: '#187A41',
    title: 'Fertilización / Biol',
  },
  PODA: {
    icon: 'content-cut',
    color: '#7C3AED',
    bgColor: '#F3E8FF',
    borderColor: '#7C3AED',
    title: 'Poda Sanitaria',
  },
  SANIDAD: {
    icon: 'pest-control',
    color: '#DC2626',
    bgColor: '#FEE2E2',
    borderColor: '#DC2626',
    title: 'Control Fitosanitario',
  },
  FITOSANITARIO: {
    icon: 'pest-control',
    color: '#DC2626',
    bgColor: '#FEE2E2',
    borderColor: '#DC2626',
    title: 'Control Fitosanitario',
  },
  POSTCOSECHA: {
    icon: 'inventory-2',
    color: '#D97706',
    bgColor: '#FEF3C7',
    borderColor: '#D97706',
    title: 'Postcosecha & Frío',
  },
  APLICACION_INSUMOS: {
    icon: 'science',
    color: '#0D9488',
    bgColor: '#CCFBF1',
    borderColor: '#0D9488',
    title: 'Aplicación Insumos',
  },
  DEFAULT: {
    icon: 'assignment',
    color: Colors.primary,
    bgColor: Colors.surfaceContainerLow,
    borderColor: Colors.outlineVariant,
    title: 'Labor Agrícola',
  },
};

export function getLaborVisual(type?: ActivityType | string): LaborVisualConfig {
  if (!type) return LABOR_VISUAL_MAP.DEFAULT;
  const upper = String(type).toUpperCase();
  return LABOR_VISUAL_MAP[upper] || LABOR_VISUAL_MAP.DEFAULT;
}

export interface LaborThumbnailProps {
  photoUri?: string | null;
  type?: ActivityType | string;
  size?: number;
  width?: DimensionValue;
  height?: DimensionValue;
  borderRadius?: number;
  iconSize?: number;
  style?: StyleProp<ViewStyle>;
  imageStyle?: StyleProp<ImageStyle>;
}

export function LaborThumbnail({
  photoUri,
  type = 'COSECHA',
  size = 46,
  width,
  height,
  borderRadius = Radius.DEFAULT,
  iconSize,
  style,
  imageStyle,
}: LaborThumbnailProps) {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [photoUri]);
  const cfg = getLaborVisual(type);

  const finalWidth = width !== undefined ? width : size;
  const finalHeight = height !== undefined ? height : size;

  const numericHeight = typeof finalHeight === 'number' ? finalHeight : typeof size === 'number' ? size : 46;
  const calculatedIconSize = iconSize || Math.max(18, Math.round(numericHeight * 0.52));
  const hasValidPhoto = Boolean(photoUri && !imageError);

  return (
    <View
      style={[
        styles.container,
        {
          width: finalWidth,
          height: finalHeight,
          borderRadius,
          backgroundColor: hasValidPhoto ? Colors.surfaceContainerHighest : cfg.bgColor,
          borderColor: hasValidPhoto ? Colors.outlineVariant : cfg.borderColor,
        },
        style,
      ]}
      accessibilityRole="image"
      accessibilityLabel={`Evidencia de labor ${cfg.title}`}
    >
      {hasValidPhoto ? (
        <Image
          source={{ uri: photoUri! }}
          style={[
            styles.image,
            {
              width: '100%',
              height: '100%',
              borderRadius,
            },
            imageStyle,
          ]}
          resizeMode="cover"
          onError={() => setImageError(true)}
        />
      ) : (
        <MaterialIcons
          name={cfg.icon}
          size={calculatedIconSize}
          color={cfg.color}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: {
    backgroundColor: Colors.surfaceContainerHighest,
  },
});
