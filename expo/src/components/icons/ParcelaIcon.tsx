// expo/src/components/icons/ParcelaIcon.tsx
import React from 'react';
import { AgroIcon } from '../AgroIcon';
import type { IconProps } from './types';

export function ParcelaIcon({ size = 24, style }: IconProps) {
  return <AgroIcon name="parcela" size={size} style={style as any} />;
}
