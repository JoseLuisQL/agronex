// expo/app/(productor)/index.tsx
// Panel de Campo — Palto Hass Andarapa (Andean Agritech Field OS)
// Diseño exacto según Stitch MCP (Screen 5f53776e0fb14e049bb6d50ef9227363)
// REGLA: Cero emojis. Iconografía vectorial estricta con MaterialIcons.

import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Typography, Shadows } from '../../src/theme/tokens';
import { Card, Badge, OfflineBanner } from '../../src/components';

export default function ProductorDashboard() {
  const router = useRouter();
  const { snapshot, outbox, isOnline } = useApp();

  const [tallyCount, setTallyCount] = useState(28);

  const producer = snapshot?.producers[0];
  const parcels = snapshot?.parcels || [];
  const lots = snapshot?.lots || [];
  const activities = snapshot?.activities || [];

  const totalTrees = lots.reduce((acc, l) => acc + (l.treeCount || 0), 0);
  const totalAreaM2 = lots.reduce((acc, l) => acc + (Number(l.areaM2) || 0), 0);
  const totalHa = (totalAreaM2 / 10000).toFixed(1);

  const adjustTally = (amount: number) => {
    setTallyCount((prev) => Math.max(0, prev + amount));
  };

  return (
    <View style={styles.screen}>
      <OfflineBanner />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.webWrapper}>
          {/* USER GREETING & TELEMETRY BADGES */}
          <View style={styles.greetingCard}>
            <View style={styles.greetingTop}>
              <View style={styles.badgeRow}>
                <View style={styles.quechuaTag}>
                  <Text style={styles.quechuaText}>QUECHUA / CHANKA</Text>
                </View>
                <Text style={styles.campaignText}>Campaña 2024</Text>
              </View>

              <Text style={styles.greetingHeading}>
                Allillanchu, {producer?.fullName ? producer.fullName.split(' ')[0] : 'Don Fortunato'}
              </Text>
              <Text style={styles.greetingSub}>
                Buen día. Listo para las labores en el huerto de paltos en Andarapa.
              </Text>
            </View>

            {/* High-Altitude Outdoor Indicators (Solar Glare Optimized) */}
            <View style={styles.telemetryGrid}>
              {/* Altitude Pill */}
              <View style={styles.altitudePill}>
                <MaterialIcons name="landscape" size={20} color="#7FDA96" style={styles.pillIcon} />
                <View>
                  <Text style={styles.pillLabel}>ALTITUD ANDINA</Text>
                  <Text style={styles.pillValueLight}>2,850 msnm</Text>
                </View>
              </View>

              {/* Sync Offline-First Pill */}
              <View style={styles.networkPill}>
                <MaterialIcons
                  name={outbox.length > 0 ? 'sync' : isOnline ? 'cloud-done' : 'cloud-off'}
                  size={20}
                  color={outbox.length > 0 ? Colors.offlineWarning : Colors.primary}
                  style={styles.pillIcon}
                />
                <View>
                  <Text style={styles.pillLabelDark}>ESTADO DE RED</Text>
                  <Text
                    style={[
                      styles.pillValueDark,
                      outbox.length > 0 && { color: Colors.offlineWarning },
                    ]}
                  >
                    {outbox.length > 0
                      ? `Local (${outbox.length} pend.)`
                      : isOnline
                      ? 'Sincronizado (0)'
                      : 'Modo Offline'}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* PRIMARY FIELD ACTION: CUADERNO DE CAMPO (Thumb Ergonomic CTA) */}
          <TouchableOpacity
            activeOpacity={0.88}
            style={styles.fieldCtaButton}
            onPress={() => router.push('/(productor)/register-activity')}
            accessibilityLabel="Registrar Actividad en Cuaderno de Campo"
          >
            <View style={styles.fieldCtaLeft}>
              <View style={styles.fieldCtaIconContainer}>
                <MaterialIcons name="edit-note" size={26} color="#A9FFBC" />
              </View>
              <View>
                <Text style={styles.fieldCtaTitle}>Registrar Actividad</Text>
                <Text style={styles.fieldCtaSub}>Cuaderno de Campo Digital • 0ms</Text>
              </View>
            </View>
            <View style={styles.fieldCtaAddCircle}>
              <MaterialIcons name="add" size={20} color="#FFFFFF" />
            </View>
          </TouchableOpacity>

          {/* PARCEL & ORCHARD SUMMARY (BENTO METRIC TILES) */}
          <View style={styles.sectionContainer}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionTitleGroup}>
                <MaterialIcons name="nature" size={22} color={Colors.primary} style={{ marginRight: 6 }} />
                <Text style={styles.sectionTitle}>Huerto Activo</Text>
              </View>
              <View style={styles.activeLotBadge}>
                <Text style={styles.activeLotBadgeText}>LOTE 01 • HASS</Text>
              </View>
            </View>

            {/* Bento Grid Metrics */}
            <View style={styles.bentoGrid}>
              {/* Tile 1: Parcela Huaycco */}
              <View style={styles.bentoTile}>
                <View style={styles.bentoTileHeader}>
                  <Text style={styles.bentoTileLabel}>SECTOR HUAYCCO</Text>
                  <View style={styles.statusDot} />
                </View>
                <View>
                  <Text style={styles.bentoTileNumber}>
                    {parcels.length || 1} Parcela
                  </Text>
                  <Text style={styles.bentoTileSub}>
                    {totalHa || '1.8'} ha en producción
                  </Text>
                </View>
                <View style={styles.bentoTag}>
                  <Text style={styles.bentoTagText}>Riego tecnificado + goteo</Text>
                </View>
              </View>

              {/* Tile 2: Total Paltos Hass */}
              <View style={styles.bentoTile}>
                <View style={styles.bentoTileHeader}>
                  <Text style={styles.bentoTileLabel}>VARIEDAD HASS</Text>
                  <MaterialIcons name="eco" size={18} color={Colors.tertiary} />
                </View>
                <View>
                  <Text style={styles.bentoTileNumberDark}>
                    {totalTrees || 320} Paltos
                  </Text>
                  <Text style={styles.bentoTileSubGreen}>
                    Cuajado y floración
                  </Text>
                </View>
                <View style={styles.bentoTagOchre}>
                  <Text style={styles.bentoTagTextOchre}>Fase fenológica óptima</Text>
                </View>
              </View>

              {/* Microclimate Sensor Strip (Full Width in Bento) */}
              <View style={styles.sensorStripContainer}>
                <View style={styles.sensorStripHeader}>
                  <View style={styles.sensorHeaderLeft}>
                    <MaterialIcons name="sensors" size={16} color={Colors.primary} style={{ marginRight: 4 }} />
                    <Text style={styles.sensorHeaderTitle}>
                      Telemetría de Suelo y Clima (LoRa Lote 1)
                    </Text>
                  </View>
                  <Text style={styles.sensorHeaderTime}>Hace 12 min</Text>
                </View>

                <View style={styles.sensorGrid}>
                  {/* Soil Moisture */}
                  <View style={styles.sensorChip}>
                    <View style={styles.sensorIconBoxGreen}>
                      <MaterialIcons name="water-drop" size={18} color="#A9FFBC" />
                    </View>
                    <View>
                      <Text style={styles.sensorChipLabel}>HUMEDAD SUELO</Text>
                      <Text style={styles.sensorChipValue}>74% (Óptimo)</Text>
                    </View>
                  </View>

                  {/* Temperature & UV */}
                  <View style={styles.sensorChip}>
                    <View style={styles.sensorIconBoxOchre}>
                      <MaterialIcons name="wb-sunny" size={18} color="#FFE8D8" />
                    </View>
                    <View>
                      <Text style={styles.sensorChipLabel}>TEMP & UV</Text>
                      <Text style={styles.sensorChipValue}>21°C • UV Alto</Text>
                    </View>
                  </View>
                </View>
              </View>
            </View>
          </View>

          {/* HARVEST TALLY RAPID STEPPER (Agronomic Work Glove Ergonomics) */}
          <View style={styles.tallyCard}>
            <View style={styles.tallyHeader}>
              <View>
                <Text style={styles.tallyTitle}>Conteo Rápido de Jabas</Text>
                <Text style={styles.tallySub}>Cosecha matutina • Palta Hass de primera</Text>
              </View>
              <View style={styles.tallyDisplayBadge}>
                <Text style={styles.tallyDisplayText}>{tallyCount} jabas</Text>
              </View>
            </View>

            {/* Quick Touch Increments (52px minimum tap area) */}
            <View style={styles.tallyButtonsRow}>
              <TouchableOpacity
                activeOpacity={0.8}
                style={styles.tallyButton}
                onPress={() => adjustTally(1)}
              >
                <Text style={styles.tallyButtonText}>+1 JABA</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                style={styles.tallyButton}
                onPress={() => adjustTally(5)}
              >
                <Text style={styles.tallyButtonText}>+5 JABAS</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                style={[styles.tallyButton, styles.tallyButtonPrimary]}
                onPress={() => adjustTally(10)}
              >
                <Text style={styles.tallyButtonTextPrimary}>+10 JABAS</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.tallyFooter}>
              Peso estimado: ~{(tallyCount * 20).toFixed(0)} kg • Destino: Acopio Cooperativa Andarapa
            </Text>
          </View>

          {/* RECENT AGRICULTURAL ACTIVITIES (Actividades Recientes) */}
          <View style={styles.sectionContainer}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionTitleGroup}>
                <MaterialIcons name="history-edu" size={22} color={Colors.primary} style={{ marginRight: 6 }} />
                <Text style={styles.sectionTitle}>Actividades Recientes</Text>
              </View>
              <TouchableOpacity
                onPress={() => router.push('/(productor)/register-activity')}
                style={styles.viewAllRow}
              >
                <Text style={styles.viewAllText}>Ver todas</Text>
                <MaterialIcons name="chevron-right" size={16} color={Colors.primary} />
              </TouchableOpacity>
            </View>

            <View style={styles.activitiesStack}>
              {activities.length === 0 ? (
                <Card style={styles.emptyCard}>
                  <MaterialIcons name="inventory" size={32} color={Colors.textMuted} style={{ marginBottom: 6 }} />
                  <Text style={styles.emptyTitle}>Sin labores registradas</Text>
                  <Text style={styles.emptySub}>
                    Las labores que ingreses en el cuaderno de campo aparecerán aquí.
                  </Text>
                </Card>
              ) : (
                activities.slice(0, 4).map((act, idx) => {
                  const borderLeftColor =
                    act.type === 'RIEGO'
                      ? '#2F6A42'
                      : act.type === 'COSECHA'
                      ? Colors.tertiary
                      : act.type === 'SANIDAD'
                      ? '#BA1A1A'
                      : Colors.primary;

                  const typeIcon: keyof typeof MaterialIcons.glyphMap =
                    act.type === 'RIEGO'
                      ? 'water-drop'
                      : act.type === 'COSECHA'
                      ? 'shopping-basket'
                      : act.type === 'PODA'
                      ? 'content-cut'
                      : act.type === 'SANIDAD'
                      ? 'pest-control'
                      : 'eco';

                  return (
                    <TouchableOpacity
                      key={act.id}
                      activeOpacity={0.9}
                      style={[styles.activityItemCard, { borderLeftColor }]}
                      onPress={() => {
                        if (act.lotId) {
                          router.push(`/(productor)/lot/${act.lotId}` as any);
                        }
                      }}
                    >
                      <View style={styles.activityItemRow}>
                        <View style={[styles.activityIconBox, { backgroundColor: borderLeftColor }]}>
                          <MaterialIcons name={typeIcon} size={20} color="#FFFFFF" />
                        </View>

                        <View style={styles.activityItemContent}>
                          <View style={styles.activityItemHeader}>
                            <Text style={styles.activityTypeHeading}>
                              {act.type.replace('_', ' ')}
                            </Text>
                            <Text style={styles.activityDateLabel}>{act.date}</Text>
                          </View>

                          <Text style={styles.activityDescription} numberOfLines={2}>
                            {act.description || 'Labor agrícola registrada en el cuaderno de campo.'}
                          </Text>

                          {act.specificData?.dryMatterPercentage ? (
                            <View style={styles.dryMatterBadgeRow}>
                              <Text style={styles.dryMatterText}>
                                Materia Seca: {act.specificData.dryMatterPercentage}% •{' '}
                                {Number(act.specificData.dryMatterPercentage) >= 21.5
                                  ? 'Apto Exportación'
                                  : 'Mercado Nacional'}
                              </Text>
                            </View>
                          ) : null}

                          <View style={styles.activityFooterRow}>
                            <Text style={styles.activityOperator}>
                              Responsable: {producer?.fullName?.split(' ')[0] || 'Don Fortunato'}
                            </Text>
                            <Badge
                              size="sm"
                              variant={act.isAudited ? 'success' : 'neutral'}
                              iconName={act.isAudited ? 'verified' : 'schedule'}
                              label={act.isAudited ? 'Auditado' : 'Registrado'}
                            />
                          </View>
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })
              )}
            </View>
          </View>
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
    maxWidth: 640,
    gap: Spacing.md,
  },
  greetingCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: '#E2E8E4',
    ...Shadows.card,
  },
  greetingTop: {
    marginBottom: Spacing.md,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
    marginBottom: 6,
  },
  quechuaTag: {
    backgroundColor: '#AFEEBC',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  quechuaText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#062011',
    letterSpacing: 0.5,
  },
  campaignText: {
    fontSize: 11,
    color: '#6F7A6F',
    fontWeight: '600',
  },
  greetingHeading: {
    fontSize: 22,
    fontWeight: '800',
    color: '#062011',
    letterSpacing: -0.3,
  },
  greetingSub: {
    fontSize: 13,
    color: '#3F4940',
    marginTop: 2,
    fontWeight: '500',
  },
  telemetryGrid: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  altitudePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1C3624',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 8,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: '#2F6A42',
  },
  networkPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DDFBE1',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 8,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: '#BECABD',
  },
  pillIcon: {
    marginRight: 6,
  },
  pillLabel: {
    fontSize: 9,
    color: '#9AF7B0',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  pillValueLight: {
    fontSize: 13,
    color: '#FFFFFF',
    fontWeight: '800',
  },
  pillLabelDark: {
    fontSize: 9,
    color: '#3F4940',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  pillValueDark: {
    fontSize: 13,
    color: Colors.primary,
    fontWeight: '800',
  },
  fieldCtaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#005F2F',
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
    borderWidth: 2,
    borderColor: '#005227',
    ...Shadows.cardActive,
  },
  fieldCtaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  fieldCtaIconContainer: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: '#187A41',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldCtaTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  fieldCtaSub: {
    fontSize: 11,
    color: '#A9FFBC',
    marginTop: 1,
  },
  fieldCtaAddCircle: {
    width: 32,
    height: 32,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionContainer: {
    gap: Spacing.sm,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#062011',
  },
  activeLotBadge: {
    backgroundColor: '#D1F0D6',
    borderWidth: 1,
    borderColor: '#BECABD',
    borderRadius: Radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  activeLotBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#14512C',
    letterSpacing: 0.5,
  },
  bentoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  bentoTile: {
    flex: 1,
    minWidth: 140,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#BECABD',
    borderRadius: Radius.lg,
    padding: Spacing.sm,
    justifyContent: 'space-between',
    minHeight: 124,
    ...Shadows.card,
  },
  bentoTileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bentoTileLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#3F4940',
    letterSpacing: 0.5,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
  },
  bentoTileNumber: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.primary,
  },
  bentoTileNumberDark: {
    fontSize: 20,
    fontWeight: '800',
    color: '#062011',
  },
  bentoTileSub: {
    fontSize: 12,
    color: '#3F4940',
    fontWeight: '500',
  },
  bentoTileSubGreen: {
    fontSize: 12,
    color: Colors.primary,
    fontWeight: '700',
  },
  bentoTag: {
    backgroundColor: '#DDFBE1',
    borderRadius: Radius.sm,
    paddingHorizontal: 6,
    paddingVertical: 2,
    alignSelf: 'flex-start',
  },
  bentoTagText: {
    fontSize: 10,
    color: '#14512C',
    fontWeight: '600',
  },
  bentoTagOchre: {
    backgroundColor: '#FFDCC3',
    borderRadius: Radius.sm,
    paddingHorizontal: 6,
    paddingVertical: 2,
    alignSelf: 'flex-start',
  },
  bentoTagTextOchre: {
    fontSize: 10,
    color: '#7F4300',
    fontWeight: '700',
  },
  sensorStripContainer: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#187A41',
    borderRadius: Radius.lg,
    padding: Spacing.sm,
    ...Shadows.card,
  },
  sensorStripHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  sensorHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sensorHeaderTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#005F2F',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sensorHeaderTime: {
    fontSize: 10,
    color: '#6F7A6F',
  },
  sensorGrid: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  sensorChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: '#D7F6DC',
    padding: Spacing.xs + 2,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: '#BECABD',
  },
  sensorIconBoxGreen: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    backgroundColor: '#187A41',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sensorIconBoxOchre: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    backgroundColor: '#A25700',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sensorChipLabel: {
    fontSize: 9,
    color: '#3F4940',
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  sensorChipValue: {
    fontSize: 12,
    fontWeight: '800',
    color: '#062011',
  },
  tallyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    borderWidth: 2,
    borderColor: '#BECABD',
    padding: Spacing.md,
    gap: Spacing.sm,
    ...Shadows.card,
  },
  tallyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tallyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#062011',
  },
  tallySub: {
    fontSize: 12,
    color: '#3F4940',
  },
  tallyDisplayBadge: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  tallyDisplayText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  tallyButtonsRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  tallyButton: {
    flex: 1,
    height: 52,
    backgroundColor: '#D7F6DC',
    borderWidth: 2,
    borderColor: '#BECABD',
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tallyButtonPrimary: {
    backgroundColor: '#187A41',
    borderColor: '#005227',
  },
  tallyButtonText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#062011',
    letterSpacing: 0.5,
  },
  tallyButtonTextPrimary: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  tallyFooter: {
    fontSize: 11,
    color: '#6F7A6F',
    textAlign: 'center',
    fontWeight: '600',
  },
  viewAllRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  viewAllText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  activitiesStack: {
    gap: Spacing.sm,
  },
  activityItemCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: '#BECABD',
    borderLeftWidth: 4,
    padding: Spacing.sm,
    ...Shadows.card,
  },
  activityItemRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  activityIconBox: {
    width: 36,
    height: 36,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  activityItemContent: {
    flex: 1,
    gap: 2,
  },
  activityItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  activityTypeHeading: {
    fontSize: 14,
    fontWeight: '700',
    color: '#062011',
  },
  activityDateLabel: {
    fontSize: 11,
    color: '#6F7A6F',
    fontWeight: '600',
  },
  activityDescription: {
    fontSize: 12,
    color: '#3F4940',
    lineHeight: 16,
  },
  dryMatterBadgeRow: {
    backgroundColor: '#FFE8D8',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.sm,
    alignSelf: 'flex-start',
    marginTop: 2,
  },
  dryMatterText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#7F4300',
  },
  activityFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: '#E2E8E4',
  },
  activityOperator: {
    fontSize: 11,
    color: '#6F7A6F',
  },
  emptyCard: {
    alignItems: 'center',
    padding: Spacing.lg,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  emptySub: {
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 2,
  },
});
