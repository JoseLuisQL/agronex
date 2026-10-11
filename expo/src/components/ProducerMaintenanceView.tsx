// expo/src/components/ProducerMaintenanceView.tsx
// Vista Minimalista en Tiempo Real de Modo de Mantenimiento para Productores
// Andean Botanical Precision - Cero Emojis - Cero Em-Dashes - Iconografía Vectorial Lucide 1.5px

import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  Platform,
} from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Radius, Spacing, Fonts } from '../theme/tokens';
import { Icon } from '../theme/icons';
import {
  Button,
  IconButton,
  CalligraphRNText as Text,
} from './ui';
import { AgronexLogo } from './AgronexLogo';
import { useApp } from '../context/AppProvider';
import { useToast } from '../context/ToastContext';

export interface ProducerMaintenanceViewProps {
  onLogout: () => void;
}

const FALLBACK_MESSAGE =
  'Estamos realizando mejoras técnicas en la plataforma. El acceso se restablecerá automáticamente al finalizar.';

export function ProducerMaintenanceView({ onLogout }: ProducerMaintenanceViewProps) {
  const { colors, isDark, toggleTheme } = useTheme();
  const {
    maintenanceMessage,
    pendingSyncCount,
    refreshMaintenanceState,
  } = useApp();
  const toast = useToast();

  const [isChecking, setIsChecking] = useState(false);

  const cleanMessage =
    maintenanceMessage && maintenanceMessage.trim().length > 0
      ? maintenanceMessage.trim()
      : FALLBACK_MESSAGE;

  const handleManualCheck = async () => {
    if (isChecking) return;
    setIsChecking(true);
    try {
      const state = await refreshMaintenanceState();
      if (state.isMaintenanceMode) {
        toast.info(
          'En mantenimiento',
          'El sistema continúa en mantenimiento. Se desbloqueará automáticamente al terminar.'
        );
      } else {
        toast.success('Servicio activo', 'Mantenimiento finalizado.');
      }
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* Cabecera Minimalista */}
      <View
        style={[
          styles.topBar,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.brandRow}>
          <AgronexLogo height={24} variant="symbol" theme={isDark ? 'dark' : 'light'} />
          <Text style={[styles.brandName, { color: colors.text }]}>
            AGRONEX
          </Text>
        </View>

        <View style={styles.topBarRight}>
          <IconButton
            name={isDark ? 'sun' : 'moon'}
            size="sm"
            variant="ghost"
            onPress={toggleTheme}
            accessibilityLabel={
              isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
            }
          />
          <Button
            variant="ghost"
            size="sm"
            iconName="logout"
            onPress={onLogout}
            accessibilityLabel="Cerrar sesión"
          >
            Salir
          </Button>
        </View>
      </View>

      {/* Contenedor Central Minimalista */}
      <View style={styles.centerContainer}>
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          {/* Icono Vectorial Limpio */}
          <View
            style={[
              styles.iconBox,
              {
                backgroundColor: colors.warningSoft,
              },
            ]}
          >
            <Icon name="wrench" size={24} color="warning" />
          </View>

          {/* Título Conciso */}
          <Text style={[styles.title, { color: colors.text }]}>
            Sistema en mantenimiento
          </Text>

          {/* Mensaje Directo del Administrador */}
          <Text style={[styles.message, { color: colors.textSecondary }]}>
            {cleanMessage}
          </Text>

          {/* Línea Discreta de Resguardo Local */}
          <View
            style={[
              styles.statusRow,
              {
                backgroundColor: colors.surfaceSubtle,
                borderColor: colors.border,
              },
            ]}
          >
            <Icon name="shield_check" size={15} color="primary" />
            <Text style={[styles.statusText, { color: colors.textSecondary }]}>
              {pendingSyncCount > 0
                ? `${pendingSyncCount} registro(s) resguardados en su dispositivo`
                : 'Sus datos de campo están resguardados'}
            </Text>
          </View>

          {/* Acción Única */}
          <Button
            variant="outline"
            size="sm"
            iconName="refresh"
            loading={isChecking}
            onPress={handleManualCheck}
            style={styles.actionBtn}
            accessibilityLabel="Actualizar estado"
          >
            {isChecking ? 'Verificando...' : 'Actualizar estado'}
          </Button>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    ...(Platform.OS === 'web' ? ({ minHeight: '100dvh' } as any) : {}),
  },
  topBar: {
    height: 52,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandName: {
    fontSize: 13,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: Radius.lg,
    borderWidth: 1,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.xl,
    alignItems: 'center',
  },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  title: {
    fontSize: 18,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: -0.2,
    marginBottom: 8,
  },
  message: {
    fontSize: 13,
    fontFamily: Fonts.body,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  statusRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.sm,
    borderWidth: 1,
    marginBottom: Spacing.md,
  },
  statusText: {
    fontSize: 12,
    fontFamily: Fonts.body,
    fontWeight: '500',
  },
  actionBtn: {
    width: '100%',
  },
});
