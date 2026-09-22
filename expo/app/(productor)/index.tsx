// expo/app/(productor)/index.tsx
// Panel de Campo — Palto Hass Andarapa (Andean Agritech Field OS)
// Réplica idéntica según Stitch MCP (Screen 5f53776e0fb14e049bb6d50ef9227363)
// Soporte Completo Responsivo Escritorio (Desktop Agritech Dashboard)
// REGLAS: Cero emojis. MaterialIcons vectoriales. Ergonomía andina (52-58px).

import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Typography, Shadows } from '../../src/theme/tokens';
import { Header } from '../../src/components/Header';
import { OfflineBanner } from '../../src/components/OfflineBanner';
import { SelectLotModal } from '../../src/components/modals/SelectLotModal';
import { EvidenceInspectModal } from '../../src/components/modals/EvidenceInspectModal';
import type { Evidence, Activity } from '../../../packages/contracts/src';

const THUMB_RIEGO =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuBUoyuvcIdagQQZ8rZzBwzaZ2TbQvkb-iCKdDBCosgT_Qkl8uylHiNs5LJ71RMFxqiUq1KqIYBpVQWYe5rwXF1Itomcn9V6cJR_JuHNtkA7Z96ld_3gyl8UQPzO2tEzzdPxYsIC-O3YOShtWOj4_2E8A3sMLvfyLTD4s0C7vqGZXSrARHP8Qg-6CaElA03XJaLZ3566e06MIta9OkVZ7UFDekq0gDM2g6pl0GVj2srKBzxf-IGpAVYBLvZ-EpzSkAz9CHDR3OkQVK4';

const THUMB_MONITOREO =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuBJQ3NbTsX6xdzZoBG-8Yw1hIWGfRWGxzDy3L-5_bOi0qUM6_2ANcrPPHXxrbAwHqG2aY9HyFTKElHTJydQfQvBxLmTPEQifPWD-N3p7d_cUVkEyC84qNfkuRPGb0C1tivNgfdv2DMqklkAz51HoctRzI5Ah4mHFR-lugm0xVkVlyC5vdf77O5Yp5BGi38ws6RxY3MKzQZ-tdu_TQMaWGBAGVHHyoNRWjNupvZ7cckOvBG-tdlecrWJ3vx6DsdG11IdE3-emAiwM-A';

const THUMB_HARVEST =
  'https://lh3.googleusercontent.com/aida/AEtjO1WZ1H0wNyvGoI8K3ZOkAc4r583aM-dXgrIOla-ZS3PM0yaZxzL7KMfdgkgdHEFSBlx-OqPkWborkMses-6kJYf48DCWQEMFfdRF3MAI8zLgo1zlpuvfDswlqaqrci3KnBBvgqV51ZljmnlteVnAmhSjeR8irIo2ctktNoWFCOsixIj1hTNJe-kav256i1CdIFZAUjcMs6WmCIQR-G3R04GOFQgXNHb6wj2b3UKAd3435chmQ7bifFPo02g';

export default function ProductorDashboard() {
  const router = useRouter();
  const { snapshot, outbox } = useApp();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;

  const [tallyCount, setTallyCount] = useState(28);

  const producer = snapshot?.producers[0];
  const parcels = snapshot?.parcels || [];
  const lots = snapshot?.lots || [];
  const activities = snapshot?.activities || [];
  const evidences = snapshot?.evidences || [];

  // Lote Activo Seleccionado
  const [selectedLotId, setSelectedLotId] = useState<string>(lots[0]?.id || '1');
  const [isLotModalVisible, setIsLotModalVisible] = useState(false);

  // Modal de Inspección de Evidencia
  const [inspectModalVisible, setInspectModalVisible] = useState(false);
  const [inspectEvidence, setInspectEvidence] = useState<Evidence | null>(null);

  const activeLot = lots.find((l) => l.id === selectedLotId) || lots[0];
  const activeParcel = parcels.find((p) => p.id === activeLot?.parcelId) || parcels[0];

  const totalTrees = lots.reduce((acc, l) => acc + (l.treeCount || 0), 0);
  const totalAreaM2 = lots.reduce((acc, l) => acc + (Number(l.areaM2) || 0), 0);
  const totalHa = (totalAreaM2 / 10000).toFixed(1);

  const adjustTally = (amount: number) => {
    setTallyCount((prev) => Math.max(0, prev + amount));
  };

  const handleInspectPhoto = (photoUri: string, caption: string) => {
    setInspectEvidence({
      id: crypto.randomUUID(),
      activityId: 'sample-act',
      lotId: selectedLotId,
      remoteUrl: photoUri,
      caption,
      capturedAt: new Date().toISOString(),
    });
    setInspectModalVisible(true);
  };

  // Renderizador de Badge por Tipo de Labor
  const renderActivityMeta = (act: Activity) => {
    switch (act.type) {
      case 'COSECHA': {
        const d = act.specificData as any;
        return `${d?.boxCount || 28} jabas • ~${d?.totalKg || 560} kg • ${d?.dryMatterPercentage || 23.4}% MS (${d?.destiny || 'EXPORTACION'})`;
      }
      case 'RIEGO': {
        const d = act.specificData as any;
        return `${d?.method || 'GOTEO'} • ${d?.durationHours || 2.5} hrs • ${d?.volumeM3 || 18} m³`;
      }
      case 'FERTILIZACION': {
        const d = act.specificData as any;
        return `${d?.fertilizerName || 'Biol Foliar'} • ${d?.doseKg || 25} kg • ${d?.applicationMethod || 'DRENCH'}`;
      }
      case 'PODA': {
        const d = act.specificData as any;
        return `Poda ${d?.pruningType || 'SANITARIA'} • Herramientas desinfectadas`;
      }
      case 'SANIDAD': {
        const d = act.specificData as any;
        return `Objetivo: ${d?.targetPest || 'Trips'} • Carencia: ${d?.waitingPeriodDays || 14}d LMR`;
      }
      default:
        return act.description || 'Labor agronómica registrada';
    }
  };

  return (
    <View style={styles.screen}>
      {/* 1. Header Oficial Andarapa OS con Telemetría Andina 2,850 msnm */}
      <Header />

      {/* Alerta si hay registros pendientes de replicar */}
      <OfflineBanner />

      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.canvas, isDesktop && styles.canvasDesktop]}>
          {/* ==================================================== */}
          {/* COLUMNA 1 (En Móvil: Apilado | En Escritorio: Izquierda) */}
          {/* ==================================================== */}
          <View style={[styles.columnWrapper, isDesktop && styles.columnLeftDesktop]}>
            {/* 2. USER GREETING & TELEMETRY BADGES */}
            <View style={styles.greetingCard}>
              <View style={styles.greetingHeader}>
                <View style={styles.badgeRow}>
                  <View style={styles.quechuaTag}>
                    <Text style={styles.quechuaText}>QUECHUA / CHANKA</Text>
                  </View>
                  <Text style={styles.campaignText}>Campañachallata 2024</Text>
                </View>

                <Text style={styles.greetingTitle}>
                  Allillanchu, {producer?.fullName ? producer.fullName.split(' ')[0] : 'Don Fortunato'}
                </Text>
                <Text style={styles.greetingSubtitle}>
                  Buen día. Listo para las labores en el huerto de paltos Hass.
                </Text>
              </View>

              {/* High-Altitude Outdoor Indicators (Solar Glare Optimized) */}
              <View style={styles.telemetryRow}>
                {/* Altitude Pill */}
                <View style={styles.altitudePill}>
                  <MaterialIcons name="landscape" size={20} color={Colors.primaryFixed} style={{ marginRight: 6 }} />
                  <View>
                    <Text style={styles.altitudePillLabel}>ALTITUD ANDINA</Text>
                    <Text style={styles.altitudePillValue}>2,850 msnm</Text>
                  </View>
                </View>

                {/* Sync Offline-First Pill */}
                <View style={styles.syncPill}>
                  <MaterialIcons
                    name="sync"
                    size={20}
                    color={outbox.length > 0 ? Colors.tertiary : Colors.primaryContainer}
                    style={{ marginRight: 6 }}
                  />
                  <View>
                    <Text style={styles.syncPillLabel}>ESTADO DE RED</Text>
                    <View style={styles.syncStatusValRow}>
                      <View
                        style={[
                          styles.syncDot,
                          { backgroundColor: outbox.length > 0 ? Colors.tertiary : Colors.primary },
                        ]}
                      />
                      <Text
                        style={[
                          styles.syncPillValue,
                          outbox.length > 0 && { color: Colors.tertiary },
                        ]}
                      >
                        {outbox.length > 0 ? `Local (${outbox.length})` : 'Sincronizado (0)'}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            </View>

            {/* 3. HUERTO Y LOTE ACTIVO CON SWITCHER MODAL */}
            <View style={styles.activeLotCard}>
              <View style={styles.activeLotHeader}>
                <View style={styles.sectionTitleGroup}>
                  <MaterialIcons name="nature" size={22} color={Colors.primary} style={{ marginRight: 6 }} />
                  <Text style={styles.sectionTitle}>Lote Activo de Trabajo</Text>
                </View>
                <TouchableOpacity
                  style={styles.changeLotBtn}
                  activeOpacity={0.8}
                  onPress={() => setIsLotModalVisible(true)}
                  accessibilityLabel="Cambiar de Lote"
                >
                  <Text style={styles.changeLotBtnText}>Cambiar Lote</Text>
                  <MaterialIcons name="swap-horiz" size={18} color={Colors.primary} />
                </TouchableOpacity>
              </View>

              <View style={styles.activeLotBody}>
                <View style={styles.activeLotNameRow}>
                  <Text style={styles.activeLotCode}>
                    {activeLot?.code || 'LOTE-AND-001'}
                  </Text>
                  <View style={styles.activeLotVarietyBadge}>
                    <Text style={styles.activeLotVarietyText}>
                      {activeLot?.variety || 'HASS'} • {activeLot?.rootstock || 'TOPA TOPA'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.activeLotSub}>
                  Parcela: {activeParcel?.name || 'Sector Huaycco'} • {((activeLot?.areaM2 || 18000) / 10000).toFixed(1)} ha • {activeLot?.treeCount || 320} árboles
                </Text>
                <View style={styles.activeLotFooterRow}>
                  <View style={styles.senasaRow}>
                    <MaterialIcons name="verified" size={14} color="#187A41" style={{ marginRight: 4 }} />
                    <Text style={styles.senasaText}>SENASA: PER-APU-2024-8842</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => router.push(`/(productor)/lot/${activeLot?.id || 1}`)}
                    style={styles.qrPassportLink}
                  >
                    <MaterialIcons name="qr-code-2" size={16} color={Colors.primary} style={{ marginRight: 4 }} />
                    <Text style={styles.qrPassportLinkText}>Pasaporte QR</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* 4. PRIMARY FIELD ACTION: CUADERNO DE CAMPO (Thumb Ergonomic CTA 58px) */}
            <TouchableOpacity
              activeOpacity={0.9}
              style={styles.fieldCtaButton}
              onPress={() => router.push('/(productor)/register-activity')}
              accessibilityLabel="Registrar Actividad en Cuaderno de Campo"
            >
              <View style={styles.fieldCtaLeft}>
                <View style={styles.fieldCtaIconBox}>
                  <MaterialIcons name="edit-note" size={26} color={Colors.onPrimaryContainer} />
                </View>
                <View>
                  <Text style={styles.fieldCtaTitle}>Registrar Actividad</Text>
                  <Text style={styles.fieldCtaSub}>Cuaderno de Campo Digital (7 Labores)</Text>
                </View>
              </View>
              <View style={styles.fieldCtaAddCircle}>
                <MaterialIcons name="add" size={22} color="#FFFFFF" />
              </View>
            </TouchableOpacity>

            {/* 5. HARVEST TALLY RAPID STEPPER (Conteo Rápido de Jabas - Ergonomía Andina) */}
            <View style={styles.tallyCard}>
              <View style={styles.tallyHeader}>
                <View>
                  <Text style={styles.tallyHeading}>Conteo Rápido de Jabas</Text>
                  <Text style={styles.tallySubtitle}>Cosecha en huerto - Palta Hass de primera</Text>
                </View>
                <View style={styles.tallyCounterBadge}>
                  <Text style={styles.tallyCounterText}>{tallyCount} jabas</Text>
                </View>
              </View>

              {/* Quick Touch Increments (52px minimum tap area para guantes) */}
              <View style={styles.tallyButtonsRow}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={styles.tallyBtn}
                  onPress={() => adjustTally(1)}
                >
                  <Text style={styles.tallyBtnText}>+1 JABA</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.8}
                  style={styles.tallyBtn}
                  onPress={() => adjustTally(5)}
                >
                  <Text style={styles.tallyBtnText}>+5 JABAS</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.8}
                  style={[styles.tallyBtn, styles.tallyBtnPrimary]}
                  onPress={() => adjustTally(10)}
                >
                  <Text style={styles.tallyBtnTextPrimary}>+10 JABAS</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.tallySummaryFooter}>
                Peso estimado: ~{(tallyCount * 20).toFixed(0)} kg • Destino: Acopio Cooperativa Andarapa
              </Text>
            </View>
          </View>

          {/* ==================================================== */}
          {/* COLUMNA 2 (En Móvil: Apilado | En Escritorio: Derecha) */}
          {/* ==================================================== */}
          <View style={[styles.columnWrapper, isDesktop && styles.columnRightDesktop]}>
            {/* 6. PARCEL & ORCHARD SUMMARY (BENTO METRIC TILES) */}
            <View style={styles.bentoSection}>
              <View style={styles.sectionHeaderRow}>
                <View style={styles.sectionTitleGroup}>
                  <MaterialIcons name="grid-view" size={22} color={Colors.primary} style={{ marginRight: 6 }} />
                  <Text style={styles.sectionTitle}>Telemetría Territorial y Sensores</Text>
                </View>
                <View style={styles.activeLotBadge}>
                  <Text style={styles.activeLotBadgeText}>ENLACE LORA ACTIVO</Text>
                </View>
              </View>

              {/* Bento Grid Metrics */}
              <View style={styles.bentoGrid}>
                {/* Tile 1: Sector Huaycco */}
                <View style={styles.bentoTile}>
                  <View style={styles.bentoTileHeader}>
                    <Text style={styles.bentoTileLabel}>SUPERFICIE TOTAL</Text>
                    <View style={styles.greenStatusPip} />
                  </View>
                  <View style={styles.bentoTileBody}>
                    <Text style={styles.bentoTileNumber}>
                      {parcels.length || 1} Parcela
                    </Text>
                    <Text style={styles.bentoTileSub}>
                      {totalHa || '1.8'} ha en producción
                    </Text>
                  </View>
                  <View style={styles.bentoTag}>
                    <Text style={styles.bentoTagText}>Riego por goteo tecnificado</Text>
                  </View>
                </View>

                {/* Tile 2: Total Paltos Hass */}
                <View style={styles.bentoTile}>
                  <View style={styles.bentoTileHeader}>
                    <Text style={styles.bentoTileLabel}>BIOMASA HASS</Text>
                    <MaterialIcons name="eco" size={18} color={Colors.tertiary} />
                  </View>
                  <View style={styles.bentoTileBody}>
                    <Text style={styles.bentoTileNumberDark}>
                      {totalTrees || 320} Paltos
                    </Text>
                    <Text style={styles.bentoTileSubGreen}>
                      Cuajado y desarrollo
                    </Text>
                  </View>
                  <View style={styles.bentoTagOchre}>
                    <Text style={styles.bentoTagTextOchre}>Fase fenológica óptima</Text>
                  </View>
                </View>

                {/* Microclimate Sensor Strip (Full Width in Bento) */}
                <View style={styles.sensorStripCard}>
                  <View style={styles.sensorStripHeader}>
                    <View style={styles.sensorHeaderTitleRow}>
                      <MaterialIcons name="sensors" size={16} color={Colors.primaryContainer} style={{ marginRight: 4 }} />
                      <Text style={styles.sensorHeaderTitle}>
                        Telemetría de Suelo y Clima (Nodo LoRa Huaycco)
                      </Text>
                    </View>
                    <Text style={styles.sensorHeaderTime}>Hace 8 min</Text>
                  </View>

                  <View style={styles.sensorGrid}>
                    {/* Chip 1: Soil Moisture */}
                    <View style={styles.sensorChip}>
                      <View style={styles.sensorIconBoxGreen}>
                        <MaterialIcons name="water-drop" size={20} color={Colors.onPrimary} />
                      </View>
                      <View style={styles.sensorChipContent}>
                        <Text style={styles.sensorChipLabel}>HUMEDAD SUELO</Text>
                        <Text style={styles.sensorChipValue}>74% (Capacidad Campo)</Text>
                      </View>
                    </View>

                    {/* Chip 2: Temp & UV */}
                    <View style={styles.sensorChip}>
                      <View style={styles.sensorIconBoxOchre}>
                        <MaterialIcons name="wb-sunny" size={20} color={Colors.onPrimary} />
                      </View>
                      <View style={styles.sensorChipContent}>
                        <Text style={styles.sensorChipLabel}>TEMP & RADIACIÓN</Text>
                        <Text style={styles.sensorChipValue}>21°C • UV 8.2 Alto</Text>
                      </View>
                    </View>
                  </View>
                </View>
              </View>
            </View>

            {/* 7. RECENT AGRICULTURAL ACTIVITIES (Actividades Recientes y Evidencias) */}
            <View style={styles.activitiesSection}>
              <View style={styles.sectionHeaderRow}>
                <View style={styles.sectionTitleGroup}>
                  <MaterialIcons name="history-edu" size={22} color={Colors.primary} style={{ marginRight: 6 }} />
                  <Text style={styles.sectionTitle}>Labores Recientes Registradas</Text>
                </View>
                <TouchableOpacity
                  onPress={() => router.push('/(productor)/register-activity')}
                  style={styles.viewAllRow}
                >
                  <Text style={styles.viewAllText}>Nueva Labor</Text>
                  <MaterialIcons name="add-circle-outline" size={16} color={Colors.primary} />
                </TouchableOpacity>
              </View>

              <View style={styles.activitiesList}>
                {/* Labor 1: Cosecha Matutina */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  style={[styles.activityArticle, styles.activityBorderRiego]}
                  onPress={() => handleInspectPhoto(THUMB_HARVEST, 'Cosecha de Palta Hass con pedúnculo intacto y calibre 14-16')}
                >
                  <View style={styles.activityArticleRow}>
                    <View style={styles.activityThumbBox}>
                      <Image source={{ uri: THUMB_HARVEST }} style={styles.activityThumb} resizeMode="cover" />
                    </View>
                    <View style={styles.activityBody}>
                      <View style={styles.activityTitleRow}>
                        <Text style={[styles.activityTitle, { color: Colors.secondary }]}>
                          Cosecha de Frutos Hass
                        </Text>
                        <View style={styles.shaMiniBadge}>
                          <MaterialIcons name="lock" size={10} color="#187A41" />
                          <Text style={styles.shaMiniText}>SHA-256</Text>
                        </View>
                      </View>
                      <Text style={styles.activityDescription} numberOfLines={2}>
                        28 jabas • ~560 kg • 23.4% Materia Seca. Corte a tijera con pedúnculo de 5mm. Apto para Europa.
                      </Text>
                      <View style={styles.activityFooter}>
                        <Text style={styles.activityMetaLeft}>Hoy 08:45 am • Don Fortunato</Text>
                        <View style={styles.activityStampPillGreen}>
                          <MaterialIcons name="verified" size={12} color={Colors.primary} style={{ marginRight: 3 }} />
                          <Text style={styles.activityStampTextGreen}>Validado SENASA</Text>
                        </View>
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>

                {/* Labor 2: Riego Tecnificado */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  style={[styles.activityArticle, styles.activityBorderRiego]}
                  onPress={() => handleInspectPhoto(THUMB_RIEGO, 'Válvula 03 de riego por goteo con biol foliar en Huaycco')}
                >
                  <View style={styles.activityArticleRow}>
                    <View style={styles.activityThumbBox}>
                      <Image source={{ uri: THUMB_RIEGO }} style={styles.activityThumb} resizeMode="cover" />
                    </View>
                    <View style={styles.activityBody}>
                      <Text style={[styles.activityTitle, { color: Colors.secondary }]}>
                        Riego Tecnificado por Goteo
                      </Text>
                      <Text style={styles.activityDescription} numberOfLines={2}>
                        Sector B: 45 min de aplicación continua con fertirriego orgánico (biol foliar). Presión 2.4 bar.
                      </Text>
                      <View style={styles.activityFooter}>
                        <Text style={styles.activityMetaLeft}>Ayer 15:30 • 18 m³ aplicados</Text>
                        <View style={styles.activityStampPillGreen}>
                          <MaterialIcons name="check-circle" size={12} color={Colors.primary} style={{ marginRight: 3 }} />
                          <Text style={styles.activityStampTextGreen}>Completado</Text>
                        </View>
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>

                {/* Labor 3: Monitoreo Fitosanitario */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  style={[styles.activityArticle, styles.activityBorderMonitoreo]}
                  onPress={() => handleInspectPhoto(THUMB_MONITOREO, 'Inspección de 40 árboles testigo Hass en Huaycco Sur')}
                >
                  <View style={styles.activityArticleRow}>
                    <View style={styles.activityThumbBox}>
                      <Image source={{ uri: THUMB_MONITOREO }} style={styles.activityThumb} resizeMode="cover" />
                    </View>
                    <View style={styles.activityBody}>
                      <Text style={[styles.activityTitle, { color: Colors.tertiary }]}>
                        Monitoreo Fitosanitario y Fenología
                      </Text>
                      <Text style={styles.activityDescription} numberOfLines={2}>
                        Evaluación de 40 árboles testigo Hass. Frutos en calibre óptimo, libres de Trips y Queresa.
                      </Text>
                      <View style={styles.activityFooter}>
                        <Text style={styles.activityMetaLeft}>Hace 2 días • Sanidad</Text>
                        <View style={styles.activityStampPillOchre}>
                          <MaterialIcons name="done" size={12} color={Colors.onSecondaryContainer} style={{ marginRight: 3 }} />
                          <Text style={styles.activityStampTextOchre}>Sin Incidencias</Text>
                        </View>
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* MODAL 1: SELECTOR DE LOTE ACTIVO */}
      <SelectLotModal
        visible={isLotModalVisible}
        onClose={() => setIsLotModalVisible(false)}
        lots={lots}
        selectedLotId={selectedLotId}
        onSelectLot={(lotId) => {
          setSelectedLotId(lotId);
          setIsLotModalVisible(false);
        }}
      />

      {/* MODAL 2: INSPECCIÓN FOTOGRÁFICA Y AUDITORÍA SHA-256 */}
      <EvidenceInspectModal
        visible={inspectModalVisible}
        onClose={() => setInspectModalVisible(false)}
        evidence={inspectEvidence}
        lotCode={activeLot?.code || 'LOTE-AND-001'}
      />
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
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: 40,
    alignItems: 'center',
  },
  contentDesktop: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
  },
  canvas: {
    width: '100%',
    maxWidth: 448,
    gap: Spacing.md,
  },
  canvasDesktop: {
    maxWidth: 1240,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.lg,
  },
  columnWrapper: {
    width: '100%',
    gap: Spacing.md,
  },
  columnLeftDesktop: {
    flex: 1,
    gap: Spacing.md,
  },
  columnRightDesktop: {
    flex: 1.1,
    gap: Spacing.md,
  },

  // Greeting Card
  greetingCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    ...Shadows.tactile1,
  },
  greetingHeader: {
    marginBottom: Spacing.sm,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  quechuaTag: {
    backgroundColor: Colors.secondaryContainer,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  quechuaText: {
    ...Typography.labelMicro,
    color: Colors.onSecondaryContainer,
    fontWeight: '800',
  },
  campaignText: {
    ...Typography.labelMicro,
    color: Colors.outline,
    fontWeight: '600',
  },
  greetingTitle: {
    ...Typography.headlineLg,
    color: Colors.onSurface,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  greetingSubtitle: {
    ...Typography.bodySmall,
    color: Colors.onSurfaceVariant,
    marginTop: 2,
    fontWeight: '500',
  },
  telemetryRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
    paddingTop: 4,
  },
  altitudePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.inverseSurface,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: Radius.DEFAULT,
    borderWidth: 1,
    borderColor: Colors.outline,
  },
  altitudePillLabel: {
    ...Typography.labelMicro,
    color: Colors.surfaceVariant,
    fontWeight: '700',
  },
  altitudePillValue: {
    ...Typography.labelNumeric,
    color: Colors.primaryFixed,
    fontWeight: '800',
  },
  syncPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainerHighest,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: Radius.DEFAULT,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  syncPillLabel: {
    ...Typography.labelMicro,
    color: Colors.onSurfaceVariant,
    fontWeight: '700',
  },
  syncStatusValRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  syncDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  syncPillValue: {
    ...Typography.labelMicro,
    color: Colors.onSurface,
    fontWeight: '800',
  },

  // Active Lot Card with Switcher
  activeLotCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    ...Shadows.tactile1,
  },
  activeLotHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  changeLotBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.secondaryContainer,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    gap: 4,
  },
  changeLotBtnText: {
    ...Typography.labelMicro,
    color: Colors.primary,
    fontWeight: '800',
  },
  activeLotBody: {
    gap: 4,
  },
  activeLotNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  activeLotCode: {
    ...Typography.headlineMd,
    color: Colors.onSurface,
    fontWeight: '800',
  },
  activeLotVarietyBadge: {
    backgroundColor: Colors.primaryFixedDim,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
  },
  activeLotVarietyText: {
    ...Typography.labelMicro,
    color: Colors.primary,
    fontWeight: '800',
  },
  activeLotSub: {
    ...Typography.bodySmall,
    color: Colors.onSurfaceVariant,
    fontWeight: '500',
  },
  activeLotFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceVariant,
  },
  senasaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  senasaText: {
    ...Typography.labelMicro,
    color: '#187A41',
    fontWeight: '700',
  },
  qrPassportLink: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  qrPassportLinkText: {
    ...Typography.labelMicro,
    color: Colors.primary,
    fontWeight: '700',
  },

  // Primary Field CTA Button
  fieldCtaButton: {
    minHeight: 58,
    backgroundColor: Colors.primary,
    borderRadius: Radius.xl,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...Shadows.tactile2,
  },
  fieldCtaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  fieldCtaIconBox: {
    width: 40,
    height: 40,
    borderRadius: Radius.full,
    backgroundColor: Colors.primaryContainer,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fieldCtaTitle: {
    ...Typography.titleMedium,
    color: '#FFFFFF',
    fontWeight: '800',
  },
  fieldCtaSub: {
    ...Typography.labelMicro,
    color: Colors.primaryFixed,
  },
  fieldCtaAddCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Bento Metrics
  bentoSection: {
    gap: Spacing.xs,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionTitle: {
    ...Typography.headlineMd,
    color: Colors.onSurface,
    fontWeight: '800',
  },
  activeLotBadge: {
    backgroundColor: Colors.secondaryContainer,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
  },
  activeLotBadgeText: {
    ...Typography.labelMicro,
    color: Colors.onSecondaryContainer,
    fontWeight: '800',
  },
  bentoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  bentoTile: {
    flex: 1,
    minWidth: '47%',
    backgroundColor: Colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.lg,
    padding: Spacing.sm,
    justifyContent: 'space-between',
    ...Shadows.tactile1,
  },
  bentoTileHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bentoTileLabel: {
    ...Typography.labelMicro,
    color: Colors.onSurfaceVariant,
    fontWeight: '700',
  },
  greenStatusPip: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
  },
  bentoTileBody: {
    marginVertical: 4,
  },
  bentoTileNumber: {
    ...Typography.headlineLg,
    color: Colors.primary,
    fontWeight: '800',
  },
  bentoTileNumberDark: {
    ...Typography.headlineLg,
    color: Colors.onSurface,
    fontWeight: '800',
  },
  bentoTileSub: {
    ...Typography.bodySmall,
    color: Colors.onSurfaceVariant,
  },
  bentoTileSubGreen: {
    ...Typography.bodySmall,
    color: Colors.primary,
    fontWeight: '600',
  },
  bentoTag: {
    backgroundColor: Colors.surfaceContainerHigh,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
    alignSelf: 'flex-start',
  },
  bentoTagText: {
    ...Typography.labelMicro,
    color: Colors.onSurfaceVariant,
  },
  bentoTagOchre: {
    backgroundColor: Colors.secondaryContainer,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
    alignSelf: 'flex-start',
  },
  bentoTagTextOchre: {
    ...Typography.labelMicro,
    color: Colors.onSecondaryContainer,
  },

  // Sensor Strip
  sensorStripCard: {
    width: '100%',
    backgroundColor: Colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.lg,
    padding: Spacing.sm,
    ...Shadows.tactile1,
  },
  sensorStripHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  sensorHeaderTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sensorHeaderTitle: {
    ...Typography.labelMicro,
    color: Colors.onSurfaceVariant,
    fontWeight: '700',
  },
  sensorHeaderTime: {
    ...Typography.labelMicro,
    color: Colors.outline,
  },
  sensorGrid: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  sensorChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainerLow,
    padding: 8,
    borderRadius: Radius.DEFAULT,
    gap: 8,
  },
  sensorIconBoxGreen: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sensorIconBoxOchre: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    backgroundColor: Colors.secondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sensorChipContent: {
    flex: 1,
  },
  sensorChipLabel: {
    ...Typography.labelMicro,
    color: Colors.onSurfaceVariant,
    fontWeight: '700',
  },
  sensorChipValue: {
    ...Typography.bodySmall,
    color: Colors.onSurface,
    fontWeight: '800',
  },

  // Activities Section
  activitiesSection: {
    gap: Spacing.xs,
  },
  viewAllRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  viewAllText: {
    ...Typography.labelMicro,
    color: Colors.primary,
    fontWeight: '800',
  },
  activitiesList: {
    gap: Spacing.sm,
  },
  activityArticle: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.lg,
    padding: Spacing.sm,
    borderLeftWidth: 4,
    ...Shadows.tactile1,
  },
  activityBorderRiego: {
    borderLeftColor: Colors.primary,
  },
  activityBorderMonitoreo: {
    borderLeftColor: Colors.secondary,
  },
  activityArticleRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  activityThumbBox: {
    width: 72,
    height: 72,
    borderRadius: Radius.DEFAULT,
    overflow: 'hidden',
    backgroundColor: Colors.surfaceContainerHigh,
  },
  activityThumb: {
    width: '100%',
    height: '100%',
  },
  activityBody: {
    flex: 1,
    justifyContent: 'space-between',
  },
  activityTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  activityTitle: {
    ...Typography.titleSmall,
    fontWeight: '800',
  },
  shaMiniBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainerLow,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 2,
    gap: 2,
  },
  shaMiniText: {
    fontSize: 9,
    fontFamily: Typography.fonts.mono,
    color: '#187A41',
    fontWeight: '700',
  },
  activityDescription: {
    ...Typography.bodySmall,
    color: Colors.onSurfaceVariant,
    marginVertical: 2,
  },
  activityFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  activityMetaLeft: {
    ...Typography.labelMicro,
    color: Colors.outline,
  },
  activityStampPillGreen: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.secondaryContainer,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
  },
  activityStampTextGreen: {
    ...Typography.labelMicro,
    color: Colors.primary,
    fontWeight: '700',
  },
  activityStampPillOchre: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainerHigh,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
  },
  activityStampTextOchre: {
    ...Typography.labelMicro,
    color: Colors.onSurfaceVariant,
    fontWeight: '700',
  },

  // Rapid Jabas Stepper
  tallyCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    ...Shadows.tactile1,
  },
  tallyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  tallyHeading: {
    ...Typography.titleMedium,
    color: Colors.onSurface,
    fontWeight: '800',
  },
  tallySubtitle: {
    ...Typography.bodySmall,
    color: Colors.onSurfaceVariant,
  },
  tallyCounterBadge: {
    backgroundColor: Colors.primaryContainer,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.DEFAULT,
  },
  tallyCounterText: {
    ...Typography.headlineMd,
    color: Colors.onPrimaryContainer,
    fontWeight: '800',
  },
  tallyButtonsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: 8,
  },
  tallyBtn: {
    flex: 1,
    minHeight: 52,
    backgroundColor: Colors.surfaceContainerHigh,
    borderRadius: Radius.DEFAULT,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  tallyBtnPrimary: {
    backgroundColor: Colors.secondary,
    borderColor: Colors.secondary,
  },
  tallyBtnText: {
    ...Typography.labelMedium,
    color: Colors.onSurface,
    fontWeight: '800',
  },
  tallyBtnTextPrimary: {
    ...Typography.labelMedium,
    color: '#FFFFFF',
    fontWeight: '800',
  },
  tallySummaryFooter: {
    ...Typography.labelMicro,
    color: Colors.outline,
    textAlign: 'center',
  },
});
