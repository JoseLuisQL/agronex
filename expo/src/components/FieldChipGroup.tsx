// expo/src/components/FieldChipGroup.tsx
// Selector Visual de Opciones de Campo - AGRONEX OS
// Diseñado para agricultores: botones de un solo toque con iconos claros y texto comprensible.
// REGLA: Cero emojis. Iconografía vectorial con MaterialIcons.

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, type ViewStyle } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Colors } from '../theme/colors';
import { Radius, Spacing, Typography, Fonts, Shadows } from '../theme/tokens';

export interface FieldChipOption {
  key: string;
  label: string;
  subLabel?: string;
  iconName?: keyof typeof MaterialIcons.glyphMap;
}

export interface FieldChipGroupProps {
  label?: string;
  helperText?: string;
  options: FieldChipOption[];
  selectedKey: string;
  onSelect: (key: string) => void;
  columns?: 1 | 2 | 3;
  style?: ViewStyle;
}

export function FieldChipGroup({
  label,
  helperText,
  options,
  selectedKey,
  onSelect,
  columns = 2,
  style,
}: FieldChipGroupProps) {
  return (
    <View style={[styles.container, style]}>
      {label ? (
        <View style={styles.labelRow}>
          <Text style={styles.label}>{label}</Text>
          {helperText ? <Text style={styles.helperText}>{helperText}</Text> : null}
        </View>
      ) : null}

      <View style={[styles.grid, columns === 1 && styles.gridCol1, columns === 3 && styles.gridCol3]}>
        {options.map((opt) => {
          const isSelected = opt.key === selectedKey;
          return (
            <TouchableOpacity
              key={opt.key}
              style={[
                styles.chip,
                isSelected ? styles.chipSelected : styles.chipUnselected,
                columns === 1 && styles.chipFull,
              ]}
              onPress={() => onSelect(opt.key)}
              activeOpacity={0.8}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`${opt.label}${opt.subLabel ? `, ${opt.subLabel}` : ''}`}
            >
              {opt.iconName ? (
                <View style={[styles.iconWrap, isSelected ? styles.iconWrapSelected : styles.iconWrapUnselected]}>
                  <MaterialIcons
                    name={opt.iconName}
                    size={22}
                    color={isSelected ? '#FFFFFF' : Colors.primaryDark}
                  />
                </View>
              ) : null}

              <View style={styles.textCol}>
                <Text style={[styles.chipText, isSelected ? styles.chipTextSelected : styles.chipTextUnselected]}>
                  {opt.label}
                </Text>
                {opt.subLabel ? (
                  <Text
                    style={[
                      styles.chipSubText,
                      isSelected ? styles.chipSubTextSelected : styles.chipSubTextUnselected,
                    ]}
                  >
                    {opt.subLabel}
                  </Text>
                ) : null}
              </View>

              {isSelected ? (
                <MaterialIcons name="check-circle" size={20} color="#FFFFFF" style={styles.checkIcon} />
              ) : null}
            </TouchableOpacity>
          );
        })}
      </View>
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
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  gridCol1: {
    flexDirection: 'column',
  },
  gridCol3: {
    gap: 6,
  },
  chip: {
    flex: 1,
    minWidth: '47%',
    minHeight: 52, // Altura táctil para campo
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: Radius.md,
    gap: 10,
  },
  chipFull: {
    minWidth: '100%',
  },
  chipSelected: {
    backgroundColor: Colors.primary,
    borderWidth: 1.5,
    borderColor: Colors.primaryDark,
    ...Shadows.tactile1,
  },
  chipUnselected: {
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapSelected: {
    backgroundColor: Colors.primaryDark,
  },
  iconWrapUnselected: {
    backgroundColor: Colors.surfaceContainerLow,
  },
  textCol: {
    flex: 1,
  },
  chipText: {
    fontFamily: Fonts.heading,
    fontSize: 14,
    fontWeight: '700',
  },
  chipTextSelected: {
    color: '#FFFFFF',
  },
  chipTextUnselected: {
    color: Colors.ink,
  },
  chipSubText: {
    fontFamily: Fonts.body,
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  chipSubTextSelected: {
    color: Colors.onPrimaryContainer,
  },
  chipSubTextUnselected: {
    color: Colors.inkMuted,
  },
  checkIcon: {
    marginLeft: 2,
  },
});
