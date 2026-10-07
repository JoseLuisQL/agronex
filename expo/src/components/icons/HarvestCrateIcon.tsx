// expo/src/components/icons/HarvestCrateIcon.tsx
// AGRONEX Enterprise Agritech OS - Iconografía Agronómica Vectorial
// Jaba Cosechera de 20kg con Paltas Seleccionadas para Exportación
// react-native-svg • Paleta Botánica • Cero Emojis

import React from 'react';
import Svg, { Path, Circle, Rect, Line, Text as SvgText, G } from 'react-native-svg';
import { Colors } from '../../theme/colors';
import type { IconProps } from './types';

export function HarvestCrateIcon({
  size = 24,
  color = Colors.tertiary,
  secondaryColor = Colors.primary,
  ...props
}: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" {...props}>
      <G>
        {/* PALTAS SELECCIONADAS DENTRO DE LA JABA (Cúmulo superior) */}
        {/* Palta 1 (Izquierda) */}
        <Path
          d="M4 10.5c-.5-2.2 1-4 2.8-4 1.5 0 2.5 1.2 2.2 3.5-.2.5-.5.5-.5.5H4z"
          fill={secondaryColor}
          stroke={Colors.primaryDark}
          strokeWidth={0.8}
        />
        <Circle cx={5.8} cy={8.2} r={0.8} fill={Colors.secondary} />

        {/* Palta 2 (Centro) */}
        <Path
          d="M8.5 9c0-3 1.6-4.5 3.5-4.5s3.5 1.5 3.5 4.5c0 .5-.4.5-.5.5h-6c-.3 0-.5 0-.5-.5z"
          fill={secondaryColor}
          stroke={Colors.primaryDark}
          strokeWidth={0.8}
        />
        <Path d="M12 4.5V3" stroke={Colors.ink} strokeWidth={1} strokeLinecap="round" />
        <Circle cx={12} cy={7.2} r={1.1} fill={Colors.secondary} />

        {/* Palta 3 (Derecha) */}
        <Path
          d="M15 10c-.3-2.3.7-3.5 2.2-3.5 1.8 0 3.3 1.8 2.8 4 0 0-.2 0-.5-.5h-4.5z"
          fill={secondaryColor}
          stroke={Colors.primaryDark}
          strokeWidth={0.8}
        />
        <Circle cx={17.2} cy={8.2} r={0.8} fill={Colors.secondary} />

        {/* CUERPO DE LA JABA COSECHERA PLÁSTICA DE 20 KG */}
        {/* Borde superior reforzado de apilamiento */}
        <Rect x={2} y={9.5} width={20} height={2.5} rx={0.8} fill={color} stroke={Colors.ink} strokeWidth={1.2} />

        {/* Pared trapezoidal de la jaba */}
        <Path
          d="M3 12l1 9.5c.1.6.5 1 1.1 1h13.8c.6 0 1-.4 1.1-1l1-9.5H3z"
          fill={color}
          stroke={Colors.ink}
          strokeWidth={1.2}
          strokeLinejoin="round"
        />

        {/* Ranura de agarre / Asa ergonómica central */}
        <Rect x={9.5} y={13.2} width={5} height={2} rx={0.8} fill={Colors.ink} />

        {/* Ranuras verticales de ventilación técnica de campo */}
        <Line x1={5.5} y1={16.5} x2={5.5} y2={20.5} stroke={Colors.tertiaryDark} strokeWidth={1.2} strokeLinecap="round" />
        <Line x1={8} y1={16.5} x2={8} y2={20.5} stroke={Colors.tertiaryDark} strokeWidth={1.2} strokeLinecap="round" />
        <Line x1={10.5} y1={16.5} x2={10.5} y2={20.5} stroke={Colors.tertiaryDark} strokeWidth={1.2} strokeLinecap="round" />
        <Line x1={13.5} y1={16.5} x2={13.5} y2={20.5} stroke={Colors.tertiaryDark} strokeWidth={1.2} strokeLinecap="round" />
        <Line x1={16} y1={16.5} x2={16} y2={20.5} stroke={Colors.tertiaryDark} strokeWidth={1.2} strokeLinecap="round" />
        <Line x1={18.5} y1={16.5} x2={18.5} y2={20.5} stroke={Colors.tertiaryDark} strokeWidth={1.2} strokeLinecap="round" />

        {/* Marca técnica de capacidad estampada: 20 KG */}
        <SvgText
          x={12}
          y={12.3}
          fontSize="2"
          fontWeight="900"
          fill="#FFFFFF"
          textAnchor="middle"
          letterSpacing="0.2"
        >
          20 KG
        </SvgText>
      </G>
    </Svg>
  );
}
