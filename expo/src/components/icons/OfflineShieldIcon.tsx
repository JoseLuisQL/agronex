// expo/src/components/icons/OfflineShieldIcon.tsx
import React from 'react';
import { AgroIcon } from '../AgroIcon';
import type { IconProps } from './types';

export function OfflineShieldIcon({ size = 24, style }: IconProps) {
  return <AgroIcon name="offline_sync" size={size} style={style as any} />;
}
