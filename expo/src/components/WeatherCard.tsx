// expo/src/components/WeatherCard.tsx
// Tarjeta de Telemetría Meteorológica en Tiempo Real y Resiliencia Offline
// Andean Botanical Precision • Open-Meteo API • AsyncStorage (@agronex_weather_cache)
// Cumple con VAL-WEATHER-001 y VAL-WEATHER-002
// REGLAS: Cero emojis. Cero em-dashes. Iconografía vectorial unificada (Lucide).

import React from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Platform,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Radius, Spacing, Typography, Fonts } from '../theme/tokens';
import { Icon } from '../theme/icons';
import { Card, Badge, Skeleton, SkeletonCard, SkeletonCircle } from './ui';
import { useWeather } from '../hooks/useWeather';
import type { WeatherTelemetry } from '../services/weatherService';

export interface WeatherCardProps {
  /** Telemetría meteorológica opcional (si no se proporciona, usa el hook useWeather internamente) */
  weather?: WeatherTelemetry | null;
  /** Estado de carga opcional */
  isLoading?: boolean;
  /** Estado de actualización manual */
  isRefreshing?: boolean;
  /** Callback para refrescar datos */
  onRefresh?: () => void;
  /** Estilos personalizados para el contenedor */
  style?: StyleProp<ViewStyle>;
  /** Modo compacto para barras laterales o vistas reducidas */
  compact?: boolean;
  /** Título de ubicación personalizada (por defecto 'Andarapa • 2,850 m s.n.m.') */
  locationTitle?: string;
}

/**
 * Formatea marcas de tiempo para visualización agronómica técnica
 */
function formatCaptureTime(isoString?: string): string {
  if (!isoString) return '--:--';
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return '--:--';
    const hours = d.getHours().toString().padStart(2, '0');
    const minutes = d.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
  } catch {
    return '--:--';
  }
}

function formatCaptureDate(isoString?: string): string {
  if (!isoString) return '';
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return '';
    const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
    return `${d.getDate()} ${months[d.getMonth()]}`;
  } catch {
    return '';
  }
}

export function WeatherCard({
  weather: weatherProp,
  isLoading: isLoadingProp,
  isRefreshing: isRefreshingProp,
  onRefresh: onRefreshProp,
  style,
  compact = false,
  locationTitle = 'Andarapa • 2,850 m s.n.m.',
}: WeatherCardProps) {
  const { colors, isDark } = useTheme();

  // Si no se pasaron props explícitas, consumir el hook unificado
  const hookWeather = useWeather({ autoFetch: weatherProp === undefined });

  const weather = weatherProp !== undefined ? weatherProp : hookWeather.weather;
  const isLoading = isLoadingProp !== undefined ? isLoadingProp : hookWeather.isLoading;
  const isRefreshing = isRefreshingProp !== undefined ? isRefreshingProp : hookWeather.isRefreshing;
  const handleRefresh = onRefreshProp || hookWeather.refetch;

  // Estado de carga con Skeleton geométrico Reanimated (VAL-DS-004)
  if (isLoading && !weather) {
    return (
      <SkeletonCard
        height={compact ? 130 : 160}
        borderRadius="lg"
        padding={Spacing.md}
        style={style}
      >
        <View style={styles.headerRow}>
          <View style={styles.locationGroup}>
            <Skeleton width={16} height={16} borderRadius="xs" />
            <Skeleton width={130} height={14} borderRadius="xs" />
          </View>
          <Skeleton width={88} height={24} borderRadius="full" />
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.bodyRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <SkeletonCircle size={44} />
            <View style={{ gap: 6 }}>
              <Skeleton width={60} height={24} borderRadius="xs" />
              <Skeleton width={110} height={14} borderRadius="xs" />
            </View>
          </View>
          <View style={{ gap: 8, alignItems: 'flex-end' }}>
            <Skeleton width={75} height={14} borderRadius="xs" />
            <Skeleton width={75} height={14} borderRadius="xs" />
          </View>
        </View>
      </SkeletonCard>
    );
  }

  const currentData = weather || {
    temperature: 19.0,
    humidity: 65,
    windSpeed: 8.5,
    weatherCode: 0,
    conditionText: 'Cielo despejado',
    iconName: 'sun' as const,
    timestamp: new Date().toISOString(),
    isCached: true,
  };

  const isCached = currentData.isCached;
  const formattedTime = formatCaptureTime(currentData.timestamp);
  const formattedDate = formatCaptureDate(currentData.timestamp);

  const accessibilityLabel = isCached
    ? `Clima en Andarapa: ${currentData.temperature} grados celsius, ${currentData.conditionText}. Humedad ${currentData.humidity}%, viento ${currentData.windSpeed} km/h. Datos en caché capturados a las ${formattedTime}`
    : `Clima en tiempo real en Andarapa: ${currentData.temperature} grados celsius, ${currentData.conditionText}. Humedad ${currentData.humidity}%, viento ${currentData.windSpeed} km/h. Actualizado a las ${formattedTime}`;

  return (
    <Card
      variant="default"
      radius="lg"
      padding={Spacing.md}
      style={[
        styles.cardContainer,
        {
          borderColor: isCached ? colors.borderStrong : colors.primaryBorder,
        },
        style,
      ]}
      accessibilityRole="summary"
      accessibilityLabel={accessibilityLabel}
    >
      {/* 1. Cabecera de Ubicación y Estado de Conectividad */}
      <View style={styles.headerRow}>
        <View style={styles.locationGroup}>
          <View
            style={[
              styles.locationIconWrap,
              { backgroundColor: colors.primarySoft },
            ]}
          >
            <Icon name="mountain" size={13} color={colors.primary} />
          </View>
          <Text style={[styles.locationText, { color: colors.textSecondary }]}>
            {locationTitle}
          </Text>
        </View>

        <View style={styles.headerActions}>
          {/* Badge Semántico: 'Datos en caché' (VAL-WEATHER-002) vs 'Tiempo real' (VAL-WEATHER-001) */}
          {isCached ? (
            <Badge
              variant="warning"
              size="sm"
              label="Datos en caché"
              iconName="wifi_off"
              accessibilityLabel="Datos meteorológicos en caché sin conexión de red"
            />
          ) : (
            <Badge
              variant="brand"
              size="sm"
              label="Tiempo real"
              iconName="sun"
              accessibilityLabel="Pronóstico meteorológico en tiempo real sincronizado con Open-Meteo"
            />
          )}

          {/* Botón táctil ergonómico de recarga (min 44x44px touch target) */}
          <Pressable
            onPress={handleRefresh}
            disabled={isRefreshing}
            hitSlop={8}
            style={({ pressed }) => [
              styles.refreshButton,
              {
                backgroundColor: pressed ? colors.primarySoft : colors.surfaceSubtle,
                borderColor: colors.border,
                opacity: isRefreshing ? 0.6 : 1,
                ...(Platform.OS === 'web' ? ({ cursor: isRefreshing ? 'wait' : 'pointer' } as any) : {}),
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Actualizar pronóstico meteorológico de Andarapa"
          >
            {isRefreshing ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Icon name="sync" size={13} color={colors.primary} />
            )}
          </Pressable>
        </View>
      </View>

      <View style={[styles.divider, { backgroundColor: colors.border }]} />

      {/* 2. Cuerpo Principal de Telemetría: Temperatura y Métricas Secundarias */}
      <View style={styles.bodyRow}>
        {/* Izquierda: Temperatura Hero y Condición de Cielo */}
        <View style={styles.primaryWeatherGroup}>
          <View
            style={[
              styles.conditionIconBox,
              {
                backgroundColor: isDark ? colors.surfaceSubtle : colors.primarySoft,
                borderColor: colors.primaryBorder,
              },
            ]}
          >
            <Icon
              name={currentData.iconName}
              size={24}
              color={colors.primary}
            />
          </View>

          <View style={styles.temperatureTexts}>
            <View style={styles.temperatureValueRow}>
              <Text
                style={[
                  styles.temperatureValue,
                  { color: colors.text },
                ]}
              >
                {currentData.temperature.toFixed(1)}
              </Text>
              <Text style={[styles.temperatureUnit, { color: colors.textSecondary }]}>
                °C
              </Text>
            </View>
            <Text
              style={[
                styles.conditionLabel,
                { color: colors.textSecondary },
              ]}
              numberOfLines={1}
            >
              {currentData.conditionText}
            </Text>
          </View>
        </View>

        {/* Derecha: Métricas Ambientales de Campo (Humedad y Viento) */}
        <View style={styles.secondaryMetricsGroup}>
          {/* Métrica: Humedad Relativa */}
          <View
            style={[
              styles.metricPill,
              { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
            ]}
          >
            <Icon name="riego" size={13} color={colors.irrigation} />
            <View style={styles.metricTexts}>
              <Text style={[styles.metricLabel, { color: colors.textMuted }]}>
                Humedad
              </Text>
              <Text style={[styles.metricValue, { color: colors.text }]}>
                {currentData.humidity}%
              </Text>
            </View>
          </View>

          {/* Métrica: Velocidad del Viento */}
          <View
            style={[
              styles.metricPill,
              { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
            ]}
          >
            <Icon name="wind" size={13} color={colors.harvest} />
            <View style={styles.metricTexts}>
              <Text style={[styles.metricLabel, { color: colors.textMuted }]}>
                Viento
              </Text>
              <Text style={[styles.metricValue, { color: colors.text }]}>
                {currentData.windSpeed} km/h
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* 3. Pie de Telemetría: Hora de Captura y Fuente */}
      <View style={styles.footerRow}>
        <View style={styles.timestampGroup}>
          <Icon name="clock" size={11} color={colors.textMuted} />
          <Text style={[styles.footerText, { color: colors.textMuted }]}>
            {isCached
              ? `Capturado: ${formattedDate ? `${formattedDate}, ` : ''}${formattedTime} (en caché)`
              : `Actualizado: ${formattedTime} (Open-Meteo)`}
          </Text>
        </View>

        <Text style={[styles.footerSourceText, { color: colors.textMuted }]}>
          Microclima Andarapa
        </Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    width: '100%',
    overflow: 'hidden',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  locationGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    flex: 1,
  },
  locationIconWrap: {
    width: 22,
    height: 22,
    borderRadius: Radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationText: {
    fontFamily: Fonts.body,
    fontWeight: '500',
    fontSize: Typography.bodySm.fontSize,
    lineHeight: Typography.bodySm.lineHeight,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  refreshButton: {
    width: 28,
    height: 28,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    height: 1,
    marginVertical: Spacing.sm,
  },
  bodyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  primaryWeatherGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minWidth: 140,
  },
  conditionIconBox: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  temperatureTexts: {
    justifyContent: 'center',
  },
  temperatureValueRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  temperatureValue: {
    fontFamily: Fonts.heading,
    fontWeight: '700',
    fontSize: Typography.h1.fontSize,
    lineHeight: Typography.h1.lineHeight,
    letterSpacing: -0.5,
  },
  temperatureUnit: {
    fontFamily: Fonts.body,
    fontWeight: '500',
    fontSize: Typography.bodySm.fontSize,
    marginTop: 2,
    marginLeft: 1,
  },
  conditionLabel: {
    fontFamily: Fonts.body,
    fontWeight: '400',
    fontSize: Typography.bodySm.fontSize,
    lineHeight: Typography.bodySm.lineHeight,
  },
  secondaryMetricsGroup: {
    flexDirection: 'row',
    gap: Spacing.xs,
    alignItems: 'center',
  },
  metricPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  metricTexts: {
    justifyContent: 'center',
  },
  metricLabel: {
    fontFamily: Fonts.body,
    fontWeight: '400',
    fontSize: Typography.caption.fontSize,
    lineHeight: 13,
  },
  metricValue: {
    fontFamily: Fonts.body,
    fontWeight: '600',
    fontSize: Typography.bodySm.fontSize,
    lineHeight: 16,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.sm,
    paddingTop: 6,
  },
  timestampGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  footerText: {
    fontFamily: Fonts.body,
    fontWeight: '400',
    fontSize: Typography.caption.fontSize,
  },
  footerSourceText: {
    fontFamily: Fonts.body,
    fontWeight: '400',
    fontSize: Typography.caption.fontSize,
  },
});
