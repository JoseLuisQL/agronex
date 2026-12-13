// expo/src/components/WeatherCard.tsx
// Barra Minimalista de Telemetría Meteorológica en Tiempo Real y Resiliencia Offline
// Andean Clarity System • Open-Meteo API • AsyncStorage (@agronex_weather_cache)
// Cumple con VAL-WEATHER-001 y VAL-WEATHER-002
// REGLAS: Cero emojis. Cero em-dashes. Iconografía vectorial unificada (Lucide).

import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Platform,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Radius, Spacing, Fonts } from '../theme/tokens';
import { Icon } from '../theme/icons';
import { Skeleton } from './ui';
import { CalligraphInline } from './ui/CalligraphText';
import { useWeather } from '../hooks/useWeather';
import { useBranches } from '../services/branchService';
import { BranchManagementModal } from './modals/BranchManagementModal';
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
  /** Título de ubicación personalizada (por defecto toma la sede activa, ej. 'Andarapa · 2,850 m') */
  locationTitle?: string;
  /** Callback opcional al pulsar la insignia de sede */
  onLocationPress?: () => void;
}

function shortenCondition(text?: string): string {
  if (!text) return 'Despejado';
  const lower = text.toLowerCase();
  if (lower === 'cielo despejado' || lower === 'mayormente despejado') return 'Despejado';
  if (lower === 'parcialmente nublado') return 'Parc. nublado';
  return text;
}

export function WeatherCard({
  weather: weatherProp,
  isLoading: isLoadingProp,
  isRefreshing: isRefreshingProp,
  onRefresh: onRefreshProp,
  style,
  locationTitle: locationTitleProp,
  onLocationPress,
}: WeatherCardProps) {
  const { colors } = useTheme();
  const { width: viewportWidth } = useWindowDimensions();
  const isCompactWidth = viewportWidth < 560;
  const { activeBranch, activeBranchBadge } = useBranches();
  const [branchModalOpen, setBranchModalOpen] = useState(false);

  const locationTitle = locationTitleProp || activeBranchBadge;

  const hookWeather = useWeather({
    autoFetch: weatherProp === undefined,
    latitude: activeBranch.latitude,
    longitude: activeBranch.longitude,
  });

  const weather = weatherProp !== undefined ? weatherProp : hookWeather.weather;
  const isLoading = isLoadingProp !== undefined ? isLoadingProp : hookWeather.isLoading;
  const isRefreshing = isRefreshingProp !== undefined ? isRefreshingProp : hookWeather.isRefreshing;
  const handleRefresh = onRefreshProp || hookWeather.refetch;

  if (isLoading && !weather) {
    return <Skeleton height={42} borderRadius="md" style={style} />;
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
  const shortCondition = shortenCondition(currentData.conditionText);

  const accessibilityLabel = isCached
    ? `Clima en ${activeBranch.name}: ${currentData.temperature} grados celsius, ${currentData.conditionText}. Humedad ${currentData.humidity}%. Datos en caché`
    : `Clima en tiempo real en ${activeBranch.name}: ${currentData.temperature} grados celsius, ${currentData.conditionText}. Humedad ${currentData.humidity}%`;

  const handleOpenBranches = () => {
    if (onLocationPress) {
      onLocationPress();
    } else {
      setBranchModalOpen(true);
    }
  };

  return (
    <>
      <View
        style={[
          styles.barContainer,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
          style,
        ]}
        accessibilityRole="summary"
        accessibilityLabel={accessibilityLabel}
      >
        {/* Izquierda: Selector Interactivo Multi-Sede y Telemetría */}
        <View style={styles.leftGroup}>
          <Pressable
            onPress={handleOpenBranches}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`Sede activa ${locationTitle}. Pulsar para gestionar o cambiar de sede`}
            style={({ pressed }) => [
              styles.altitudeBadge,
              {
                maxWidth: isCompactWidth ? 168 : undefined,
                backgroundColor: colors.primarySoft,
                borderColor: colors.primaryBorder,
                opacity: pressed ? 0.85 : 1,
                ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
              },
            ]}
          >
            <Icon name="mountain" size={12} color={colors.primary} />
            <Text style={[styles.locationText, { color: colors.primary }]} numberOfLines={1}>
              <CalligraphInline variant="text" animation="smooth">
                {locationTitle}
              </CalligraphInline>
            </Text>
            <Icon name="chevrons-up-down" size={11} color={colors.primary} />
          </Pressable>

          <View style={styles.weatherGroup}>
            <Icon name={currentData.iconName} size={14} color={colors.harvest} />
            <Text style={[styles.tempText, { color: colors.text }]} numberOfLines={1}>
              <CalligraphInline variant="number" animation="snappy">
                {`${Math.round(currentData.temperature)}°C`}
              </CalligraphInline>
            </Text>
            {!isCompactWidth ? (
              <Text style={[styles.condText, { color: colors.textSecondary }]} numberOfLines={1}>
                <CalligraphInline variant="text" animation="smooth">
                  {`· ${shortCondition} · ${currentData.humidity}% H`}
                </CalligraphInline>
              </Text>
            ) : null}
          </View>
        </View>

        {/* Derecha: Estado Online/Caché + Recarga */}
        <Pressable
          onPress={handleRefresh}
          disabled={isRefreshing}
          hitSlop={8}
          style={({ pressed }) => [
            styles.statusPill,
            {
              backgroundColor: pressed ? colors.primarySoft : colors.surfaceSubtle,
              borderColor: colors.border,
              opacity: isRefreshing ? 0.6 : 1,
              ...(Platform.OS === 'web' ? ({ cursor: isRefreshing ? 'wait' : 'pointer' } as any) : {}),
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel={`Actualizar pronóstico meteorológico de ${activeBranch.name}`}
        >
          <View
            style={[
              styles.statusDot,
              { backgroundColor: isCached ? colors.warning : colors.online },
            ]}
          />
          <Text style={[styles.statusText, { color: colors.textSecondary }]} numberOfLines={1}>
            <CalligraphInline variant="text" animation="smooth">
              {isCached ? 'Caché' : 'En vivo'}
            </CalligraphInline>
          </Text>
          {isRefreshing ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Icon name="sync" size={11} color={colors.primary} />
          )}
        </Pressable>
      </View>

      {branchModalOpen && (
        <BranchManagementModal
          visible={branchModalOpen}
          onClose={() => setBranchModalOpen(false)}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  barContainer: {
    width: '100%',
    minHeight: 42,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.xs,
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  altitudeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  locationText: {
    flexShrink: 1,
    minWidth: 0,
    fontFamily: Fonts.body,
    fontWeight: '600',
    fontSize: 11,
    lineHeight: 14,
  },
  weatherGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 1,
    minWidth: 0,
  },
  tempText: {
    fontFamily: Fonts.mono,
    fontWeight: '600',
    fontSize: 12,
    lineHeight: 16,
  },
  condText: {
    fontFamily: Fonts.body,
    fontSize: 11,
    lineHeight: 15,
    flexShrink: 1,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontFamily: Fonts.body,
    fontWeight: '500',
    fontSize: 11,
    lineHeight: 14,
  },
});
