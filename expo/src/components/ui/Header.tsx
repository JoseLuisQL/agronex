// expo/src/components/ui/Header.tsx
// Cabecera Unificada y Responsiva (Header) - Andean Botanical Precision (Enterprise Agritech OS)
// Borde hairline inferior de 1px constante, adaptabilidad a móvil y escritorio (VAL-CROSS-001)
// Cero emojis • Iconografía vectorial unificada (Lucide) • Ergonomía táctil de campo (WCAG 2.5.5)

import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Platform,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '../../context/AppProvider';
import { useTheme } from '../../theme/ThemeProvider';
import { useResponsive } from '../../theme/useResponsive';
import { Radius, Spacing, Fonts } from '../../theme/tokens';
import { Icon } from '../../theme/icons';
import { UserAvatar } from '../UserAvatar';
import { AgronexLogo } from '../AgronexLogo';

export interface HeaderProps {
  /** Título principal */
  title?: string;
  /** Subtítulo o ubicación técnica */
  subtitle?: string;
  /** Mostrar botón de retroceso accesible */
  showBack?: boolean;
  /** Callback personalizado para retroceso */
  onBackPress?: () => void;
  /** Mostrar banda o chip de telemetría */
  showTelemetryBand?: boolean;
  /** Mostrar avatar del usuario activo en móvil */
  showAvatar?: boolean;
  /** Mostrar logotipo símbolo de AGRONEX */
  showLogo?: boolean;
  /** Mostrar botón accesible conmutador de tema (Light/Dark) */
  showThemeToggle?: boolean;
  /** Mostrar botón de acceso a la guía de bienvenida */
  showHelpTour?: boolean;
  /** Callback al presionar el botón de la guía */
  onHelpTourPress?: () => void;
  /** Callback al presionar el avatar del usuario */
  onAvatarPress?: () => void;
  /** Acción o componente personalizado a la derecha */
  rightAction?: React.ReactNode;
  /** Saludo opcional que reemplaza el título principal */
  greeting?: string;
  /** Ubicación territorial (ej. 'Andarapa, Apurímac') */
  location?: string;
  /** Insignia de campaña agrícola */
  campaignBadge?: string;
  /** Estilos personalizados para el contenedor */
  style?: StyleProp<ViewStyle>;
}

export function Header({
  title,
  subtitle,
  showBack = false,
  onBackPress,
  showAvatar = true,
  showLogo = false,
  showThemeToggle = true,
  showHelpTour = false,
  onHelpTourPress,
  onAvatarPress,
  rightAction,
  greeting,
  location,
  style,
}: HeaderProps) {
  const router = useRouter();
  const { colors, isDark, toggleTheme } = useTheme();
  const { isDesktop } = useResponsive();
  const { user, isOnline } = useApp();

  const [backHovered, setBackHovered] = useState(false);
  const [themeHovered, setThemeHovered] = useState(false);
  const [helpHovered, setHelpHovered] = useState(false);

  const handleBack = () => {
    if (onBackPress) {
      onBackPress();
      return;
    }
    if (router.canGoBack()) {
      router.back();
    } else if (user?.role === 'admin') {
      router.replace('/(admin)');
    } else {
      router.replace('/(productor)');
    }
  };

  const displayTitle = greeting || title || 'AGRONEX';
  const displaySubtext = subtitle || location || '';

  return (
    <View
      style={[
        styles.wrapper,
        {
          backgroundColor: colors.surface,
          borderBottomColor: colors.border,
        },
        style,
      ]}
    >
      <View style={[styles.topAppBar, { backgroundColor: colors.surface }]}>
        {/* Grupo Izquierdo (Leading) */}
        <View style={styles.leadingGroup}>
          {showBack ? (
            <Pressable
              onPress={handleBack}
              onHoverIn={() => setBackHovered(true)}
              onHoverOut={() => setBackHovered(false)}
              style={[
                styles.iconButton,
                {
                  backgroundColor: backHovered ? colors.primarySoft : colors.surfaceSubtle,
                  borderColor: colors.border,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Volver a la pantalla anterior"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Icon name="arrow_left" size={18} color={colors.primary} />
            </Pressable>
          ) : showLogo ? (
            <AgronexLogo variant="symbol" height={32} width={32} style={{ marginRight: Spacing.xs }} />
          ) : showAvatar && !isDesktop ? (
            onAvatarPress ? (
              <Pressable
                onPress={onAvatarPress}
                accessibilityRole="button"
                accessibilityLabel="Abrir perfil de usuario"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                style={{ marginRight: Spacing.xs, ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}) }}
              >
                <UserAvatar
                  uri={(user as { avatar?: string } | null)?.avatar || null}
                  size={36}
                  role={user?.role || 'productor'}
                  name={user?.name || 'Operador'}
                  showOnlinePip={true}
                  isOnline={isOnline}
                />
              </Pressable>
            ) : (
              <UserAvatar
                uri={(user as { avatar?: string } | null)?.avatar || null}
                size={36}
                role={user?.role || 'productor'}
                name={user?.name || 'Operador'}
                showOnlinePip={true}
                isOnline={isOnline}
                style={{ marginRight: Spacing.xs }}
              />
            )
          ) : null}

          {/* Título y Subtítulo de la Cabecera */}
          <View style={styles.brandTitleCol}>
            <Text
              style={[
                styles.brandTitle,
                {
                  color: colors.text,
                },
              ]}
              numberOfLines={1}
            >
              {displayTitle}
            </Text>
            {displaySubtext ? (
              <Text
                style={[
                  styles.brandSubtext,
                  {
                    color: colors.textSecondary,
                  },
                ]}
                numberOfLines={1}
              >
                {displaySubtext}
              </Text>
            ) : null}
          </View>
        </View>

        {/* Grupo Derecho (Trailing) */}
        <View style={styles.trailingGroup}>
          {showThemeToggle && (
            <Pressable
              onPress={toggleTheme}
              onHoverIn={() => setThemeHovered(true)}
              onHoverOut={() => setThemeHovered(false)}
              style={[
                styles.themeToggleButton,
                {
                  backgroundColor: themeHovered ? colors.primarySoft : colors.surfaceSubtle,
                  borderColor: colors.border,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Icon
                name={isDark ? 'sun' : 'moon'}
                size={18}
                color={isDark ? colors.warning : colors.textSecondary}
              />
            </Pressable>
          )}

          {(showHelpTour || Boolean(onHelpTourPress)) && (
            <Pressable
              onPress={onHelpTourPress}
              onHoverIn={() => setHelpHovered(true)}
              onHoverOut={() => setHelpHovered(false)}
              style={[
                styles.iconButton,
                {
                  backgroundColor: helpHovered ? colors.primarySoft : colors.surfaceSubtle,
                  borderColor: colors.border,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Guía interactiva de primer uso"
              testID="header-help-tour-btn"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Icon name="book_open" size={17} color={colors.primary} />
            </Pressable>
          )}

          {rightAction ? rightAction : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderBottomWidth: 1, // 1px hairline border
    zIndex: 40,
  },
  topAppBar: {
    height: 58,
    paddingHorizontal: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  leadingGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginRight: Spacing.xs,
  },
  brandTitleCol: {
    flex: 1,
    justifyContent: 'center',
  },
  brandTitle: {
    fontFamily: Fonts.heading,
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 20,
    letterSpacing: -0.2,
  },
  brandSubtext: {
    fontFamily: Fonts.body,
    fontSize: 11,
    marginTop: 1,
  },
  trailingGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  themeToggleButton: {
    width: 44,
    height: 44,
    minWidth: 44,
    minHeight: 44,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1, // 1px hairline border
    position: 'relative',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1, // 1px hairline border
    position: 'relative',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
});

export default Header;
