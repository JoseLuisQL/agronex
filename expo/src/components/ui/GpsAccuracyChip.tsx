// expo/src/components/ui/GpsAccuracyChip.tsx
// Chip de Telemetría de Precisión Satelital GPS en Metros
// Andean Botanical Precision • Cero Emojis • Cero Em-Dashes
// Telemetría de Campo conforme a VAL-GPS-001

import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Icon } from '../../theme/icons';
import { Radius, Spacing, Typography } from '../../theme/tokens';
import { CalligraphInline } from './CalligraphText';

export interface GpsAccuracyChipProps {
  /**
   * Margen de error en metros reportado por el sensor satelital WGS84
   */
  accuracyMeters?: number | null;
  /**
   * Si se está sincronizando la señal satelital en este momento
   */
  isAcquiring?: boolean;
  /**
   * Callback opcional para refrescar la captura de coordenadas
   */
  onRefresh?: () => void;
  /**
   * Estilo de contenedor opcional
   */
  style?: any;
}

export function GpsAccuracyChip({
  accuracyMeters,
  isAcquiring = false,
  onRefresh,
  style,
}: GpsAccuracyChipProps) {
  const { colors } = useTheme();

  if (isAcquiring) {
    return (
      <View
        style={[
          styles.chipContainer,
          {
            backgroundColor: colors.surfaceSubtle,
            borderColor: colors.border,
          },
          style,
        ]}
        accessibilityRole="text"
        accessibilityLabel="Sincronizando señal satelital GPS"
      >
        <View style={styles.iconWrapper}>
          <Icon name="sync" size={13} color={colors.primary} />
        </View>
        <Text style={[styles.chipText, { color: colors.textSecondary }]}>
          Sincronizando satélites GPS...
        </Text>
      </View>
    );
  }

  if (accuracyMeters === null || accuracyMeters === undefined) {
    return null;
  }

  // Clasificación de precisión según estándares cartográficos:
  // <= 5m: Alta precisión (Verde botánico éxito)
  // <= 15m: Precisión óptima de campo (Verde primario)
  // > 15m: Precisión moderada (Ámbar advertencia)
  const isHighAccuracy = accuracyMeters <= 5;
  const isModerateAccuracy = accuracyMeters > 15;

  const badgeBg = isHighAccuracy
    ? colors.primarySoft
    : isModerateAccuracy
    ? colors.surfaceSubtle
    : colors.primarySoft;

  const badgeBorder = isHighAccuracy
    ? colors.primaryBorder
    : isModerateAccuracy
    ? colors.border
    : colors.primaryBorder;

  const badgeColor = isHighAccuracy
    ? colors.primaryDark
    : isModerateAccuracy
    ? colors.textSecondary
    : colors.primaryDark;

  const iconColor = isHighAccuracy
    ? colors.primary
    : isModerateAccuracy
    ? colors.harvest || colors.primary
    : colors.primary;

  const labelTier = isHighAccuracy
    ? 'Precisión Alta'
    : isModerateAccuracy
    ? 'Margen Amplio'
    : 'Precisión Óptima';

  return (
    <View
      style={[
        styles.chipContainer,
        {
          backgroundColor: badgeBg,
          borderColor: badgeBorder,
        },
        style,
      ]}
      accessibilityRole="text"
      accessibilityLabel={`Precisión GPS satelital: margen de ${accuracyMeters} metros`}
    >
      <View style={styles.iconWrapper}>
        <Icon name="gps" size={13} color={iconColor} />
      </View>
      <Text style={[styles.chipText, { color: badgeColor }]}>
        <CalligraphInline variant="number" animation="snappy">
          {`${labelTier}: ±${accuracyMeters.toFixed(1)} m`}
        </CalligraphInline>
      </Text>
      {onRefresh && (
        <Pressable
          onPress={onRefresh}
          style={styles.refreshBtn}
          accessibilityRole="button"
          accessibilityLabel="Volver a calibrar señal GPS"
          hitSlop={8}
        >
          <Icon name="sync" size={11} color={colors.textSecondary} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  chipContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignSelf: 'flex-start',
    gap: 5,
  },
  iconWrapper: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipText: {
    ...Typography.caption,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  refreshBtn: {
    marginLeft: 2,
    padding: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
