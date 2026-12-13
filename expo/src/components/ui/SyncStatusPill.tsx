// expo/src/components/ui/SyncStatusPill.tsx
// Indicador offline-first de sincronización con color, punto e instrucción textual.
// Estados canónicos Andean Clarity: local, pending, synced, error y offline.

import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  cancelAnimation,
} from 'react-native-reanimated';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Fonts } from '../../theme/tokens';
import { useReducedMotion } from '../../theme/motion';
import { Text } from './Text';

export type SyncStatusState = 'local' | 'pending' | 'synced' | 'error' | 'offline';

export interface SyncStatusPillProps {
  state: SyncStatusState;
  label?: string;
  compact?: boolean;
  testID?: string;
}

const DEFAULT_LABELS: Record<SyncStatusState, string> = {
  local: 'En el teléfono',
  pending: 'Por enviar',
  synced: 'Enviado',
  error: 'Error',
  offline: 'Sin señal',
};

export function SyncStatusPill({
  state,
  label,
  compact = false,
  testID,
}: SyncStatusPillProps) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (state === 'pending' && !reducedMotion) {
      pulse.value = 0;
      pulse.value = withRepeat(withTiming(1, { duration: 1800 }), -1, false);
    } else {
      cancelAnimation(pulse);
      pulse.value = 0;
    }
    return () => cancelAnimation(pulse);
  }, [state, reducedMotion, pulse]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + pulse.value * 1.6 }],
    opacity: state === 'pending' ? 0.55 * (1 - pulse.value) : 0,
  }));

  const palette = (() => {
    switch (state) {
      case 'local':
        return { fg: colors.warning, bg: colors.warningSoft };
      case 'pending':
        return { fg: colors.sync, bg: colors.syncSoft };
      case 'synced':
        return { fg: colors.success, bg: colors.successSoft };
      case 'error':
        return { fg: colors.error, bg: colors.errorContainer };
      case 'offline':
      default:
        return { fg: colors.textSecondary, bg: colors.surfaceSunk };
    }
  })();

  return (
    <View
      testID={testID}
      style={[
        styles.container,
        compact && styles.compact,
        { backgroundColor: palette.bg },
      ]}
      accessibilityRole="text"
      accessibilityLabel={label || DEFAULT_LABELS[state]}
    >
      <View style={styles.dotWrap}>
        {state === 'pending' ? (
          <Animated.View
            style={[
              styles.pulseDot,
              { backgroundColor: palette.fg },
              pulseStyle,
            ]}
          />
        ) : null}
        <View style={[styles.dot, { backgroundColor: palette.fg }]} />
      </View>
      <Text
        variant="caption"
        style={[styles.label, { color: palette.fg }]}
        numberOfLines={1}
      >
        {label || DEFAULT_LABELS[state]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: 30,
    borderRadius: Radius.sm,
    paddingLeft: 8,
    paddingRight: 12,
    paddingVertical: 5,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
  },
  compact: {
    minHeight: 26,
    paddingRight: 10,
    paddingVertical: 3,
    gap: 6,
  },
  dotWrap: {
    width: 12,
    height: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: Radius.full,
  },
  pulseDot: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: Radius.full,
  },
  label: {
    fontFamily: Fonts.body,
    fontWeight: '700',
  },
});

export default SyncStatusPill;
