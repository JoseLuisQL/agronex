// expo/src/components/icons/OfflineShieldIcon.tsx
import React from 'react';
import { Icon } from '../../theme/icons';
import type { IconProps } from './types';

export function OfflineShieldIcon({ size = 24, color = 'primary', strokeWidth = 1.5, style }: IconProps) {
  return <Icon name="sync" size={size} color={color} strokeWidth={strokeWidth} style={style} />;
}
