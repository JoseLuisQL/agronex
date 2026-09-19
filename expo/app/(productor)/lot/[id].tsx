// expo/app/(productor)/lot/[id].tsx
// Ficha Técnica y Trazabilidad QR — Lote de Palto Hass Andarapa
// Basado en el diseño exacto de Stitch MCP (Screen d1c3d88ce5954a6a99bb14141305fac4)
// REGLA: Cero emojis. Iconografía vectorial estricta con MaterialIcons.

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
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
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
          <MaterialIcons name="eco" size={48} color={Colors.primary} style={{ marginBottom: Spacing.sm }} />
          <Text style={styles.errorTitle}>Lote no encontrado</Text>
          <Button title="Volver al Panel" variant="outline" iconName="arrow-back" onPress={() => router.back()} />
        </View>
      </View>
    );
  }

  const openPublicTrace = () => {
    router.push(`/trace/${lot.qrToken}` as any);
  };

  return (
    <View style={styles.screen}>
      <Header title={lot.code} subtitle={`Variedad ${lot.variety} • Palto Hass Andarapa`} showBack />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.webWrapper}>
          {/* Tarjeta Resumen del Lote */}
          <Card variant="highlight" style={styles.lotHeroCard}>
            <View style={styles.lotHeroHeader}>
              <View>
                <View style={styles.codeRow}>
                  <MaterialIcons name="eco" size={22} color={Colors.primary} style={{ marginRight: 6 }} />
                  <Text style={styles.lotCode}>{lot.code}</Text>
                </View>
                <Text style={styles.parcelName}>
                  Parcela: {parcel?.name || 'Sector Andarapa'} • {parcel?.community || 'Huancas'}
                </Text>
              </View>
              <View style={styles.badgeCol}>
                <Badge size="sm" variant="success" iconName="check-circle" label={lot.status} />
                <Badge size="sm" variant="altitude" iconName="landscape" label={`${parcel?.altitudeMsnm || 2850} msnm`} />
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
                <Text style={styles.specLabel}>SISTEMA RIEGO</Text>
                <Text style={styles.specVal}>{parcel?.irrigationType || 'Goteo tecnificado'}</Text>
              </View>
            </View>
          </Card>

          {/* Tarjeta de Trazabilidad QR Interactiva */}
          <Card variant="default" style={styles.qrCard}>
            <View style={styles.qrRow}>
              <View style={styles.qrIconBox}>
                <MaterialIcons name="qr-code-2" size={32} color={Colors.tertiaryDark} />
                <Text style={styles.qrBadgeMini}>QR</Text>
              </View>
              <View style={styles.qrTextCol}>
                <Text style={styles.qrTitle}>Ficha de Trazabilidad QR Pública</Text>
                <Text style={styles.qrSub}>
                  Token inmutable UUID: {lot.qrToken.substring(0, 20)}...
                </Text>
                <Text style={styles.qrDescription}>
                  Disponible para importadores y auditores SENASA / GlobalG.A.P. en el exterior y mercado nacional.
                </Text>
              </View>
            </View>
            <Button
              title="Abrir Ficha Pública de Trazabilidad →"
              variant="harvest"
              size="md"
              iconName="open-in-new"
              fullWidth
              onPress={openPublicTrace}
              style={{ marginTop: Spacing.md }}
            />
          </Card>

          {/* Historial Cronológico de Labores */}
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <MaterialIcons name="history" size={20} color={Colors.primary} style={{ marginRight: 6 }} />
              <Text style={styles.sectionTitle}>Historial de Labores ({activities.length})</Text>
            </View>
            <Button
              title="+ Registrar Labor"
              variant="outline"
              size="sm"
              iconName="add"
              onPress={() => router.push('/(productor)/register-activity')}
            />
          </View>

          {activities.length === 0 ? (
            <Card style={styles.emptyCard}>
              <MaterialIcons name="inventory" size={32} color={Colors.textMuted} style={{ marginBottom: 6 }} />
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
                    <View style={styles.dateGroup}>
                      <MaterialIcons name="schedule" size={13} color={Colors.textMuted} style={{ marginRight: 3 }} />
                      <Text style={styles.activityDate}>{act.date}</Text>
                    </View>
                  </View>
                  <Badge
                    size="sm"
                    variant={act.isAudited ? 'success' : 'warning'}
                    iconName={act.isAudited ? 'verified' : 'hourglass-empty'}
                    label={act.isAudited ? 'Auditado SENASA' : 'Pendiente'}
                  />
                </View>

                {act.description ? (
                  <Text style={styles.activityDesc}>{act.description}</Text>
                ) : null}

                {/* Detalle específico de la labor */}
                {act.specificData?.dryMatterPercentage ? (
                  <View style={styles.specificDataBox}>
                    <View style={styles.specificDataHeader}>
                      <MaterialIcons name="analytics" size={15} color={Colors.tertiaryDark} style={{ marginRight: 4 }} />
                      <Text style={styles.specificDataTitle}>
                        Materia Seca Cosecha: {act.specificData.dryMatterPercentage}%
                      </Text>
                    </View>
                    <Text style={styles.specificDataSub}>
                      {Number(act.specificData.dryMatterPercentage) >= 21.5
                        ? 'Cumple con el estándar exportador internacional (>= 21.5%)'
                        : 'Destinado a mercado nacional'}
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
                <View style={styles.sectionTitleRow}>
                  <MaterialIcons name="photo-library" size={20} color={Colors.primary} style={{ marginRight: 6 }} />
                  <Text style={styles.sectionTitle}>Evidencias Fotográficas ({evidences.length})</Text>
                </View>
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
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  errorTitle: {
    ...Typography.title2,
    color: Colors.text,
    marginBottom: Spacing.md,
  },
  lotHeroCard: {
    marginBottom: Spacing.sm,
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
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
    marginBottom: Spacing.sm,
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
    marginBottom: Spacing.xs,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
  dateGroup: {
    flexDirection: 'row',
    alignItems: 'center',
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
  specificDataHeader: {
    flexDirection: 'row',
    alignItems: 'center',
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
