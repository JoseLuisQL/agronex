// expo/src/components/icons/DripIrrigationIcon.tsx
import React from 'react';
import { Icon } from '../../theme/icons';
import type { IconProps } from './types';

export function DripIrrigationIcon({ size = 24, color = 'irrigation', strokeWidth = 1.5, style }: IconProps) {
  return <Icon name="riego" size={size} color={color} strokeWidth={strokeWidth} style={style} />;
}
