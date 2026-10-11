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
    sub: 'Recoger palta del árbol',
    iconName: 'harvest',
    accentKey: 'harvest',
  },
  {
    key: 'RIEGO',
    title: 'Regar',
    sub: 'Dar agua a la chacra',
    iconName: 'irrigation',
    accentKey: 'irrigation',
  },
  {
    key: 'FERTILIZACION',
    title: 'Abonar / Biol',
    sub: 'Alimentar planta y tierra',
    iconName: 'fertilizacion',
    accentKey: 'primary',
  },
  {
    key: 'PODA',
    title: 'Podar',
    sub: 'Cortar y limpiar ramas',
    iconName: 'pruning',
    accentKey: 'pruning',
  },
  {
    key: 'SANIDAD',
    title: 'Curar Plagas',
    sub: 'Combatir bichos u hongos',
    iconName: 'sanidad',
    accentKey: 'danger',
  },
  {
    key: 'POSTCOSECHA',
    title: 'Clasificar Fruta',
    sub: 'Separar palta por tamaño',
    iconName: 'postcosecha',
    accentKey: 'warning',
  },
  {
    key: 'APLICACION_INSUMOS',
    title: 'Echar Insumo',
    sub: 'Vitaminas para flor y fruto',
    iconName: 'insumos',
    accentKey: 'primaryDark',
  },
];
