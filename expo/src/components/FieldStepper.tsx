// expo/src/components/FieldStepper.tsx
// Control Numérico Minimalista de Campo - AGRONEX OS (Andean Botanical Precision)
// Diseñado para agricultores: una sola barra limpia [-] Valor + Unidad [+], objetivos táctiles >= 48px, cero ruido visual.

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
import { CalligraphInline } from './ui/CalligraphText';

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

  const isMin = value <= min;
  const isMax = value >= max;

  const formatUnitLabel = (val: number, rawUnit: string) => {
    if (val === 1) {
      if (rawUnit === 'jabas') return 'jaba';
      if (rawUnit === 'días') return 'día';
      if (rawUnit === 'horas') return 'hora';
      if (rawUnit === 'kilos') return 'kilo';
    }
    return rawUnit;
  };

  return (
    <View style={[styles.container, style]}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>

      <View
        style={[
          styles.stepperBox,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
        accessibilityRole="spinbutton"
        accessibilityLabel={label}
        accessibilityValue={{ min, max, now: value }}
      >
        <TouchableOpacity
          style={[
            styles.stepBtn,
            styles.stepBtnLeft,
            {
              backgroundColor: colors.surfaceSubtle,
              borderRightColor: colors.border,
            },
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
            size={18}
            color={isMin ? colors.textMuted : colors.text}
          />
        </TouchableOpacity>

        <View style={styles.valueDisplay}>
          <Text style={[styles.valueNumber, { color: colors.text }]}>
            <CalligraphInline variant="number" animation="snappy">
              {`${value} ${formatUnitLabel(value, unit)}`}
            </CalligraphInline>
          </Text>
          {helperText ? (
            <Text style={[styles.helperInline, { color: colors.textSecondary }]}>
              ({helperText})
            </Text>
          ) : null}
        </View>

        <TouchableOpacity
          style={[
            styles.stepBtn,
            styles.stepBtnRight,
            {
              backgroundColor: colors.primarySoft,
              borderLeftColor: colors.border,
            },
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
            size={18}
            color={isMax ? colors.textMuted : colors.primary}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  label: {
    fontFamily: Fonts.heading,
    fontSize: 13,
    fontWeight: '700',
  },
  stepperBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.md,
    borderWidth: 1,
    overflow: 'hidden',
    minHeight: 48,
  },
  stepBtn: {
    width: 56,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnLeft: {
    borderRightWidth: 1,
  },
  stepBtnRight: {
    borderLeftWidth: 1,
  },
  stepBtnDisabled: {
    opacity: 0.35,
  },
  valueDisplay: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 6,
    paddingHorizontal: Spacing.sm,
  },
  valueNumber: {
    fontFamily: Fonts.mono,
    fontSize: 17,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  helperInline: {
    fontFamily: Fonts.body,
    fontSize: 12,
    fontWeight: '500',
  },
});
