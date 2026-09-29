// expo/src/components/OfflineBanner.tsx
// Banner Persistente de Conectividad y Cola Outbox (Offline-First Radical)

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Colors } from '../theme/colors';
import { Radius, Spacing, Typography } from '../theme/tokens';
import { useApp } from '../context/AppProvider';

export function OfflineBanner() {
  const router = useRouter();
  const { isOnline, pendingSyncCount, rejectedCount, syncNow, isSyncing, user } = useApp();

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
              Guardadas en este teléfono con latencia 0 ms. Toca para ver la cola.
            </Text>
          </View>
        </View>
        <TouchableOpacity
          disabled={isSyncing}
          onPress={() => syncNow()}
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
        <MaterialIcons name="cloud-off" size={20} color="#475569" style={styles.icon} />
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
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rejectedBanner: {
    backgroundColor: '#FEE2E2',
    borderBottomColor: '#EF4444',
  },
  warningBanner: {
    backgroundColor: Colors.offlineWarningSoft,
    borderBottomColor: Colors.offlineWarning,
  },
  offlineBanner: {
    backgroundColor: '#F1F5F9',
    borderBottomColor: '#CBD5E1',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: Spacing.sm,
  },
  icon: {
    fontSize: 20,
    marginRight: Spacing.sm,
  },
  textContainer: {
    flex: 1,
  },
  rejectedTitle: {
    ...Typography.bodySmall,
    fontWeight: '700',
    color: '#B91C1C',
  },
  rejectedSubtext: {
    fontSize: 11,
    color: '#7F1D1D',
  },
  rejectedButton: {
    backgroundColor: '#DC2626',
    paddingHorizontal: Spacing.sm + 4,
    paddingVertical: Spacing.xs + 2,
    borderRadius: Radius.sm,
  },
  rejectedButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  warningTitle: {
    ...Typography.bodySmall,
    fontWeight: '700',
    color: Colors.offlineWarning,
  },
  warningSubtext: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  offlineTitle: {
    ...Typography.bodySmall,
    fontWeight: '700',
    color: '#475569',
  },
  offlineSubtext: {
    fontSize: 11,
    color: '#64748B',
  },
  syncButton: {
    backgroundColor: Colors.offlineWarning,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: Spacing.xs + 2,
    borderRadius: Radius.sm,
  },
  syncButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
});
