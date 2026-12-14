import React from 'react';
import type { DimensionValue, ImageStyle, StyleProp } from 'react-native';
import { Image, type ImageContentFit } from 'expo-image';
import { useTheme } from '../../theme/ThemeProvider';
import {
  SYSTEM_ILLUSTRATIONS,
  SYSTEM_PICTOGRAMS,
  type SystemIllustrationName,
  type SystemPictogramName,
} from '../../assets/systemArt';

export interface SystemPictogramProps {
  name: SystemPictogramName;
  size?: number;
  style?: StyleProp<ImageStyle>;
  accessibilityLabel?: string;
  testID?: string;
}

export function SystemPictogram({
  name,
  size = 64,
  style,
  accessibilityLabel,
  testID,
}: SystemPictogramProps) {
  return (
    <Image
      testID={testID}
      source={SYSTEM_PICTOGRAMS[name]}
      style={[{ width: size, height: size }, style]}
      contentFit="contain"
      transition={100}
      cachePolicy="memory-disk"
      accessibilityLabel={accessibilityLabel}
      alt={accessibilityLabel || ''}
    />
  );
}

export interface SystemIllustrationProps {
  name: SystemIllustrationName;
  variant?: 'auto' | 'light' | 'dark';
  width?: DimensionValue;
  height?: DimensionValue;
  aspectRatio?: number;
  contentFit?: ImageContentFit;
  style?: StyleProp<ImageStyle>;
  accessibilityLabel?: string;
  testID?: string;
}

export function SystemIllustration({
  name,
  variant = 'auto',
  width = '100%',
  height,
  aspectRatio,
  contentFit = 'cover',
  style,
  accessibilityLabel,
  testID,
}: SystemIllustrationProps) {
  const { isDark } = useTheme();
  const resolvedVariant = variant === 'auto' ? (isDark ? 'dark' : 'light') : variant;
  const source = SYSTEM_ILLUSTRATIONS[name][resolvedVariant];

  return (
    <Image
      testID={testID}
      source={source}
      style={[
        {
          width,
          height,
          aspectRatio,
        },
        style,
      ]}
      contentFit={contentFit}
      transition={160}
      cachePolicy="memory-disk"
      accessibilityLabel={accessibilityLabel}
      alt={accessibilityLabel || ''}
    />
  );
}
