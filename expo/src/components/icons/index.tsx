// expo/src/components/icons/index.ts
// AGRONEX Enterprise Agritech OS - Colección Oficial de Iconos Agrícolas Profesionales
// Palto Hass y Labores de Campo de Andarapa, Apurímac • Lucide Vectorial • Trazo Constante 1.5 • Cero Emojis

import React from 'react';
import { Icon } from '../../theme/icons';
import type { IconProps } from './types';

export * from './types';

export function AvocadoFruitIcon({ size = 24, color = 'primary', strokeWidth = 1.5, style }: IconProps) {
  return <Icon name="palta_fruto" size={size} color={color} strokeWidth={strokeWidth} style={style} />;
}

export function AvocadoTreeIcon({ size = 24, color = 'primary', strokeWidth = 1.5, style }: IconProps) {
  return <Icon name="arbol_palto" size={size} color={color} strokeWidth={strokeWidth} style={style} />;
}

export function HarvestCrateIcon({ size = 24, color = 'harvest', strokeWidth = 1.5, style }: IconProps) {
  return <Icon name="cosecha" size={size} color={color} strokeWidth={strokeWidth} style={style} />;
}

export function DripIrrigationIcon({ size = 24, color = 'irrigation', strokeWidth = 1.5, style }: IconProps) {
  return <Icon name="riego" size={size} color={color} strokeWidth={strokeWidth} style={style} />;
}

export function BiolFertilizerIcon({ size = 24, color = 'fertilizacion', strokeWidth = 1.5, style }: IconProps) {
  return <Icon name="fertilizacion" size={size} color={color} strokeWidth={strokeWidth} style={style} />;
}

export function PruningShearsIcon({ size = 24, color = 'pruning', strokeWidth = 1.5, style }: IconProps) {
  return <Icon name="poda" size={size} color={color} strokeWidth={strokeWidth} style={style} />;
}

export function PestInspectionIcon({ size = 24, color = 'danger', strokeWidth = 1.5, style }: IconProps) {
  return <Icon name="sanidad" size={size} color={color} strokeWidth={strokeWidth} style={style} />;
}

export function OfflineShieldIcon({ size = 24, color = 'primary', strokeWidth = 1.5, style }: IconProps) {
  return <Icon name="sync" size={size} color={color} strokeWidth={strokeWidth} style={style} />;
}

export function QrPassportIcon({ size = 24, color = 'primary', strokeWidth = 1.5, style }: IconProps) {
  return <Icon name="lote_qr" size={size} color={color} strokeWidth={strokeWidth} style={style} />;
}

export function PostcosechaIcon({ size = 24, color = 'postcosecha', strokeWidth = 1.5, style }: IconProps) {
  return <Icon name="postcosecha" size={size} color={color} strokeWidth={strokeWidth} style={style} />;
}

export function InsumosIcon({ size = 24, color = 'fertilizacion', strokeWidth = 1.5, style }: IconProps) {
  return <Icon name="insumos" size={size} color={color} strokeWidth={strokeWidth} style={style} />;
}

export function ParcelaIcon({ size = 24, color = 'primary', strokeWidth = 1.5, style }: IconProps) {
  return <Icon name="parcela" size={size} color={color} strokeWidth={strokeWidth} style={style} />;
}

export function ProductorIcon({ size = 24, color = 'primary', strokeWidth = 1.5, style }: IconProps) {
  return <Icon name="productor" size={size} color={color} strokeWidth={strokeWidth} style={style} />;
}

export function InvestigacionIcon({ size = 24, color = 'info', strokeWidth = 1.5, style }: IconProps) {
  return <Icon name="investigacion" size={size} color={color} strokeWidth={strokeWidth} style={style} />;
}
