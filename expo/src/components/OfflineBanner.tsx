// expo/src/components/OfflineBanner.tsx
// Banner Persistente de Conectividad y Cola Outbox (Offline-First Radical) - Andean Botanical Precision
// Cero emojis • Iconografía vectorial con Lucide • Indicador sereno y calmado (VAL-MINIMAL-UI-002)

import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { useTheme } from '../theme/ThemeProvider';
import { Radius, Spacing, Fonts } from '../theme/tokens';
import { Icon } from '../theme/icons';
import { useApp } from '../context/AppProvider';
import { useToast } from '../context/ToastContext';

export function OfflineBanner() {
  const router = useRouter();
  const { colors } = useTheme();
  const { isOnline, pendingSyncCount, rejectedCount, syncNow, isSyncing, user } = useApp();
  const toast = useToast();

  const [btnHovered, setBtnHovered] = useState(false);

  if (!user) return null;

  // Estado 0: Acciones rechazadas por el servidor (atención técnica serena)
  if (rejectedCount > 0) {
    return (
      <Pressable
        onPress={() => {
          if (user.role === 'productor') {
            router.push('/(productor)/offline-queue' as Href);
          }
        }}
        style={[
          styles.banner,
          {
            backgroundColor: colors.dangerSoft,
            borderBottomColor: colors.border,
          },
        ]}
        accessibilityRole="alert"
        accessibilityLabel={`Atención: ${rejectedCount} registro${rejectedCount > 1 ? 's' : ''} pendiente${rejectedCount > 1 ? 's' : ''} de revisión`}
      >
        <View style={styles.content}>
          <View style={styles.iconWrap}>
            <Icon name="alert_circle" size={18} color={colors.danger} />
          </View>
          <View style={styles.textContainer}>
            <Text style={[styles.title, { color: colors.danger }]}>
              Atención: {rejectedCount} registro{rejectedCount > 1 ? 's' : ''} pendiente{rejectedCount > 1 ? 's' : ''} de revisión
            </Text>
            <Text style={[styles.subtext, { color: colors.textSecondary }]}>
              Toca para revisar el motivo en la cola y corregir los datos.
            </Text>
          </View>
        </View>
        <Pressable
          onPress={() => {
            if (user.role === 'productor') {
              router.push('/(productor)/offline-queue' as Href);
            }
          }}
          style={[
            styles.ghostButton,
            {
              borderColor: colors.danger,
              backgroundColor: colors.surface,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Revisar registros rechazados"
        >
          <Text style={[styles.ghostButtonText, { color: colors.danger }]}>Revisar</Text>
        </Pressable>
      </Pressable>
    );
  }

  // Estado 1: Modo Local Sereno / Acciones Pendientes en Outbox (VAL-MINIMAL-UI-002)
  if (pendingSyncCount > 0) {
    const statusTitle =
      pendingSyncCount === 1
        ? '1 labor guardada en tu teléfono'
        : `${pendingSyncCount} labores guardadas en tu teléfono`;

    return (
      <Pressable
        onPress={() => {
          if (user.role === 'productor') {
            router.push('/(productor)/offline-queue');
          }
        }}
        style={[
          styles.banner,
          {
            backgroundColor: colors.surfaceSubtle,
            borderBottomColor: colors.border,
          },
        ]}
        accessibilityRole="summary"
        accessibilityLabel={`${statusTitle}. Se sincronizarán al recuperar señal.`}
      >
        <View style={styles.content}>
          <View style={styles.iconWrap}>
            <Icon name="sync" size={17} color={colors.primary} />
          </View>
          <View style={styles.textContainer}>
            <Text style={[styles.title, { color: colors.text }]}>{statusTitle}</Text>
            <Text style={[styles.subtext, { color: colors.textSecondary }]}>
              Se sincronizarán al recuperar señal. Toca para ver la cola.
            </Text>
          </View>
        </View>

        <Pressable
          disabled={isSyncing}
          onHoverIn={() => setBtnHovered(true)}
          onHoverOut={() => setBtnHovered(false)}
          onPress={async (e) => {
            e?.stopPropagation?.();
            const res = await syncNow();
            if (res.ok) {
              toast.success(
                'Sincronización Exitosa',
                'Cola de acciones procesada y datos actualizados.'
              );
            } else if (res.status !== 401) {
              toast.warning(
                'Modo Local Activo',
                res.error || 'No se pudo conectar con el servidor. Las labores permanecen seguras en este teléfono.'
              );
            }
          }}
          style={[
            styles.ghostButton,
            {
              borderColor: colors.border,
              backgroundColor: btnHovered ? colors.primarySoft : colors.surface,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel={isSyncing ? 'Sincronizando labores' : 'Enviar labores ahora'}
        >
          <Text style={[styles.ghostButtonText, { color: colors.primary }]}>
            {isSyncing ? 'Enviando...' : 'Enviar ahora'}
          </Text>
        </Pressable>
      </Pressable>
    );
  }

  // Estado 2: Desconectado sin acciones pendientes (sereno y neutro)
  if (!isOnline) {
    return (
      <View
        style={[
          styles.banner,
          {
            backgroundColor: colors.surfaceSubtle,
            borderBottomColor: colors.border,
          },
        ]}
        accessibilityRole="summary"
        accessibilityLabel="Sin conexión a internet. Las labores que registres se guardarán en tu teléfono."
      >
        <View style={styles.content}>
          <View style={styles.iconWrap}>
            <Icon name="cloud_off" size={17} color={colors.textSecondary} />
          </View>
          <View style={styles.textContainer}>
            <Text style={[styles.title, { color: colors.text }]}>Sin conexión a internet</Text>
            <Text style={[styles.subtext, { color: colors.textSecondary }]}>
              Todas las labores que registres se guardarán de forma segura en tu teléfono.
            </Text>
          </View>
        </View>
      </View>
    );
  }

  // Si está online y sin pendientes, permanece invisible
  return null;
}

const styles = StyleSheet.create({
  banner: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 1,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 10,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: Spacing.sm,
  },
  iconWrap: {
    marginRight: Spacing.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontFamily: Fonts.body,
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  subtext: {
    fontFamily: Fonts.body,
    fontSize: 11,
    marginTop: 1,
  },
  ghostButton: {
    borderWidth: 1,
    paddingHorizontal: Spacing.sm + 4,
    paddingVertical: Spacing.xs + 2,
    borderRadius: Radius.sm,
    minHeight: 32,
    justifyContent: 'center',
    alignItems: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  ghostButtonText: {
    fontSize: 11,
    fontFamily: Fonts.body,
    fontWeight: '600',
  },
});

export default OfflineBanner;
