// expo/src/components/icons/AvocadoTreeIcon.tsx
import React from 'react';
import { AgroIcon } from '../AgroIcon';
import type { IconProps } from './types';

export function AvocadoTreeIcon({ size = 24, style }: IconProps) {
  return <AgroIcon name="arbol_palto" size={size} style={style as any} />;
}
