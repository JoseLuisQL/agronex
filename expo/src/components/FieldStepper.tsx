// expo/src/components/FieldStepper.tsx
// Control Numérico Ergonómico de Gran Formato para Campo - AGRONEX OS (Andean Botanical Precision)
// Diseñado para agricultores en Andarapa: botones táctiles gigantes (+ y -), cero teclado obligatorio,
// objetivos táctiles para guantes de campo (mínimo 48px), alto contraste solar y cero emojis.

import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Radius, Spacing, Fonts } from '../theme/tokens';
import { Icon } from '../theme/icons';

function triggerLightHaptic() {
  if (Platform.OS !== 'web') {
    try {
      const Haptics = require('expo-haptics');
      Haptics.impactAsync?.(Haptics.ImpactFeedbackStyle?.Light);
    } catch {
      // Entorno sin soporte de hápticos
    }
  }
}

export interface FieldStepperProps {
  label: string;
  value: number;
  onChange: (val: number) => void;
  unit: string;
  min?: number;
  max?: number;
  step?: number;
  quickIncrements?: number[];
  helperText?: string;
  style?: ViewStyle;
}

export function FieldStepper({
  label,
  value,
  onChange,
  unit,
  min = 0,
  max = 9999,
  step = 1,
  quickIncrements,
  helperText,
  style,
}: FieldStepperProps) {
  const { colors } = useTheme();

  const handleDecrement = () => {
    triggerLightHaptic();
    const next = Math.max(min, Number((value - step).toFixed(2)));
    onChange(next);
  };

  const handleIncrement = () => {
    triggerLightHaptic();
    const next = Math.min(max, Number((value + step).toFixed(2)));
    onChange(next);
  };

  const handleQuickAdd = (inc: number) => {
    triggerLightHaptic();
    const next = Math.min(max, Math.max(min, Number((value + inc).toFixed(2))));
    onChange(next);
  };

  const isMin = value <= min;
  const isMax = value >= max;

  return (
    <View style={[styles.container, style]}>
      {/* Etiqueta Superior Clara */}
      <View style={styles.labelRow}>
        <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
        {helperText ? (
          <Text style={[styles.helperText, { color: colors.textMuted }]}>
            {helperText}
          </Text>
        ) : null}
      </View>

      {/* Contenedor Principal del Stepper Táctil */}
      <View
        style={[
          styles.stepperBox,
          {
            backgroundColor: colors.surface,
            borderColor: colors.borderStrong,
          },
        ]}
        accessibilityRole="spinbutton"
        accessibilityLabel={label}
        accessibilityValue={{ min, max, now: value }}
      >
        {/* Botón Disminuir (-) Gigante (Touch target >= 48px) */}
        <TouchableOpacity
          style={[
            styles.stepBtn,
            { backgroundColor: colors.surfaceSubtle },
            isMin && styles.stepBtnDisabled,
          ]}
          onPress={handleDecrement}
          disabled={isMin}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={`Disminuir ${label}`}
        >
          <Icon
            name="minus"
            size={26}
            color={isMin ? colors.textMuted : colors.primary}
          />
        </TouchableOpacity>

        {/* Valor Central Gigante con Unidad y Alto Contraste Solar */}
        <View style={styles.valueDisplay}>
          <Text style={[styles.valueNumber, { color: colors.text }]}>{value}</Text>
          <Text style={[styles.valueUnit, { color: colors.primary }]}>{unit}</Text>
        </View>

        {/* Botón Aumentar (+) Gigante (Touch target >= 48px) */}
        <TouchableOpacity
          style={[
            styles.stepBtn,
            { backgroundColor: colors.surfaceSubtle },
            isMax && styles.stepBtnDisabled,
          ]}
          onPress={handleIncrement}
          disabled={isMax}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={`Aumentar ${label}`}
        >
          <Icon
            name="plus"
            size={26}
            color={isMax ? colors.textMuted : colors.primary}
          />
        </TouchableOpacity>
      </View>

      {/* Botones de Salto Rápido Opcionales (Glove-friendly touch target >= 48px) */}
      {quickIncrements && quickIncrements.length > 0 && (
        <View style={styles.quickRow}>
          <Text style={[styles.quickLabel, { color: colors.textMuted }]}>
            Sumar rápido:
          </Text>
          <View style={styles.quickChipsWrapper}>
            {quickIncrements.map((inc) => (
              <TouchableOpacity
                key={inc}
                style={[
                  styles.quickChip,
                  {
                    backgroundColor: colors.primarySoft,
                    borderColor: colors.primaryBorder,
                  },
                ]}
                onPress={() => handleQuickAdd(inc)}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel={`Sumar ${inc} ${unit}`}
              >
                <Text style={[styles.quickChipText, { color: colors.primaryDark }]}>
                  +{inc}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.md,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: Spacing.xs + 2,
    flexWrap: 'wrap',
    gap: 4,
  },
  label: {
    fontFamily: Fonts.heading,
    fontSize: 15,
    fontWeight: '700',
  },
  helperText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    fontWeight: '600',
  },
  stepperBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    overflow: 'hidden',
    minHeight: 64, // Altura táctil para campo (min 48px)
  },
  stepBtn: {
    width: 68,
    minWidth: 56,
    minHeight: 64, // Garantiza área táctil cómoda con guantes
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnDisabled: {
    opacity: 0.35,
  },
  valueDisplay: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: Spacing.sm,
  },
  valueNumber: {
    fontFamily: Fonts.mono,
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  valueUnit: {
    fontFamily: Fonts.body,
    fontSize: 14,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  quickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: Spacing.sm,
  },
  quickLabel: {
    fontFamily: Fonts.body,
    fontSize: 12,
    fontWeight: '600',
  },
  quickChipsWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  quickChip: {
    minHeight: 48, // Glove-friendly touch target >= 48px
    minWidth: 48,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickChipText: {
    fontFamily: Fonts.mono,
    fontSize: 13,
    fontWeight: '700',
  },
});
