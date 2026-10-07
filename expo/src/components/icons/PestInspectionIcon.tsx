// expo/src/components/icons/PestInspectionIcon.tsx
// AGRONEX Enterprise Agritech OS - Iconografía Agronómica Vectorial
// Escudo Fitosanitario con Lupa de Monitoreo de Plagas y Sanidad Vegetal
// react-native-svg • Paleta Botánica • Cero Emojis

import React from 'react';
import Svg, { Path, Circle, Line, G } from 'react-native-svg';
import { Colors } from '../../theme/colors';
import type { IconProps } from './types';

export function PestInspectionIcon({
  size = 24,
  color = Colors.primary,
  secondaryColor = Colors.tertiary,
  ...props
}: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" {...props}>
      <G>
        {/* ESCUDO DE SANIDAD VEGETAL Y CERTIFICACIÓN */}
        <Path
          d="M12 2L4 5.5v5.8c0 5.4 3.4 9.8 8 11.2 4.6-1.4 8-5.8 8-11.2V5.5L12 2z"
          fill={Colors.primarySoft}
          stroke={color}
          strokeWidth={1.4}
          strokeLinejoin="round"
        />

        {/* HOJA DE PALTO SANA EN EL INTERIOR DEL ESCUDO */}
        <Path
          d="M12 6c-2.2 2-3.2 4.5-3.2 6.5 0 2 1.3 3.5 3.2 4 1.9-.5 3.2-2 3.2-4 0-2-1-4.5-3.2-6.5z"
          fill={color}
        />
        <Path d="M12 7.5v8" stroke={Colors.primarySoft} strokeWidth={0.8} strokeLinecap="round" />
        <Path d="M12 10.5l1.8-1.2m-1.8 2.8l1.8-1.2m-1.8 2.8l1.5-1" stroke={Colors.secondary} strokeWidth={0.7} strokeLinecap="round" />

        {/* LUPA DE INSPECCIÓN ENTOMOLÓGICA Y MONITOREO DE PLAGAS */}
        {/* Lente óptico con retícula diagnóstica */}
        <Circle cx={14} cy={13} r={3.6} fill="#FFFFFF" stroke={Colors.ink} strokeWidth={1.3} />

        {/* Retícula de precisión / Cruz fitosanitaria */}
        <Line x1={14} y1={10.8} x2={14} y2={12} stroke={color} strokeWidth={0.8} strokeLinecap="round" />
        <Line x1={14} y1={14} x2={14} y2={15.2} stroke={color} strokeWidth={0.8} strokeLinecap="round" />
        <Line x1={11.8} y1={13} x2={13} y2={13} stroke={color} strokeWidth={0.8} strokeLinecap="round" />
        <Line x1={15} y1={13} x2={16.2} y2={13} stroke={color} strokeWidth={0.8} strokeLinecap="round" />
        <Circle cx={14} cy={13} r={0.5} fill={color} />

        {/* Mango ergonómico de la lupa */}
        <Path d="M16.5 15.5l4 4" stroke={secondaryColor} strokeWidth={2.2} strokeLinecap="round" />
        <Path d="M18.5 17.5l1.5 1.5" stroke={Colors.tertiaryDark} strokeWidth={1.8} strokeLinecap="round" />
      </G>
    </Svg>
  );
}
