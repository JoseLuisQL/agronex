// expo/src/components/icons/QrPassportIcon.tsx
import React from 'react';
import { Icon } from '../../theme/icons';
import type { IconProps } from './types';

export function QrPassportIcon({ size = 24, color = 'primary', strokeWidth = 1.5, style }: IconProps) {
  return <Icon name="lote_qr" size={size} color={color} strokeWidth={strokeWidth} style={style} />;
}
