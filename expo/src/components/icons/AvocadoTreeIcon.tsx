// expo/src/components/icons/AvocadoTreeIcon.tsx
// AGRONEX Enterprise Agritech OS - Iconografía Agronómica Vectorial
// Árbol de Palto Hass Robusto con Frutos Colgando • Andarapa, Apurímac
// react-native-svg • Paleta Botánica • Cero Emojis

import React from 'react';
import Svg, { Path, G } from 'react-native-svg';
import { Colors } from '../../theme/colors';
import type { IconProps } from './types';

export function AvocadoTreeIcon({
  size = 24,
  color = Colors.primary,
  secondaryColor = Colors.tertiary,
  ...props
}: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" {...props}>
      <G>
        {/* Base de suelo y horizonte de cultivo */}
        <Path d="M2 21.5h20" stroke={Colors.ink} strokeWidth={1.5} strokeLinecap="round" />
        <Path d="M4 20.5c2.4-.6 5-.9 8-.9s5.6.3 8 .9" stroke={Colors.secondary} strokeWidth={1.2} strokeLinecap="round" />

        {/* Tronco leñoso robusto y bifurcación agronómica */}
        <Path d="M12 20.5v-6.5" stroke={Colors.ink} strokeWidth={2.2} strokeLinecap="round" />
        <Path d="M12 15c-1.2-1.2-2.8-2.2-4.5-2.8" stroke={Colors.ink} strokeWidth={1.8} strokeLinecap="round" />
        <Path d="M12 14.5c1.2-1.2 2.8-2.2 4.5-2.8" stroke={Colors.ink} strokeWidth={1.8} strokeLinecap="round" />

        {/* Copa principal de Palto Hass (Canopia densa multilobulada) */}
        <Path
          d="M12 2.5c-2.4 0-4.3 1.4-4.9 3.3-1.6.3-2.9 1.6-3 3.3 0 1.1.5 2.1 1.4 2.8.2 1.6 1.6 2.9 3.2 3 .8 0 1.5-.3 2.1-.7.6.5 1.3.7 2.2.7 1.6 0 3-1.3 3.2-3 .9-.6 1.4-1.7 1.4-2.8 0-1.7-1.3-3.1-3-3.3-.6-1.9-2.5-3.3-4.6-3.3z"
          fill={color}
          stroke={Colors.primaryDark}
          strokeWidth={1.2}
          strokeLinejoin="round"
        />

        {/* Estrato interior de follaje con contraste botánico */}
        <Path d="M8.5 7.5c1-.8 2.2-1.3 3.5-1.3s2.5.5 3.5 1.3" stroke={Colors.secondary} strokeWidth={1.2} strokeLinecap="round" />
        <Path d="M7 11.5c1.2-.6 2.5-1 4-1" stroke={Colors.secondary} strokeWidth={1} strokeLinecap="round" />

        {/* Fruto 1: Palta Hass colgando izquierda */}
        <Path d="M7.8 11.8v1.2" stroke={Colors.ink} strokeWidth={0.8} strokeLinecap="round" />
        <Path
          d="M7.8 13c-.8 0-1.3.6-1.3 1.3 0 1 .6 1.7 1.3 1.7s1.3-.7 1.3-1.7c0-.7-.5-1.3-1.3-1.3z"
          fill={secondaryColor}
          stroke={Colors.primaryDark}
          strokeWidth={0.7}
        />

        {/* Fruto 2: Palta Hass colgando derecha */}
        <Path d="M16.2 11.8v1.2" stroke={Colors.ink} strokeWidth={0.8} strokeLinecap="round" />
        <Path
          d="M16.2 13c-.8 0-1.3.6-1.3 1.3 0 1 .6 1.7 1.3 1.7s1.3-.7 1.3-1.7c0-.7-.5-1.3-1.3-1.3z"
          fill={secondaryColor}
          stroke={Colors.primaryDark}
          strokeWidth={0.7}
        />

        {/* Fruto 3: Palta Hass madurando en copa central */}
        <Path d="M12 7.8v1" stroke={Colors.ink} strokeWidth={0.8} strokeLinecap="round" />
        <Path
          d="M12 8.8c-.7 0-1.1.5-1.1 1.1 0 .8.5 1.4 1.1 1.4s1.1-.6 1.1-1.4c0-.6-.4-1.1-1.1-1.1z"
          fill={secondaryColor}
          stroke={Colors.primaryDark}
          strokeWidth={0.7}
        />
      </G>
    </Svg>
  );
}
