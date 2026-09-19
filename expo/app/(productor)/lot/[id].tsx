// expo/app/(productor)/lot/[id].tsx
// Ficha Agronómica del Lote y Visualizador de Trazabilidad QR

import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useApp } from '../../../src/context/AppProvider';
import { Colors } from '../../../src/theme/colors';
import { Radius, Spacing, Typography, Shadows } from '../../../src/theme/tokens';
import { Card, Badge, Button, Header } from '../../../src/components';

export default function LotDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { snapshot } = useApp();

  const lot = snapshot?.lots.find((l) => l.id === id);
  const parcel = snapshot?.parcels.find((p) => p.id === lot?.parcelId);
  const activities = (snapshot?.activities || []).filter((a) => a.lotId === id);
  const evidences = (snapshot?.evidences || []).filter((e) => e.lotId === id);

  if (!lot) {
    return (
      <View style={styles.screen}>
        <Header title="Lote" showBack />
        <View style={styles.centerBox}>
          <Text style={styles.notFoundEmoji}>🥑</Text>
          <Text style={styles.errorTitle}>Lote no encontrado</Text>
          <Button title="Volver al Panel" variant="outline" onPress={() => router.back()} />
        </View>
      </View>
    );
  }

  const openPublicTrace = () => {
    router.push(`/trace/${lot.qrToken}` as any);
  };

  return (
    <View style={styles.screen}>
      <Header title={lot.code} subtitle={`Variedad ${lot.variety} • Palto Hass`} showBack />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.webWrapper}>
          {/* Tarjeta Resumen del Lote */}
          <Card variant="highlight" style={styles.lotHeroCard}>
            <View style={styles.lotHeroHeader}>
              <View>
                <Text style={styles.lotCode}>{lot.code}</Text>
                <Text style={styles.parcelName}>
                  Parcela: {parcel?.name || 'Sector Andarapa'}
                </Text>
              </View>
              <View style={styles.badgeCol}>
                <Badge size="sm" variant="success" label={lot.status} />
                <Badge size="sm" variant="altitude" label={`${parcel?.altitudeMsnm || 2850} msnm`} />
              </View>
            </View>

            {/* Grilla de Especificaciones */}
            <View style={styles.specGrid}>
              <View style={styles.specItem}>
                <Text style={styles.specLabel}>VARIEDAD</Text>
                <Text style={styles.specVal}>{lot.variety}</Text>
              </View>
              <View style={styles.specItem}>
                <Text style={styles.specLabel}>PORTAINJERTO</Text>
                <Text style={styles.specVal}>{lot.rootstock}</Text>
              </View>
              <View style={styles.specItem}>
                <Text style={styles.specLabel}>N° ÁRBOLES</Text>
                <Text style={styles.specVal}>{lot.treeCount}</Text>
              </View>
              <View style={styles.specItem}>
                <Text style={styles.specLabel}>ÁREA TOTAL</Text>
                <Text style={styles.specVal}>{lot.areaM2} m²</Text>
              </View>
              <View style={styles.specItem}>
                <Text style={styles.specLabel}>AÑO SIEMBRA</Text>
                <Text style={styles.specVal}>{lot.yearPlanted}</Text>
              </View>
              <View style={styles.specItem}>
                <Text style={styles.specLabel}>RIEGO</Text>
                <Text style={styles.specVal}>{parcel?.irrigationType || 'Goteo tecnificado'}</Text>
              </View>
            </View>
          </Card>

          {/* Tarjeta de Trazabilidad QR Interactiva */}
          <Card variant="default" style={styles.qrCard}>
            <View style={styles.qrRow}>
              <View style={styles.qrIconBox}>
                <Text style={styles.qrIconEmoji}>📱</Text>
                <Text style={styles.qrBadgeMini}>QR</Text>
              </View>
              <View style={styles.qrTextCol}>
                <Text style={styles.qrTitle}>Ficha de Trazabilidad QR Pública</Text>
                <Text style={styles.qrSub}>
                  Token inmutable UUID: {lot.qrToken.substring(0, 18)}...
                </Text>
                <Text style={styles.qrDescription}>
                  Disponible para compradores y consumidores finales de exportación en Europa y mercado nacional.
                </Text>
              </View>
            </View>
            <Button
              title="Abrir Ficha Pública de Trazabilidad →"
              variant="harvest"
              size="md"
              fullWidth
              onPress={openPublicTrace}
              style={{ marginTop: Spacing.md }}
            />
          </Card>

          {/* Historial Cronológico de Labores */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Historial de Labores ({activities.length})</Text>
            <Button
              title="+ Registrar Labor"
              variant="outline"
              size="sm"
              onPress={() => router.push('/(productor)/register-activity')}
            />
          </View>

          {activities.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Text style={styles.emptyText}>No hay labores registradas para este lote.</Text>
            </Card>
          ) : (
            activities.map((act) => (
              <Card key={act.id} style={styles.timelineCard}>
                <View style={styles.activityTopRow}>
                  <View style={styles.activityBadgeGroup}>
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
                    <Badge size="sm" variant="warning" label="Pendiente" />
                  )}
                </View>

                {act.description ? (
                  <Text style={styles.activityDesc}>{act.description}</Text>
                ) : null}

                {/* Detalle específico de la labor */}
                {act.specificData?.dryMatterPercentage ? (
                  <View style={styles.specificDataBox}>
                    <Text style={styles.specificDataTitle}>
                      🥑 Materia Seca Cosecha: {act.specificData.dryMatterPercentage}%
                    </Text>
                    <Text style={styles.specificDataSub}>
                      {Number(act.specificData.dryMatterPercentage) >= 21.5
                        ? 'Cumple con el estándar mínimo de exportación (≥ 21.5%)'
                        : 'Calidad estándar para consumo interno'}
                    </Text>
                  </View>
                ) : null}
              </Card>
            ))
          )}

          {/* Galería de Evidencias */}
          {evidences.length > 0 ? (
            <>
              <View style={[styles.sectionHeader, { marginTop: Spacing.md }]}>
                <Text style={styles.sectionTitle}>Evidencias Fotográficas ({evidences.length})</Text>
              </View>
              <View style={styles.evidenceGrid}>
                {evidences.map((ev) => (
                  <Card key={ev.id} style={styles.evidenceCard}>
                    <Image
                      source={{ uri: ev.remoteUrl }}
                      style={styles.evidenceImage}
                      resizeMode="cover"
                    />
                    {ev.caption ? (
                      <Text style={styles.evidenceCaption} numberOfLines={2}>{ev.caption}</Text>
                    ) : null}
                  </Card>
                ))}
              </View>
            </>
          ) : null}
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
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  notFoundEmoji: {
    fontSize: 48,
    marginBottom: Spacing.sm,
  },
  errorTitle: {
    ...Typography.title2,
    color: Colors.text,
    marginBottom: Spacing.md,
  },
  lotHeroCard: {
    marginBottom: Spacing.md,
  },
  lotHeroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingBottom: Spacing.sm,
  },
  lotCode: {
    ...Typography.title1,
    color: Colors.primaryDark,
    fontWeight: '800',
  },
  parcelName: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  badgeCol: {
    alignItems: 'flex-end',
    gap: Spacing.xs,
  },
  specGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    gap: Spacing.sm,
  },
  specItem: {
    width: '30%',
    minWidth: 90,
  },
  specLabel: {
    fontSize: 9,
    color: Colors.textMuted,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  specVal: {
    ...Typography.body,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 1,
  },
  qrCard: {
    marginBottom: Spacing.md,
    borderWidth: 1.5,
    borderColor: Colors.tertiary,
  },
  qrRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  qrIconBox: {
    width: 54,
    height: 54,
    borderRadius: Radius.md,
    backgroundColor: Colors.tertiarySoft,
    borderWidth: 1.5,
    borderColor: Colors.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrIconEmoji: {
    fontSize: 26,
  },
  qrBadgeMini: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.tertiaryDark,
    marginTop: -2,
  },
  qrTextCol: {
    flex: 1,
  },
  qrTitle: {
    ...Typography.title3,
    color: Colors.text,
    fontWeight: '700',
  },
  qrSub: {
    ...Typography.bodySmall,
    color: Colors.textMuted,
    marginTop: 2,
    fontFamily: 'monospace',
  },
  qrDescription: {
    fontSize: 12,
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
  timelineCard: {
    marginBottom: Spacing.sm,
  },
  activityTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  activityBadgeGroup: {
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
  specificDataBox: {
    backgroundColor: Colors.tertiarySoft,
    padding: Spacing.sm,
    borderRadius: Radius.sm,
    marginTop: 4,
    borderWidth: 1,
    borderColor: Colors.tertiary,
  },
  specificDataTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.tertiaryDark,
  },
  specificDataSub: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  emptyCard: {
    padding: Spacing.lg,
    alignItems: 'center',
  },
  emptyText: {
    ...Typography.bodySmall,
    color: Colors.textMuted,
  },
  evidenceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  evidenceCard: {
    width: '48%',
    padding: 0,
    overflow: 'hidden',
    marginBottom: Spacing.sm,
  },
  evidenceImage: {
    width: '100%',
    height: 140,
    backgroundColor: Colors.surfaceSubtle,
  },
  evidenceCaption: {
    padding: Spacing.xs + 2,
    fontSize: 11,
    color: Colors.textSecondary,
  },
});
