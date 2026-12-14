// expo/src/components/ui/EmptyState.tsx
// Componente de Estado Vacio (Empty State) - Andean Clarity System (Enterprise Agritech OS)
// Cero emojis - Iconografia vectorial unificada con Lucide - Boton de llamada a la accion accesible

import React from 'react';
import {
  View,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Spacing } from '../../theme/tokens';
import { isSemanticIconName, type SemanticIconName } from '../../theme/icons';
import { Text } from './Text';
import { IconPlate } from './IconPlate';
import { SystemIllustration } from './SystemArt';
import type { SystemIllustrationName } from '../../assets/systemArt';
import { Button, type ButtonVariant } from './Button';

export interface EmptyStateProps {
  /** Nombre del icono semantico vectorial (Lucide) */
  icon?: SemanticIconName | string;
  /** Elemento React personalizado para el icono */
  iconNode?: React.ReactNode;
  /** Ilustración editorial adaptativa claro/oscuro para estados vacíos principales */
  illustration?: SystemIllustrationName;
  /** Titulo principal descriptivo */
  title: string;
  /** Descripcion o mensaje tecnico explicativo */
  description?: string;
  /** Etiqueta del boton de accion principal */
  actionLabel?: string;
  /** Callback al presionar la accion principal */
  onAction?: () => void;
  /** Variante del boton de accion principal (por defecto 'primary') */
  actionVariant?: ButtonVariant;
  /** Icono para el boton de accion principal */
  actionIconName?: SemanticIconName | string;
  /** Etiqueta de la accion secundaria opcional */
  secondaryActionLabel?: string;
  /** Callback al presionar la accion secundaria */
  onSecondaryAction?: () => void;
  /** Modo compacto para tarjetas o modales reducidos */
  compact?: boolean;
  /** Estilos personalizados para el contenedor raiz */
  style?: StyleProp<ViewStyle>;
  /** Identificador de prueba */
  testID?: string;
}

export function EmptyState({
  icon = 'inbox',
  iconNode,
  illustration,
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
  testID,
}: EmptyStateProps) {
  const { colors } = useTheme();
  const mediaBoxStyle = illustration
    ? (compact ? styles.illustrationBoxCompact : styles.illustrationBoxStandard)
    : iconNode
      ? styles.iconBoxCustom
      : (compact ? styles.iconBoxCompact : styles.iconBoxStandard);

  const renderIcon = () => {
    if (illustration) {
      return (
        <SystemIllustration
          name={illustration}
          contentFit="cover"
          style={styles.illustrationMedia}
          accessibilityLabel=""
        />
      );
    }
    if (iconNode) return iconNode;

    return (
      <IconPlate
        iconName={(isSemanticIconName(icon) ? icon : 'package') as SemanticIconName}
        tone="primary"
        size={compact ? 'sm' : 'md'}
        bordered={false}
      />
    );
  };

  return (
    <View
      testID={testID}
      style={[
        styles.container,
        compact ? styles.containerCompact : styles.containerStandard,
        style,
      ]}
      accessibilityRole="summary"
    >
      {/* Contenedor redondeado del icono con micro-borde hairline de 1px */}
      <View
        style={[
          styles.iconBox,
          mediaBoxStyle,
          {
            backgroundColor: illustration ? colors.surfaceSubtle : 'transparent',
            borderColor: illustration ? colors.border : 'transparent',
          },
        ]}
      >
        {renderIcon()}
      </View>

      {/* Titulo descriptivo nitido */}
      <Text
        variant="h3"
        style={[styles.title, { color: colors.text }]}
        align="center"
      >
        {title}
      </Text>

      {/* Descripcion tecnica complementaria */}
      {description ? (
        <Text
          variant={compact ? 'caption' : 'bodySm'}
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
  iconBox: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0,
    borderRadius: Radius.md,
    marginBottom: Spacing.sm,
  },
  iconBoxStandard: {
    width: 64,
    height: 64,
  },
  iconBoxCompact: {
    width: 48,
    height: 48,
  },
  iconBoxCustom: {
    minWidth: 64,
    minHeight: 64,
  },
  illustrationBoxStandard: {
    width: 220,
    height: 148,
    borderRadius: Radius.lg,
    overflow: 'hidden',
  },
  illustrationBoxCompact: {
    width: 168,
    height: 112,
    borderRadius: Radius.md,
    overflow: 'hidden',
  },
  illustrationMedia: {
    width: '100%',
    height: '100%',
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
