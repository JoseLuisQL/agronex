// expo/src/components/ui/LaborPictogram.tsx
// Pictograma operativo de labor agronómica con triple codificación:
// color semántico, forma de contenedor e icono vectorial.

import React from 'react';
import type { ActivityType } from '../../../../packages/contracts/src';
import { getLaborIcon } from '../../utils/labors';
import {
  SYSTEM_PICTOGRAMS,
  type SystemPictogramName,
} from '../../assets/systemArt';
import {
  IconPlate,
  type IconPlateProps,
  type IconPlateShape,
  type IconPlateTone,
} from './IconPlate';

type LaborVisual = {
  tone: IconPlateTone;
  shape: IconPlateShape;
};

const LABOR_VISUALS: Partial<Record<ActivityType, LaborVisual>> = {
  PREPARACION_TERRENO: { tone: 'neutral', shape: 'squircle' },
  SIEMBRA: { tone: 'primary', shape: 'leaf' },
  RIEGO: { tone: 'irrigation', shape: 'drop' },
  FERTILIZACION: { tone: 'fertilizacion', shape: 'leaf' },
  SANIDAD: { tone: 'danger', shape: 'shield' },
  PODA: { tone: 'pruning', shape: 'squircle' },
  DESHIERBO: { tone: 'warning', shape: 'leaf' },
  MANTENIMIENTO_CULTIVO: { tone: 'neutral', shape: 'squircle' },
  COSECHA: { tone: 'harvest', shape: 'circle' },
  SELECCION: { tone: 'postcosecha', shape: 'circle' },
  CLASIFICACION: { tone: 'postcosecha', shape: 'squircle' },
  POSTCOSECHA: { tone: 'postcosecha', shape: 'crate' },
  APLICACION_INSUMOS: { tone: 'fertilizacion', shape: 'leaf' },
};

const LABOR_ARTWORKS: Partial<Record<ActivityType, SystemPictogramName>> = {
  PREPARACION_TERRENO: 'parcela',
  SIEMBRA: 'productor',
  RIEGO: 'riego',
  FERTILIZACION: 'fertilizacion',
  SANIDAD: 'sanidad',
  PODA: 'poda',
  MANTENIMIENTO_CULTIVO: 'arbol_palto',
  COSECHA: 'cosecha',
  SELECCION: 'palta_fruto',
  POSTCOSECHA: 'postcosecha',
  APLICACION_INSUMOS: 'insumos',
};

export interface LaborPictogramProps extends Omit<IconPlateProps, 'iconName' | 'tone' | 'shape' | 'artworkSource'> {
  type: ActivityType;
}

function usesGeneratedArtwork(size: LaborPictogramProps['size']): boolean {
  return size === 'lg' || size === 'xl' || (typeof size === 'number' && size >= 64);
}

export function LaborPictogram({ type, size, ...props }: LaborPictogramProps) {
  const visual = LABOR_VISUALS[type] || { tone: 'primary' as const, shape: 'squircle' as const };
  const artworkName = LABOR_ARTWORKS[type];
  const artworkSource = artworkName && usesGeneratedArtwork(size)
    ? SYSTEM_PICTOGRAMS[artworkName]
    : undefined;

  return (
    <IconPlate
      iconName={getLaborIcon(type)}
      artworkSource={artworkSource}
      tone={visual.tone}
      shape={visual.shape}
      size={size}
      {...props}
    />
  );
}

export function getLaborPictogramVisual(type: ActivityType): LaborVisual {
  return LABOR_VISUALS[type] || { tone: 'primary', shape: 'squircle' };
}

export default LaborPictogram;
