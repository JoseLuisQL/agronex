// expo/src/components/icons/HarvestCrateIcon.tsx
import React from 'react';
import { AgroIcon } from '../AgroIcon';
import type { IconProps } from './types';

export function HarvestCrateIcon({ size = 24, style }: IconProps) {
  return <AgroIcon name="cosecha" size={size} style={style as any} />;
}
