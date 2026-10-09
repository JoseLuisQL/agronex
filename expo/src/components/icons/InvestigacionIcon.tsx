// expo/src/components/icons/InvestigacionIcon.tsx
import React from 'react';
import { Icon } from '../../theme/icons';
import type { IconProps } from './types';

export function InvestigacionIcon({ size = 24, color = 'info', strokeWidth = 1.5, style }: IconProps) {
  return <Icon name="investigacion" size={size} color={color} strokeWidth={strokeWidth} style={style} />;
}
