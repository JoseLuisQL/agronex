// expo/src/components/icons/QrPassportIcon.tsx
import React from 'react';
import { AgroIcon } from '../AgroIcon';
import type { IconProps } from './types';

export function QrPassportIcon({ size = 24, style }: IconProps) {
  return <AgroIcon name="lote_qr" size={size} style={style as any} />;
}
