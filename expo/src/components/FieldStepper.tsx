// expo/src/components/FieldStepper.tsx
// Control Numérico Minimalista de Campo - AGRONEX OS (Andean Clarity System)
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
import { Icon, type SemanticIconName } from '../theme/icons';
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
  visualUnitIcon?: SemanticIconName;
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
  visualUnitIcon,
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
              backgroundColor: colors.surface,
              borderColor: colors.borderStrong,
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
            size={30}
            color={isMin ? colors.textMuted : colors.text}
          />
        </TouchableOpacity>

        <View style={styles.valueDisplay}>
          <Text
            style={[styles.valueNumber, { color: colors.text }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.55}
            maxFontSizeMultiplier={1.15}
          >
            <CalligraphInline variant="number" animation="snappy">
              {String(value)}
            </CalligraphInline>
          </Text>
          <Text
            style={[styles.unitLabel, { color: colors.textSecondary }]}
            numberOfLines={1}
            maxFontSizeMultiplier={1.2}
          >
            {formatUnitLabel(value, unit)}
          </Text>
          {helperText ? (
            <Text
              style={[styles.helperInline, { color: colors.textSecondary }]}
              numberOfLines={1}
            >
              {helperText}
            </Text>
          ) : null}
        </View>

        <TouchableOpacity
          style={[
            styles.stepBtn,
            styles.stepBtnRight,
            {
              backgroundColor: colors.surface,
              borderColor: colors.borderStrong,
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
            size={30}
            color={isMax ? colors.textMuted : colors.text}
          />
        </TouchableOpacity>
      </View>

      {visualUnitIcon && Number.isInteger(value) && value > 0 && value <= 20 ? (
        <View style={styles.visualUnitRow} accessibilityElementsHidden importantForAccessibility="no">
          {Array.from({ length: value }, (_, index) => (
            <View
              key={index}
              style={[
                styles.visualUnitItem,
                {
                  backgroundColor: colors.harvestSoft,
                  borderColor: colors.warningBorder,
                },
              ]}
            >
              <Icon name={visualUnitIcon} size={16} color={colors.harvest} />
            </View>
          ))}
        </View>
      ) : null}

      {quickIncrements && quickIncrements.length > 0 ? (
        <View style={styles.quickRow} accessibilityLabel="Cantidades rápidas">
          {quickIncrements.map((quickValue) => {
            const boundedValue = Math.min(max, Math.max(min, quickValue));
            const selected = value === boundedValue;
            return (
              <TouchableOpacity
                key={quickValue}
                style={[
                  styles.quickBtn,
                  {
                    backgroundColor: selected ? colors.primarySoft : colors.surface,
                    borderColor: selected ? colors.primary : colors.border,
                  },
                ]}
                onPress={() => {
                  triggerLightHaptic();
                  onChange(boundedValue);
                }}
                activeOpacity={0.78}
                accessibilityRole="button"
                accessibilityLabel={`Usar cantidad ${boundedValue} ${formatUnitLabel(boundedValue, unit)}`}
              >
                <Text
                  style={[
                    styles.quickBtnText,
                    { color: selected ? colors.primaryText : colors.text },
                  ]}
                  maxFontSizeMultiplier={1.2}
                >
                  {quickValue}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  label: {
    fontFamily: Fonts.heading,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  stepperBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
    minHeight: 82,
  },
  stepBtn: {
    width: 72,
    height: 72,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnLeft: {},
  stepBtnRight: {},
  stepBtnDisabled: {
    opacity: 0.35,
  },
  valueDisplay: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 0,
    paddingHorizontal: 2,
    paddingVertical: 0,
  },
  valueNumber: {
    fontFamily: Fonts.heading,
    fontSize: 52,
    lineHeight: 54,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  unitLabel: {
    fontFamily: Fonts.body,
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 18,
  },
  helperInline: {
    fontFamily: Fonts.body,
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 16,
  },
  visualUnitRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
    marginTop: Spacing.xs,
  },
  visualUnitItem: {
    width: 26,
    height: 26,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  quickBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  quickBtnText: {
    fontFamily: Fonts.mono,
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
