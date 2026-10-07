// expo/src/components/icons/OfflineShieldIcon.tsx
// AGRONEX Enterprise Agritech OS - Iconografía Agronómica Vectorial
// Dispositivo Móvil con Escudo de Guardado Local sin Internet (0 ms)
// Snapshot + Outbox (Patrón Sagrado) • react-native-svg • Cero Emojis

import React from 'react';
import Svg, { Path, Circle, Rect, Line, Ellipse, G } from 'react-native-svg';
import { Colors } from '../../theme/colors';
import type { IconProps } from './types';

export function OfflineShieldIcon({
  size = 24,
  color = Colors.primary,
  secondaryColor = Colors.tertiary,
  ...props
}: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" {...props}>
      <G>
        {/* SMARTPHONE RUGERIZADO DE CAMPO */}
        {/* Chasis del teléfono móvil */}
        <Rect x={4.5} y={1.5} width={15} height={21} rx={2.5} fill="#FFFFFF" stroke={Colors.ink} strokeWidth={1.3} />
        {/* Auricular superior de campo */}
        <Line x1={10.5} y1={3.2} x2={13.5} y2={3.2} stroke={Colors.ink} strokeWidth={1} strokeLinecap="round" />
        {/* Barra de navegación inferior */}
        <Line x1={10} y1={20.8} x2={14} y2={20.8} stroke={Colors.inkMuted} strokeWidth={1} strokeLinecap="round" />

        {/* ESCUDO DE GUARDADO LOCAL OFFLINE-FIRST (Snapshot + Outbox) */}
        <Path
          d="M12 5.5l-5.5 2.5v4.8c0 3.8 2.8 6.8 5.5 7.7 2.7-.9 5.5-3.9 5.5-7.7V8L12 5.5z"
          fill={color}
          stroke={Colors.primaryDark}
          strokeWidth={1.2}
          strokeLinejoin="round"
        />

        {/* BASE DE DATOS LOCAL SEGURA (AsyncStorage agro_snap_v1) */}
        {/* Disco 1 superior */}
        <Ellipse cx={12} cy={10.2} rx={2.6} ry={1} fill="#FFFFFF" />
        {/* Disco 2 intermedio con relieve de cilindro */}
        <Path d="M9.4 10.2v1.8c0 .6 1.2 1 2.6 1s2.6-.4 2.6-1v-1.8" stroke="#FFFFFF" strokeWidth={0.9} fill="none" />
        {/* Disco 3 inferior persistido */}
        <Path d="M9.4 12v1.8c0 .6 1.2 1 2.6 1s2.6-.4 2.6-1V12" stroke="#FFFFFF" strokeWidth={0.9} fill="none" />

        {/* CHECKMARK DE MUTACIÓN LOCAL CONFIRMADA (Idempotencia) */}
        <Circle cx={15.2} cy={14.8} r={2.2} fill={secondaryColor} stroke="#FFFFFF" strokeWidth={0.8} />
        <Path d="M14.2 14.8l.7.7 1.4-1.4" stroke="#FFFFFF" strokeWidth={0.8} strokeLinecap="round" strokeLinejoin="round" />
      </G>
    </Svg>
  );
}
