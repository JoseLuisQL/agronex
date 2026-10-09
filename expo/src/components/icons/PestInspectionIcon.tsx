// expo/src/components/icons/PestInspectionIcon.tsx
import React from 'react';
import { AgroIcon } from '../AgroIcon';
import type { IconProps } from './types';

export function PestInspectionIcon({ size = 24, style }: IconProps) {
  return <AgroIcon name="sanidad" size={size} style={style as any} />;
}
