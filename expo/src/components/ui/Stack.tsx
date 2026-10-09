// expo/src/components/ui/Stack.tsx
// Primitivas de Apilamiento Lineal (Stack, HStack, VStack) - Enterprise Agritech OS
// Especializadas en alineación, distribución y espaciado (gap) uniforme

import React, { forwardRef } from 'react';
import { View } from 'react-native';
import { Box, type BoxProps } from './Box';

export interface StackProps extends BoxProps {
  /** Dirección del flujo de elementos (por defecto 'column') */
  direction?: 'row' | 'column' | 'row-reverse' | 'column-reverse';
}

export const Stack = forwardRef<View, StackProps>(function Stack(
  { direction = 'column', gap = 'md', ...props },
  ref
) {
  return <Box ref={ref} direction={direction} gap={gap} {...props} />;
});

Stack.displayName = 'Stack';

export type HStackProps = Omit<StackProps, 'direction'>;

export const HStack = forwardRef<View, HStackProps>(function HStack(
  { align = 'center', gap = 'md', ...props },
  ref
) {
  return <Box ref={ref} direction="row" align={align} gap={gap} {...props} />;
});

HStack.displayName = 'HStack';

export type VStackProps = Omit<StackProps, 'direction'>;

export const VStack = forwardRef<View, VStackProps>(function VStack(
  { gap = 'md', ...props },
  ref
) {
  return <Box ref={ref} direction="column" gap={gap} {...props} />;
});

VStack.displayName = 'VStack';
