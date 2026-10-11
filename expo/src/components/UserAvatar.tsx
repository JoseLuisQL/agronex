// expo/src/components/UserAvatar.tsx
// Componente Oficial de Identidad de Usuario con Iconografía Vectorial e Insignia Institucional
// Estándar Visual Enterprise Agritech (Andean Botanical Precision) - Cero Emojis - Sin círculos de iniciales genéricos
// Resiliente a modo offline y fallos de red en campo

import React, { useState, useEffect } from 'react';
import {
  View,
  Image,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
  type ImageStyle,
} from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Icon } from '../theme/icons';
import { AgronexLogo } from './AgronexLogo';

export interface UserAvatarProps {
  uri?: string | null;
  name?: string | null;
  role?: 'admin' | 'productor' | 'publico' | string;
  size?: number;
  borderRadius?: number;
  isOnline?: boolean;
  showOnlinePip?: boolean;
  useBrandLogo?: boolean;
  style?: StyleProp<ViewStyle>;
  imageStyle?: StyleProp<ImageStyle>;
  borderColor?: string;
}

export function getInitials(name?: string | null): string {
  if (!name) return '';
  const cleaned = name
    .trim()
    .replace(/^(don|doña|dona|sr\.?|sra\.?|ing\.?)\s+/i, '')
    .trim();
  const parts = (cleaned || name.trim())
    .split(/\s+/)
    .filter((part) => /[a-zA-ZÁÉÍÓÚÑáéíóúñ]/.test(part));

  if (parts.length === 0) return '';
  if (parts.length === 1) {
    const match = parts[0].match(/[a-zA-ZÁÉÍÓÚÑáéíóúñ]/);
    return match ? match[0].toUpperCase() : '';
  }

  const first = parts[0].match(/[a-zA-ZÁÉÍÓÚÑáéíóúñ]/)?.[0] ?? '';
  const second = parts[1].match(/[a-zA-ZÁÉÍÓÚÑáéíóúñ]/)?.[0] ?? '';
  return `${first}${second}`.toUpperCase();
}

export function UserAvatar({
  uri,
  name,
  role = 'productor',
  size = 36,
  borderRadius: customRadius,
  isOnline,
  showOnlinePip = true,
  useBrandLogo = false,
  style,
  imageStyle,
  borderColor,
}: UserAvatarProps) {
  const { colors } = useTheme();
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [uri]);

  // Geometría squircle técnica (28% del tamaño) en lugar de círculo genérico de iniciales
  const radius = customRadius !== undefined ? customRadius : Math.max(8, Math.round(size * 0.28));
  const iconSize = Math.round(size * 0.48);
  const logoSize = Math.round(size * 0.62);
  const pipSize = Math.max(8, Math.round(size * 0.24));

  const hasValidImage = Boolean(uri && !imageError);
  const fallbackBg = useBrandLogo
    ? colors.surfaceSubtle
    : role === 'admin'
    ? colors.surfaceSubtle
    : colors.primarySoft;
  const resolvedBorderColor = borderColor ?? colors.border;

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: fallbackBg,
          borderColor: resolvedBorderColor,
        },
        style,
      ]}
      accessibilityRole="image"
      accessibilityLabel={name ? `Perfil de ${name}` : 'Perfil de usuario'}
    >
      {hasValidImage ? (
        <Image
          source={{ uri: uri! }}
          style={[
            styles.image,
            {
              width: size,
              height: size,
              borderRadius: radius,
              backgroundColor: colors.surfaceSubtle,
            },
            imageStyle,
          ]}
          resizeMode="cover"
          onError={() => setImageError(true)}
        />
      ) : (
        <View
          style={[
            styles.fallbackContainer,
            {
              width: size,
              height: size,
              borderRadius: radius,
              backgroundColor: fallbackBg,
            },
          ]}
        >
          {useBrandLogo ? (
            <AgronexLogo variant="symbol" width={logoSize} height={logoSize} />
          ) : (
            <Icon
              name={role === 'admin' ? 'shield_check' : 'user'}
              size={iconSize}
              color={colors.primary}
            />
          )}
        </View>
      )}

      {showOnlinePip && isOnline !== undefined && (
        <View
          style={[
            styles.onlinePip,
            {
              width: pipSize,
              height: pipSize,
              borderRadius: Math.round(pipSize / 2),
              backgroundColor: isOnline ? colors.online : colors.textMuted,
              borderColor: colors.surface,
              bottom: -2,
              right: -2,
            },
          ]}
          accessibilityLabel={isOnline ? 'Usuario en línea' : 'Modo local de campo'}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  image: {
    overflow: 'hidden',
  },
  fallbackContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  onlinePip: {
    position: 'absolute',
    borderWidth: 1.5,
    zIndex: 2,
  },
});
