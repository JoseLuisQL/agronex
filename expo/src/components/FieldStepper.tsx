// expo/src/components/FieldStepper.tsx
// Control Numérico Ergonómico de Gran Formato para Campo - AGRONEX OS
// Diseñado para agricultores en Andarapa: botones táctiles gigantes (+ y -), cero teclado obligatorio, alto contraste solar.
// REGLA: Cero emojis. Iconografía vectorial con MaterialIcons.

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, type ViewStyle } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Colors } from '../theme/colors';
import { Radius, Spacing, Typography, Fonts } from '../theme/tokens';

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
  const handleDecrement = () => {
    const next = Math.max(min, Number((value - step).toFixed(2)));
    onChange(next);
  };

  const handleIncrement = () => {
    const next = Math.min(max, Number((value + step).toFixed(2)));
    onChange(next);
  };

  const handleQuickAdd = (inc: number) => {
    const next = Math.min(max, Math.max(min, Number((value + inc).toFixed(2))));
    onChange(next);
  };

  const isMin = value <= min;
  const isMax = value >= max;

  return (
    <View style={[styles.container, style]}>
      {/* Etiqueta Superior Clara */}
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>
        {helperText ? <Text style={styles.helperText}>{helperText}</Text> : null}
      </View>

      {/* Contenedor Principal del Stepper Táctil */}
      <View style={styles.stepperBox}>
        {/* Botón Disminuir (-) Gigante */}
        <TouchableOpacity
          style={[styles.stepBtn, isMin && styles.stepBtnDisabled]}
          onPress={handleDecrement}
          disabled={isMin}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={`Disminuir ${label}`}
        >
          <MaterialIcons
            name="remove"
            size={28}
            color={isMin ? Colors.inkSoft : Colors.primaryDark}
          />
        </TouchableOpacity>

        {/* Valor Central Gigante con Unidad */}
        <View style={styles.valueDisplay}>
          <Text style={styles.valueNumber}>{value}</Text>
          <Text style={styles.valueUnit}>{unit}</Text>
        </View>

        {/* Botón Aumentar (+) Gigante */}
        <TouchableOpacity
          style={[styles.stepBtn, isMax && styles.stepBtnDisabled]}
          onPress={handleIncrement}
          disabled={isMax}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={`Aumentar ${label}`}
        >
          <MaterialIcons
            name="add"
            size={28}
            color={isMax ? Colors.inkSoft : Colors.primary}
          />
        </TouchableOpacity>
      </View>

      {/* Botones de Salto Rápido Opcionales (ej. +5, +10) */}
      {quickIncrements && quickIncrements.length > 0 && (
        <View style={styles.quickRow}>
          <Text style={styles.quickLabel}>Sumar rápido:</Text>
          {quickIncrements.map((inc) => (
            <TouchableOpacity
              key={inc}
              style={styles.quickChip}
              onPress={() => handleQuickAdd(inc)}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={`Sumar ${inc} ${unit}`}
            >
              <Text style={styles.quickChipText}>+{inc}</Text>
            </TouchableOpacity>
          ))}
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
  },
  label: {
    fontFamily: Fonts.heading,
    fontSize: 15,
    fontWeight: '700',
    color: Colors.ink,
  },
  helperText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.inkMuted,
  },
  stepperBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    overflow: 'hidden',
    minHeight: 64, // Altura táctil para campo
  },
  stepBtn: {
    width: 68,
    minHeight: 64,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceContainerLow,
  },
  stepBtnDisabled: {
    backgroundColor: Colors.surfaceSubtle,
    opacity: 0.4,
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
    color: Colors.ink,
    letterSpacing: -0.5,
  },
  valueUnit: {
    fontFamily: Fonts.body,
    fontSize: 15,
    fontWeight: '700',
    color: Colors.primaryDark,
    textTransform: 'uppercase',
  },
  quickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: Spacing.sm,
  },
  quickLabel: {
    fontFamily: Fonts.body,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.inkMuted,
  },
  quickChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primaryFixed,
    borderWidth: 1,
    borderColor: Colors.primaryLine,
  },
  quickChipText: {
    fontFamily: Fonts.mono,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
});
