// expo/src/components/ui/ActionTile.tsx
// Acción visual de alto reconocimiento para flujos operativos de AGRONEX.
// Combina pictograma grande, texto simple y física táctil accesible.

import React, { useCallback } from 'react';
import {
  View,
  Pressable,
  Platform,
  type GestureResponderEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Spacing, Fonts } from '../../theme/tokens';
import { ScalePresets, getSpringConfig, useReducedMotion } from '../../theme/motion';
import { Icon, type SemanticIconName } from '../../theme/icons';
import { Text } from './Text';
import { IconPlate, type IconPlateTone, type IconPlateSize } from './IconPlate';

type WebInteractionStyle = ViewStyle & {
  cursor?: 'pointer' | 'not-allowed';
  transition?: string;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function triggerLightHaptic() {
  if (Platform.OS === 'web') return;
  try {
    const Haptics = require('expo-haptics');
    if (Haptics?.impactAsync && Haptics?.ImpactFeedbackStyle) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  } catch {
    // Entorno sin soporte háptico.
  }
}

export interface ActionTileProps {
  title: string;
  subtitle?: string;
  iconName: SemanticIconName | string;
  tone?: IconPlateTone;
  iconSize?: IconPlateSize;
  onPress?: (event: GestureResponderEvent) => void;
  trailing?: React.ReactNode;
  showChevron?: boolean;
  selected?: boolean;
  compact?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}

export function ActionTile({
  title,
  subtitle,
  iconName,
  tone = 'primary',
  iconSize = 'lg',
  onPress,
  trailing,
  showChevron = true,
  selected = false,
  compact = false,
  disabled = false,
  style,
  accessibilityLabel,
  accessibilityHint,
  testID,
}: ActionTileProps) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const scale = useSharedValue<number>(ScalePresets.normal);
  const opacity = useSharedValue<number>(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const handlePressIn = useCallback(() => {
    if (disabled) return;
    triggerLightHaptic();
    if (reducedMotion) {
      opacity.value = withTiming(0.86, { duration: 0 });
    } else {
      scale.value = withSpring(ScalePresets.cardPressed, getSpringConfig('press', false));
    }
  }, [disabled, reducedMotion, opacity, scale]);

  const handlePressOut = useCallback(() => {
    if (reducedMotion) {
      opacity.value = withTiming(1, { duration: 0 });
    } else {
      scale.value = withSpring(ScalePresets.normal, getSpringConfig('press', false));
    }
  }, [reducedMotion, opacity, scale]);

  const minHeight = compact ? 64 : 76;

  return (
    <AnimatedPressable
      testID={testID}
      disabled={disabled}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled, selected }}
      style={[
        {
          minHeight,
          borderRadius: Radius.lg,
          borderCurve: 'continuous',
          borderWidth: selected ? 1.5 : 1,
          borderColor: selected ? colors.primary : colors.border,
          backgroundColor: selected ? colors.primarySoft : colors.surface,
          paddingHorizontal: compact ? Spacing.sm : Spacing.md,
          paddingVertical: compact ? Spacing.sm : Spacing.md,
          flexDirection: 'row',
          alignItems: 'center',
          gap: Spacing.md,
          opacity: disabled ? 0.55 : 1,
          ...(Platform.OS === 'web'
            ? ({
                cursor: disabled ? 'not-allowed' : 'pointer',
                transition: 'background-color 150ms ease, border-color 150ms ease',
              } as WebInteractionStyle)
            : {}),
        },
        animatedStyle,
        style,
      ]}
    >
      <IconPlate
        iconName={iconName}
        tone={tone}
        size={compact ? 'md' : iconSize}
        solid={selected}
        bordered={!selected}
      />

      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text
          variant="bodyLg"
          style={{
            color: selected ? colors.primaryText : colors.text,
            fontFamily: Fonts.heading,
            fontWeight: '700',
          }}
          numberOfLines={1}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text
            variant="bodySm"
            style={{ color: colors.textSecondary, lineHeight: compact ? 16 : 18 }}
            numberOfLines={compact ? 1 : 2}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>

      {trailing}
      {!trailing && showChevron ? (
        <Icon name="chevron_right" size={18} color={selected ? colors.primary : colors.textMuted} />
      ) : null}
    </AnimatedPressable>
  );
}

export default ActionTile;
