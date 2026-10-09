// expo/src/components/icons/types.ts
// AGRONEX Enterprise Agritech OS - Definiciones de Tipos de Iconografía
// Vectorial Lucide • Paleta Botánica • Trazo Constante 1.5 • Cero Emojis

import type { StyleProp, ViewStyle } from 'react-native';
import type { ThemeColors } from '../../theme/colors';

export interface IconProps {
  /** Tamaño del icono en píxeles. Default: 24 */
  size?: number;
  /** Color principal botánico. Clave de ThemeColors o código hexadecimal. */
  color?: keyof ThemeColors | string;
  /** Color secundario agronómico para compatibilidad */
  secondaryColor?: string;
  /** Grosor de línea constante. Default: 1.5 */
  strokeWidth?: number;
  /** Estilos de layout o contenedor */
  style?: StyleProp<ViewStyle>;
}
