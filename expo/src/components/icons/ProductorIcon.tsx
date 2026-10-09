// expo/src/components/icons/ProductorIcon.tsx
import React from 'react';
import { Icon } from '../../theme/icons';
import type { IconProps } from './types';

export function ProductorIcon({ size = 24, color = 'primary', strokeWidth = 1.5, style }: IconProps) {
  return <Icon name="productor" size={size} color={color} strokeWidth={strokeWidth} style={style} />;
}
