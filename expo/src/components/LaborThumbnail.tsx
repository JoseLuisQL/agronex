// expo/src/components/LaborThumbnail.tsx
// Componente Oficial de Miniatura y Evidencia de Labores Agronómicas - Enterprise Agritech OS
// Fallback profesional a iconografía vectorial según tipo de labor (Palto Hass Andarapa)
// Resiliente a modo campo offline sin cobertura de red - Cero Emojis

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
import { useTheme } from '../theme/ThemeProvider';
import { Radius } from '../theme/tokens';
import { Icon, type SemanticIconName } from '../theme/icons';
import type { ActivityType } from '../../../packages/contracts/src';
import {
  HarvestCrateIcon,
  DripIrrigationIcon,
  BiolFertilizerIcon,
  PruningShearsIcon,
  PestInspectionIcon,
} from './icons';
import { AgroIcon } from './AgroIcon';
import { LaborPictogram } from './ui/LaborPictogram';
import { resolveMediaUrl } from '../utils/mediaUrl';

export interface LaborVisualConfig {
  icon: SemanticIconName;
  title: string;
}

export const LABOR_VISUAL_MAP: Record<string, LaborVisualConfig> = {
  PREPARACION_TERRENO: {
    icon: 'agriculture',
    title: 'Preparación de Terreno',
  },
  SIEMBRA: {
    icon: 'sprout',
    title: 'Siembra',
  },
  DESHIERBO: {
    icon: 'tree',
    title: 'Deshierbo',
  },
  MANTENIMIENTO_CULTIVO: {
    icon: 'maintenance',
    title: 'Mantenimiento de Cultivo',
  },
  SELECCION: {
    icon: 'check_circle',
    title: 'Selección de Fruta',
  },
  CLASIFICACION: {
    icon: 'package',
    title: 'Clasificación por Calibre',
  },
  COSECHA: {
    icon: 'harvest',
    title: 'Cosecha y Acopio',
  },
  RIEGO: {
    icon: 'irrigation',
    title: 'Riego Tecnificado',
  },
  FERTILIZACION: {
    icon: 'fertilizacion',
    title: 'Fertilización / Biol',
  },
  PODA: {
    icon: 'pruning',
    title: 'Poda Sanitaria',
  },
  SANIDAD: {
    icon: 'sanidad',
    title: 'Control Fitosanitario',
  },
  FITOSANITARIO: {
    icon: 'sanidad',
    title: 'Control Fitosanitario',
  },
  POSTCOSECHA: {
    icon: 'postcosecha',
    title: 'Postcosecha y Frío',
  },
  APLICACION_INSUMOS: {
    icon: 'insumos',
    title: 'Aplicación Insumos',
  },
  DEFAULT: {
    icon: 'clipboard_check',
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
  const { colors } = useTheme();
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [photoUri]);

  const cfg = getLaborVisual(type);
  const upperType = String(type || 'DEFAULT').toUpperCase();

  const resolveColors = () => {
    switch (upperType) {
      case 'COSECHA':
      case 'POSTCOSECHA':
      case 'SELECCION':
      case 'CLASIFICACION':
        return { bgColor: colors.harvestSoft, borderColor: colors.border };
      case 'PREPARACION_TERRENO':
      case 'MANTENIMIENTO_CULTIVO':
        return { bgColor: colors.warningSoft, borderColor: colors.border };
      case 'SIEMBRA':
      case 'DESHIERBO':
        return { bgColor: colors.primarySoft, borderColor: colors.border };
      case 'RIEGO':
        return { bgColor: colors.irrigationSoft, borderColor: colors.border };
      case 'FERTILIZACION':
        return { bgColor: colors.primarySoft, borderColor: colors.border };
      case 'PODA':
        return { bgColor: colors.pruningSoft, borderColor: colors.border };
      case 'SANIDAD':
      case 'FITOSANITARIO':
        return { bgColor: colors.dangerSoft, borderColor: colors.border };
      case 'APLICACION_INSUMOS':
      case 'INSUMOS':
        return { bgColor: colors.infoSoft, borderColor: colors.border };
      default:
        return { bgColor: colors.surfaceSubtle, borderColor: colors.border };
    }
  };

  const { bgColor, borderColor } = resolveColors();
  const finalWidth = width !== undefined ? width : size;
  const finalHeight = height !== undefined ? height : size;

  const numericHeight =
    typeof finalHeight === 'number'
      ? finalHeight
      : typeof size === 'number'
      ? size
      : 46;
  const calculatedIconSize = iconSize || Math.max(20, Math.round(numericHeight * 0.68));
  const resolvedPhotoUri = resolveMediaUrl(photoUri);
  const hasValidPhoto = Boolean(resolvedPhotoUri && !imageError);

  const renderVectorIcon = () => {
    switch (upperType) {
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
        return <Icon name={cfg.icon} size={Math.round(calculatedIconSize * 0.75)} color={colors.primary} />;
    }
  };

  if (!hasValidPhoto) {
    return (
      <LaborPictogram
        type={type as ActivityType}
        size={numericHeight}
        bordered={false}
        style={[
          width !== undefined || height !== undefined
            ? { width: finalWidth as DimensionValue, height: finalHeight as DimensionValue }
            : undefined,
          style,
        ]}
        accessibilityLabel={`Evidencia de labor ${cfg.title}`}
      />
    );
  }

  return (
    <View
      style={[
        styles.container,
        {
          width: finalWidth,
          height: finalHeight,
          borderRadius,
          backgroundColor: hasValidPhoto ? colors.surfaceSubtle : bgColor,
          borderColor: hasValidPhoto ? colors.border : borderColor,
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
              backgroundColor: colors.surfaceSubtle,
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
    overflow: 'hidden',
  },
});
