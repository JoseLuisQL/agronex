// expo/src/components/OfflineBanner.tsx
// Banner Persistente de Conectividad y Cola Outbox (Offline-First Radical) - Enterprise Agritech OS
// Cero emojis • Iconografía vectorial con MaterialIcons • Feedback inmediato para campo

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Colors } from '../theme/colors';
import { Radius, Spacing, Typography, Fonts } from '../theme/tokens';
import { useApp } from '../context/AppProvider';
import { useToast } from '../context/ToastContext';

export function OfflineBanner() {
  const router = useRouter();
  const { isOnline, pendingSyncCount, rejectedCount, syncNow, isSyncing, user } = useApp();
  const toast = useToast();

  if (!user) return null;

  // Estado 0: Acciones rechazadas por el servidor (prioridad máxima de atención)
  if (rejectedCount > 0) {
    return (
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => {
          if (user.role === 'productor') {
            router.push('/(productor)/offline-queue' as Href);
          }
        }}
        style={[styles.banner, styles.rejectedBanner]}
      >
        <View style={styles.content}>
          <MaterialIcons name="report-problem" size={20} color={Colors.error} style={styles.icon} />
          <View style={styles.textContainer}>
            <Text style={styles.rejectedTitle}>
              ATENCIÓN: {rejectedCount} registro{rejectedCount > 1 ? 's' : ''} no se {rejectedCount > 1 ? 'pudieron' : 'pudo'} guardar
            </Text>
            <Text style={styles.rejectedSubtext}>
              Toca para revisar el motivo del rechazo y corregir los datos.
            </Text>
          </View>
        </View>
        <View style={styles.rejectedButton}>
          <Text style={styles.rejectedButtonText}>Revisar</Text>
        </View>
      </TouchableOpacity>
    );
  }

  // Estado 1: Modo Local / Acciones Pendientes en Outbox
  if (pendingSyncCount > 0) {
    return (
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => {
          if (user.role === 'productor') {
            router.push('/(productor)/offline-queue');
          }
        }}
        style={[styles.banner, styles.warningBanner]}
      >
        <View style={styles.content}>
          <MaterialIcons name="sync" size={20} color={Colors.offlineWarning} style={styles.icon} />
          <View style={styles.textContainer}>
            <Text style={styles.warningTitle}>
              MODO LOCAL: {pendingSyncCount} labor{pendingSyncCount > 1 ? 'es' : ''} pendiente{pendingSyncCount > 1 ? 's' : ''}
            </Text>
            <Text style={styles.warningSubtext}>
              Guardadas en este teléfono. Toca para ver la cola.
            </Text>
          </View>
        </View>
        <TouchableOpacity
          disabled={isSyncing}
          onPress={async () => {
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
          style={styles.syncButton}
        >
          <Text style={styles.syncButtonText}>{isSyncing ? 'Sincronizando...' : 'Enviar Ahora'}</Text>
        </TouchableOpacity>
      </TouchableOpacity>
    );
  }

  // Estado 2: Desconectado sin acciones pendientes
  if (!isOnline) {
    return (
      <View style={[styles.banner, styles.offlineBanner]}>
        <MaterialIcons name="cloud-off" size={20} color={Colors.textSecondary} style={styles.icon} />
        <View style={styles.textContainer}>
          <Text style={styles.offlineTitle}>Sin Conexión a Internet</Text>
          <Text style={styles.offlineSubtext}>
            Todas las labores que registres se guardarán de forma segura en tu teléfono.
          </Text>
        </View>
      </View>
    );
  }

  // Si está online y sin pendientes, no ocupa espacio visual intrusivo
  return null;
}

const styles = StyleSheet.create({
  banner: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rejectedBanner: {
    backgroundColor: Colors.dangerSoft,
    borderBottomColor: '#F3C5C0',
  },
  warningBanner: {
    backgroundColor: Colors.offlineWarningSoft,
    borderBottomColor: '#E8D3BB',
  },
  offlineBanner: {
    backgroundColor: Colors.surfaceSubtle,
    borderBottomColor: Colors.border,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: Spacing.sm,
  },
  icon: {
    marginRight: Spacing.sm,
  },
  textContainer: {
    flex: 1,
  },
  rejectedTitle: {
    fontFamily: Fonts.body,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.danger,
    letterSpacing: -0.1,
  },
  rejectedSubtext: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: '#7A160F',
    marginTop: 1,
  },
  rejectedButton: {
    backgroundColor: Colors.danger,
    paddingHorizontal: Spacing.sm + 4,
    paddingVertical: Spacing.xs + 2,
    borderRadius: Radius.sm,
  },
  rejectedButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontFamily: Fonts.body,
    fontWeight: '700',
  },
  warningTitle: {
    fontFamily: Fonts.body,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.offlineWarning,
    letterSpacing: -0.1,
  },
  warningSubtext: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  offlineTitle: {
    fontFamily: Fonts.body,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
    letterSpacing: -0.1,
  },
  offlineSubtext: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  syncButton: {
    backgroundColor: Colors.tertiary,
    paddingHorizontal: Spacing.md - 2,
    paddingVertical: Spacing.xs + 2,
    borderRadius: Radius.sm,
  },
  syncButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontFamily: Fonts.body,
    fontWeight: '700',
  },
});
