// expo/src/components/icons/BiolFertilizerIcon.tsx
import React from 'react';
import { Icon } from '../../theme/icons';
import type { IconProps } from './types';

export function BiolFertilizerIcon({ size = 24, color = 'fertilizacion', strokeWidth = 1.5, style }: IconProps) {
  return <Icon name="fertilizacion" size={size} color={color} strokeWidth={strokeWidth} style={style} />;
}
