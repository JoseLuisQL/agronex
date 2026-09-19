// expo/app/(productor)/offline-queue.tsx
// Monitor de la Cola 'outbox' de Sincronización en Campo (Offline-First Radical)
// Basado en el diseño exacto de Stitch MCP (Screen f5753d8241144d868b318f6b8cafa07f)
// REGLA: Cero emojis. Iconografía vectorial estricta con MaterialIcons.

import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Typography, Shadows } from '../../src/theme/tokens';
import { Card, Badge, Button, Header } from '../../src/components';

export default function OfflineQueueScreen() {
  const { outbox, isOnline, isSyncing, syncNow, lastSyncTime } = useApp();

  return (
    <View style={styles.screen}>
      <Header
        title="Cola de Sincronización"
        subtitle="Registro offline particionado en almacenamiento local"
        showBack
      />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.webWrapper}>
          {/* Tarjeta de Estado de Conectividad y Outbox */}
          <Card variant={outbox.length > 0 ? 'warning' : 'default'} style={styles.statusCard}>
            <View style={styles.statusHeaderRow}>
              <View>
                <View style={styles.statusTitleRow}>
                  <MaterialIcons name="sync-alt" size={20} color={Colors.primary} style={{ marginRight: 6 }} />
                  <Text style={styles.statusTitle}>Canal Único POST /api/sync</Text>
                </View>
                <Text style={styles.statusSub}>Transacciones atómicas deduplicadas por UUID en servidor VPS</Text>
              </View>
              {isOnline ? (
                <Badge size="sm" variant="online" iconName="cloud-done" label="Conectado" />
              ) : (
                <Badge size="sm" variant="offline" iconName="cloud-off" label="Modo Offline" />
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

            {/* Banner de Garantía Criptográfica */}
            <View style={styles.auditBanner}>
              <MaterialIcons name="security" size={16} color="#005F2F" style={{ marginRight: 6 }} />
              <Text style={styles.auditBannerText}>
                Garantía de Integridad: Cada mutación cuenta con idempotencia y firma local SHA-256.
              </Text>
            </View>

            <Button
              title={isSyncing ? 'Sincronizando lote con servidor...' : 'Forzar Sincronización Ahora'}
              iconName="sync"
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
            <View style={styles.sectionHeaderLeft}>
              <MaterialIcons name="format-list-numbered" size={20} color={Colors.primary} style={{ marginRight: 6 }} />
              <Text style={styles.sectionTitle}>Acciones Encoladas (FIFO)</Text>
            </View>
            <Text style={styles.sectionCounter}>{outbox.length} pendiente(s)</Text>
          </View>

          {outbox.length === 0 ? (
            <Card style={styles.emptyCard}>
              <View style={styles.emptyIconCircle}>
                <MaterialIcons name="done-all" size={32} color={Colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>¡Todo Sincronizado!</Text>
              <Text style={styles.emptyText}>
                No tienes labores agrícolas ni mutaciones pendientes. Todos los datos están consolidados y respaldados en el servidor central.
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
                  <Badge size="sm" variant="warning" iconName="schedule" label="Pendiente de subida" />
                </View>

                <Text style={styles.actionId}>UUID: {action.id}</Text>
                <View style={styles.actionTimeRow}>
                  <MaterialIcons name="schedule" size={13} color={Colors.textMuted} style={{ marginRight: 4 }} />
                  <Text style={styles.actionTime}>Registrado: {action.timestampISO}</Text>
                </View>

                <View style={styles.payloadBox}>
                  <Text style={styles.payloadText}>
                    {JSON.stringify((action as any).payload, null, 2).substring(0, 180)}...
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
    backgroundColor: '#F7F9F8',
  },
  container: {
    flex: 1,
  },
  content: {
    padding: Spacing.md,
    alignItems: 'center',
    paddingBottom: 40,
  },
  webWrapper: {
    width: '100%',
    maxWidth: 680,
    gap: Spacing.md,
  },
  statusCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: '#E2E8E4',
    ...Shadows.card,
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
  statusTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#062011',
  },
  statusSub: {
    fontSize: 12,
    color: '#6F7A6F',
    marginTop: 2,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#F0F5EF',
    borderRadius: Radius.md,
    padding: Spacing.sm,
    borderWidth: 1,
    borderColor: '#BECABD',
  },
  metricItem: {
    alignItems: 'center',
    flex: 1,
  },
  metricLabel: {
    fontSize: 9,
    color: '#3F4940',
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  metricVal: {
    fontSize: 20,
    fontWeight: '800',
    color: '#062011',
    marginTop: 2,
  },
  metricValWarning: {
    color: Colors.offlineWarning,
  },
  metricValDate: {
    fontSize: 12,
    fontWeight: '700',
    color: '#3F4940',
    marginTop: 4,
  },
  auditBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#D7F6DC',
    padding: Spacing.sm,
    borderRadius: Radius.sm,
    marginTop: Spacing.sm,
    borderWidth: 1,
    borderColor: '#BECABD',
  },
  auditBannerText: {
    fontSize: 11,
    color: '#005F2F',
    fontWeight: '600',
    flex: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#062011',
  },
  sectionCounter: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6F7A6F',
  },
  emptyCard: {
    alignItems: 'center',
    padding: Spacing.xl,
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: '#E2E8E4',
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: Radius.full,
    backgroundColor: '#D7F6DC',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: '#A9FFBC',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#005F2F',
  },
  emptyText: {
    fontSize: 13,
    color: '#6F7A6F',
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
  },
  actionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: '#BECABD',
    borderLeftWidth: 4,
    borderLeftColor: Colors.offlineWarning,
    marginBottom: Spacing.sm,
    ...Shadows.card,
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
    fontSize: 15,
    fontWeight: '800',
    color: '#062011',
  },
  actionId: {
    fontSize: 11,
    color: '#6F7A6F',
    fontFamily: 'monospace',
  },
  actionTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  actionTime: {
    fontSize: 11,
    color: '#6F7A6F',
  },
  payloadBox: {
    backgroundColor: '#F0F5EF',
    borderRadius: Radius.sm,
    padding: Spacing.xs + 2,
    marginTop: Spacing.xs + 2,
    borderWidth: 1,
    borderColor: '#E2E8E4',
  },
  payloadText: {
    fontSize: 10,
    fontFamily: 'monospace',
    color: '#3F4940',
  },
});
