// expo/src/components/UserAvatar.tsx
// Componente Oficial de Avatar de Usuario con Fallback Vectorial Profesional
// Estándar Visual Enterprise Agritech (Andean Agritech OS) • Cero Emojis
// Resiliente a modo offline y fallos de red en campo

import React, { useState, useEffect } from 'react';
import {
  View,
  Image,
  Text,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
  type ImageStyle,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Colors } from '../theme/colors';
import { Radius } from '../theme/tokens';

export interface UserAvatarProps {
  uri?: string | null;
  name?: string | null;
  role?: 'admin' | 'productor' | 'publico' | string;
  size?: number;
  borderRadius?: number;
  isOnline?: boolean;
  showOnlinePip?: boolean;
  style?: StyleProp<ViewStyle>;
  imageStyle?: StyleProp<ImageStyle>;
  borderColor?: string;
}

export function UserAvatar({
  uri,
  name,
  role = 'productor',
  size = 38,
  borderRadius: customRadius,
  isOnline,
  showOnlinePip = true,
  style,
  imageStyle,
  borderColor = Colors.primaryContainer,
}: UserAvatarProps) {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [uri]);

  const radius = customRadius !== undefined ? customRadius : Math.round(size / 2);
  const iconSize = Math.max(16, Math.round(size * 0.56));
  const pipSize = Math.max(8, Math.round(size * 0.26));

  const hasValidImage = Boolean(uri && !imageError);

  const defaultIconName: keyof typeof MaterialIcons.glyphMap =
    role === 'admin'
      ? 'admin-panel-settings'
      : role === 'productor'
      ? 'agriculture'
      : 'person';

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: radius,
          borderColor,
        },
        style,
      ]}
      accessibilityRole="image"
      accessibilityLabel={name ? `Avatar de ${name}` : 'Avatar de usuario'}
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
            },
          ]}
        >
          <MaterialIcons
            name={defaultIconName}
            size={iconSize}
            color={role === 'admin' ? Colors.secondary : Colors.primary}
          />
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
              backgroundColor: isOnline ? '#187A41' : Colors.tertiary,
              bottom: -1,
              right: -1,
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
    backgroundColor: Colors.surfaceContainerHighest,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  image: {
    backgroundColor: Colors.surfaceContainerHighest,
  },
  fallbackContainer: {
    backgroundColor: Colors.surfaceContainerHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  onlinePip: {
    position: 'absolute',
    borderWidth: 1.5,
    borderColor: Colors.surfaceContainerLowest,
    zIndex: 2,
  },
});
