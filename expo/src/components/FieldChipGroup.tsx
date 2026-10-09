// expo/src/components/FieldChipGroup.tsx
// Selector Visual de Opciones de Campo - AGRONEX OS (Andean Botanical Precision)
// Diseñado para agricultores: botones de un solo toque con iconos claros y texto comprensible.
// Adaptado dinámicamente al tema activo (Light/Dark) • Altura táctil mínima de 48px • Cero emojis.

import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  type ViewStyle,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useTheme } from '../theme/ThemeProvider';
import { Radius, Spacing, Fonts, Shadows } from '../theme/tokens';
import { Icon, type SemanticIconName } from '../theme/icons';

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

export interface FieldChipOption {
  key: string;
  label: string;
  subLabel?: string;
  iconName?: keyof typeof MaterialIcons.glyphMap;
  semanticIcon?: SemanticIconName;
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
  const { colors } = useTheme();

  return (
    <View style={[styles.container, style]}>
      {label ? (
        <View style={styles.labelRow}>
          <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
          {helperText ? (
            <Text style={[styles.helperText, { color: colors.textMuted }]}>
              {helperText}
            </Text>
          ) : null}
        </View>
      ) : null}

      <View
        style={[
          styles.grid,
          columns === 1 && styles.gridCol1,
          columns === 3 && styles.gridCol3,
        ]}
      >
        {options.map((opt) => {
          const isSelected = opt.key === selectedKey;
          return (
            <TouchableOpacity
              key={opt.key}
              style={[
                styles.chip,
                {
                  backgroundColor: isSelected ? colors.primary : colors.surface,
                  borderColor: isSelected ? colors.primaryDark : colors.borderStrong,
                },
                isSelected && Shadows.tactile1,
                columns === 1 && styles.chipFull,
              ]}
              onPress={() => {
                triggerLightHaptic();
                onSelect(opt.key);
              }}
              activeOpacity={0.8}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`${opt.label}${opt.subLabel ? `, ${opt.subLabel}` : ''}`}
            >
              {opt.semanticIcon ? (
                <View
                  style={[
                    styles.iconWrap,
                    {
                      backgroundColor: isSelected
                        ? colors.primaryDark
                        : colors.surfaceSubtle,
                    },
                  ]}
                >
                  <Icon
                    name={opt.semanticIcon}
                    size={20}
                    color={isSelected ? '#FFFFFF' : colors.primary}
                  />
                </View>
              ) : opt.iconName ? (
                <View
                  style={[
                    styles.iconWrap,
                    {
                      backgroundColor: isSelected
                        ? colors.primaryDark
                        : colors.surfaceSubtle,
                    },
                  ]}
                >
                  <MaterialIcons
                    name={opt.iconName}
                    size={22}
                    color={isSelected ? '#FFFFFF' : colors.primary}
                  />
                </View>
              ) : null}

              <View style={styles.textCol}>
                <Text
                  style={[
                    styles.chipText,
                    { color: isSelected ? '#FFFFFF' : colors.text },
                  ]}
                >
                  {opt.label}
                </Text>
                {opt.subLabel ? (
                  <Text
                    style={[
                      styles.chipSubText,
                      {
                        color: isSelected ? '#E6F1EA' : colors.textMuted,
                      },
                    ]}
                  >
                    {opt.subLabel}
                  </Text>
                ) : null}
              </View>

              {isSelected ? (
                <MaterialIcons
                  name="check-circle"
                  size={20}
                  color="#FFFFFF"
                  style={styles.checkIcon}
                />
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
    minHeight: 52, // Altura táctil para campo (min 48px)
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    gap: 10,
  },
  chipFull: {
    minWidth: '100%',
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: {
    flex: 1,
  },
  chipText: {
    fontFamily: Fonts.heading,
    fontSize: 14,
    fontWeight: '700',
  },
  chipSubText: {
    fontFamily: Fonts.body,
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  checkIcon: {
    marginLeft: 2,
  },
});
