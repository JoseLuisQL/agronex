// expo/src/components/FieldChipGroup.tsx
// Selector Visual de Opciones de Campo - AGRONEX OS (Andean Botanical Precision)
// Diseñado para agricultores: botones de un solo toque con iconos claros y texto comprensible.
// Adaptado dinámicamente al tema activo (Light/Dark) - Altura táctil mínima de 48px - Cero emojis.

import React, { useState } from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  Platform,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Radius, Spacing, Fonts } from '../theme/tokens';
import { Icon, type SemanticIconName } from '../theme/icons';
import { CalligraphRNText as Text } from './ui/CalligraphText';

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
  iconName?: SemanticIconName | string;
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
  const [gridWidth, setGridWidth] = useState(0);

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
        onLayout={(e) => setGridWidth(e.nativeEvent.layout.width)}
      >
        {options.map((opt) => {
          const isSelected = opt.key === selectedKey;
          const resolvedIcon = (opt.semanticIcon || opt.iconName) as SemanticIconName | undefined;

          // Reajuste automatico e inteligente: mide el ancho real del chip y escala
          // la fuente para que la etiqueta SIEMPRE quepa completa (web + nativo).
          const cols = columns === 1 ? 1 : columns === 3 ? 3 : 2;
          const chipWidth = gridWidth > 0 ? (gridWidth - 6 * (cols - 1)) / cols : 170;
          const reservedWidth =
            24 + // padding horizontal del chip
            (resolvedIcon ? 15 + 8 : 0) + // icono + gap
            (isSelected ? 14 + 8 : 0) + // check + gap
            8; // margen de seguridad
          const availWidth = Math.max(48, chipWidth - reservedWidth);
          const estimatedTextWidth = opt.label.length * 8.6; // fuente display amplia a 14px
          const fontScale = Math.min(1, availWidth / Math.max(1, estimatedTextWidth));
          const dynamicFontSize = Math.max(10, Math.floor(14 * fontScale * 10) / 10);

          return (
            <TouchableOpacity
              key={opt.key}
              style={[
                styles.chip,
                {
                  backgroundColor: isSelected ? colors.primarySoft : colors.surface,
                  borderColor: isSelected ? colors.primary : colors.border,
                },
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
              {resolvedIcon ? (
                <Icon
                  name={resolvedIcon}
                  size={15}
                  color={isSelected ? colors.primary : colors.textSecondary}
                />
              ) : null}

              <View style={styles.textCol}>
                <Text
                  style={[
                    styles.chipText,
                    {
                      color: isSelected ? colors.primary : colors.text,
                      fontSize: dynamicFontSize,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {opt.label}
                </Text>
                {opt.subLabel ? (
                  <Text
                    style={[
                      styles.chipSubText,
                      { color: colors.textMuted },
                    ]}
                    numberOfLines={2}
                  >
                    {opt.subLabel}
                  </Text>
                ) : null}
              </View>

              {isSelected ? (
                <Icon name="check" size={14} color={colors.primary} />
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
    marginBottom: Spacing.xs,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 6,
    flexWrap: 'wrap',
    gap: 4,
  },
  label: {
    fontFamily: Fonts.heading,
    fontSize: 13,
    fontWeight: '700',
  },
  helperText: {
    fontFamily: Fonts.body,
    fontSize: 11,
    fontWeight: '500',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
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
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    gap: 8,
  },
  chipFull: {
    minWidth: '100%',
  },
  textCol: {
    flex: 1,
    flexShrink: 1,
  },
  chipText: {
    fontFamily: Fonts.heading,
    fontSize: 14,
    fontWeight: '600',
  },
  chipSubText: {
    fontFamily: Fonts.body,
    fontSize: 11,
    marginTop: 1,
  },
});
