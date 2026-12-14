// expo/src/components/ui/IconPlate.tsx
// Placa pictográfica semántica de AGRONEX para guiar tareas con apoyo visual.
// Mantiene trazo vectorial uniforme, contraste por tema y geometría táctil de campo.

import React from 'react';
import { View, Platform, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius } from '../../theme/tokens';
import { Icon, type SemanticIconName } from '../../theme/icons';
import { lightColors, type ThemeColors } from '../../theme/colors';

export type IconPlateTone =
  | 'primary'
  | 'success'
  | 'harvest'
  | 'irrigation'
  | 'pruning'
  | 'danger'
  | 'warning'
  | 'info'
  | 'fertilizacion'
  | 'postcosecha'
  | 'sync'
  | 'neutral';

export type IconPlateSize = 'sm' | 'md' | 'lg' | 'xl';

/** Forma semántica del contenedor. La forma también codifica la labor para baja alfabetización. */
export type IconPlateShape = 'squircle' | 'circle' | 'drop' | 'shield' | 'leaf' | 'crate';

export interface IconPlateProps {
  /** Nombre semántico del pictograma vectorial */
  iconName: SemanticIconName | string;
  /** Imagen pictográfica opcional para formatos grandes; el icono vectorial sigue siendo el fallback */
  artworkSource?: number;
  /** Familia semántica de color */
  tone?: IconPlateTone;
  /** Tamaño exterior de la placa */
  size?: IconPlateSize | number;
  /** Usar placa sólida con pictograma invertido */
  solid?: boolean;
  /** Mostrar borde hairline */
  bordered?: boolean;
  /** Radio circular en lugar de squircle */
  circular?: boolean;
  /** Forma semántica exacta; tiene prioridad sobre circular */
  shape?: IconPlateShape;
  /** Estilo adicional del contenedor */
  style?: StyleProp<ViewStyle>;
  /** Etiqueta de accesibilidad opcional; normalmente el botón padre la posee */
  accessibilityLabel?: string;
}

interface PlateMetrics {
  box: number;
  icon: number;
  radius: number;
}

const METRICS: Record<IconPlateSize, PlateMetrics> = {
  sm: { box: 40, icon: 20, radius: Radius.sm },
  md: { box: 56, icon: 27, radius: Radius.md },
  lg: { box: 72, icon: 34, radius: Radius.lg },
  xl: { box: 88, icon: 42, radius: Radius.xl },
};

type WebUserSelectStyle = ViewStyle & { userSelect?: 'none' | 'auto' | 'text' };

interface ToneColors {
  foreground: string;
  background: string;
  border: string;
}

function resolveTone(tone: IconPlateTone, colors: ThemeColors): ToneColors {
  switch (tone) {
    case 'harvest':
      return {
        foreground: colors.harvest,
        background: colors.harvestSoft,
        border: colors.warningBorder,
      };
    case 'irrigation':
      return {
        foreground: colors.irrigation,
        background: colors.irrigationSoft,
        border: colors.borderStrong,
      };
    case 'pruning':
      return {
        foreground: colors.pruning,
        background: colors.pruningSoft,
        border: colors.borderStrong,
      };
    case 'danger':
      return {
        foreground: colors.danger,
        background: colors.dangerSoft,
        border: colors.dangerBorder,
      };
    case 'warning':
      return {
        foreground: colors.warning,
        background: colors.warningSoft,
        border: colors.warningBorder,
      };
    case 'info':
      return {
        foreground: colors.info,
        background: colors.infoSoft,
        border: colors.borderStrong,
      };
    case 'fertilizacion':
      return {
        foreground: colors.fertilizacion,
        background: colors.fertilizacionSoft,
        border: colors.borderStrong,
      };
    case 'postcosecha':
      return {
        foreground: colors.postcosecha,
        background: colors.postcosechaSoft,
        border: colors.borderStrong,
      };
    case 'sync':
      return {
        foreground: colors.sync,
        background: colors.syncSoft,
        border: colors.borderStrong,
      };
    case 'neutral':
      return {
        foreground: colors.textSecondary,
        background: colors.surfaceSubtle,
        border: colors.border,
      };
    case 'success':
    case 'primary':
    default:
      return {
        foreground: colors.primary,
        background: colors.primarySoft,
        border: colors.primaryBorder,
      };
  }
}

export function IconPlate({
  iconName,
  artworkSource,
  tone = 'primary',
  size = 'md',
  solid = false,
  bordered = true,
  circular = false,
  shape,
  style,
  accessibilityLabel,
}: IconPlateProps) {
  const { colors } = useTheme();
  const metrics: PlateMetrics =
    typeof size === 'number'
      ? {
          box: size,
          icon: Math.max(16, Math.round(size * 0.48)),
          radius: size >= 56 ? Radius.lg : Radius.md,
        }
      : METRICS[size];
  const hasRasterArtwork = Boolean(artworkSource && !solid);
  const toneColors = resolveTone(tone, hasRasterArtwork ? lightColors : colors);

  const backgroundColor = solid ? toneColors.foreground : toneColors.background;
  const iconColor = solid ? colors.onPrimary : toneColors.foreground;
  const borderColor = solid ? toneColors.foreground : toneColors.border;
  const resolvedShape: IconPlateShape = shape || (circular ? 'circle' : 'squircle');
  const borderRadius = resolvedShape === 'circle' ? Radius.pill : metrics.radius;
  const half = metrics.box / 2;
  const shapeRadii =
    resolvedShape === 'drop'
      ? {
          borderTopLeftRadius: half,
          borderTopRightRadius: Radius.sm,
          borderBottomRightRadius: half,
          borderBottomLeftRadius: half,
        }
      : resolvedShape === 'shield'
      ? {
          borderTopLeftRadius: Radius.md,
          borderTopRightRadius: Radius.md,
          borderBottomRightRadius: half,
          borderBottomLeftRadius: half,
        }
      : resolvedShape === 'leaf'
      ? {
          borderTopLeftRadius: half,
          borderTopRightRadius: Radius.sm,
          borderBottomRightRadius: half,
          borderBottomLeftRadius: Radius.sm,
        }
      : resolvedShape === 'crate'
      ? { borderRadius: Radius.xs }
      : {};

  return (
    <View
      style={[
        {
          width: metrics.box,
          height: metrics.box,
          minWidth: metrics.box,
          minHeight: metrics.box,
          borderRadius,
          ...shapeRadii,
          borderCurve: 'continuous',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor,
          borderColor,
          borderWidth: bordered ? 1 : 0,
          ...(Platform.OS === 'web' ? ({ userSelect: 'none' } as WebUserSelectStyle) : {}),
        },
        style,
      ]}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      accessibilityElementsHidden={!accessibilityLabel}
      importantForAccessibility={accessibilityLabel ? 'yes' : 'no'}
    >
      {artworkSource && !solid ? (
        <Image
          source={artworkSource}
          style={{
            width: Math.round(metrics.box * 0.94),
            height: Math.round(metrics.box * 0.94),
          }}
          contentFit="contain"
          transition={100}
          cachePolicy="memory-disk"
        />
      ) : (
        <Icon name={iconName} size={metrics.icon} color={iconColor} />
      )}
    </View>
  );
}

export default IconPlate;
