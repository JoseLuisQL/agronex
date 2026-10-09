// expo/src/components/icons/PruningShearsIcon.tsx
import React from 'react';
import { Icon } from '../../theme/icons';
import type { IconProps } from './types';

export function PruningShearsIcon({ size = 24, color = 'pruning', strokeWidth = 1.5, style }: IconProps) {
  return <Icon name="poda" size={size} color={color} strokeWidth={strokeWidth} style={style} />;
}
