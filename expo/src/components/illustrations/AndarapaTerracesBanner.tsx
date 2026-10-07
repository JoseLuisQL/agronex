// expo/src/components/illustrations/AndarapaTerracesBanner.tsx
// AGRONEX Enterprise Agritech OS - Ilustración Panorámica de Terrazas de Andarapa
// Generada con OpenDesign MCP • react-native-svg • Paleta Andina • Cero Emojis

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

export function AndarapaTerracesBanner({
  width = '100%',
  height = 180,
  ...props
}: IllustrationProps) {
  return (
    <Svg
      width={width}
      height={height}
      viewBox="0 0 1920 1080"
      preserveAspectRatio="xMidYMid slice"
      {...props}
    >
      <Defs>
        <LinearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#E0F2FE" />
          <Stop offset="0.45" stopColor="#EEF6F3" />
          <Stop offset="1" stopColor="#F6F7F5" />
        </LinearGradient>

        <RadialGradient id="sunGlowGrad" cx="0.5" cy="0.5" r="0.5">
          <Stop offset="0" stopColor="#F59E0B" stopOpacity="0.5" />
          <Stop offset="0.45" stopColor="#F59E0B" stopOpacity="0.16" />
          <Stop offset="1" stopColor="#F59E0B" stopOpacity="0" />
        </RadialGradient>

        <RadialGradient id="sunCoreGrad" cx="0.42" cy="0.4" r="0.62">
          <Stop offset="0" stopColor="#FFE1A3" />
          <Stop offset="0.55" stopColor="#F59E0B" />
          <Stop offset="1" stopColor="#D97E06" />
        </RadialGradient>

        <LinearGradient id="farRangeGrad" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#93735C" />
          <Stop offset="1" stopColor="#6B4E3D" />
        </LinearGradient>

        <LinearGradient id="midRangeGrad" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#7C5B47" />
          <Stop offset="1" stopColor="#573F31" />
        </LinearGradient>

        <LinearGradient id="ter1Grad" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#49A26D" />
          <Stop offset="1" stopColor="#2C7550" />
        </LinearGradient>

        <LinearGradient id="ter2Grad" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#3E8E5A" />
          <Stop offset="1" stopColor="#1F6B43" />
        </LinearGradient>

        <LinearGradient id="ter3Grad" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#357F50" />
          <Stop offset="1" stopColor="#196040" />
        </LinearGradient>

        <RadialGradient id="canopyGrad" cx="0.38" cy="0.32" r="0.75">
          <Stop offset="0" stopColor="#5CAE7A" />
          <Stop offset="1" stopColor="#2A7449" />
        </RadialGradient>

        <LinearGradient id="hazeGrad" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#F6F7F5" stopOpacity="0" />
          <Stop offset="1" stopColor="#F6F7F5" stopOpacity="0.85" />
        </LinearGradient>
      </Defs>

      {/* CIELO ANDINO */}
      <Rect width="1920" height="1080" fill="url(#skyGrad)" />

      {/* CURVAS TÉCNICAS DE NIVEL TOPOGRÁFICO DE ANDARAPA (2,800 m s.n.m.) */}
      <G fill="none" stroke="#1D5C7A" strokeOpacity="0.08" strokeWidth="2">
        <Path d="M-40 210 C 420 150 900 260 1400 200 C 1700 165 1850 210 1960 190" />
        <Path d="M-40 300 C 440 240 920 350 1440 290 C 1740 255 1870 300 1960 280" />
        <Path d="M-40 390 C 460 330 940 440 1480 380 C 1780 345 1890 390 1960 370" />
      </G>

      {/* SOL DE COSECHA DORADO */}
      <Circle cx="1430" cy="270" r="330" fill="url(#sunGlowGrad)" />
      <Circle cx="1430" cy="270" r="112" fill="url(#sunCoreGrad)" />

      {/* CÓNDORES ANDINOS / AVES DE VALLE INTERANDINO */}
      <G fill="none" stroke="#1D5C7A" strokeOpacity="0.5" strokeWidth="3" strokeLinecap="round">
        <Path d="M760 300 q 16 -14 32 0 q 16 -14 32 0" />
        <Path d="M862 250 q 12 -10 24 0 q 12 -10 24 0" />
        <Path d="M700 362 q 10 -9 20 0 q 10 -9 20 0" />
      </G>

      {/* CORDILLERA LEJANA CON PICOS NEVADOS */}
      <Path
        d="M0 560 L150 400 L300 486 L470 336 L640 470 L820 372 L1000 500 L1180 356 L1360 474 L1540 392 L1720 484 L1920 408 L1920 620 L0 620 Z"
        fill="url(#farRangeGrad)"
      />
      <G fill="#FFFFFF" opacity="0.9">
        <Path d="M470 336 L520 386 L498 380 L480 392 L458 378 L436 386 Z" />
        <Path d="M1180 356 L1226 402 L1206 396 L1188 408 L1170 396 L1152 402 Z" />
        <Path d="M150 400 L196 446 L176 440 L158 452 L140 440 L122 446 Z" />
        <Path d="M1540 392 L1582 434 L1564 428 L1548 440 L1530 428 L1514 434 Z" />
      </G>

      {/* CORDILLERA MEDIA */}
      <Path
        d="M0 620 L190 478 L360 560 L560 436 L760 544 L960 458 L1160 550 L1380 462 L1600 556 L1820 490 L1920 544 L1920 680 L0 680 Z"
        fill="url(#midRangeGrad)"
      />

      {/* BRUMA MATINAL DEL VALLE */}
      <Rect x="0" y="470" width="1920" height="190" fill="url(#hazeGrad)" />

      {/* TERRAZA 1 - HUERTO SUPERIOR */}
      <Path
        d="M0 654 C 320 632 640 672 960 652 C 1280 632 1600 668 1920 648 L1920 1080 L0 1080 Z"
        fill="url(#ter1Grad)"
      />
      <Path
        d="M0 654 C 320 632 640 672 960 652 C 1280 632 1600 668 1920 648"
        fill="none"
        stroke="#8FD3A9"
        strokeWidth="4"
        strokeOpacity="0.8"
      />
      {/* LÍNEA DE RIEGO POR GOTEO TECNIFICADO */}
      <Path
        d="M0 672 C 320 650 640 690 960 670 C 1280 650 1600 686 1920 666"
        fill="none"
        stroke="#1D5C7A"
        strokeWidth="2.5"
        strokeOpacity="0.45"
      />

      {/* TERRAZA 2 */}
      <Path
        d="M0 718 C 340 694 660 736 1000 716 C 1340 694 1660 732 1920 712 L1920 1080 L0 1080 Z"
        fill="url(#ter2Grad)"
      />
      <Path
        d="M0 718 C 340 694 660 736 1000 716 C 1340 694 1660 732 1920 712"
        fill="none"
        stroke="#8FD3A9"
        strokeWidth="4"
        strokeOpacity="0.75"
      />
      <Path
        d="M0 738 C 340 714 660 756 1000 736 C 1340 714 1660 752 1920 732"
        fill="none"
        stroke="#1D5C7A"
        strokeWidth="2.5"
        strokeOpacity="0.45"
      />

      {/* TERRAZA 3 */}
      <Path
        d="M0 784 C 360 758 680 802 1020 782 C 1360 758 1680 798 1920 778 L1920 1080 L0 1080 Z"
        fill="url(#ter3Grad)"
      />
      <Path
        d="M0 784 C 360 758 680 802 1020 782 C 1360 758 1680 798 1920 778"
        fill="none"
        stroke="#8FD3A9"
        strokeWidth="4"
        strokeOpacity="0.7"
      />
      <Path
        d="M0 804 C 360 778 680 822 1020 802 C 1360 778 1680 818 1920 798"
        fill="none"
        stroke="#1D5C7A"
        strokeWidth="2.5"
        strokeOpacity="0.45"
      />

      {/* TERRAZA 4 */}
      <Path
        d="M0 852 C 380 824 700 870 1040 848 C 1380 824 1700 866 1920 844 L1920 1080 L0 1080 Z"
        fill="url(#ter1Grad)"
      />
      <Path
        d="M0 852 C 380 824 700 870 1040 848 C 1380 824 1700 866 1920 844"
        fill="none"
        stroke="#8FD3A9"
        strokeWidth="4"
        strokeOpacity="0.65"
      />

      {/* TERRAZA 5 */}
      <Path
        d="M0 924 C 400 894 720 942 1060 920 C 1400 894 1720 938 1920 916 L1920 1080 L0 1080 Z"
        fill="url(#ter2Grad)"
      />
      <Path
        d="M0 924 C 400 894 720 942 1060 920 C 1400 894 1720 938 1920 916"
        fill="none"
        stroke="#8FD3A9"
        strokeWidth="4"
        strokeOpacity="0.6"
      />
      <Path
        d="M0 946 C 400 916 720 964 1060 942 C 1400 916 1720 960 1920 938"
        fill="none"
        stroke="#1D5C7A"
        strokeWidth="3"
        strokeOpacity="0.4"
      />

      {/* TERRAZA 6 Y SUELO INFERIOR */}
      <Path
        d="M0 998 C 420 966 740 1016 1080 994 C 1420 966 1740 1012 1920 990 L1920 1080 L0 1080 Z"
        fill="url(#ter3Grad)"
      />
      <Path
        d="M0 1068 C 440 1040 760 1084 1100 1064 C 1440 1040 1760 1082 1920 1060 L1920 1080 L0 1080 Z"
        fill="#175534"
      />

      {/* HUERTOS DE PALTO HASS EN PRIMER PLANO (Árboles robustos con follaje y frutos oscuros) */}
      <G>
        {/* Árbol primer plano izquierda */}
        <Ellipse cx="130" cy="1074" rx="70" ry="60" fill="url(#canopyGrad)" />
        <Ellipse cx="60" cy="1060" rx="46" ry="38" fill="#2E7D52" />
        <Ellipse cx="200" cy="1060" rx="46" ry="38" fill="#2E7D52" />
        <Ellipse cx="130" cy="1020" rx="42" ry="34" fill="#3E8E5A" />
        <Circle cx="100" cy="1058" r="7" fill="#243E2C" />
        <Circle cx="160" cy="1076" r="7" fill="#243E2C" />
        <Circle cx="176" cy="1038" r="7" fill="#243E2C" />
        <Circle cx="92" cy="1024" r="7" fill="#243E2C" />
        <Rect x="126" y="1052" width="9" height="34" rx="3" fill="#6B4E3D" />

        {/* Árbol primer plano derecha */}
        <Ellipse cx="1795" cy="1074" rx="78" ry="64" fill="url(#canopyGrad)" />
        <Ellipse cx="1718" cy="1058" rx="48" ry="38" fill="#2E7D52" />
        <Ellipse cx="1870" cy="1058" rx="48" ry="38" fill="#2E7D52" />
        <Ellipse cx="1795" cy="1014" rx="44" ry="34" fill="#3E8E5A" />
        <Circle cx="1760" cy="1056" r="7" fill="#243E2C" />
        <Circle cx="1830" cy="1078" r="7" fill="#243E2C" />
        <Circle cx="1844" cy="1036" r="7" fill="#243E2C" />
        <Circle cx="1752" cy="1020" r="7" fill="#243E2C" />
        <Rect x="1791" y="1050" width="9" height="34" rx="3" fill="#6B4E3D" />
      </G>
    </Svg>
  );
}
