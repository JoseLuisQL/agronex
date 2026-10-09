// expo/src/components/icons/PruningShearsIcon.tsx
import React from 'react';
import { AgroIcon } from '../AgroIcon';
import type { IconProps } from './types';

export function PruningShearsIcon({ size = 24, style }: IconProps) {
  return <AgroIcon name="poda" size={size} style={style as any} />;
}
