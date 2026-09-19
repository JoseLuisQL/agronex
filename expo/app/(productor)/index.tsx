// expo/app/(productor)/index.tsx
// Panel Principal de Campo — Don Fortunato Quispe (Andarapa, 2,850 m s.n.m.)

import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Typography, Shadows } from '../../src/theme/tokens';
import { Card, Badge, Button, StatCard, OfflineBanner } from '../../src/components';

export default function ProductorDashboard() {
  const router = useRouter();
  const { snapshot, outbox } = useApp();

  const producer = snapshot?.producers[0];
  const parcels = snapshot?.parcels || [];
  const lots = snapshot?.lots || [];
  const activities = snapshot?.activities || [];

  const totalTrees = lots.reduce((acc, l) => acc + (l.treeCount || 0), 0);
  const totalAreaM2 = lots.reduce((acc, l) => acc + (Number(l.areaM2) || 0), 0);
  const totalHa = (totalAreaM2 / 10000).toFixed(1);

  return (
    <View style={styles.screen}>
      <OfflineBanner />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.webWrapper}>
          {/* Header del Productor con Saludo Andino */}
          <Card variant="default" style={styles.producerHeroCard}>
            <View style={styles.producerHeaderRow}>
              <View style={styles.avatarCircle}>
                <Text style={styles.avatarEmoji}>👨‍🌾</Text>
              </View>
              <View style={styles.producerHeaderTextCol}>
                <View style={styles.greetingRow}>
                  <Text style={styles.greetingQuechua}>Allillanchu,</Text>
                  <Badge size="sm" variant="altitude" label="2,850 msnm" />
                </View>
                <Text style={styles.producerName}>
                  {producer?.fullName || 'Don Fortunato Quispe'}
                </Text>
                <Text style={styles.producerSector}>
                  Comunidad: {producer?.community || 'Huancas'} • Sector {producer?.sector || 'Chuspi'}
                </Text>
              </View>
            </View>

            {/* Microclima Andarapa */}
            <View style={styles.microclimateRow}>
              <View style={styles.microclimateItem}>
                <Text style={styles.microclimateIcon}>💧</Text>
                <View>
                  <Text style={styles.microclimateLabel}>Humedad Suelo</Text>
                  <Text style={styles.microclimateVal}>74% (Óptimo)</Text>
                </View>
              </View>
              <View style={styles.microclimateDivider} />
              <View style={styles.microclimateItem}>
                <Text style={styles.microclimateIcon}>☀️</Text>
                <View>
                  <Text style={styles.microclimateLabel}>Temp. Valle</Text>
                  <Text style={styles.microclimateVal}>21°C • Sol Andino</Text>
                </View>
              </View>
              <View style={styles.microclimateDivider} />
              <View style={styles.microclimateItem}>
                <Text style={styles.microclimateIcon}>🛡️</Text>
                <View>
                  <Text style={styles.microclimateLabel}>Riesgo Helada</Text>
                  <Text style={styles.microclimateVal}>Bajo</Text>
                </View>
              </View>
            </View>
          </Card>

          {/* Gran Botón Táctil: Registrar Labor en Campo */}
          <TouchableOpacity
            activeOpacity={0.88}
            style={styles.bigRecordButton}
            onPress={() => router.push('/(productor)/register-activity')}
          >
            <View style={styles.bigRecordIconCircle}>
              <Text style={styles.bigRecordIcon}>📖</Text>
            </View>
            <View style={styles.bigRecordTextCol}>
              <Text style={styles.bigRecordTitle}>Registrar Labor Agrícola</Text>
              <Text style={styles.bigRecordSub}>
                Cuaderno de campo: Riego, Poda, Cosecha, Sanidad (0 ms offline)
              </Text>
            </View>
            <Text style={styles.bigRecordArrow}>→</Text>
          </TouchableOpacity>

          {/* Métricas Resumen */}
          <View style={styles.statsGrid}>
            <StatCard
              label="Paltos Hass"
              value={totalTrees || 320}
              subtext="En producción"
              icon="🥑"
              variant="highlight"
            />
            <StatCard
              label="Área Cultivo"
              value={`${totalHa} ha`}
              subtext={`${parcels.length} parcela(s)`}
              icon="📐"
            />
            <StatCard
              label="Labores"
              value={activities.length}
              subtext="Registros campo"
              icon="📋"
            />
            <StatCard
              label="Outbox"
              value={outbox.length}
              subtext={outbox.length > 0 ? "Por sincronizar" : "Al día"}
              icon="⚡"
              variant={outbox.length > 0 ? "warning" : "default"}
            />
          </View>

          {/* Lotes de Palto Hass */}
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Lotes de Palto Hass</Text>
              <Text style={styles.sectionSubtitle}>Parcelas georreferenciadas con trazabilidad QR</Text>
            </View>
          </View>

          {lots.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Text style={styles.emptyEmoji}>🥑</Text>
              <Text style={styles.emptyTitle}>No hay lotes registrados</Text>
              <Text style={styles.emptyText}>Los lotes asignados por el administrador aparecerán aquí.</Text>
            </Card>
          ) : (
            lots.map((lot) => (
              <Card
                key={lot.id}
                variant="highlight"
                style={styles.lotCard}
                onPress={() => router.push(`/(productor)/lot/${lot.id}` as any)}
              >
                <View style={styles.lotCardHeader}>
                  <View style={styles.lotBadgeRow}>
                    <Text style={styles.lotCode}>{lot.code}</Text>
                    <Badge size="sm" variant="success" label={`Variedad ${lot.variety}`} />
                  </View>
                  <Badge size="sm" variant="harvest" icon="QR" label="Trazable" />
                </View>

                <View style={styles.lotMetricsGrid}>
                  <View style={styles.lotMetricItem}>
                    <Text style={styles.lotMetricVal}>{lot.treeCount}</Text>
                    <Text style={styles.lotMetricLabel}>Árboles</Text>
                  </View>
                  <View style={styles.lotMetricItem}>
                    <Text style={styles.lotMetricVal}>{lot.rootstock}</Text>
                    <Text style={styles.lotMetricLabel}>Portainjerto</Text>
                  </View>
                  <View style={styles.lotMetricItem}>
                    <Text style={styles.lotMetricVal}>{lot.yearPlanted}</Text>
                    <Text style={styles.lotMetricLabel}>Año Plantación</Text>
                  </View>
                  <View style={styles.lotMetricItem}>
                    <Text style={styles.lotMetricVal}>{lot.areaM2} m²</Text>
                    <Text style={styles.lotMetricLabel}>Área</Text>
                  </View>
                </View>

                <View style={styles.lotFooter}>
                  <Text style={styles.lotFooterText}>Toca para ver historial agronómico y código QR →</Text>
                </View>
              </Card>
            ))
          )}

          {/* Actividades Recientes en el Cuaderno */}
          <View style={[styles.sectionHeader, { marginTop: Spacing.lg }]}>
            <View>
              <Text style={styles.sectionTitle}>Labores Recientes del Cuaderno</Text>
              <Text style={styles.sectionSubtitle}>Historial de campo con evidencias fotográficas</Text>
            </View>
          </View>

          {activities.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Text style={styles.emptyText}>Aún no se han registrado labores en este dispositivo.</Text>
            </Card>
          ) : (
            activities.slice(0, 5).map((act) => (
              <Card key={act.id} variant="default" style={styles.activityCard}>
                <View style={styles.activityHeader}>
                  <View style={styles.activityTypeCol}>
                    <Badge
                      size="sm"
                      variant={act.type === 'COSECHA' ? 'harvest' : 'neutral'}
                      label={act.type}
                    />
                    <Text style={styles.activityDate}>📅 {act.date}</Text>
                  </View>
                  {act.isAudited ? (
                    <Badge size="sm" variant="success" icon="✓" label="Auditado" />
                  ) : (
                    <Badge size="sm" variant="warning" label="Pendiente auditoría" />
                  )}
                </View>

                {act.description ? (
                  <Text style={styles.activityDesc}>{act.description}</Text>
                ) : null}

                {/* Datos específicos */}
                {act.specificData?.dryMatterPercentage ? (
                  <View style={styles.specificDataPill}>
                    <Text style={styles.specificDataText}>
                      📊 Materia Seca: {act.specificData.dryMatterPercentage}%{' '}
                      {Number(act.specificData.dryMatterPercentage) >= 21.5
                        ? '(Exportación Aprobada)'
                        : '(Mercado Nacional)'}
                    </Text>
                  </View>
                ) : null}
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
    maxWidth: 720,
  },
  producerHeroCard: {
    backgroundColor: Colors.surface,
    marginBottom: Spacing.md,
  },
  producerHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  avatarCircle: {
    width: 54,
    height: 54,
    borderRadius: Radius.full,
    backgroundColor: Colors.primarySoft,
    borderWidth: 2,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  avatarEmoji: {
    fontSize: 28,
  },
  producerHeaderTextCol: {
    flex: 1,
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  greetingQuechua: {
    ...Typography.bodySmall,
    color: Colors.primaryDark,
    fontWeight: '700',
    fontStyle: 'italic',
  },
  producerName: {
    ...Typography.title2,
    color: Colors.text,
  },
  producerSector: {
    ...Typography.bodySmall,
    color: Colors.textMuted,
  },
  microclimateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  microclimateItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    flex: 1,
    justifyContent: 'center',
  },
  microclimateIcon: {
    fontSize: 18,
  },
  microclimateLabel: {
    fontSize: 10,
    color: Colors.textMuted,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  microclimateVal: {
    fontSize: 12,
    color: Colors.text,
    fontWeight: '700',
  },
  microclimateDivider: {
    width: 1,
    height: 24,
    backgroundColor: Colors.border,
  },
  bigRecordButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1.5,
    borderColor: Colors.primaryDark,
    ...Shadows.cardActive,
  },
  bigRecordIconCircle: {
    width: 46,
    height: 46,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  bigRecordIcon: {
    fontSize: 22,
  },
  bigRecordTextCol: {
    flex: 1,
  },
  bigRecordTitle: {
    ...Typography.title2,
    color: '#FFFFFF',
    fontWeight: '800',
  },
  bigRecordSub: {
    ...Typography.bodySmall,
    color: '#D1FAE5',
    marginTop: 2,
  },
  bigRecordArrow: {
    fontSize: 22,
    color: '#FFFFFF',
    fontWeight: '800',
    marginLeft: Spacing.sm,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: Spacing.sm,
  },
  sectionTitle: {
    ...Typography.title2,
    color: Colors.text,
  },
  sectionSubtitle: {
    ...Typography.bodySmall,
    color: Colors.textMuted,
  },
  lotCard: {
    marginBottom: Spacing.md,
  },
  lotCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  lotBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  lotCode: {
    ...Typography.title3,
    color: Colors.primaryDark,
    fontWeight: '800',
  },
  lotMetricsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radius.sm,
    padding: Spacing.sm,
    marginVertical: Spacing.xs,
  },
  lotMetricItem: {
    alignItems: 'center',
  },
  lotMetricVal: {
    ...Typography.title3,
    color: Colors.text,
  },
  lotMetricLabel: {
    fontSize: 10,
    color: Colors.textMuted,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  lotFooter: {
    marginTop: Spacing.sm,
    paddingTop: Spacing.xs,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  lotFooterText: {
    ...Typography.bodySmall,
    color: Colors.primary,
    fontWeight: '600',
  },
  activityCard: {
    marginBottom: Spacing.sm,
  },
  activityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  activityTypeCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  activityDate: {
    ...Typography.bodySmall,
    color: Colors.textMuted,
  },
  activityDesc: {
    ...Typography.body,
    color: Colors.text,
    marginVertical: 4,
  },
  specificDataPill: {
    backgroundColor: Colors.tertiarySoft,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    marginTop: 4,
    borderWidth: 1,
    borderColor: Colors.tertiary,
  },
  specificDataText: {
    fontSize: 12,
    color: Colors.tertiaryDark,
    fontWeight: '700',
  },
  emptyCard: {
    alignItems: 'center',
    padding: Spacing.xl,
  },
  emptyEmoji: {
    fontSize: 36,
    marginBottom: Spacing.sm,
  },
  emptyTitle: {
    ...Typography.title3,
    color: Colors.text,
  },
  emptyText: {
    ...Typography.bodySmall,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 4,
  },
});
