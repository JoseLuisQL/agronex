// expo/src/components/ui/GuideSteps.tsx
// Componentes de Guía Secuencial para pantallas operativas complejas.
// GuideStrip: orientación visual de "cómo usar esta pantalla" en pasos numerados.
// StepHeader: encabezado numerado para secciones secuenciales (PASO 1, 2, 3).
// Andean Botanical Precision - Cero Emojis - Cero Em-Dashes - Lucide Icons

import React from 'react';
import { View, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Spacing, Fonts } from '../../theme/tokens';
import { Icon, type SemanticIconName } from '../../theme/icons';
import { CalligraphRNText as Text } from './CalligraphText';

export interface GuideStepItem {
  icon: SemanticIconName;
  title: string;
  description: string;
}

export interface GuideStripProps {
  steps: GuideStepItem[];
  style?: StyleProp<ViewStyle>;
}

/**
 * Tira de orientación que explica en lenguaje simple cómo se usa la pantalla.
 * Pensada para que el usuario nunca se pregunte "¿y ahora qué hago?".
 */
export function GuideStrip({ steps, style }: GuideStripProps) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.strip,
        { backgroundColor: colors.primarySoft, borderColor: colors.primary },
        style,
      ]}
      accessibilityRole="summary"
      accessibilityLabel={`Guía de uso en ${steps.length} pasos`}
    >
      <View style={styles.stripHeaderRow}>
        <Icon name="info" size={14} color={colors.primary} />
        <Text style={[styles.stripTitle, { color: colors.primary }]}>
          Cómo usar esta pantalla
        </Text>
      </View>
      <View style={styles.stripStepsRow}>
        {steps.map((step, index) => (
          <React.Fragment key={index}>
            <View style={styles.stripStep}>
              <View style={[styles.stripStepNumber, { backgroundColor: colors.primary }]}>
                <Text style={[styles.stripStepNumberText, { color: colors.onPrimary }]}>
                  {index + 1}
                </Text>
              </View>
              <View style={styles.stripStepBody}>
                <View style={styles.stripStepTitleRow}>
                  <Icon name={step.icon} size={13} color={colors.primary} />
                  <Text style={[styles.stripStepTitle, { color: colors.text }]} numberOfLines={1}>
                    {step.title}
                  </Text>
                </View>
                <Text style={[styles.stripStepDescription, { color: colors.textSecondary }]}>
                  {step.description}
                </Text>
              </View>
            </View>
            {index < steps.length - 1 ? (
              <Icon name="chevron-right" size={14} color={colors.primary} style={styles.stripChevron} />
            ) : null}
          </React.Fragment>
        ))}
      </View>
    </View>
  );
}

export interface StepHeaderProps {
  step: number;
  title: string;
  description?: string;
  complete?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Encabezado numerado para secciones secuenciales de una pantalla guiada.
 * Cuando complete es true, el círculo muestra un check de confirmación.
 */
export function StepHeader({ step, title, description, complete, style }: StepHeaderProps) {
  const { colors } = useTheme();
  const circleColor = complete ? colors.primary : colors.harvest;

  return (
    <View style={[styles.stepHeader, style]}>
      <View style={[styles.stepCircle, { backgroundColor: circleColor }]}>
        {complete ? (
          <Icon name="check" size={13} color={colors.onPrimary} />
        ) : (
          <Text style={[styles.stepCircleText, { color: colors.onPrimary }]}>{step}</Text>
        )}
      </View>
      <View style={styles.stepHeaderTextCol}>
        <Text style={[styles.stepTitle, { color: colors.text }]}>{title}</Text>
        {description ? (
          <Text style={[styles.stepDescription, { color: colors.textSecondary }]}>{description}</Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  strip: {
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.md,
  },
  stripHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: Spacing.xs,
  },
  stripTitle: {
    fontSize: 12,
    fontFamily: Fonts.heading,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  stripStepsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  stripStep: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    flex: 1,
    minWidth: 150,
  },
  stripStepNumber: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stripStepNumberText: {
    fontSize: 12,
    fontFamily: Fonts.heading,
  },
  stripStepBody: {
    flex: 1,
    gap: 2,
  },
  stripStepTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  stripStepTitle: {
    fontSize: 13,
    fontFamily: Fonts.heading,
  },
  stripStepDescription: {
    fontSize: 12,
    fontFamily: Fonts.body,
    lineHeight: 16,
  },
  stripChevron: {
    marginTop: 4,
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  stepCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepCircleText: {
    fontSize: 13,
    fontFamily: Fonts.heading,
  },
  stepHeaderTextCol: {
    flex: 1,
    gap: 2,
  },
  stepTitle: {
    fontSize: 15,
    fontFamily: Fonts.heading,
  },
  stepDescription: {
    fontSize: 12,
    fontFamily: Fonts.body,
    lineHeight: 17,
  },
});
