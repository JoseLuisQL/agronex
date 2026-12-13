// expo/src/components/ui/LaborPictogram.tsx
// Pictograma operativo de labor agronómica con triple codificación:
// color semántico, forma de contenedor e icono vectorial.

import React from 'react';
import type { ActivityType } from '../../../../packages/contracts/src';
import { getLaborIcon } from '../../utils/labors';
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

export interface LaborPictogramProps extends Omit<IconPlateProps, 'iconName' | 'tone' | 'shape'> {
  type: ActivityType;
}

export function LaborPictogram({ type, ...props }: LaborPictogramProps) {
  const visual = LABOR_VISUALS[type] || { tone: 'primary' as const, shape: 'squircle' as const };

  return (
    <IconPlate
      iconName={getLaborIcon(type)}
      tone={visual.tone}
      shape={visual.shape}
      {...props}
    />
  );
}

export function getLaborPictogramVisual(type: ActivityType): LaborVisual {
  return LABOR_VISUALS[type] || { tone: 'primary', shape: 'squircle' };
}

export default LaborPictogram;
