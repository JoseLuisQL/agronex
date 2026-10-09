// expo/src/hooks/useDebounce.ts
// Hook de React para desacoplar y temporizar (debounce) búsquedas y filtros en tiempo real
// Optimización de rendimiento para tablas y catálogos en AGRONEX OS

import { useState, useEffect } from 'react';

/**
 * Retorna el valor debounced tras el retardo especificado en milisegundos.
 * Previene re-filtrados excesivos en listas de productores, usuarios y catálogos.
 *
 * @param value Valor reactivo a temporizar (ej. texto de búsqueda)
 * @param delayMs Tiempo de espera en milisegundos (por defecto 250ms)
 * @returns Valor actualizado tras el retardo
 */
export function useDebounce<T>(value: T, delayMs: number = 250): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delayMs]);

  return debouncedValue;
}
