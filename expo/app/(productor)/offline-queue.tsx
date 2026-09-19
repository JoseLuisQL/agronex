// expo/app/(productor)/offline-queue.tsx
// Monitor de la Cola 'outbox' de Sincronización en Campo (Offline-First Radical)

import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Typography } from '../../src/theme/tokens';
import { Card, Badge, Button, Header } from '../../src/components';

export default function OfflineQueueScreen() {
  const { outbox, isOnline, isSyncing, syncNow, lastSyncTime } = useApp();

  return (
    <View style={styles.screen}>
      <Header
        title="Cola de Sincronización"
        subtitle="Registro offline particionado en AsyncStorage"
        showBack
      />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.webWrapper}>
          {/* Tarjeta de Estado de Conectividad y Outbox */}
          <Card variant={outbox.length > 0 ? 'warning' : 'default'} style={styles.statusCard}>
            <View style={styles.statusHeaderRow}>
              <View>
                <Text style={styles.statusTitle}>Canal Único POST /api/sync</Text>
                <Text style={styles.statusSub}>Transacciones atómicas deduplicadas en backend</Text>
              </View>
              {isOnline ? (
                <Badge size="sm" variant="online" icon="☁️" label="Conectado" />
              ) : (
                <Badge size="sm" variant="offline" icon="⚡" label="Modo Offline" />
              )}
            </View>

            <View style={styles.metricsRow}>
              <View style={styles.metricItem}>
                <Text style={styles.metricLabel}>ACCIONES EN COLA</Text>
                <Text style={[styles.metricVal, outbox.length > 0 && styles.metricValWarning]}>
                  {outbox.length}
                </Text>
              </View>
              <View style={styles.metricItem}>
                <Text style={styles.metricLabel}>LATENCIA VISUAL</Text>
                <Text style={styles.metricVal}>0 ms</Text>
              </View>
              <View style={styles.metricItem}>
                <Text style={styles.metricLabel}>ÚLTIMA SYNC</Text>
                <Text style={styles.metricValDate}>
                  {lastSyncTime ? lastSyncTime.substring(11, 19) : 'Sin registro'}
                </Text>
              </View>
            </View>

            <Button
              title={isSyncing ? 'Sincronizando lote con servidor...' : 'Forzar Sincronización Ahora'}
              icon="🔄"
              variant={outbox.length > 0 ? 'harvest' : 'outline'}
              size="md"
              fullWidth
              loading={isSyncing}
              disabled={isSyncing}
              onPress={syncNow}
              style={{ marginTop: Spacing.md }}
            />
          </Card>

          {/* Listado FIFO de Acciones */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Acciones Encoladas (FIFO)</Text>
            <Text style={styles.sectionCounter}>{outbox.length} pendiente(s)</Text>
          </View>

          {outbox.length === 0 ? (
            <Card style={styles.emptyCard}>
              <View style={styles.emptyIconCircle}>
                <Text style={styles.emptyIcon}>✓</Text>
              </View>
              <Text style={styles.emptyTitle}>¡Todo Sincronizado!</Text>
              <Text style={styles.emptyText}>
                No tienes labores agrícolas ni mutaciones pendientes. Todos los datos están consolidados en el servidor central.
              </Text>
            </Card>
          ) : (
            outbox.map((action, idx) => (
              <Card key={action.id} style={styles.actionCard}>
                <View style={styles.actionHeader}>
                  <View style={styles.actionTypeRow}>
                    <Badge size="sm" variant="offline" label={`#${idx + 1}`} />
                    <Text style={styles.actionType}>{action.type}</Text>
                  </View>
                  <Badge size="sm" variant="warning" label="Por enviar" />
                </View>

                <Text style={styles.actionId}>UUID: {action.id}</Text>
                <Text style={styles.actionTime}>📅 Registrado: {action.timestampISO}</Text>

                <View style={styles.payloadBox}>
                  <Text style={styles.payloadText}>
                    {JSON.stringify((action as any).payload, null, 2).substring(0, 160)}...
                  </Text>
                </View>
              </Card>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  container: {
    flex: 1,
  },
  content: {
    padding: Spacing.md,
    alignItems: 'center',
  },
  webWrapper: {
    width: '100%',
    maxWidth: 680,
  },
  statusCard: {
    marginBottom: Spacing.md,
  },
  statusHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingBottom: Spacing.sm,
    marginBottom: Spacing.md,
  },
  statusTitle: {
    ...Typography.title3,
    color: Colors.text,
  },
  statusSub: {
    ...Typography.bodySmall,
    color: Colors.textMuted,
    marginTop: 2,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radius.md,
    padding: Spacing.sm,
  },
  metricItem: {
    alignItems: 'center',
    flex: 1,
  },
  metricLabel: {
    fontSize: 9,
    color: Colors.textMuted,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  metricVal: {
    ...Typography.title2,
    color: Colors.text,
    marginTop: 2,
  },
  metricValWarning: {
    color: Colors.offlineWarning,
  },
  metricValDate: {
    ...Typography.bodySmall,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginTop: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  sectionTitle: {
    ...Typography.title2,
    color: Colors.text,
  },
  sectionCounter: {
    ...Typography.bodySmall,
    color: Colors.textMuted,
  },
  emptyCard: {
    alignItems: 'center',
    padding: Spacing.xl,
  },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: Radius.full,
    backgroundColor: Colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  emptyIcon: {
    fontSize: 28,
    color: Colors.success,
    fontWeight: '800',
  },
  emptyTitle: {
    ...Typography.title2,
    color: Colors.text,
  },
  emptyText: {
    ...Typography.body,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 4,
  },
  actionCard: {
    marginBottom: Spacing.sm,
  },
  actionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  actionTypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  actionType: {
    ...Typography.title3,
    color: Colors.text,
  },
  actionId: {
    fontSize: 11,
    color: Colors.textMuted,
    fontFamily: 'monospace',
  },
  actionTime: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  payloadBox: {
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radius.sm,
    padding: Spacing.xs + 2,
    marginTop: Spacing.xs,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  payloadText: {
    fontSize: 10,
    fontFamily: 'monospace',
    color: Colors.textSecondary,
  },
});
