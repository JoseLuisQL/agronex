// expo/src/components/icons/AvocadoFruitIcon.tsx
import React from 'react';
import { Icon } from '../../theme/icons';
import type { IconProps } from './types';

export function AvocadoFruitIcon({ size = 24, color = 'primary', strokeWidth = 1.5, style }: IconProps) {
  return <Icon name="palta_fruto" size={size} color={color} strokeWidth={strokeWidth} style={style} />;
}
