// expo/src/components/icons/QrPassportIcon.tsx
// AGRONEX Enterprise Agritech OS - Iconografía Agronómica Vectorial
// Código QR de Trazabilidad Enmarcado con Sello de Origen Andarapa
// RN-01 Tokens Inmutables • react-native-svg • Cero Emojis

import React from 'react';
import Svg, { Path, Circle, Rect, G } from 'react-native-svg';
import { Colors } from '../../theme/colors';
import type { IconProps } from './types';

export function QrPassportIcon({
  size = 24,
  color = Colors.primary,
  secondaryColor = Colors.tertiary,
  ...props
}: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" {...props}>
      <G>
        {/* MARCO ÓPTICO DEL VISOR DE ESCANEO */}
        {/* Esquina Superior Izquierda */}
        <Path d="M2 6V4a2 2 0 0 1 2-2h2" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
        {/* Esquina Superior Derecha */}
        <Path d="M18 2h2a2 2 0 0 1 2 2v2" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
        {/* Esquina Inferior Izquierda */}
        <Path d="M2 18v2a2 2 0 0 0 2 2h2" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
        {/* Esquina Inferior Derecha */}
        <Path d="M18 22h2a2 2 0 0 0 2-2v-2" stroke={color} strokeWidth={1.6} strokeLinecap="round" />

        {/* MATRIZ DE CÓDIGO QR DE TRAZABILIDAD (Módulos ISO/IEC 18004) */}
        {/* Patrón de posición superior izquierdo (Finder Eye 1) */}
        <Rect x={4} y={4} width={4} height={4} rx={0.5} stroke={Colors.ink} strokeWidth={1.1} fill="none" />
        <Rect x={5.2} y={5.2} width={1.6} height={1.6} rx={0.2} fill={Colors.ink} />

        {/* Patrón de posición superior derecho (Finder Eye 2) */}
        <Rect x={15} y={4} width={4} height={4} rx={0.5} stroke={Colors.ink} strokeWidth={1.1} fill="none" />
        <Rect x={16.2} y={5.2} width={1.6} height={1.6} rx={0.2} fill={Colors.ink} />

        {/* Patrón de posición inferior izquierdo (Finder Eye 3) */}
        <Rect x={4} y={15} width={4} height={4} rx={0.5} stroke={Colors.ink} strokeWidth={1.1} fill="none" />
        <Rect x={5.2} y={16.2} width={1.6} height={1.6} rx={0.2} fill={Colors.ink} />

        {/* Módulos de datos y temporización */}
        <Rect x={9.5} y={4.5} width={1.2} height={1.2} rx={0.2} fill={Colors.ink} />
        <Rect x={12} y={5.5} width={1.2} height={1.2} rx={0.2} fill={Colors.ink} />
        <Rect x={9.5} y={8} width={1.2} height={1.2} rx={0.2} fill={Colors.ink} />
        <Rect x={11.5} y={9.5} width={1.2} height={1.2} rx={0.2} fill={Colors.ink} />
        <Rect x={4.5} y={10.5} width={1.2} height={1.2} rx={0.2} fill={Colors.ink} />
        <Rect x={7} y={11.5} width={1.2} height={1.2} rx={0.2} fill={Colors.ink} />
        <Rect x={10} y={13} width={1.2} height={1.2} rx={0.2} fill={Colors.ink} />

        {/* SELLO FITOSANITARIO DE ORIGEN ANDARAPA (Passport Seal 2,850 msnm) */}
        {/* Anillo exterior del sello de denominación */}
        <Circle cx={16.5} cy={16.5} r={4.6} fill={secondaryColor} stroke={Colors.tertiaryDark} strokeWidth={0.8} />
        <Circle cx={16.5} cy={16.5} r={3.7} fill="#FFFFFF" />

        {/* Cordillera de Andarapa en el sello (Altitud y Terroir) */}
        <Path d="M14 18.2l1.6-2.4 1 1.2 1.3-1.8 1.5 3h-5.4z" fill={color} />
        {/* Sol andino sobre el nevado */}
        <Circle cx={16.5} cy={14.3} r={0.6} fill={secondaryColor} />
      </G>
    </Svg>
  );
}
