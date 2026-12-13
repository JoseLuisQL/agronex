// expo/src/components/icons/PostcosechaIcon.tsx
import React from 'react';
import { Icon } from '../../theme/icons';
import type { IconProps } from './types';

export function PostcosechaIcon({ size = 24, color = 'postcosecha', strokeWidth = 1.5, style }: IconProps) {
  return <Icon name="postcosecha" size={size} color={color} strokeWidth={strokeWidth} style={style} />;
}
