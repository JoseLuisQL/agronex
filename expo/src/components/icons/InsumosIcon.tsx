// expo/src/components/icons/InsumosIcon.tsx
import React from 'react';
import { Icon } from '../../theme/icons';
import type { IconProps } from './types';

export function InsumosIcon({ size = 24, color = 'fertilizacion', strokeWidth = 1.5, style }: IconProps) {
  return <Icon name="insumos" size={size} color={color} strokeWidth={strokeWidth} style={style} />;
}
