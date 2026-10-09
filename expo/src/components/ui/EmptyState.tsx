// expo/src/components/ui/EmptyState.tsx
// Componente de Estado Vacío (Empty State) - Andean Botanical Precision (Enterprise Agritech OS)
// Cero emojis • Iconografía vectorial con Lucide (o MaterialIcons) • Botón de llamada a la acción accesible

import React from 'react';
import {
  View,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Spacing, Typography, Fonts } from '../../theme/tokens';
import { Icon, isSemanticIconName, type SemanticIconName } from '../../theme/icons';
import { Text } from './Text';
import { Button, type ButtonVariant } from './Button';

export interface EmptyStateProps {
  /** Nombre del icono (semántico Lucide o glifo de MaterialIcons) */
  icon?: SemanticIconName | keyof typeof MaterialIcons.glyphMap | string;
  /** Elemento React personalizado para el icono */
  iconNode?: React.ReactNode;
  /** Título principal descriptivo */
  title: string;
  /** Descripción o mensaje técnico explicativo */
  description?: string;
  /** Etiqueta del botón de acción principal */
  actionLabel?: string;
  /** Callback al presionar la acción principal */
  onAction?: () => void;
  /** Variante del botón de acción principal (por defecto 'primary') */
  actionVariant?: ButtonVariant;
  /** Icono para el botón de acción principal */
  actionIconName?: SemanticIconName | string;
  /** Etiqueta de la acción secundaria opcional */
  secondaryActionLabel?: string;
  /** Callback al presionar la acción secundaria */
  onSecondaryAction?: () => void;
  /** Modo compacto para tarjetas o modales reducidos */
  compact?: boolean;
  /** Estilos personalizados para el contenedor raíz */
  style?: StyleProp<ViewStyle>;
}

export function EmptyState({
  icon = 'inbox',
  iconNode,
  title,
  description,
  actionLabel,
  onAction,
  actionVariant = 'primary',
  actionIconName,
  secondaryActionLabel,
  onSecondaryAction,
  compact = false,
  style,
}: EmptyStateProps) {
  const { colors } = useTheme();

  const renderIcon = () => {
    if (iconNode) return iconNode;

    const iconColor = colors.textMuted;
    const iconSize = compact ? 24 : 30;

    if (isSemanticIconName(icon)) {
      return <Icon name={icon as SemanticIconName} size={iconSize} color={iconColor} />;
    }

    return (
      <MaterialIcons
        name={(icon as keyof typeof MaterialIcons.glyphMap) || 'inbox'}
        size={iconSize}
        color={iconColor}
      />
    );
  };

  return (
    <View
      style={[
        styles.container,
        compact ? styles.containerCompact : styles.containerStandard,
        style,
      ]}
      accessibilityRole="summary"
    >
      {/* Círculo contenedor del icono con micro-borde hairline de 1px */}
      <View
        style={[
          styles.iconCircle,
          compact ? styles.iconCircleCompact : styles.iconCircleStandard,
          {
            backgroundColor: colors.surfaceSubtle,
            borderColor: colors.border,
          },
        ]}
      >
        {renderIcon()}
      </View>

      {/* Título descriptivo nítido */}
      <Text
        variant={compact ? 'h3' : 'h2'}
        style={[styles.title, { color: colors.text }]}
        align="center"
      >
        {title}
      </Text>

      {/* Descripción técnica complementaria */}
      {description ? (
        <Text
          variant={compact ? 'caption' : 'body'}
          style={[
            styles.description,
            { color: colors.textSecondary },
            compact && { maxWidth: 260 },
          ]}
          align="center"
        >
          {description}
        </Text>
      ) : null}

      {/* Acciones principales y secundarias */}
      {(actionLabel && onAction) || (secondaryActionLabel && onSecondaryAction) ? (
        <View style={[styles.actionsRow, compact && styles.actionsRowCompact]}>
          {actionLabel && onAction ? (
            <Button
              title={actionLabel}
              onPress={onAction}
              variant={actionVariant}
              size={compact ? 'sm' : 'md'}
              iconName={actionIconName}
              accessibilityLabel={actionLabel}
            />
          ) : null}

          {secondaryActionLabel && onSecondaryAction ? (
            <Button
              title={secondaryActionLabel}
              onPress={onSecondaryAction}
              variant="outline"
              size={compact ? 'sm' : 'md'}
              accessibilityLabel={secondaryActionLabel}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  containerStandard: {
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.lg,
  },
  containerCompact: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
  },
  iconCircle: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1, // 1px hairline border
    marginBottom: Spacing.sm,
  },
  iconCircleStandard: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  iconCircleCompact: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  title: {
    marginBottom: Spacing.xs,
  },
  description: {
    maxWidth: 340,
    lineHeight: 19,
    marginBottom: Spacing.md,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
    flexWrap: 'wrap',
  },
  actionsRowCompact: {
    marginTop: 0,
  },
});

export default EmptyState;
