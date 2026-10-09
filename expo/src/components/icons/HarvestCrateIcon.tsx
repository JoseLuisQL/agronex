// expo/src/components/icons/HarvestCrateIcon.tsx
import React from 'react';
import { Icon } from '../../theme/icons';
import type { IconProps } from './types';

export function HarvestCrateIcon({ size = 24, color = 'harvest', strokeWidth = 1.5, style }: IconProps) {
  return <Icon name="cosecha" size={size} color={color} strokeWidth={strokeWidth} style={style} />;
}
