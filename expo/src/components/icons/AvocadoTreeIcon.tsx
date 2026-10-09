// expo/src/components/icons/AvocadoTreeIcon.tsx
import React from 'react';
import { Icon } from '../../theme/icons';
import type { IconProps } from './types';

export function AvocadoTreeIcon({ size = 24, color = 'primary', strokeWidth = 1.5, style }: IconProps) {
  return <Icon name="arbol_palto" size={size} color={color} strokeWidth={strokeWidth} style={style} />;
}
