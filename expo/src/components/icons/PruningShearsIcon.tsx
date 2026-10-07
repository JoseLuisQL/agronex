// expo/src/components/icons/PruningShearsIcon.tsx
// AGRONEX Enterprise Agritech OS - Iconografía Agronómica Vectorial
// Tijera de Podar Profesional Cortando Rama de Palto Hass en Bisel
// react-native-svg • Paleta Botánica • Cero Emojis

import React from 'react';
import Svg, { Path, Circle, Line, G } from 'react-native-svg';
import { Colors } from '../../theme/colors';
import type { IconProps } from './types';

export function PruningShearsIcon({
  size = 24,
  color = Colors.primary,
  secondaryColor = Colors.tertiary,
  ...props
}: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" {...props}>
      <G>
        {/* RAMA DE PALTO CON CORTE EN BISEL A 45 GRADOS */}
        {/* Rama leñosa entrante */}
        <Path d="M14 2l4 4.5" stroke={secondaryColor} strokeWidth={2.4} strokeLinecap="round" />
        {/* Corte agronómico limpio en bisel */}
        <Path d="M14 2l1.5 1.5" stroke={Colors.primarySoft} strokeWidth={1.8} strokeLinecap="round" />
        {/* Brote o yema lateral en la rama */}
        <Path d="M17 3.5l1.5-1" stroke={Colors.secondary} strokeWidth={1.2} strokeLinecap="round" />

        {/* HOJAS DE CORTE BYPASS PROFESIONAL (Acero al carbono) */}
        {/* Cuchilla curva afilada superior */}
        <Path
          d="M10 10c.5-2.5 2.5-5.5 6.5-6.5-1.5 3-1.8 5-2.5 6.5H10z"
          fill={Colors.inkMuted}
          stroke={Colors.ink}
          strokeWidth={1.2}
          strokeLinejoin="round"
        />
        {/* Contra-hoja / yunque de retención curvo */}
        <Path d="M10 10c2-1 4.5 0 6.5 2.5-3 .5-4.8-.5-6.5-2.5z" fill={Colors.ink} />

        {/* PERNO PIVOTE CENTRAL REFORZADO */}
        <Circle cx={10} cy={10} r={1.8} fill="#FFFFFF" stroke={Colors.ink} strokeWidth={1.2} />
        <Circle cx={10} cy={10} r={0.7} fill={Colors.ink} />

        {/* RESORTE HELICOIDAL DE RETORNO */}
        <Path d="M8 12.5c.8.6 1.2 1.5.8 2.2-.4.8-1.5.8-2 1.5" stroke={Colors.inkMuted} strokeWidth={1} strokeLinecap="round" />

        {/* MANGO SUPERIOR ERGONÓMICO ANTIDESLIZANTE */}
        <Path
          d="M10 10l-6.5 7.5c-.8.9-.7 2.2.2 3s2.2.7 3-.2L10 16"
          fill={color}
          stroke={Colors.primaryDark}
          strokeWidth={1.2}
          strokeLinejoin="round"
        />
        <Line x1={5.5} y1={16.5} x2={7} y2={18} stroke={Colors.secondary} strokeWidth={1} strokeLinecap="round" />

        {/* MANGO INFERIOR ERGONÓMICO */}
        <Path
          d="M10 10l-2 8.5c-.2 1.2.6 2.2 1.8 2.4s2.2-.6 2.4-1.8l1.3-6.1"
          fill={secondaryColor}
          stroke={Colors.tertiaryDark}
          strokeWidth={1.2}
          strokeLinejoin="round"
        />
        <Line x1={9.5} y1={16} x2={11.5} y2={16} stroke={Colors.tertiaryFixedDim} strokeWidth={1} strokeLinecap="round" />
      </G>
    </Svg>
  );
}
