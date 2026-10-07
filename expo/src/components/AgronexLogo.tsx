// expo/src/components/AgronexLogo.tsx
// Logotipo Oficial e Isotipo de Marca AGRONEX
// Enterprise Agritech Design System - OpenDesign BrandKit Specification
// Renderizado nativo vectorial con react-native-svg • Accesibilidad WCAG AA • Cero Emojis

import React from 'react';
import { View, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import Svg, {
  Path,
  Circle,
  Line,
  Ellipse,
  Defs,
  LinearGradient,
  Stop,
  G,
  Text as SvgText,
  TSpan,
} from 'react-native-svg';
import { Colors } from '../theme/colors';

export type LogoVariant = 'horizontal' | 'symbol' | 'badge';
export type LogoTheme = 'light' | 'dark';

export interface AgronexLogoProps {
  variant?: LogoVariant;
  theme?: LogoTheme;
  height?: number;
  width?: number;
  style?: StyleProp<ViewStyle>;
  showTagline?: boolean;
}

export function AgronexLogo({
  variant = 'horizontal',
  theme = 'light',
  height,
  width,
  style,
  showTagline = true,
}: AgronexLogoProps) {
  const isDark = theme === 'dark';

  if (variant === 'symbol') {
    const size = width || height || 44;
    return (
      <View
        style={[styles.container, style]}
        accessible
        accessibilityRole="image"
        accessibilityLabel="Isotipo oficial de AGRONEX: Palto Hass y Trazabilidad Andina"
      >
        <Svg width={size} height={size} viewBox="0 0 200 200">
          <Defs>
            <LinearGradient id="symHassGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={isDark ? '#143322' : '#1B3626'} />
              <stop offset="60%" stopColor={isDark ? '#235237' : '#2B563D'} />
              <stop offset="100%" stopColor={isDark ? '#3A7A52' : '#3A7550'} />
            </LinearGradient>
            <LinearGradient id="symSeedGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F3B23F" />
              <stop offset="100%" stopColor="#C97E1C" />
            </LinearGradient>
            <LinearGradient id="symLeafGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#5FE291" />
              <stop offset="100%" stopColor="#2B563D" />
            </LinearGradient>
          </Defs>

          {/* Marco Hexagonal de Andenería y Red */}
          <Path
            d="M 100 10 L 175 52 L 175 148 L 100 190 L 25 148 L 25 52 Z"
            fill={isDark ? '#0C2014' : '#0F2417'}
            stroke="#2B563D"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          {/* Curvas de nivel topográficas de Andarapa */}
          <Path
            d="M 35 135 Q 100 165 165 135"
            fill="none"
            stroke="#1E442F"
            strokeWidth="2"
            strokeDasharray="3 3"
          />
          <Path
            d="M 45 110 Q 100 135 155 110"
            fill="none"
            stroke="#2B563D"
            strokeWidth="1.8"
          />

          {/* Silueta de Palta Hass en Crecimiento */}
          <Path
            d="M 100 35 C 130 55 145 90 142 125 C 138 160 115 175 100 175 C 85 175 62 160 58 125 C 55 90 70 55 100 35 Z"
            fill="url(#symHassGrad)"
            stroke="#5FE291"
            strokeWidth="2"
          />

          {/* Semilla Central (Oro Andino) */}
          <Ellipse cx="100" cy="128" rx="24" ry="28" fill="url(#symSeedGrad)" stroke="#FFE8B5" strokeWidth="1.5" />
          <Ellipse cx="94" cy="120" rx="8" ry="11" fill="#FFF4D4" opacity="0.45" />

          {/* Hoja de Brote Tecnológico */}
          <Path
            d="M 100 35 C 112 18 135 22 140 38 C 130 46 115 44 100 35 Z"
            fill="url(#symLeafGrad)"
            stroke="#FFFFFF"
            strokeWidth="1"
          />

          {/* Nodos de Trazabilidad QR */}
          <Circle cx="150" cy="65" r="4" fill="#5FE291" />
          <Line x1="130" y1="55" x2="150" y2="65" stroke="#5FE291" strokeWidth="1.5" />

          <Circle cx="160" cy="100" r="5" fill="#5FE291" />
          <Circle cx="160" cy="100" r="2.5" fill={isDark ? '#0C2014' : '#0F2417'} />
          <Line x1="140" y1="95" x2="160" y2="100" stroke="#5FE291" strokeWidth="1.5" />

          <Circle cx="148" cy="140" r="4" fill="#5FE291" />
          <Line x1="132" y1="135" x2="148" y2="140" stroke="#5FE291" strokeWidth="1.5" />
        </Svg>
      </View>
    );
  }

  // Horizontal Full Logo
  const targetHeight = height || 46;
  const targetWidth = width || (showTagline ? targetHeight * 3.4 : targetHeight * 2.8);

  const wordmarkColor = isDark ? '#FFFFFF' : '#132E1F';
  const nexColor = isDark ? '#5FE291' : Colors.primary;
  const subtitleColor = isDark ? '#A8D6B7' : Colors.primaryDark;
  const originColor = isDark ? '#6EA582' : '#6A8272';
  const dividerColor = isDark ? '#255437' : '#D1E4D6';

  return (
    <View
      style={[styles.container, style]}
      accessible
      accessibilityRole="image"
      accessibilityLabel="Logotipo completo de AGRONEX: Trazabilidad y Gestión Agrícola de Palto Hass"
    >
      <Svg
        width={targetWidth}
        height={targetHeight}
        viewBox={showTagline ? '0 0 540 160' : '0 0 460 110'}
      >
        <Defs>
          <LinearGradient id="hzHassGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={isDark ? '#143322' : '#1B3626'} />
            <stop offset="60%" stopColor={isDark ? '#235237' : '#2B563D'} />
            <stop offset="100%" stopColor={isDark ? '#3A7A52' : '#3A7550'} />
          </LinearGradient>
          <LinearGradient id="hzSeedGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F3B23F" />
            <stop offset="100%" stopColor="#C97E1C" />
          </LinearGradient>
          <LinearGradient id="hzLeafGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#5FE291" />
            <stop offset="100%" stopColor="#2B563D" />
          </LinearGradient>
        </Defs>

        {/* Isotipo a la izquierda */}
        <G transform="translate(0, 0)">
          <Path
            d="M 60 5 L 105 31 L 105 89 L 60 115 L 15 89 L 15 31 Z"
            fill={isDark ? '#0C2014' : '#0F2417'}
            stroke="#2B563D"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <Path
            d="M 21 82 Q 60 100 99 82"
            fill="none"
            stroke="#1E442F"
            strokeWidth="1.4"
            strokeDasharray="2 2"
          />
          <Path
            d="M 27 67 Q 60 82 93 67"
            fill="none"
            stroke="#2B563D"
            strokeWidth="1.2"
          />
          <Path
            d="M 60 21 C 78 33 87 54 85 75 C 83 96 69 105 60 105 C 51 105 37 96 35 75 C 33 54 42 33 60 21 Z"
            fill="url(#hzHassGrad)"
            stroke="#5FE291"
            strokeWidth="1.4"
          />
          <Ellipse cx="60" cy="77" rx="14" ry="17" fill="url(#hzSeedGrad)" stroke="#FFE8B5" strokeWidth="1" />
          <Ellipse cx="56" cy="72" rx="5" ry="6" fill="#FFF4D4" opacity="0.45" />
          <Path
            d="M 60 21 C 67 11 81 13 84 23 C 78 28 69 26 60 21 Z"
            fill="url(#hzLeafGrad)"
            stroke="#FFFFFF"
            strokeWidth="0.8"
          />
          <Circle cx="90" cy="39" r="2.5" fill="#5FE291" />
          <Line x1="78" y1="33" x2="90" y2="39" stroke="#5FE291" strokeWidth="1" />
          <Circle cx="96" cy="60" r="3" fill="#5FE291" />
          <Line x1="84" y1="57" x2="96" y2="60" stroke="#5FE291" strokeWidth="1" />
          <Circle cx="89" cy="84" r="2.5" fill="#5FE291" />
          <Line x1="79" y1="81" x2="89" y2="84" stroke="#5FE291" strokeWidth="1" />
        </G>

        {/* Tipografía Oficial */}
        <G transform="translate(125, 0)">
          <SvgText
            x="0"
            y="54"
            fontFamily="System"
            fontWeight="900"
            fontSize="52"
            fill={wordmarkColor}
            letterSpacing={2}
          >
            AGRO
            <TSpan fill={nexColor}>NEX</TSpan>
          </SvgText>

          <Circle cx="258" cy="28" r="5" fill="#5FE291" />
          <Circle cx="258" cy="28" r="2.5" fill={isDark ? '#0A1810' : '#132E1F'} />

          <Line x1="2" y1="68" x2="270" y2="68" stroke={dividerColor} strokeWidth="1.5" />
          <Line x1="2" y1="68" x2="80" y2="68" stroke="#5FE291" strokeWidth="2" />

          {showTagline && (
            <>
              <SvgText
                x="2"
                y="88"
                fontFamily="System"
                fontWeight="700"
                fontSize="12"
                fill={subtitleColor}
                letterSpacing={1}
              >
                TRAZABILIDAD & GESTIÓN AGRÍCOLA
              </SvgText>
              <SvgText
                x="2"
                y="106"
                fontFamily="System"
                fontWeight="500"
                fontSize="10"
                fill={originColor}
                letterSpacing={0.8}
              >
                PALTO HASS • ANDARAPA, APURÍMAC
              </SvgText>
            </>
          )}
        </G>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
