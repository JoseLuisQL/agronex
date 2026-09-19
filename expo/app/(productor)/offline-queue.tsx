// expo/app/(productor)/offline-queue.tsx
// Monitor de la Cola 'outbox' de Acciones Pendientes en Campo

import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';

export default function OfflineQueueScreen() {
  const { outbox, isOnline, isSyncing, syncNow, lastSyncTime } = useApp();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.screenTitle}>Cola de Sincronización (Outbox)</Text>
      <Text style={styles.screenSubtitle}>
        Acciones registradas localmente en campo pendientes de confirmación
      </Text>

      {/* Tarjeta de Estado */}
      <View style={styles.statusCard}>
        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>Estado de Conectividad:</Text>
          <Text
            style={[
              styles.statusVal,
              { color: isOnline ? Colors.online : Colors.offline },
            ]}
          >
            {isOnline ? '● Conectado a Servidor' : '▲ Desconectado (Offline)'}
          </Text>
        </View>
        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>Acciones en Cola Local:</Text>
          <Text style={styles.statusVal}>{outbox.length} acción(es)</Text>
        </View>
        {lastSyncTime && (
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>Última Sincronización:</Text>
            <Text style={styles.statusVal}>{lastSyncTime}</Text>
          </View>
        )}

        <TouchableOpacity
          style={[styles.syncBtn, isSyncing && styles.syncBtnDisabled]}
          onPress={syncNow}
          disabled={isSyncing}
        >
          {isSyncing ? (
            <ActivityIndicator color={Colors.textInverse} />
          ) : (
            <Text style={styles.syncBtnText}>
              🔄 Sincronizar Ahora con Servidor
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Lista de Acciones en Cola */}
      <Text style={styles.listTitle}>Detalle de Acciones en Memoria y Disco</Text>

      {outbox.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyIcon}>✓</Text>
          <Text style={styles.emptyTitle}>¡Todo está sincronizado!</Text>
          <Text style={styles.emptyDesc}>
            No tienes labores agrícolas ni modificaciones pendientes en la cola outbox.
          </Text>
        </View>
      ) : (
        outbox.map((action, idx) => (
          <View key={action.id} style={styles.actionCard}>
            <View style={styles.actionCardHeader}>
              <Text style={styles.actionNumber}>#{idx + 1}</Text>
              <Text style={styles.actionType}>{action.type}</Text>
              <Text style={styles.actionStatus}>Pendiente</Text>
            </View>
            <Text style={styles.actionId}>ID: {action.id}</Text>
            <Text style={styles.actionDetails}>
              {JSON.stringify((action as any).payload).substring(0, 120)}...
            </Text>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  screenTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
  },
  screenSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 16,
  },
  statusCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  statusLabel: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  statusVal: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  syncBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 10,
    height: 46,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
  },
  syncBtnDisabled: {
    backgroundColor: Colors.textMuted,
  },
  syncBtnText: {
    color: Colors.textInverse,
    fontSize: 14,
    fontWeight: '700',
  },
  listTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 10,
  },
  emptyCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 30,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyIcon: {
    fontSize: 36,
    color: Colors.success,
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 4,
  },
  emptyDesc: {
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  actionCard: {
    backgroundColor: Colors.card,
    borderRadius: 10,
    padding: 14,
    marginBottom: 10,
    borderLeftWidth: 4,
    borderLeftColor: Colors.warning,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  actionCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  actionNumber: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textMuted,
    marginRight: 8,
  },
  actionType: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.primary,
    flex: 1,
  },
  actionStatus: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.warning,
    backgroundColor: Colors.warningLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  actionId: {
    fontSize: 10,
    color: Colors.textMuted,
    fontFamily: 'monospace',
    marginBottom: 4,
  },
  actionDetails: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontFamily: 'monospace',
  },
});
