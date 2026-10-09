// expo/src/components/icons/InsumosIcon.tsx
import React from 'react';
import { AgroIcon } from '../AgroIcon';
import type { IconProps } from './types';

export function InsumosIcon({ size = 24, style }: IconProps) {
  return <AgroIcon name="insumos" size={size} style={style as any} />;
}
