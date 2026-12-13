// expo/src/utils/labors.ts
// Definiciones y Opciones de Labores Agronómicas para el Cuaderno Digital de Campo
// Andean Clarity System (Enterprise Agritech OS) • Cero Emojis

import type { ActivityType } from '../../../packages/contracts/src';
import type { SemanticIconName } from '../theme/icons';

export interface SimpleLaborOption {
  key: ActivityType;
  title: string;
  sub: string;
  iconName: SemanticIconName;
  accentKey: 'harvest' | 'irrigation' | 'primary' | 'pruning' | 'danger' | 'warning' | 'primaryDark';
}

export const SIMPLE_LABORS: SimpleLaborOption[] = [
  {
    key: 'PREPARACION_TERRENO',
    title: 'Preparar Terreno',
    sub: 'Limpiar, arar o nivelar el suelo',
    iconName: 'agriculture',
    accentKey: 'primaryDark',
  },
  {
    key: 'SIEMBRA',
    title: 'Sembrar',
    sub: 'Poner plantas nuevas o reemplazar plantas',
    iconName: 'sprout',
    accentKey: 'primary',
  },
  {
    key: 'RIEGO',
    title: 'Regar',
    sub: 'Dar agua al cultivo',
    iconName: 'irrigation',
    accentKey: 'irrigation',
  },
  {
    key: 'FERTILIZACION',
    title: 'Abonar / Biol',
    sub: 'Dar comida o biol a las plantas',
    iconName: 'fertilizacion',
    accentKey: 'primary',
  },
  {
    key: 'SANIDAD',
    title: 'Control de Plagas',
    sub: 'Quitar insectos, hongos o enfermedades',
    iconName: 'sanidad',
    accentKey: 'danger',
  },
  {
    key: 'PODA',
    title: 'Podar',
    sub: 'Cortar ramas para ordenar el árbol',
    iconName: 'pruning',
    accentKey: 'pruning',
  },
  {
    key: 'DESHIERBO',
    title: 'Deshierbar',
    sub: 'Quitar malezas del terreno',
    iconName: 'shrub',
    accentKey: 'warning',
  },
  {
    key: 'MANTENIMIENTO_CULTIVO',
    title: 'Mantener Cultivo',
    sub: 'Cuidar ramas, fruta o cobertura',
    iconName: 'maintenance',
    accentKey: 'primaryDark',
  },
  {
    key: 'COSECHA',
    title: 'Cosechar',
    sub: 'Recoger palta del árbol',
    iconName: 'harvest',
    accentKey: 'harvest',
  },
  {
    key: 'SELECCION',
    title: 'Seleccionar Fruta',
    sub: 'Separar fruta buena y descarte',
    iconName: 'palta',
    accentKey: 'harvest',
  },
  {
    key: 'CLASIFICACION',
    title: 'Clasificar por Calibre',
    sub: 'Ordenar palta por tamaño',
    iconName: 'list_filter',
    accentKey: 'primaryDark',
  },
  {
    key: 'POSTCOSECHA',
    title: 'Poscosecha',
    sub: 'Lavar, empacar o guardar la fruta',
    iconName: 'postcosecha',
    accentKey: 'warning',
  },
  {
    key: 'APLICACION_INSUMOS',
    title: 'Echar Insumo',
    sub: 'Aplicar productos permitidos',
    iconName: 'insumos',
    accentKey: 'primaryDark',
  },
];

export function getLaborOption(type: ActivityType): SimpleLaborOption | undefined {
  return SIMPLE_LABORS.find((labor) => labor.key === type);
}

export function getLaborTitle(type: ActivityType): string {
  return getLaborOption(type)?.title || `Labor ${type}`;
}

export function getLaborIcon(type: ActivityType): SemanticIconName {
  return getLaborOption(type)?.iconName || 'activity';
}
