// expo/src/components/ui/CalligraphText.tsx
// Primitiva de Transiciones Tipográficas y Numéricas Fluidas - Enterprise Agritech OS
// Integración oficial de Calligraph (https://calligraph.raphaelsalaja.com/) con Motion
// Soporta diffing LCS por grafemas (variant="text"), rodillo numérico vertical (variant="number")
// y columnas tipo odómetro (variant="slots"), respetando useReducedMotion() y multiplataforma.

import React, { forwardRef } from 'react';
import {
  Platform,
  Text as BaseRNText,
  type TextProps as RNTextProps,
} from 'react-native';
import type { CalligraphProps } from 'calligraph';
import { useReducedMotion } from '../../theme/motion';

// `calligraph` es una librería exclusivamente Web (DOM + Motion) y evalúa
// `new Intl.Segmenter()` a nivel de módulo. Hermes (Android/iOS) no implementa
// `Intl.Segmenter`, por lo que un import estático tumba la app completa al arrancar
// antes de renderizar nada. Se carga de forma diferida únicamente en Web, donde el
// componente realmente se utiliza; en Native nunca se evalúa el módulo.
type CalligraphModule = typeof import('calligraph');
const Calligraph: React.ComponentType<CalligraphProps> | null =
  Platform.OS === 'web'
    ? (require('calligraph') as CalligraphModule).Calligraph
    : null;

export { Calligraph };
export type { CalligraphProps };

export type CalligraphVariant = 'text' | 'number' | 'slots';
export type CalligraphAnimation = 'default' | 'smooth' | 'snappy' | 'bouncy';

export interface CalligraphInlineProps {
  /** Contenido textual o numérico a animar */
  children: React.ReactNode;
  /** Modo de transición: 'text' (diffing LCS), 'number' (dígitos verticales) o 'slots' (odómetro) */
  variant?: CalligraphVariant;
  /** Preset de física de animación */
  animation?: CalligraphAnimation;
  /** Dirección vertical de entrada/salida para texto (1 = abajo, -1 = arriba, 0 = neutro) */
  trend?: 1 | -1 | 0;
  /** Desplazamiento espacial máximo en píxeles para grafemas entrantes/salientes */
  drift?: { x?: number; y?: number };
  /** Escalonamiento temporal entre caracteres en segundos (por defecto 0.018) */
  stagger?: number;
  /** Animar en el montaje inicial */
  initial?: boolean;
  /** Ajustar dinámicamente el ancho del contenedor con ResizeObserver */
  autoSize?: boolean;
  /** Callback al finalizar la transición del último grafema */
  onComplete?: () => void;
  /** Estilos adicionales para el contenedor span en Web */
  style?: React.CSSProperties;
}

/**
 * Extrae una cadena plana si `children` es primitivo (string | number)
 * o un arreglo plano de fragmentos primitivos (ej. `{temperatura}°C`).
 * Retorna `null` si contiene elementos React complejos (iconos, vistas anidadas, etc.).
 */
export function extractPlainText(children: React.ReactNode): string | null {
  if (typeof children === 'string') {
    return children;
  }
  if (typeof children === 'number') {
    return Number.isFinite(children) ? String(children) : null;
  }
  if (Array.isArray(children)) {
    let acc = '';
    for (const item of children) {
      if (item === null || item === undefined || typeof item === 'boolean') {
        continue;
      }
      if (typeof item === 'string' || typeof item === 'number') {
        acc += String(item);
      } else {
        return null;
      }
    }
    return acc.length > 0 ? acc : null;
  }
  return null;
}

/**
 * Determina si una cadena debe animarse automáticamente con Calligraph
 * sin comprometer el ajuste multilínea en párrafos largos.
 */
export function shouldAutoAnimateText(
  plainText: string | null,
  options?: {
    explicitCalligraph?: boolean | CalligraphVariant;
    tabularNums?: boolean;
    numberOfLines?: number;
  }
): boolean {
  if (!plainText) return false;
  if (options?.explicitCalligraph === false) return false;

  const trimmed = plainText.trim();
  if (trimmed.length === 0 || plainText.includes('\n')) return false;

  if (options?.explicitCalligraph) {
    return true;
  }

  // Métricas numéricas, KPIs, porcentajes, altitudes, pesos, coordenadas, códigos y contadores
  if (options?.tabularNums || isNumericLikeString(trimmed)) {
    return trimmed.length <= 36;
  }

  // Etiquetas de una sola línea, títulos compactos, estados y botones
  if (options?.numberOfLines === 1 && trimmed.length <= 34) {
    return true;
  }

  return trimmed.length <= 26;
}

/**
 * Evalúa si una cadena representa una métrica numérica, coordenada, porcentaje, altitud o contador.
 */
export function isNumericLikeString(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (/^[+-±]?[$S/.\s]*\d/.test(trimmed)) {
    return true;
  }
  if (/\d/.test(trimmed) && trimmed.length <= 28) {
    return true;
  }
  return false;
}

/**
 * Determina automáticamente si una cadena representa una métrica numérica
 * (contadores, porcentajes, altitudes, pesos, coordenadas, fechas cortas)
 * o una etiqueta textual.
 */
export function inferCalligraphVariant(
  text: string,
  explicitVariant?: CalligraphVariant
): CalligraphVariant {
  if (explicitVariant) {
    return explicitVariant;
  }
  if (isNumericLikeString(text)) {
    return 'number';
  }
  return 'text';
}

/**
 * Renderizador inline de Calligraph seguro para Web, Native y Reduced Motion.
 * En Web con animaciones activas utiliza `<Calligraph>` de `calligraph`;
 * en Native o cuando `useReducedMotion()` está activo retorna el texto sin sobrecarga DOM.
 */
export const CalligraphInline: React.FC<CalligraphInlineProps> = ({
  children,
  variant,
  animation,
  trend = 0,
  drift,
  stagger = 0.018,
  initial = false,
  autoSize = false,
  onComplete,
  style,
}) => {
  const reducedMotion = useReducedMotion();
  const plainText = extractPlainText(children);

  if (
    Platform.OS !== 'web' ||
    reducedMotion ||
    plainText === null ||
    plainText.length === 0 ||
    plainText.includes('\n') ||
    !Calligraph
  ) {
    return <>{children}</>;
  }

  const resolvedVariant = inferCalligraphVariant(plainText, variant);
  const resolvedAnimation: CalligraphAnimation =
    animation ?? (resolvedVariant === 'number' || resolvedVariant === 'slots' ? 'snappy' : 'smooth');

  // ResizeObserver solo está disponible en entorno DOM con ventana activa
  const canAutoSize =
    autoSize && typeof window !== 'undefined' && typeof ResizeObserver !== 'undefined';

  return (
    <Calligraph
      variant={resolvedVariant}
      animation={resolvedAnimation}
      trend={trend}
      drift={drift}
      stagger={stagger}
      initial={initial}
      autoSize={canAutoSize}
      onComplete={onComplete}
      style={{
        display: 'inline-flex',
        alignItems: 'baseline',
        verticalAlign: 'baseline',
        ...style,
      }}
    >
      {plainText}
    </Calligraph>
  );
};

CalligraphInline.displayName = 'CalligraphInline';

export interface CalligraphRNTextProps extends RNTextProps {
  /** Modo de transición de Calligraph ('text' | 'number' | 'slots' | boolean) */
  calligraph?: boolean | CalligraphVariant;
  /** Preset de física de animación ('default' | 'smooth' | 'snappy' | 'bouncy') */
  calligraphAnimation?: CalligraphAnimation;
  /** Dirección vertical de transición (1 = abajo, -1 = arriba, 0 = neutro) */
  calligraphTrend?: 1 | -1 | 0;
  /** Animar al montar inicialmente */
  calligraphInitial?: boolean;
  /** Ajustar ancho dinámicamente con ResizeObserver */
  calligraphAutoSize?: boolean;
}

/**
 * Reemplazo directo (drop-in) de `Text` de `react-native` potenciado con Calligraph.
 * Anima automáticamente métricas numéricas, KPIs, contadores, estados y etiquetas cortas
 * preservando intacto el ajuste multilínea para textos extensos.
 */
export const CalligraphRNText = forwardRef<BaseRNText, CalligraphRNTextProps>(
  function CalligraphRNText(
    {
      calligraph,
      calligraphAnimation,
      calligraphTrend = 0,
      calligraphInitial = false,
      calligraphAutoSize = false,
      children,
      ...restProps
    },
    ref
  ) {
    const plainText = extractPlainText(children);
    const animate =
      Platform.OS === 'web' &&
      shouldAutoAnimateText(plainText, {
        explicitCalligraph: calligraph,
        numberOfLines: restProps.numberOfLines,
      });

    const explicitVariant: CalligraphVariant | undefined =
      typeof calligraph === 'string' ? calligraph : undefined;

    return (
      <BaseRNText ref={ref} {...restProps}>
        {animate && plainText !== null ? (
          <CalligraphInline
            variant={inferCalligraphVariant(plainText, explicitVariant)}
            animation={calligraphAnimation}
            trend={calligraphTrend}
            initial={calligraphInitial}
            autoSize={calligraphAutoSize}
          >
            {plainText}
          </CalligraphInline>
        ) : (
          children
        )}
      </BaseRNText>
    );
  }
);

CalligraphRNText.displayName = 'CalligraphRNText';

/**
 * Componente `<CalligraphText>` explícito para etiquetas dinámicas, títulos y estados.
 */
export const CalligraphText = forwardRef<BaseRNText, CalligraphRNTextProps>(
  function CalligraphText({ calligraph = 'text', calligraphAnimation = 'smooth', ...props }, ref) {
    return (
      <CalligraphRNText
        ref={ref}
        calligraph={calligraph}
        calligraphAnimation={calligraphAnimation}
        {...props}
      />
    );
  }
);

CalligraphText.displayName = 'CalligraphText';

/**
 * Componente `<CalligraphNumber>` explícito para KPIs, contadores, porcentajes,
 * materia seca, altitud m s.n.m., temperaturas y coordenadas GPS.
 */
export const CalligraphNumber = forwardRef<BaseRNText, CalligraphRNTextProps>(
  function CalligraphNumber(
    { calligraph = 'number', calligraphAnimation = 'snappy', ...props },
    ref
  ) {
    return (
      <CalligraphRNText
        ref={ref}
        calligraph={calligraph}
        calligraphAnimation={calligraphAnimation}
        {...props}
      />
    );
  }
);

CalligraphNumber.displayName = 'CalligraphNumber';
