// expo/src/components/icons/BiolFertilizerIcon.tsx
// AGRONEX Enterprise Agritech OS - Iconografía Agronómica Vectorial
// Abono Orgánico / Biol con Hoja Botánica y Contenedor Técnico
// react-native-svg • Paleta Botánica • Cero Emojis

import React from 'react';
import Svg, { Path, Circle, Rect, Line, G } from 'react-native-svg';
import { Colors } from '../../theme/colors';
import type { IconProps } from './types';

export function BiolFertilizerIcon({
  size = 24,
  color = Colors.primary,
  secondaryColor = Colors.tertiary,
  ...props
}: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" {...props}>
      <G>
        {/* TAPA Y ASA DEL BIDÓN TÉCNICO DE FERMENTACIÓN */}
        {/* Tapa roscada superior */}
        <Rect x={9.5} y={2} width={5} height={2} rx={0.5} fill={Colors.ink} />
        {/* Cuello del contenedor */}
        <Rect x={10.5} y={4} width={3} height={1.5} fill={Colors.inkMuted} />
        {/* Asa de transporte técnico */}
        <Path d="M7 5.5h10a1.5 1.5 0 0 1 1.5 1.5v.5H5.5V7A1.5 1.5 0 0 1 7 5.5z" fill={Colors.ink} />

        {/* CUERPO DEL CONTENEDOR DE BIOL */}
        <Rect x={4.5} y={7} width={15} height={14.5} rx={1.8} fill={Colors.tertiarySoft} stroke={Colors.ink} strokeWidth={1.3} />

        {/* Nivel de líquido orgánico fermentado (Biol activo) */}
        <Path d="M5.2 12c1.2-.5 2.5-.5 3.8 0s2.6.5 3.8 0 2.5-.5 3.8 0 2.6.5 2.6.5v8.5H5.2V12z" fill={secondaryColor} />

        {/* Graduación volumétrica técnica lateral */}
        <Line x1={6} y1={9.5} x2={8} y2={9.5} stroke={Colors.ink} strokeWidth={0.9} strokeLinecap="round" />
        <Line x1={6} y1={12.5} x2={8} y2={12.5} stroke="#FFFFFF" strokeWidth={0.9} strokeLinecap="round" />
        <Line x1={6} y1={15.5} x2={8} y2={15.5} stroke="#FFFFFF" strokeWidth={0.9} strokeLinecap="round" />
        <Line x1={6} y1={18.5} x2={8} y2={18.5} stroke="#FFFFFF" strokeWidth={0.9} strokeLinecap="round" />

        {/* Microburbujas de fermentación anaeróbica activa */}
        <Circle cx={16.5} cy={14} r={0.6} fill={Colors.tertiarySoft} />
        <Circle cx={15} cy={16.5} r={0.8} fill={Colors.tertiarySoft} />
        <Circle cx={17.2} cy={18} r={0.5} fill={Colors.tertiarySoft} />

        {/* HOJA BOTÁNICA EMBLEMÁTICA DE BIOL ECOLÓGICO */}
        <Path
          d="M12.5 10c2.5-2.2 5.5-1.5 5.5-1.5s.5 3-1.8 5.5c-2.4 2.5-4.7 3-4.7 3s-.3-2.5 1-7z"
          fill={color}
          stroke={Colors.primaryDark}
          strokeWidth={1}
        />
        {/* Nervadura central de la hoja */}
        <Path d="M11.5 17c1-1.5 2.8-3.5 6.5-8.5" stroke={Colors.primarySoft} strokeWidth={0.9} strokeLinecap="round" />
      </G>
    </Svg>
  );
}
