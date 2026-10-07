// expo/src/components/illustrations/LaborSuccessBadge.tsx
// AGRONEX Enterprise Agritech OS - Emblema Oficial de Labor de Campo Guardada con Éxito
// Generado con OpenDesign MCP • react-native-svg • Paleta Botánica • Cero Emojis

import React from 'react';
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Stop,
  Rect,
  Path,
  Circle,
  Ellipse,
  G,
} from 'react-native-svg';
import type { IllustrationProps } from './types';

export function LaborSuccessBadge({
  width = 160,
  height = 160,
  ...props
}: IllustrationProps) {
  return (
    <Svg
      width={width}
      height={height}
      viewBox="0 0 1080 1080"
      preserveAspectRatio="xMidYMid meet"
      {...props}
    >
      <Defs>
        <RadialGradient id="badgePlateGrad" cx="0.5" cy="0.4" r="0.7">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="1" stopColor="#F1F5F2" />
        </RadialGradient>

        <RadialGradient id="badgeAvoGrad" cx="0.36" cy="0.3" r="0.8">
          <Stop offset="0" stopColor="#2E5A3C" />
          <Stop offset="1" stopColor="#1E3526" />
        </RadialGradient>

        <RadialGradient id="badgeCheckGrad" cx="0.38" cy="0.3" r="0.8">
          <Stop offset="0" stopColor="#FFD27A" />
          <Stop offset="0.55" stopColor="#F59E0B" />
          <Stop offset="1" stopColor="#D97E06" />
        </RadialGradient>

        <LinearGradient id="badgeCrateGrad" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#9A7A62" />
          <Stop offset="1" stopColor="#6B4E3D" />
        </LinearGradient>
      </Defs>

      {/* PLACA CIRCULAR EXTERIOR */}
      <Circle cx={540} cy={540} r={470} fill="url(#badgePlateGrad)" />
      <Circle cx={540} cy={540} r={470} fill="none" stroke="#1F6B43" strokeWidth={9} />
      <Circle
        cx={540}
        cy={540}
        r={432}
        fill="none"
        stroke="#A25700"
        strokeWidth={3}
        strokeOpacity={0.5}
        strokeDasharray="4 16"
        strokeLinecap="round"
      />
      <Circle
        cx={540}
        cy={540}
        r={404}
        fill="none"
        stroke="#1F6B43"
        strokeWidth={2}
        strokeOpacity={0.18}
      />

      {/* DESTELLO SUPERIOR DE CALIDAD AGRÍCOLA */}
      <G>
        <Circle cx={540} cy={170} r={36} fill="url(#badgeCheckGrad)" />
        <G stroke="#F59E0B" strokeWidth={7} strokeLinecap="round">
          <Path d="M540 106 V 118" />
          <Path d="M540 222 V 234" />
          <Path d="M476 170 H 488" />
          <Path d="M592 170 H 604" />
          <Path d="M495 125 L 503 133" />
          <Path d="M577 207 L 585 215" />
          <Path d="M585 125 L 577 133" />
          <Path d="M503 207 L 495 215" />
        </G>
      </G>

      {/* GUIRNALDA DE LAURELES BOTÁNICOS */}
      <G stroke="#1F6B43" strokeWidth={9} fill="none" strokeLinecap="round">
        <Path d="M300 792 C 232 692 240 542 330 432" />
        <Path d="M780 792 C 848 692 840 542 750 432" />
      </G>

      {/* HOJAS DE LAUREL IZQUIERDA */}
      <G transform="translate(268,742) rotate(-118) scale(0.86)">
        <Path d="M0 0 Q 30 -18 60 0 Q 30 18 0 0 Z" fill="#1F6B43" />
        <Path d="M3 0 L 53 0" stroke="#154F31" strokeWidth={2.5} />
      </G>
      <G transform="translate(246,652) rotate(-92) scale(0.9)">
        <Path d="M0 0 Q 30 -18 60 0 Q 30 18 0 0 Z" fill="#1F6B43" />
        <Path d="M3 0 L 53 0" stroke="#154F31" strokeWidth={2.5} />
      </G>
      <G transform="translate(250,556) rotate(-72) scale(0.9)">
        <Path d="M0 0 Q 30 -18 60 0 Q 30 18 0 0 Z" fill="#1F6B43" />
        <Path d="M3 0 L 53 0" stroke="#154F31" strokeWidth={2.5} />
      </G>
      <G transform="translate(282,470) rotate(-52) scale(0.86)">
        <Path d="M0 0 Q 30 -18 60 0 Q 30 18 0 0 Z" fill="#1F6B43" />
        <Path d="M3 0 L 53 0" stroke="#154F31" strokeWidth={2.5} />
      </G>

      {/* HOJAS DE LAUREL DERECHA */}
      <G transform="translate(812,742) rotate(118) scale(0.86)">
        <Path d="M0 0 Q 30 -18 60 0 Q 30 18 0 0 Z" fill="#1F6B43" />
        <Path d="M3 0 L 53 0" stroke="#154F31" strokeWidth={2.5} />
      </G>
      <G transform="translate(834,652) rotate(92) scale(0.9)">
        <Path d="M0 0 Q 30 -18 60 0 Q 30 18 0 0 Z" fill="#1F6B43" />
        <Path d="M3 0 L 53 0" stroke="#154F31" strokeWidth={2.5} />
      </G>
      <G transform="translate(830,556) rotate(72) scale(0.9)">
        <Path d="M0 0 Q 30 -18 60 0 Q 30 18 0 0 Z" fill="#1F6B43" />
        <Path d="M3 0 L 53 0" stroke="#154F31" strokeWidth={2.5} />
      </G>
      <G transform="translate(798,470) rotate(52) scale(0.86)">
        <Path d="M0 0 Q 30 -18 60 0 Q 30 18 0 0 Z" fill="#1F6B43" />
        <Path d="M3 0 L 53 0" stroke="#154F31" strokeWidth={2.5} />
      </G>

      {/* SOMBRA INFERIOR DE LA JABA */}
      <Ellipse cx={540} cy={812} rx={196} ry={26} fill="#175534" opacity="0.16" />

      {/* JABA COSECHERA CON PALTAS HASS */}
      <G>
        {/* Hojas superiores */}
        <G transform="translate(430,522) rotate(-142) scale(0.9)">
          <Path d="M0 0 Q 32 -21 64 0 Q 32 21 0 0 Z" fill="#3E8E5A" />
          <Path d="M3 0 L 57 0" stroke="#2A7449" strokeWidth={2.5} />
        </G>
        <G transform="translate(660,516) rotate(-38) scale(0.9)">
          <Path d="M0 0 Q 32 -21 64 0 Q 32 21 0 0 Z" fill="#3E8E5A" />
          <Path d="M3 0 L 57 0" stroke="#2A7449" strokeWidth={2.5} />
        </G>

        {/* Paltas Hass seleccionadas de exportación */}
        <G transform="translate(452,616) scale(0.94)">
          <Ellipse cx={0} cy={0} rx={46} ry={56} fill="url(#badgeAvoGrad)" />
          <Ellipse cx={-14} cy={-18} rx={18} ry={26} fill="#3C5A42" opacity={0.9} />
        </G>
        <G transform="translate(540,628) scale(1.0)">
          <Ellipse cx={0} cy={0} rx={46} ry={56} fill="url(#badgeAvoGrad)" />
          <Ellipse cx={-14} cy={-18} rx={18} ry={26} fill="#3C5A42" opacity={0.9} />
        </G>
        <G transform="translate(630,616) scale(0.94)">
          <Ellipse cx={0} cy={0} rx={46} ry={56} fill="url(#badgeAvoGrad)" />
          <Ellipse cx={-14} cy={-18} rx={18} ry={26} fill="#3C5A42" opacity={0.9} />
        </G>
        <G transform="translate(496,552) scale(0.98)">
          <Ellipse cx={0} cy={0} rx={46} ry={56} fill="url(#badgeAvoGrad)" />
          <Ellipse cx={-14} cy={-18} rx={18} ry={26} fill="#3C5A42" opacity={0.9} />
        </G>
        <G transform="translate(588,548) scale(0.98)">
          <Ellipse cx={0} cy={0} rx={46} ry={56} fill="url(#badgeAvoGrad)" />
          <Ellipse cx={-14} cy={-18} rx={18} ry={26} fill="#3C5A42" opacity={0.9} />
        </G>
        <G transform="translate(542,506) scale(0.92)">
          <Ellipse cx={0} cy={0} rx={46} ry={56} fill="url(#badgeAvoGrad)" />
          <Ellipse cx={-14} cy={-18} rx={18} ry={26} fill="#3C5A42" opacity={0.9} />
        </G>

        {/* Estructura de la Jaba de Cosecha */}
        <Rect x={366} y={596} width={348} height={34} rx={9} fill="#573F31" />
        <Rect x={374} y={626} width={332} height={176} rx={12} fill="url(#badgeCrateGrad)" />
        <G stroke="#573F31" strokeWidth={6} strokeLinecap="round">
          <Path d="M420 636 V 792" />
          <Path d="M480 636 V 792" />
          <Path d="M540 636 V 792" />
          <Path d="M600 636 V 792" />
          <Path d="M660 636 V 792" />
        </G>
        <Rect x={374} y={626} width={332} height={176} rx={12} fill="none" stroke="#573F31" strokeWidth={6} />
        <Rect x={360} y={596} width={18} height={206} rx={8} fill="#573F31" />
        <Rect x={702} y={596} width={18} height={206} rx={8} fill="#573F31" />
      </G>

      {/* SELLO DORADO DE LABOR GUARDADA CON ÉXITO */}
      <Circle cx={792} cy={792} r={106} fill="url(#badgeCheckGrad)" />
      <Circle cx={792} cy={792} r={106} fill="none" stroke="#FFFFFF" strokeWidth={7} strokeOpacity={0.6} />
      <Path
        d="M742 792 L778 828 L848 754"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth={18}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
