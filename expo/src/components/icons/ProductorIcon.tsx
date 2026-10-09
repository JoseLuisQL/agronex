// expo/src/components/icons/ProductorIcon.tsx
import React from 'react';
import { AgroIcon } from '../AgroIcon';
import type { IconProps } from './types';

export function ProductorIcon({ size = 24, style }: IconProps) {
  return <AgroIcon name="productor" size={size} style={style as any} />;
}
