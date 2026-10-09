// expo/src/components/icons/InvestigacionIcon.tsx
import React from 'react';
import { AgroIcon } from '../AgroIcon';
import type { IconProps } from './types';

export function InvestigacionIcon({ size = 24, style }: IconProps) {
  return <AgroIcon name="investigacion" size={size} style={style as any} />;
}
