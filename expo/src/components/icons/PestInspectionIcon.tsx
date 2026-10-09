// expo/src/components/icons/PestInspectionIcon.tsx
import React from 'react';
import { Icon } from '../../theme/icons';
import type { IconProps } from './types';

export function PestInspectionIcon({ size = 24, color = 'danger', strokeWidth = 1.5, style }: IconProps) {
  return <Icon name="sanidad" size={size} color={color} strokeWidth={strokeWidth} style={style} />;
}
