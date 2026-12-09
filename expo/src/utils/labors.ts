// expo/src/utils/labors.ts
// Definiciones y Opciones de Labores Agronómicas para el Cuaderno Digital de Campo
// Andean Botanical Precision (Enterprise Agritech OS) • Cero Emojis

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
    sub: 'Limpieza, arado, rastra o nivelación',
    iconName: 'agriculture',
    accentKey: 'primaryDark',
  },
  {
    key: 'SIEMBRA',
    title: 'Sembrar',
    sub: 'Plantillas, trasplante o replante',
    iconName: 'sprout',
    accentKey: 'primary',
  },
  {
    key: 'RIEGO',
    title: 'Regar',
    sub: 'Goteo, gravedad, aspersión u otro método',
    iconName: 'irrigation',
    accentKey: 'irrigation',
  },
  {
    key: 'FERTILIZACION',
    title: 'Abonar / Biol',
    sub: 'Orgánico, químico, foliar o biol',
    iconName: 'fertilizacion',
    accentKey: 'primary',
  },
  {
    key: 'SANIDAD',
    title: 'Control de Plagas',
    sub: 'Controlar insectos, hongos o enfermedades',
    iconName: 'sanidad',
    accentKey: 'danger',
  },
  {
    key: 'PODA',
    title: 'Podar',
    sub: 'Formación, mantenimiento o sanitaria',
    iconName: 'pruning',
    accentKey: 'pruning',
  },
  {
    key: 'DESHIERBO',
    title: 'Deshierbar',
    sub: 'Manual, mecánico, cobertura o control químico',
    iconName: 'tree',
    accentKey: 'warning',
  },
  {
    key: 'MANTENIMIENTO_CULTIVO',
    title: 'Mantener Cultivo',
    sub: 'Tutorado, aclareo, cobertura o infraestructura',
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
    sub: 'Separar fruta apta y descarte',
    iconName: 'check_circle',
    accentKey: 'warning',
  },
  {
    key: 'CLASIFICACION',
    title: 'Clasificar por Calibre',
    sub: 'Ordenar palta por tamaño o categoría',
    iconName: 'package',
    accentKey: 'primaryDark',
  },
  {
    key: 'POSTCOSECHA',
    title: 'Poscosecha',
    sub: 'Lavado, desinfección, empaque o almacenamiento',
    iconName: 'postcosecha',
    accentKey: 'warning',
  },
  {
    key: 'APLICACION_INSUMOS',
    title: 'Echar Insumo',
    sub: 'Bioestimulantes, enmiendas o reguladores',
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
