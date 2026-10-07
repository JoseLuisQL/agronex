// expo/src/components/icons/types.ts
// AGRONEX Enterprise Agritech OS - Definiciones de Tipos de Iconografía
// react-native-svg • Paleta Botánica • Cero Emojis

import type { SvgProps } from 'react-native-svg';

export interface IconProps extends SvgProps {
  /** Tamaño del icono en píxeles (ancho y alto). Default: 24 */
  size?: number;
  /** Color principal botánico. Default: Colors.primary (#1F6B43) */
  color?: string;
  /** Color secundario agronómico. Default: Colors.tertiary (#A25700) */
  secondaryColor?: string;
}
