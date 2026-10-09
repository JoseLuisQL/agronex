// expo/src/components/icons/DripIrrigationIcon.tsx
import React from 'react';
import { AgroIcon } from '../AgroIcon';
import type { IconProps } from './types';

export function DripIrrigationIcon({ size = 24, style }: IconProps) {
  return <AgroIcon name="riego" size={size} style={style as any} />;
}
