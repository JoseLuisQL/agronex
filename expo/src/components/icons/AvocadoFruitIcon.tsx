// expo/src/components/icons/AvocadoFruitIcon.tsx
// AGRONEX Enterprise Agritech OS - Iconografía Agronómica Vectorial
// Palta Hass Entera y en Corte Transversal Mostrando Pulpa y Semilla
// Calidad Exportación (RN-03 Materia Seca >= 21.5%) • Cero Emojis

import React from 'react';
import Svg, { Path, Circle, G } from 'react-native-svg';
import { Colors } from '../../theme/colors';
import type { IconProps } from './types';

export function AvocadoFruitIcon({
  size = 24,
  color = Colors.primary,
  secondaryColor = Colors.tertiary,
  ...props
}: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" {...props}>
      <G>
        {/* PALTA ENTERA (Izquierda, fondo) */}
        {/* Pedúnculo leñoso de cosecha */}
        <Path d="M6 3.5c.5.8.8 1.8.8 2.8" stroke={Colors.ink} strokeWidth={1.4} strokeLinecap="round" />

        {/* Silueta periforme de Palta Hass entera */}
        <Path
          d="M6.8 6.3c-1.8 1.2-3.8 3.5-3.8 7.2 0 3.6 2.4 6.5 5.5 6.5 2.8 0 4.5-2.2 4.5-5 0-2.8-1.5-4.8-2.7-6.2-.8-.9-1.9-2.2-2.5-2.6-.3-.2-.7-.2-1 .1z"
          fill={color}
          stroke={Colors.primaryDark}
          strokeWidth={1.3}
          strokeLinejoin="round"
        />

        {/* Textura rugosa característica de epidermis Hass */}
        <Circle cx={5.2} cy={11.5} r={0.4} fill={Colors.primaryDark} />
        <Circle cx={7} cy={10} r={0.4} fill={Colors.primaryDark} />
        <Circle cx={5.8} cy={14} r={0.4} fill={Colors.primaryDark} />
        <Circle cx={7.8} cy={16} r={0.4} fill={Colors.primaryDark} />
        <Circle cx={4.5} cy={15.8} r={0.4} fill={Colors.primaryDark} />

        {/* PALTA EN CORTE TRANSVERSAL (Derecha, primer plano) */}
        {/* Piel exterior oscura */}
        <Path
          d="M16.5 4.5c-1.6 0-3 1.5-3.6 3.6-.8 2.5-1.4 4.5-1.4 6.4 0 3.6 2.2 6.5 5 6.5s5-2.9 5-6.5c0-1.9-.6-3.9-1.4-6.4-.6-2.1-2-3.6-3.6-3.6z"
          fill={Colors.primaryDark}
          stroke={Colors.ink}
          strokeWidth={1.3}
          strokeLinejoin="round"
        />

        {/* Pulpa canopia periférica */}
        <Path
          d="M16.5 5.7c-1.3 0-2.4 1.3-2.9 3.1-.7 2.2-1.2 3.9-1.2 5.7 0 3 1.8 5.3 4.1 5.3s4.1-2.3 4.1-5.3c0-1.8-.5-3.5-1.2-5.7-.5-1.8-1.6-3.1-2.9-3.1z"
          fill={Colors.secondary}
        />

        {/* Pulpa cremosa central (alto contenido lipídico) */}
        <Path
          d="M16.5 7.2c-1 0-1.8 1-2.2 2.4-.6 1.8-.9 3.1-.9 4.6 0 2.4 1.4 4.1 3.1 4.1s3.1-1.7 3.1-4.1c0-1.5-.3-2.8-.9-4.6-.4-1.4-1.2-2.4-2.2-2.4z"
          fill={Colors.primarySoft}
        />

        {/* Semilla / Hueso esférico de palto (Ámbar mineral) */}
        <Circle cx={16.5} cy={14.8} r={2.5} fill={secondaryColor} stroke={Colors.tertiaryDark} strokeWidth={0.8} />

        {/* Brillo especular en semilla */}
        <Path d="M15.5 13.8a1.5 1.5 0 0 1 1.6-.4" stroke={Colors.tertiaryFixedDim} strokeWidth={0.7} strokeLinecap="round" />
      </G>
    </Svg>
  );
}
