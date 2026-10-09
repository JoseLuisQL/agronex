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
    key: 'COSECHA',
    title: 'Cosechar',
    sub: 'Anotar jabas cosechadas',
    iconName: 'harvest',
    accentKey: 'harvest',
  },
  {
    key: 'RIEGO',
    title: 'Regar',
    sub: 'Horas y método de riego',
    iconName: 'irrigation',
    accentKey: 'irrigation',
  },
  {
    key: 'FERTILIZACION',
    title: 'Abonar / Biol',
    sub: 'Nutrición del árbol y suelo',
    iconName: 'fertilizacion',
    accentKey: 'primary',
  },
  {
    key: 'PODA',
    title: 'Podar',
    sub: 'Limpieza de ramas secas',
    iconName: 'pruning',
    accentKey: 'pruning',
  },
  {
    key: 'SANIDAD',
    title: 'Curar Plagas',
    sub: 'Control de trips y queresas',
    iconName: 'sanidad',
    accentKey: 'danger',
  },
  {
    key: 'POSTCOSECHA',
    title: 'Clasificar Fruta',
    sub: 'Selección y pesado de palta',
    iconName: 'postcosecha',
    accentKey: 'warning',
  },
  {
    key: 'APLICACION_INSUMOS',
    title: 'Echar Insumo',
    sub: 'Foliares y bioestimulantes',
    iconName: 'insumos',
    accentKey: 'primaryDark',
  },
];
