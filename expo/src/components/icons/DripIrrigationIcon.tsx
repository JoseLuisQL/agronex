// expo/src/components/icons/DripIrrigationIcon.tsx
// AGRONEX Enterprise Agritech OS - Iconografía Agronómica Vectorial
// Manguera de Riego por Goteo Técnico con Gota Nítida e Infiltración
// react-native-svg • Paleta Botánica • Cero Emojis

import React from 'react';
import Svg, { Path, Circle, Rect, Line, G } from 'react-native-svg';
import { Colors } from '../../theme/colors';
import type { IconProps } from './types';

export function DripIrrigationIcon({
  size = 24,
  color = Colors.primary,
  secondaryColor = Colors.info,
  ...props
}: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" {...props}>
      <G>
        {/* TUBERÍA LATERAL DE RIEGO POR GOTEO */}
        {/* Manguera horizontal principal de polietileno */}
        <Rect x={1} y={4.5} width={22} height={3} rx={0.8} fill={Colors.ink} />
        {/* Anillos de refuerzo estructural */}
        <Line x1={4} y1={4.5} x2={4} y2={8} stroke={Colors.inkMuted} strokeWidth={1.2} />
        <Line x1={20} y1={4.5} x2={20} y2={8} stroke={Colors.inkMuted} strokeWidth={1.2} />
        <Line x1={1} y1={6} x2={23} y2={6} stroke={Colors.secondary} strokeWidth={0.7} strokeDasharray="1 1" />

        {/* GOTERO AUTOCOMPENSADO INTEGRADO */}
        <Path d="M9.5 7.5h5v2.2a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1V7.5z" fill={color} stroke={Colors.primaryDark} strokeWidth={0.8} />
        {/* Boquilla emisora de precisión */}
        <Circle cx={12} cy={11.2} r={0.7} fill={Colors.ink} />

        {/* GOTA NÍTIDA DE AGUA EN DESCARGA CONTROLADA */}
        <Path
          d="M12 12.5c-1 1.5-2.8 3.5-2.8 5.2a2.8 2.8 0 0 0 5.6 0c0-1.7-1.8-3.7-2.8-5.2z"
          fill={secondaryColor}
          stroke={Colors.primaryDark}
          strokeWidth={0.8}
        />
        {/* Brillo especular de pureza hídrica */}
        <Path d="M11 15.5a1.2 1.2 0 0 1 1.2-1.2" stroke="#FFFFFF" strokeWidth={0.8} strokeLinecap="round" />

        {/* BULBO HÚMEDO Y ESTRATO RADICULAR */}
        <Path d="M7 20.5c1.5-.7 3.2-1 5-1s3.5.3 5 1" stroke={Colors.secondary} strokeWidth={1.2} strokeLinecap="round" />
        <Path d="M9.5 22c.8-.4 1.6-.5 2.5-.5s1.7.1 2.5.5" stroke={Colors.tertiary} strokeWidth={1.2} strokeLinecap="round" />
        {/* Raicilla absorbente activa */}
        <Path d="M12 20v2.5m0-1.2c-.8.5-1.5 1-2 1.2m2-1.2c.8.5 1.5 1 2 1.2" stroke={color} strokeWidth={0.9} strokeLinecap="round" />
      </G>
    </Svg>
  );
}
