// expo/src/components/icons/BiolFertilizerIcon.tsx
import React from 'react';
import { AgroIcon } from '../AgroIcon';
import type { IconProps } from './types';

export function BiolFertilizerIcon({ size = 24, style }: IconProps) {
  return <AgroIcon name="fertilizacion" size={size} style={style as any} />;
}
