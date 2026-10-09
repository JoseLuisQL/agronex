// expo/src/components/icons/AvocadoFruitIcon.tsx
import React from 'react';
import { AgroIcon } from '../AgroIcon';
import type { IconProps } from './types';

export function AvocadoFruitIcon({ size = 24, style }: IconProps) {
  return <AgroIcon name="palta_fruto" size={size} style={style as any} />;
}
