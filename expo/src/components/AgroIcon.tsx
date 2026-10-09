// expo/src/components/AgroIcon.tsx
// Componente Oficial de Iconografía Agrícola Profesional - AGRONEX Enterprise Agritech OS
// Renderizado de imágenes PNG transparentes de alta resolución (Palto Hass Andarapa)
// Cero emojis • Rendimiento nativo sin parpadeo

import React from 'react';
import {
  Image,
  StyleSheet,
  type ImageStyle,
  type StyleProp,
  type DimensionValue,
} from 'react-native';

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

export const AGRO_ICON_SOURCES: Record<AgroIconName, any> = {
  cosecha: require('../../assets/icons/cosecha.png'),
  riego: require('../../assets/icons/riego.png'),
  fertilizacion: require('../../assets/icons/fertilizacion.png'),
  poda: require('../../assets/icons/poda.png'),
  sanidad: require('../../assets/icons/sanidad.png'),
  postcosecha: require('../../assets/icons/postcosecha.png'),
  insumos: require('../../assets/icons/insumos.png'),
  arbol_palto: require('../../assets/icons/arbol_palto.png'),
  palta_fruto: require('../../assets/icons/palta_fruto.png'),
  parcela: require('../../assets/icons/parcela.png'),
  lote_qr: require('../../assets/icons/lote_qr.png'),
  productor: require('../../assets/icons/productor.png'),
  investigacion: require('../../assets/icons/investigacion.png'),
  offline_sync: require('../../assets/icons/offline_sync.png'),
};

export interface AgroIconProps {
  name: AgroIconName | string;
  size?: number;
  width?: DimensionValue;
  height?: DimensionValue;
  style?: StyleProp<ImageStyle>;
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

export function AgroIcon({
  name,
  size = 32,
  width,
  height,
  style,
}: AgroIconProps) {
  const iconKey = normalizeIconName(name);
  const source = AGRO_ICON_SOURCES[iconKey] || AGRO_ICON_SOURCES.palta_fruto;

  const finalWidth = width !== undefined ? width : size;
  const finalHeight = height !== undefined ? height : size;

  return (
    <Image
      source={source}
      style={[
        {
          width: finalWidth,
          height: finalHeight,
        },
        style,
      ]}
      resizeMode="contain"
      accessibilityRole="image"
      accessibilityLabel={`Icono ${iconKey}`}
    />
  );
}
