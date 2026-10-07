// expo/src/components/illustrations/TracePassportIllustration.tsx
// AGRONEX Enterprise Agritech OS - Ilustración del Pasaporte de Trazabilidad y Exportación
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

export function TracePassportIllustration({
  width = '100%',
  height = 180,
  ...props
}: IllustrationProps) {
  return (
    <Svg
      width={width}
      height={height}
      viewBox="0 0 1920 1080"
      preserveAspectRatio="xMidYMid meet"
      {...props}
    >
      <Defs>
        <LinearGradient id="traceBgGrad" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#F6F7F5" />
          <Stop offset="0.55" stopColor="#EEF5F8" />
          <Stop offset="1" stopColor="#E0F2FE" />
        </LinearGradient>

        <RadialGradient id="globeGrad" cx="0.38" cy="0.32" r="0.85">
          <Stop offset="0" stopColor="#F2FAFE" />
          <Stop offset="0.6" stopColor="#D5ECF9" />
          <Stop offset="1" stopColor="#BBDDF0" />
        </RadialGradient>

        <RadialGradient id="passportGoldSeal" cx="0.36" cy="0.3" r="0.8">
          <Stop offset="0" stopColor="#FFD27A" />
          <Stop offset="0.55" stopColor="#F59E0B" />
          <Stop offset="1" stopColor="#D97E06" />
        </RadialGradient>

        <LinearGradient id="terAGrad" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#49A26D" />
          <Stop offset="1" stopColor="#2C7550" />
        </LinearGradient>

        <LinearGradient id="terBGrad" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#357F50" />
          <Stop offset="1" stopColor="#196040" />
        </LinearGradient>
      </Defs>

      {/* FONDO SUAVE DEL PASAPORTE */}
      <Rect width="1920" height="1080" rx={24} fill="url(#traceBgGrad)" />

      {/* GLOBO TERRÁQUEO DE EXPORTACIÓN */}
      <Circle cx="1520" cy="500" r="400" fill="url(#globeGrad)" stroke="#1D5C7A" strokeWidth={4} />

      {/* MERIDIANOS Y PARALELOS */}
      <G fill="none" stroke="#1D5C7A" strokeOpacity="0.22" strokeWidth={2}>
        <Ellipse cx="1520" cy="500" rx="400" ry="132" />
        <Ellipse cx="1520" cy="500" rx="400" ry="268" />
        <Path d="M1120 500 H 1920" />
        <Ellipse cx="1520" cy="500" rx="132" ry="400" />
        <Ellipse cx="1520" cy="500" rx="268" ry="400" />
        <Path d="M1520 100 V 900" />
      </G>

      {/* RUTAS MARÍTIMAS / AÉREAS DE EXPORTACIÓN DESDE APURÍMAC A MERCADOS GLOBALES */}
      <G fill="none" stroke="#F59E0B" strokeWidth={7} strokeLinecap="round" strokeDasharray="1 26">
        <Path d="M900 916 Q 1180 500 1420 320" />
        <Path d="M900 916 Q 1340 620 1700 420" />
        <Path d="M900 916 Q 1280 900 1620 760" />
        <Path d="M900 916 Q 1080 830 1250 706" />
      </G>

      {/* PUERTOS Y DESTINOS DE LLEGADA DE LA PALTA HASS DE ANDARAPA */}
      <G>
        <Circle cx="1420" cy="320" r="15" fill="#F59E0B" />
        <Circle cx="1420" cy="320" r="15" fill="none" stroke="#FFFFFF" strokeWidth={5} />
        <Circle cx="1700" cy="420" r="15" fill="#F59E0B" />
        <Circle cx="1700" cy="420" r="15" fill="none" stroke="#FFFFFF" strokeWidth={5} />
        <Circle cx="1620" cy="760" r="15" fill="#F59E0B" />
        <Circle cx="1620" cy="760" r="15" fill="none" stroke="#FFFFFF" strokeWidth={5} />
        <Circle cx="1250" cy="706" r="15" fill="#F59E0B" />
        <Circle cx="1250" cy="706" r="15" fill="none" stroke="#FFFFFF" strokeWidth={5} />
      </G>

      {/* TERRAZAS AGRÍCOLAS EN LA BASE */}
      <Path
        d="M0 968 C 320 950 640 982 960 966 C 1280 950 1600 980 1920 962 L1920 1080 L0 1080 Z"
        fill="url(#terAGrad)"
      />
      <Path
        d="M0 968 C 320 950 640 982 960 966 C 1280 950 1600 980 1920 962"
        fill="none"
        stroke="#8FD3A9"
        strokeWidth={4}
        strokeOpacity="0.7"
      />
      <Path
        d="M0 1018 C 360 998 680 1030 1020 1014 C 1360 998 1680 1026 1920 1008 L1920 1080 L0 1080 Z"
        fill="url(#terBGrad)"
      />
      <Path
        d="M0 1062 C 400 1046 720 1074 1060 1060 C 1400 1046 1720 1070 1920 1056 L1920 1080 L0 1080 Z"
        fill="#175534"
      />

      {/* MARCADOR DE ORIGEN GEOGRÁFICO: ANDARAPA, APURÍMAC */}
      <G transform="translate(900,962)">
        <Path d="M0 0 C -30 -38 -40 -58 -40 -78 a40 40 0 1 1 80 0 C 40 -58 30 -38 0 0 Z" fill="#F59E0B" />
        <Circle cx="0" cy="-78" r="16" fill="#FFFFFF" />
      </G>

      {/* TARJETA DEL PASAPORTE DE TRAZABILIDAD DIGITAL */}
      <Rect x="260" y="280" width="580" height="440" rx="26" fill="#FFFFFF" stroke="#1F6B43" strokeWidth={4} />

      {/* CABECERA VERDE DEL PASAPORTE */}
      <Path
        d="M286 280 H 814 a26 26 0 0 1 26 26 V 356 H 260 V 306 a26 26 0 0 1 26 -26 Z"
        fill="#1F6B43"
      />
      <Circle cx="322" cy="318" r="20" fill="#8FD3A9" />
      <Ellipse cx="322" cy="318" rx="9" ry="12" fill="#1F6B43" />
      <Circle cx="770" cy="318" r="5" fill="#8FD3A9" />
      <Circle cx="792" cy="318" r="5" fill="#8FD3A9" />
      <Circle cx="814" cy="318" r="5" fill="#8FD3A9" />

      {/* CÓDIGO QR TÉCNICO OFICIAL CON PATRONES DE BÚSQUEDA */}
      <Rect x="300" y="400" width="169" height="169" fill="#FFFFFF" stroke="#E1E6E2" strokeWidth={3} />

      {/* Buscador QR 1 (Superior Izquierdo) */}
      <G transform="translate(300,400)">
        <Rect x="0" y="0" width="91" height="91" fill="#243E2C" />
        <Rect x="13" y="13" width="65" height="65" fill="#FFFFFF" />
        <Rect x="26" y="26" width="39" height="39" fill="#243E2C" />
      </G>

      {/* Buscador QR 2 (Superior Derecho) */}
      <G transform="translate(378,400)">
        <Rect x="0" y="0" width="91" height="91" fill="#243E2C" />
        <Rect x="13" y="13" width="65" height="65" fill="#FFFFFF" />
        <Rect x="26" y="26" width="39" height="39" fill="#243E2C" />
      </G>

      {/* Buscador QR 3 (Inferior Izquierdo) */}
      <G transform="translate(300,478)">
        <Rect x="0" y="0" width="91" height="91" fill="#243E2C" />
        <Rect x="13" y="13" width="65" height="65" fill="#FFFFFF" />
        <Rect x="26" y="26" width="39" height="39" fill="#243E2C" />
      </G>

      {/* Módulos de datos QR */}
      <G fill="#243E2C">
        <Rect x="391" y="491" width="13" height="13" />
        <Rect x="417" y="491" width="13" height="13" />
        <Rect x="443" y="491" width="13" height="13" />
        <Rect x="391" y="517" width="13" height="13" />
        <Rect x="430" y="517" width="13" height="13" />
        <Rect x="443" y="517" width="13" height="13" />
        <Rect x="391" y="543" width="13" height="13" />
        <Rect x="404" y="543" width="13" height="13" />
        <Rect x="430" y="543" width="13" height="13" />
        <Rect x="417" y="556" width="13" height="13" />
        <Rect x="443" y="556" width="13" height="13" />
      </G>

      {/* LÍNEAS DE METADATOS DEL PASAPORTE (LOTE, PRODUCTOR, VARIEDAD) */}
      <Rect x="500" y="412" width="150" height="16" rx="8" fill="#1F6B43" />
      <Rect x="500" y="446" width="204" height="11" rx="5.5" fill="#C3CEC7" />
      <Rect x="500" y="468" width="180" height="11" rx="5.5" fill="#D3DBD6" />
      <Rect x="500" y="490" width="196" height="11" rx="5.5" fill="#D3DBD6" />

      {/* SELLO DE CALIDAD FITOSANITARIA ANDARAPA */}
      <G transform="translate(766,616)">
        <Circle cx="0" cy="0" r="50" fill="url(#passportGoldSeal)" />
        <Circle cx="0" cy="0" r="50" fill="none" stroke="#FFFFFF" strokeWidth={5} strokeOpacity={0.55} />
        {/* Palta pequeña estilizada */}
        <Ellipse cx="0" cy="0" rx="14" ry="17" fill="#243E2C" />
        <Ellipse cx="-4" cy="-5" rx="6" ry="8" fill="#3C5A42" opacity={0.9} />
      </G>

      {/* ZONA DE LECTURA MECÁNICA INFERIOR (CÓDIGO DE PASAPORTE AGRÍCOLA) */}
      <Rect x="300" y="676" width="500" height="12" rx="3" fill="#243E2C" opacity={0.42} />
      <Rect x="300" y="698" width="500" height="12" rx="3" fill="#243E2C" opacity={0.42} />
    </Svg>
  );
}
