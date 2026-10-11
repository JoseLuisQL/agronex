// expo/src/components/AgronexLogo.tsx
// Identidad Corporativa Oficial Minimalista y Simétrica - AGRONEX
// Variantes: 'principal' (Vertical), 'horizontal' (Panorámico), 'symbol' / 'favicon' (Isotipo 1:1)
// Diseño 100% simétrico, sin contenedor de fondo y sin textos secundarios sobrecargados.

import React from 'react';
import { View, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import Svg, { Path, G, Text as SvgText, TSpan } from 'react-native-svg';
import { Fonts } from '../theme/tokens';

export type LogoVariant = 'principal' | 'vertical' | 'horizontal' | 'symbol' | 'favicon' | 'badge';
export type LogoTheme = 'light' | 'dark';

export interface AgronexLogoProps {
  variant?: LogoVariant;
  theme?: LogoTheme;
  height?: number;
  width?: number;
  style?: StyleProp<ViewStyle>;
  showTagline?: boolean;
}

function SymmetricalMark({ isDark }: { isDark: boolean }) {
  const dropLeft = isDark ? '#187A41' : '#0B4F28';
  const dropRight = isDark ? '#116634' : '#084220';
  const amberCore = isDark ? '#F59E0B' : '#D4820A';
  const leftWing = isDark ? '#25A25A' : '#0D6835';
  const rightWing = isDark ? '#34D399' : '#118243';

  return (
    <>
      {/* Gota Botánica Central Simétrica (Dos Tonos Forestales) */}
      <Path d="M 100 20 L 66 84 C 72 99 85 106 100 106 Z" fill={dropLeft} />
      <Path d="M 100 20 L 134 84 C 128 99 115 106 100 106 Z" fill={dropRight} />

      {/* Núcleo Ámbar Minimalista Central (Nexus Point) */}
      <Path d="M 82 111 Q 100 118 118 111 Q 105 135 100 162 Q 95 135 82 111 Z" fill={amberCore} />

      {/* Ala Botánica Izquierda Simétrica */}
      <G>
        <Path
          d="M 27 64 C 58 85 86 125 92 182 C 50 160 27 126 27 86 Z"
          stroke={leftWing}
          strokeWidth="11"
          strokeLinejoin="miter"
          strokeMiterlimit="10"
          fill="none"
        />
        <Path
          d="M 43 95 C 58 115 72 140 78 166"
          stroke={leftWing}
          strokeWidth="10"
          strokeLinecap="round"
          fill="none"
        />
        <Path d="M 29 115 L 59 124" stroke={leftWing} strokeWidth="9.5" strokeLinecap="round" />
        <Path d="M 41 144 L 71 151" stroke={leftWing} strokeWidth="9.5" strokeLinecap="round" />
      </G>

      {/* Ala Botánica Derecha Simétrica (Espejo Exacto) */}
      <G transform="translate(200, 0) scale(-1, 1)">
        <Path
          d="M 27 64 C 58 85 86 125 92 182 C 50 160 27 126 27 86 Z"
          stroke={rightWing}
          strokeWidth="11"
          strokeLinejoin="miter"
          strokeMiterlimit="10"
          fill="none"
        />
        <Path
          d="M 43 95 C 58 115 72 140 78 166"
          stroke={rightWing}
          strokeWidth="10"
          strokeLinecap="round"
          fill="none"
        />
        <Path d="M 29 115 L 59 124" stroke={rightWing} strokeWidth="9.5" strokeLinecap="round" />
        <Path d="M 41 144 L 71 151" stroke={rightWing} strokeWidth="9.5" strokeLinecap="round" />
      </G>
    </>
  );
}

export function AgronexLogo({
  variant = 'horizontal',
  theme = 'light',
  height,
  width,
  style,
}: AgronexLogoProps) {
  const isDark = theme === 'dark';
  const wordmarkAgro = isDark ? '#FFFFFF' : '#0A2414';
  const wordmarkNex = isDark ? '#34D399' : '#118243';

  // 1. FAVICON & ISOTIPO 1:1 MINIMALISTA SIMÉTRICO (SIN FONDO)
  if (variant === 'symbol' || variant === 'favicon' || variant === 'badge') {
    const size = width || height || 40;
    return (
      <View
        style={[styles.container, style]}
        accessible
        accessibilityRole="image"
        accessibilityLabel="Isotipo oficial de AGRONEX"
      >
        <Svg width={size} height={size} viewBox="0 0 200 200" fill="none">
          <SymmetricalMark isDark={isDark} />
        </Svg>
      </View>
    );
  }

  // 2. LOGO PRINCIPAL VERTICAL (ISOTIPO SIMÉTRICO + WORDMARK AGRONEX)
  if (variant === 'principal' || variant === 'vertical') {
    const viewWidth = 320;
    const viewHeight = 258;
    const targetHeight = height || 124;
    const targetWidth = width || Math.round(targetHeight * (viewWidth / viewHeight));

    return (
      <View
        style={[styles.container, style]}
        accessible
        accessibilityRole="image"
        accessibilityLabel="Logo principal de AGRONEX"
      >
        <Svg width={targetWidth} height={targetHeight} viewBox={`0 0 ${viewWidth} ${viewHeight}`} fill="none">
          <G transform="translate(60, 0)">
            <SymmetricalMark isDark={isDark} />
          </G>
          <SvgText
            x="160"
            y="242"
            textAnchor="middle"
            fontFamily={Fonts.heading}
            fontSize="46"
            fontWeight="900"
            letterSpacing={2}
            fill={wordmarkAgro}
          >
            AGRO
            <TSpan fill={wordmarkNex}>NEX</TSpan>
          </SvgText>
        </Svg>
      </View>
    );
  }

  // 3. LOGO HORIZONTAL (ISOTIPO SIMÉTRICO A LA IZQUIERDA + WORDMARK AGRONEX A LA DERECHA)
  const viewWidth = 510;
  const viewHeight = 140;
  const targetHeight = height || 40;
  const targetWidth = width || Math.round(targetHeight * (viewWidth / viewHeight));

  return (
    <View
      style={[styles.container, style]}
      accessible
      accessibilityRole="image"
      accessibilityLabel="Logotipo horizontal de AGRONEX"
    >
      <Svg width={targetWidth} height={targetHeight} viewBox={`0 0 ${viewWidth} ${viewHeight}`} fill="none">
        <G transform="translate(4, -12) scale(0.82)">
          <SymmetricalMark isDark={isDark} />
        </G>
        <SvgText
          x="168"
          y="92"
          fontFamily={Fonts.heading}
          fontWeight="900"
          fontSize="60"
          letterSpacing={2.5}
          fill={wordmarkAgro}
        >
          AGRO
          <TSpan fill={wordmarkNex}>NEX</TSpan>
        </SvgText>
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
