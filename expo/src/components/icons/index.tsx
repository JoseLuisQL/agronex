// expo/src/components/icons/index.ts
// AGRONEX Enterprise Agritech OS - Colección Oficial de Iconos Agrícolas Profesionales
// Palto Hass y Labores de Campo de Andarapa, Apurímac • PNG Transparentes de Alta Resolución • Cero Emojis

import React from 'react';
import { AgroIcon } from '../AgroIcon';
import type { IconProps } from './types';

export * from './types';

export function AvocadoFruitIcon({ size = 24, style }: IconProps) {
  return <AgroIcon name="palta_fruto" size={size} style={style as any} />;
}

export function AvocadoTreeIcon({ size = 24, style }: IconProps) {
  return <AgroIcon name="arbol_palto" size={size} style={style as any} />;
}

export function HarvestCrateIcon({ size = 24, style }: IconProps) {
  return <AgroIcon name="cosecha" size={size} style={style as any} />;
}

export function DripIrrigationIcon({ size = 24, style }: IconProps) {
  return <AgroIcon name="riego" size={size} style={style as any} />;
}

export function BiolFertilizerIcon({ size = 24, style }: IconProps) {
  return <AgroIcon name="fertilizacion" size={size} style={style as any} />;
}

export function PruningShearsIcon({ size = 24, style }: IconProps) {
  return <AgroIcon name="poda" size={size} style={style as any} />;
}

export function PestInspectionIcon({ size = 24, style }: IconProps) {
  return <AgroIcon name="sanidad" size={size} style={style as any} />;
}

export function OfflineShieldIcon({ size = 24, style }: IconProps) {
  return <AgroIcon name="offline_sync" size={size} style={style as any} />;
}

export function QrPassportIcon({ size = 24, style }: IconProps) {
  return <AgroIcon name="lote_qr" size={size} style={style as any} />;
}

export function PostcosechaIcon({ size = 24, style }: IconProps) {
  return <AgroIcon name="postcosecha" size={size} style={style as any} />;
}

export function InsumosIcon({ size = 24, style }: IconProps) {
  return <AgroIcon name="insumos" size={size} style={style as any} />;
}

export function ParcelaIcon({ size = 24, style }: IconProps) {
  return <AgroIcon name="parcela" size={size} style={style as any} />;
}

export function ProductorIcon({ size = 24, style }: IconProps) {
  return <AgroIcon name="productor" size={size} style={style as any} />;
}

export function InvestigacionIcon({ size = 24, style }: IconProps) {
  return <AgroIcon name="investigacion" size={size} style={style as any} />;
}
