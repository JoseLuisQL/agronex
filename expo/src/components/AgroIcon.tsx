// expo/src/components/AgroIcon.tsx
// Componente Oficial de Iconografía Agrícola Profesional - AGRONEX Enterprise Agritech OS
// Envoltorio sobre Icon (Lucide React Native con strokeWidth constante 1.5)
// Cero emojis • Reemplazo total de bitmaps PNG por glifos vectoriales nítidos

import React from 'react';
import {
  type StyleProp,
  type ViewStyle,
  type DimensionValue,
} from 'react-native';
import { Icon, type SemanticIconName } from '../theme/icons';
import { type ThemeColors } from '../theme/colors';

export type AgroIconName =
  | 'cosecha'
  | 'riego'
  | 'fertilizacion'
  | 'poda'
  | 'sanidad'
  | 'postcosecha'
  | 'insumos'
  | 'arbol_palto'
  | 'palta_fruto'
  | 'parcela'
  | 'lote_qr'
  | 'productor'
  | 'investigacion'
  | 'offline_sync';

export interface AgroIconProps {
  name: AgroIconName | string;
  size?: number;
  width?: DimensionValue;
  height?: DimensionValue;
  color?: keyof ThemeColors | string;
  strokeWidth?: number;
  style?: StyleProp<ViewStyle>;
}

export function normalizeIconName(raw: string): AgroIconName {
  const norm = raw.toLowerCase().trim();
  switch (norm) {
    case 'cosecha':
      return 'cosecha';
    case 'riego':
      return 'riego';
    case 'fertilizacion':
    case 'fertilización':
      return 'fertilizacion';
    case 'poda':
      return 'poda';
    case 'sanidad':
    case 'fitosanitario':
      return 'sanidad';
    case 'postcosecha':
      return 'postcosecha';
    case 'insumos':
    case 'aplicacion_insumos':
    case 'aplicación_insumos':
      return 'insumos';
    case 'arbol_palto':
    case 'arbol':
    case 'árbol':
      return 'arbol_palto';
    case 'palta_fruto':
    case 'palta':
    case 'fruto':
      return 'palta_fruto';
    case 'parcela':
    case 'parcelas':
      return 'parcela';
    case 'lote_qr':
    case 'qr':
    case 'lote':
      return 'lote_qr';
    case 'productor':
    case 'productores':
      return 'productor';
    case 'investigacion':
    case 'investigación':
    case 'spss':
      return 'investigacion';
    case 'offline_sync':
    case 'offline':
    case 'sync':
      return 'offline_sync';
    default:
      return 'palta_fruto';
  }
}

// Mapeo semántico de colores agronómicos por defecto para cada labor
export const AGRO_DEFAULT_COLORS: Record<AgroIconName, keyof ThemeColors> = {
  cosecha: 'harvest',
  riego: 'irrigation',
  fertilizacion: 'fertilizacion',
  poda: 'pruning',
  sanidad: 'danger',
  postcosecha: 'postcosecha',
  insumos: 'fertilizacion',
  arbol_palto: 'primary',
  palta_fruto: 'primary',
  parcela: 'primary',
  lote_qr: 'primary',
  productor: 'primary',
  investigacion: 'info',
  offline_sync: 'primary',
};

export function AgroIcon({
  name,
  size = 32,
  width,
  height,
  color,
  strokeWidth = 1.5,
  style,
}: AgroIconProps) {
  const normalizedKey = normalizeIconName(name);
  const finalSize = typeof width === 'number' ? width : typeof height === 'number' ? height : size;
  const resolvedColor = color ?? AGRO_DEFAULT_COLORS[normalizedKey] ?? 'primary';

  return (
    <Icon
      name={normalizedKey as SemanticIconName}
      size={finalSize}
      color={resolvedColor}
      strokeWidth={strokeWidth}
      style={style}
      accessibilityLabel={`Icono ${normalizedKey}`}
    />
  );
}
