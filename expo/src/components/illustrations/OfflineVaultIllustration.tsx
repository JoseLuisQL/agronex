// expo/src/components/illustrations/OfflineVaultIllustration.tsx
// AGRONEX Enterprise Agritech OS - Ilustración de Bóveda y Persistencia Offline Segura
// Generada con OpenDesign MCP • react-native-svg • Paleta Botánica • Cero Emojis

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

export function OfflineVaultIllustration({
  width = 240,
  height = 180,
  ...props
}: IllustrationProps) {
  return (
    <Svg
      width={width}
      height={height}
      viewBox="0 0 1200 900"
      preserveAspectRatio="xMidYMid meet"
      {...props}
    >
      <Defs>
        <RadialGradient id="vaultBgGrad" cx="0.5" cy="0.42" r="0.75">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="1" stopColor="#EDF3EF" />
        </RadialGradient>

        <LinearGradient id="shieldGrad" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#2E7D52" />
          <Stop offset="1" stopColor="#1B5E3B" />
        </LinearGradient>

        <RadialGradient id="goldGrad" cx="0.38" cy="0.32" r="0.75">
          <Stop offset="0" stopColor="#FFD27A" />
          <Stop offset="0.55" stopColor="#F59E0B" />
          <Stop offset="1" stopColor="#D97E06" />
        </RadialGradient>

        <LinearGradient id="screenGrad" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="1" stopColor="#F1F6F3" />
        </LinearGradient>
      </Defs>

      {/* FONDO CIRCULAR RADIAL */}
      <Rect width="1200" height="900" rx={32} fill="url(#vaultBgGrad)" />

      {/* ONDAS CONCÉNTRICAS DE COBERTURA OFFLINE SEGURA */}
      <G fill="none" stroke="#1F6B43" strokeOpacity="0.12" strokeWidth="3">
        <Circle cx="600" cy="450" r="300" />
        <Circle cx="600" cy="450" r="348" />
        <Circle cx="600" cy="450" r="396" />
      </G>

      {/* ESCUDO PRINCIPAL DE PROTECCIÓN DE DATOS AGRONÉXICOS */}
      <Path
        d="M600 150 L858 258 L858 468 C858 636 742 758 600 828 C458 758 342 636 342 468 L342 258 Z"
        fill="url(#shieldGrad)"
      />
      <Path
        d="M600 150 L858 258 L858 468 C858 636 742 758 600 828 C458 758 342 636 342 468 L342 258 Z"
        fill="none"
        stroke="#8FD3A9"
        strokeWidth="5"
        strokeOpacity="0.55"
      />
      <Path
        d="M600 190 L824 286 L824 468 C824 612 728 720 600 782 C472 720 376 612 376 468 L376 286 Z"
        fill="none"
        stroke="#8FD3A9"
        strokeWidth="2.5"
        strokeOpacity="0.35"
      />

      {/* CANDADO DE BÓVEDA LOCAL CIFRADA (ASYNSTORAGE SEGURO) */}
      <G>
        <Path
          d="M578 234 V220 a22 22 0 0 1 44 0 V234"
          fill="none"
          stroke="#A25700"
          strokeWidth="11"
          strokeLinecap="round"
        />
        <Rect x="566" y="232" width="68" height="52" rx="12" fill="url(#goldGrad)" />
        <Circle cx="600" cy="253" r="7" fill="#A25700" />
        <Rect x="596" y="256" width="8" height="16" rx="4" fill="#A25700" />
      </G>

      {/* SOMBRA BASE DEL TELÉFONO DE CAMPO */}
      <Ellipse cx="600" cy="806" rx="150" ry="22" fill="#175534" opacity="0.18" />

      {/* CHASIS DEL TELÉFONO MÓVIL DEL PRODUCTOR */}
      <Rect x="476" y="296" width="248" height="496" rx="36" fill="#243E2C" />
      <Rect x="489" y="309" width="222" height="470" rx="26" fill="url(#screenGrad)" />
      <Rect x="570" y="322" width="60" height="9" rx="4.5" fill="#243E2C" />

      {/* CABECERA DE LA APP AGRONEX EN PANTALLA */}
      <Rect x="509" y="350" width="182" height="20" rx="10" fill="#1F6B43" />
      <Rect x="521" y="357" width="70" height="6" rx="3" fill="#8FD3A9" />

      {/* FILAS DE REGISTRO EN LA PANTALLA MÓVIL */}
      <G>
        <Circle cx="527" cy="406" r="8" fill="#2E7D52" />
        <Rect x="546" y="398" width="122" height="9" rx="4.5" fill="#C3CEC7" />
        <Rect x="546" y="413" width="78" height="7" rx="3.5" fill="#DBE3DD" />
      </G>
      <G>
        <Circle cx="527" cy="462" r="8" fill="#2E7D52" />
        <Rect x="546" y="454" width="134" height="9" rx="4.5" fill="#C3CEC7" />
        <Rect x="546" y="469" width="96" height="7" rx="3.5" fill="#DBE3DD" />
      </G>
      <G>
        <Circle cx="527" cy="518" r="8" fill="#2E7D52" />
        <Rect x="546" y="510" width="112" height="9" rx="4.5" fill="#C3CEC7" />
        <Rect x="546" y="525" width="64" height="7" rx="3.5" fill="#DBE3DD" />
      </G>

      {/* TARJETA DE CONFIRMACIÓN: 'GUARDADO EN TU CELULAR' */}
      <Rect x="509" y="558" width="182" height="126" rx="16" fill="#E7F2EC" />
      <Circle cx="600" cy="606" r="34" fill="#1F6B43" />
      <Path
        d="M584 606 L595 617 L617 592"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Rect x="540" y="654" width="120" height="9" rx="4.5" fill="#9FC4B0" />
      <Rect x="566" y="670" width="68" height="7" rx="3.5" fill="#BCD8C8" />

      {/* RAMA BOTÁNICA DE PALTO HASS ENVOLVIENDO EL DISPOSITIVO */}
      <Path
        d="M148 812 C 168 630 244 432 424 246"
        fill="none"
        stroke="#6B4E3D"
        strokeWidth="11"
        strokeLinecap="round"
      />

      {/* HOJAS DE PALTO HASS */}
      <G transform="translate(206,646) rotate(-42)">
        <Path d="M0 0 Q 31 -20 62 0 Q 31 20 0 0 Z" fill="#3E8E5A" />
        <Path d="M3 0 L 56 0" stroke="#2A7449" strokeWidth="2.2" />
      </G>
      <G transform="translate(196,556) rotate(142)">
        <Path d="M0 0 Q 28 -18 56 0 Q 28 18 0 0 Z" fill="#3E8E5A" />
        <Path d="M3 0 L 51 0" stroke="#2A7449" strokeWidth="2" />
      </G>
      <G transform="translate(272,470) rotate(-36)">
        <Path d="M0 0 Q 28 -18 56 0 Q 28 18 0 0 Z" fill="#3E8E5A" />
        <Path d="M3 0 L 51 0" stroke="#2A7449" strokeWidth="2" />
      </G>
      <G transform="translate(362,318) rotate(-30)">
        <Path d="M0 0 Q 24 -15 48 0 Q 24 15 0 0 Z" fill="#3E8E5A" />
        <Path d="M3 0 L 44 0" stroke="#2A7449" strokeWidth="1.8" />
      </G>

      {/* FRUTO DE PALTO HASS ADHERIDO A LA RAMA */}
      <G transform="translate(252,516)">
        <Ellipse cx="0" cy="0" rx="22" ry="28" fill="#243E2C" />
        <Ellipse cx="-7" cy="-8" rx="9" ry="13" fill="#3C5A42" opacity="0.85" />
        <Path d="M0 -28 q 3 -10 12 -13" stroke="#6B4E3D" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      </G>

      {/* ICONO VECTORIAL DE MODO SIN CONEXIÓN (NUBE PROTEGIDA) */}
      <Path
        d="M216 218 a26 26 0 0 1 -3 -52 a36 36 0 0 1 68 -10 a28 28 0 0 1 33 26 a22 22 0 0 1 -5 36 Z"
        fill="#E0F2FE"
        stroke="#1D5C7A"
        strokeWidth="5"
      />
      <Path d="M192 156 L 306 246" stroke="#1D5C7A" strokeWidth="9" strokeLinecap="round" />

      {/* SELLO DE TRANQUILIDAD Y CALIDAD ANDINA AGRONEX */}
      <Circle cx="902" cy="694" r="96" fill="url(#goldGrad)" />
      <Circle cx="902" cy="694" r="96" fill="none" stroke="#FFFFFF" strokeWidth="6" strokeOpacity="0.55" />
      <Path
        d="M856 694 L888 726 L954 658"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="16"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
