// expo/src/components/LaborThumbnail.tsx
// Componente Oficial de Miniatura y Evidencia de Labores Agronómicas - Enterprise Agritech OS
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
import {
  HarvestCrateIcon,
  DripIrrigationIcon,
  BiolFertilizerIcon,
  PruningShearsIcon,
  PestInspectionIcon,
  AvocadoFruitIcon,
} from './icons';
import { AgroIcon } from './AgroIcon';
import { resolveMediaUrl } from '../utils/mediaUrl';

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
    bgColor: '#F6EDE3',
    borderColor: '#E8D3BB',
    title: 'Cosecha & Acopio',
  },
  RIEGO: {
    icon: 'water-drop',
    color: '#1D5C7A',
    bgColor: '#E6F0F4',
    borderColor: '#C6DDE8',
    title: 'Riego Tecnificado',
  },
  FERTILIZACION: {
    icon: 'eco',
    color: '#1F6B43',
    bgColor: '#E6F1EA',
    borderColor: '#C9DED2',
    title: 'Fertilización / Biol',
  },
  PODA: {
    icon: 'content-cut',
    color: '#6B3FA0',
    bgColor: '#F2ECF9',
    borderColor: '#DFD1F0',
    title: 'Poda Sanitaria',
  },
  SANIDAD: {
    icon: 'pest-control',
    color: '#B42318',
    bgColor: '#FBECEA',
    borderColor: '#F3C5C0',
    title: 'Control Fitosanitario',
  },
  FITOSANITARIO: {
    icon: 'pest-control',
    color: '#B42318',
    bgColor: '#FBECEA',
    borderColor: '#F3C5C0',
    title: 'Control Fitosanitario',
  },
  POSTCOSECHA: {
    icon: 'inventory-2',
    color: '#8A5A12',
    bgColor: '#F7EFE1',
    borderColor: '#E7D3B4',
    title: 'Postcosecha & Frío',
  },
  APLICACION_INSUMOS: {
    icon: 'science',
    color: '#0D766E',
    bgColor: '#E6F7F5',
    borderColor: '#B2EBE4',
    title: 'Aplicación Insumos',
  },
  DEFAULT: {
    icon: 'assignment',
    color: Colors.primary,
    bgColor: Colors.surfaceSubtle,
    borderColor: Colors.border,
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
  borderRadius = Radius.md,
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
  const calculatedIconSize = iconSize || Math.max(20, Math.round(numericHeight * 0.72));
  const resolvedPhotoUri = resolveMediaUrl(photoUri);
  const hasValidPhoto = Boolean(resolvedPhotoUri && !imageError);

  const renderVectorIcon = () => {
    const upper = String(type).toUpperCase();
    switch (upper) {
      case 'COSECHA':
        return <HarvestCrateIcon size={calculatedIconSize} />;
      case 'RIEGO':
        return <DripIrrigationIcon size={calculatedIconSize} />;
      case 'FERTILIZACION':
        return <BiolFertilizerIcon size={calculatedIconSize} />;
      case 'PODA':
        return <PruningShearsIcon size={calculatedIconSize} />;
      case 'SANIDAD':
      case 'FITOSANITARIO':
        return <PestInspectionIcon size={calculatedIconSize} />;
      case 'POSTCOSECHA':
        return <AgroIcon name="postcosecha" size={calculatedIconSize} />;
      case 'APLICACION_INSUMOS':
      case 'INSUMOS':
        return <AgroIcon name="insumos" size={calculatedIconSize} />;
      default:
        return <AgroIcon name="palta_fruto" size={calculatedIconSize} />;
    }
  };

  return (
    <View
      style={[
        styles.container,
        {
          width: finalWidth,
          height: finalHeight,
          borderRadius,
          backgroundColor: hasValidPhoto ? Colors.surfaceContainerLow : cfg.bgColor,
          borderColor: hasValidPhoto ? Colors.border : cfg.borderColor,
        },
        style,
      ]}
      accessibilityRole="image"
      accessibilityLabel={`Evidencia de labor ${cfg.title}`}
    >
      {hasValidPhoto ? (
        <Image
          source={{ uri: resolvedPhotoUri }}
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
        renderVectorIcon()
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
    backgroundColor: Colors.surfaceContainerLow,
  },
});
