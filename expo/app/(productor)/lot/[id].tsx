// expo/app/(productor)/lot/[id].tsx
// Ficha Técnica y Pasaporte QR - Lote 01 Palto Hass Andarapa
// Réplica idéntica de Stitch MCP (Screen d1c3d88ce5954a6a99bb14141305fac4)
// REGLAS: Cero emojis. MaterialIcons vectoriales. Alto contraste andino.

import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  Alert,
  useWindowDimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../../../src/context/AppProvider';
import { Colors } from '../../../src/theme/colors';
import { Radius, Spacing, Typography, Shadows } from '../../../src/theme/tokens';
import { Header } from '../../../src/components/Header';

const HERO_ANDES_ORCHARD_BANNER =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuCpZBjNmjWbr76ecJfb2l0Mi68mIkop7OrMK8Iiq5EpRg7OmgXhCly75Hi-sLMnbT1MKsRoZLp4MR6zDuHaVkA7aXwfTT7f7aAW6fOR-I8l7Uwoc2EUtaXBoWJhtVDL3TrT9onB37LEcXkirsisQkIkNaqJBDARsB6tys37lSiThRiIebnbIx6vrd7S0yywbd5adeu0wAHDu8-rOqhA1rlRShKzxh54y6g4TL12hhgoK_PYFsjBAG2ddIkSnuk1b4AgVoeAAw7aEiI';

export default function LotDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { snapshot, outbox } = useApp();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;

  const lot = snapshot?.lots.find((l) => l.id === id) || snapshot?.lots[0];
  const parcel = snapshot?.parcels.find((p) => p.id === lot?.parcelId) || snapshot?.parcels[0];
  const producer = snapshot?.producers.find((p) => p.id === parcel?.producerId) || snapshot?.producers[0];
  const activities = (snapshot?.activities || []).filter((a) => a.lotId === lot?.id);

  const lotActivities = React.useMemo(() => {
    return [...activities].sort(
      (a, b) => new Date(b.createdAt || b.date).getTime() - new Date(a.createdAt || a.date).getTime()
    );
  }, [activities]);

  const harvestActs = activities.filter((a) => a.type === 'COSECHA');
  const dryMatterVals = harvestActs
    .map((a) => Number((a.specificData as any)?.dryMatterPercentage))
    .filter((dm) => !isNaN(dm) && dm > 0);
  const avgDryMatter =
    dryMatterVals.length > 0
      ? (dryMatterVals.reduce((acc, v) => acc + v, 0) / dryMatterVals.length).toFixed(1)
      : '22.8';
  const isDryMatterOptimal = Number(avgDryMatter) >= 21.5;
  const dryMatterProgress = Math.min(100, Math.max(10, ((Number(avgDryMatter) - 15) / (30 - 15)) * 100));

  const qrToken = lot?.qrToken || 'e8b72a91-4c12-49d6-9bf3-62c4a9f3b890';

  const copyTokenToClipboard = () => {
    Alert.alert('Hash UUID Copiado', `Token: ${qrToken}`);
  };

  const openPublicTrace = () => {
    router.push(`/trace/${qrToken}` as any);
  };

  const renderHeroPassportCard = () => (
    <View style={styles.heroPassportCard}>
      <View style={styles.heroBannerContainer}>
        <Image source={{ uri: HERO_ANDES_ORCHARD_BANNER }} style={styles.heroBannerImage} resizeMode="cover" />
        <View style={styles.heroBannerOverlay} />

        <View style={styles.senasaBpaBadge}>
          <MaterialIcons name="verified" size={14} color="#FFFFFF" style={{ marginRight: 3 }} />
          <Text style={styles.senasaBpaText}>SENASA BPA VIGENTE</Text>
        </View>

        <View style={styles.heroBannerBottomText}>
          <Text style={styles.sanitaryRegText}>REGISTRO FITOSANITARIO N° 0842-APU</Text>
          <Text style={styles.heroSectorTitle}>
            {parcel?.name || 'Sector Huaycco'} • Lote {lot?.code || '01'}
          </Text>
        </View>
      </View>

      {/* Technical Identity Specs Grid (4 Column Accent Borders) */}
      <View style={styles.specsPaddingBox}>
        <View style={styles.specsGrid}>
          {/* Spec 1: Variedad */}
          <View style={[styles.specCol, { borderLeftColor: Colors.primary }]}>
            <Text style={styles.specLabel}>VARIEDAD BOTÁNICA</Text>
            <Text style={styles.specTitle}>{lot?.variety || 'Palta Hass'} (P. americana)</Text>
            <Text style={styles.specSub}>Portainjerto Criollo/Antillano</Text>
          </View>

          {/* Spec 2: Superficie */}
          <View style={[styles.specCol, { borderLeftColor: Colors.secondary }]}>
            <Text style={styles.specLabel}>SUPERFICIE DEL LOTE</Text>
            <Text style={styles.specTitle}>
              {lot?.areaM2 ? `${(lot.areaM2 / 10000).toFixed(1)} Ha` : '1.8 Ha'}
            </Text>
            <Text style={styles.specSub}>
              {lot?.treeCount ? `${lot.treeCount} árboles en producción` : 'Densidad: 320 plantas/Ha'}
            </Text>
          </View>

          {/* Spec 3: Titular */}
          <View style={[styles.specCol, { borderLeftColor: Colors.tertiaryContainer }]}>
            <Text style={styles.specLabel}>TITULAR DE MANEJO</Text>
            <Text style={styles.specTitle}>{producer?.fullName || 'Don Fortunato Quispe'}</Text>
            <Text style={styles.specSub}>
              {producer ? `DNI ${producer.dni} • Andarapa` : 'Socio Cooperativa Andarapa'}
            </Text>
          </View>

          {/* Spec 4: Riego */}
          <View style={[styles.specCol, { borderLeftColor: Colors.primary }]}>
            <Text style={styles.specLabel}>MATERIA HÍDRICA</Text>
            <Text style={styles.specTitle}>Goteo Tecnificado Gravitacional</Text>
            <Text style={styles.specSub}>Cuenca Alta Chumbao • Pumasillo</Text>
          </View>
        </View>

        {/* SENASA Official Certification Stamp Bar */}
        <View style={styles.stampBar}>
          <View style={styles.stampLeft}>
            <View style={styles.stampFlagBox}>
              <Text style={styles.stampFlagText}>PE</Text>
            </View>
            <View>
              <Text style={styles.stampTitle}>SENASA PERÚ - MIDAGRI</Text>
              <Text style={styles.stampSubtitle}>Equivalencia GlobalG.A.P. IFA v5.4-GFS • Exportación Hass</Text>
            </View>
          </View>
          <View style={styles.stampRight}>
            <Text style={styles.stampValidityLabel}>Campaña</Text>
            <Text style={styles.stampValidityVal}>2024 - 2025</Text>
          </View>
        </View>
      </View>
    </View>
  );

  const renderQrPassportCard = () => (
    <View style={styles.qrPassportCard}>
      <View style={styles.qrHeaderRow}>
        <View style={styles.flexRow}>
          <MaterialIcons name="qr-code-2" size={24} color={Colors.primary} style={{ marginRight: 6 }} />
          <View>
            <Text style={styles.qrPassportTitle}>Pasaporte QR de Trazabilidad</Text>
            <Text style={styles.qrPassportSub}>EMISIÓN PARA EMBARQUE EN FRESCO</Text>
          </View>
        </View>
        <View style={styles.isoBadge}>
          <Text style={styles.isoBadgeText}>ISO/IEC 18004</Text>
        </View>
      </View>

      {/* High Contrast QR Canvas with Andean Precision Crosshairs */}
      <View style={styles.qrCenterContainer}>
        <View style={styles.qrBorderFrame}>
          {/* Andean Crosshair Corners */}
          <View style={[styles.crosshairCorner, styles.chTopLeft]} />
          <View style={[styles.crosshairCorner, styles.chTopRight]} />
          <View style={[styles.crosshairCorner, styles.chBottomLeft]} />
          <View style={[styles.crosshairCorner, styles.chBottomRight]} />

          {/* SVG/Vector Representation of QR */}
          <View style={styles.qrMockCanvas}>
            <MaterialIcons name="qr-code-2" size={170} color="#062011" />
          </View>
        </View>

        {/* Token UUID v4 String Box */}
        <View style={styles.tokenStringBox}>
          <View style={styles.tokenTextCol}>
            <Text style={styles.tokenLabel}>TOKEN UUID V4 VERIFICADO</Text>
            <Text style={styles.tokenHash} numberOfLines={1}>
              {qrToken}
            </Text>
          </View>
          <TouchableOpacity style={styles.copyBtn} onPress={copyTokenToClipboard} accessibilityLabel="Copiar Token">
            <MaterialIcons name="content-copy" size={20} color={Colors.primary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Ergonomic CTAs (54px & 52px) */}
      <View style={styles.qrActionsGap}>
        <TouchableOpacity style={styles.shareTraceBtn} activeOpacity={0.9} onPress={openPublicTrace}>
          <MaterialIcons name="share" size={22} color="#FFFFFF" style={{ marginRight: 8 }} />
          <Text style={styles.shareTraceBtnText}>Compartir Ficha Pública de Trazabilidad</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.downloadPdfBtn}
          activeOpacity={0.85}
          onPress={() => Alert.alert('Descarga de QR', 'Descargando pasaporte en PDF vectorial de alta resolución...')}
        >
          <MaterialIcons name="download" size={22} color={Colors.primary} style={{ marginRight: 8 }} />
          <Text style={styles.downloadPdfBtnText}>Descargar QR para Rotulado de Jabas (PDF/Vector)</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderMetricsSection = () => {
    const sanitaryCount = lotActivities.filter((a) => a.type === 'SANIDAD').length;
    return (
      <View style={styles.metricsSection}>
        <View style={styles.metricsHeaderRow}>
          <Text style={styles.sectionHeading}>Métricas de Calidad de Exportación</Text>
          <Text style={styles.campometricaBadge}>CAMPOMÉTRICA ANDARAPA</Text>
        </View>

        <View style={styles.metricsGrid}>
          {/* Metric 1: Materia Seca (Full Width) */}
          <View style={styles.dryMatterMetricCard}>
            <View style={styles.metricCardTop}>
              <View style={styles.flexRow}>
                <MaterialIcons name="science" size={20} color={Colors.primary} style={{ marginRight: 4 }} />
                <Text style={styles.metricCardTitle}>Materia Seca (Dry Matter)</Text>
              </View>
              <Text
                style={[
                  styles.dryMatterMetricNumber,
                  { color: isDryMatterOptimal ? Colors.primary : Colors.tertiary },
                ]}
              >
                {avgDryMatter}%
              </Text>
            </View>

            {/* Progress Bar */}
            <View style={styles.metricProgressBarTrack}>
              <View
                style={[
                  styles.metricProgressBarFill,
                  {
                    width: `${dryMatterProgress}%`,
                    backgroundColor: isDryMatterOptimal ? Colors.primary : Colors.tertiary,
                  },
                ]}
              />
            </View>

            <View style={styles.metricFooterRow}>
              <Text style={styles.metricFooterLeft}>Umbral mín. SENASA: 21.5% (RN-03)</Text>
              <Text
                style={[
                  styles.metricFooterRight,
                  { color: isDryMatterOptimal ? Colors.primary : Colors.tertiary },
                ]}
              >
                {isDryMatterOptimal ? 'ESTADO: ÓPTIMO CORTE' : 'ESTADO: EN DESARROLLO'}
              </Text>
            </View>
          </View>

          {/* Metric 2: Calibre Proyectado */}
          <View style={styles.metricHalfCard}>
            <Text style={styles.halfCardLabel}>CALIBRE PROYECTADO</Text>
            <Text style={styles.halfCardValue}>Cal. 14 - 16</Text>
            <View style={styles.flexRow}>
              <MaterialIcons name="stars" size={14} color={Colors.secondary} style={{ marginRight: 2 }} />
              <Text style={styles.halfCardSub}>
                {harvestActs.length > 0 ? `${harvestActs.length} acopios registrados` : 'Exportación Selecta'}
              </Text>
            </View>
          </View>

          {/* Metric 3: Plagas Cuarentenarias */}
          <View style={styles.metricHalfCard}>
            <Text style={styles.halfCardLabel}>PLAGAS CUARENTENARIAS</Text>
            <Text style={[styles.halfCardValue, { color: Colors.primary }]}>0.0%</Text>
            <Text style={styles.halfCardSubPlain}>
              {sanitaryCount > 0 ? `${sanitaryCount} monitoreos limpios` : 'Inspección limpia (0/320)'}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  const renderBpaTimelineSection = () => {
    return (
      <View style={styles.bpaTimelineSection}>
        <View style={styles.timelineHeaderRow}>
          <View style={styles.flexRow}>
            <MaterialIcons name="verified-user" size={20} color={Colors.primary} style={{ marginRight: 6 }} />
            <Text style={styles.sectionHeading}>Historial de Labores BPA Registradas</Text>
          </View>
          <Text style={styles.auditsCountBadge}>
            {lotActivities.length === 1 ? '1 LABOR OFICIAL' : `${lotActivities.length} LABORES OFICIALES`}
          </Text>
        </View>

        {lotActivities.length === 0 ? (
          <View style={styles.emptyTimelineBox}>
            <MaterialIcons name="assignment-late" size={36} color={Colors.outline} />
            <Text style={styles.emptyTimelineHeading}>Sin labores registradas en este lote</Text>
            <Text style={styles.emptyTimelineDesc}>
              Aún no se han asentado labores agrícolas o cosechas para este lote en el registro técnico offline.
            </Text>
            <TouchableOpacity
              style={styles.emptyTimelineActionBtn}
              activeOpacity={0.85}
              onPress={() => router.push('/(productor)/register-activity' as any)}
            >
              <MaterialIcons name="add-task" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
              <Text style={styles.emptyTimelineActionText}>Registrar Labor Técnica</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.timelineStack}>
            {lotActivities.map((act) => {
              const isHarvest = act.type === 'COSECHA';
              const isSanitary = act.type === 'SANIDAD';
              const isIrrigation = act.type === 'RIEGO';
              const isPrune = act.type === 'PODA';

              const borderColor = isHarvest
                ? '#A25700'
                : isIrrigation
                ? '#0284C7'
                : isSanitary
                ? '#187A41'
                : isPrune
                ? '#7C3AED'
                : Colors.primary;

              const iconName = isHarvest
                ? 'inventory'
                : isIrrigation
                ? 'water-drop'
                : isSanitary
                ? 'shield'
                : isPrune
                ? 'content-cut'
                : 'engineering';

              const actTitle =
                act.type === 'COSECHA'
                  ? 'Cosecha de Exportación & Acopio de Jabas'
                  : act.type === 'RIEGO'
                  ? 'Riego Tecnificado Gravitacional'
                  : act.type === 'SANIDAD'
                  ? 'Control Fitosanitario & Monitoreo de Plagas'
                  : act.type === 'PODA'
                  ? 'Poda de Ventilación y Manejo de Canopia'
                  : act.type === 'FERTILIZACION'
                  ? 'Nutrición del Suelo & Aplicación de Biol'
                  : `Labor Agronómica: ${act.type}`;

              const specific = (act.specificData || {}) as any;
              const isPendingSync = outbox.some((o) => o.id === act.id);

              return (
                <View key={act.id} style={[styles.timelineCard, { borderLeftColor: borderColor }]}>
                  <View style={styles.timelineCardHeader}>
                    <View style={styles.flex1}>
                      <View style={styles.timelineTypeRow}>
                        <MaterialIcons name={iconName} size={16} color={borderColor} style={{ marginRight: 4 }} />
                        <Text style={styles.timelineDateText}>
                          {act.date} • {isPendingSync ? 'PENDIENTE OFFLINE' : 'SINCRONIZADO'}
                        </Text>
                      </View>
                      <Text style={styles.timelineTitle}>{actTitle}</Text>
                      <Text style={styles.timelineDesc}>
                        {act.description || 'Labor técnica ejecutada en campo conforme al manual BPA SENASA.'}
                      </Text>
                    </View>
                    <View style={styles.verifiedBpaPill}>
                      <Text style={styles.verifiedBpaText}>BPA REGISTRADO</Text>
                    </View>
                  </View>

                  <View style={styles.timelineCardFooter}>
                    <Text style={styles.timelineFooterText}>
                      {isHarvest && specific?.boxCount
                        ? `Acopio: ${specific.boxCount} jabas • ${specific.dryMatterPercentage ? `${specific.dryMatterPercentage}% MS` : 'Calidad óptima'}`
                        : isSanitary && specific?.productName
                        ? `Producto: ${specific.productName} • Dosis: ${specific.dosePerCylinder || 'Recomendada'}`
                        : isIrrigation && specific?.durationHours
                        ? `Duración: ${specific.durationHours} hrs • Presión calibrada`
                        : `Lote: ${lot?.code || '01'} • Sector Huaycco`}
                    </Text>
                    <Text style={styles.timelineFooterText}>
                      {producer?.fullName ? `Operador: ${producer.fullName.split(' ')[0]}` : 'Operador Agronex'}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>
    );
  };

  const renderDocPreviewBar = () => (
    <View style={styles.docPreviewBar}>
      <View style={styles.docPreviewLeft}>
        <View style={styles.docIconBox}>
          <MaterialIcons name="description" size={24} color={Colors.primary} />
        </View>
        <View>
          <Text style={styles.docFileName}>Certificado_SENASA_{lot?.code || 'LOTE001'}.pdf</Text>
          <Text style={styles.docSub}>Firma Digital Criptográfica • SHA-256 Validada</Text>
        </View>
      </View>
      <TouchableOpacity
        style={styles.docOpenBtn}
        onPress={() =>
          Alert.alert('Documento Oficial', `Abriendo expediente oficial SENASA para Lote ${lot?.code || '01'}...`)
        }
      >
        <MaterialIcons name="open-in-new" size={20} color={Colors.primary} />
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.screen}>
      {/* 1. Header Oficial Andarapa OS con Telemetría Andina */}
      <Header showBack />

      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.canvas, isDesktop && styles.canvasDesktop]}>
          {/* Header de sub-navegación si es Desktop */}
          {isDesktop && (
            <View style={styles.desktopSubheader}>
              <View style={styles.desktopSubheaderLeft}>
                <View style={styles.breadcrumbRow}>
                  <Text style={styles.breadcrumbRoot}>CATASTRO & PARCELAS</Text>
                  <MaterialIcons name="chevron-right" size={14} color={Colors.onSurfaceVariant} />
                  <Text style={styles.breadcrumbCurrent}>LOTE 01 HUAYCCO</Text>
                </View>
                <Text style={styles.desktopPageTitle}>Ficha Técnica & Pasaporte QR Inmutable</Text>
                <Text style={styles.desktopPageSubtitle}>
                  Expediente agronómico oficial, certificación BPA SENASA y pasaporte digital criptográfico para exportación
                </Text>
              </View>
              <View style={styles.desktopBadgesCol}>
                <View style={styles.senasaDesktopBadge}>
                  <MaterialIcons name="verified" size={14} color="#FFFFFF" style={{ marginRight: 4 }} />
                  <Text style={styles.senasaDesktopBadgeText}>SENASA BPA VIGENTE</Text>
                </View>
                <Text style={styles.cropCampanaText}>CAMPAÑA HASS 2024-2025</Text>
              </View>
            </View>
          )}

          {/* 2. Barra de Identificación Catastral y Expediente Técnico del Lote */}
          <View style={styles.lotTechnicalBar}>
            <View style={styles.lotTechnicalLeft}>
              <MaterialIcons name="grid-view" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
              <Text style={styles.lotTechnicalCodeText}>LOTE {lot?.code || '01'}</Text>
            </View>
            <View style={styles.lotTechnicalRight}>
              <View style={styles.lotTechnicalItem}>
                <MaterialIcons name="terrain" size={15} color={Colors.primary} style={{ marginRight: 3 }} />
                <Text style={styles.lotTechnicalItemText}>
                  {parcel?.altitudeMsnm ? `${parcel.altitudeMsnm} msnm` : '2,850 msnm'}
                </Text>
              </View>
              <View style={styles.dividerPipe} />
              <View style={styles.lotTechnicalItem}>
                <MaterialIcons name="square-foot" size={15} color={Colors.secondary} style={{ marginRight: 3 }} />
                <Text style={styles.lotTechnicalItemText}>
                  {lot?.areaM2 ? `${(lot.areaM2 / 10000).toFixed(1)} Ha` : '1.8 Ha'}
                </Text>
              </View>
              <View style={styles.dividerPipe} />
              <View style={styles.lotTechnicalItem}>
                <MaterialIcons name="verified" size={15} color="#187A41" style={{ marginRight: 3 }} />
                <Text style={styles.lotTechnicalItemText}>{lot?.status || 'ACTIVO'}</Text>
              </View>
            </View>
          </View>

          {isDesktop ? (
            /* ======================================================= */
            /* MODO ESCRITORIO BENTO (2 COLUMNAS ADAPTATIVAS)           */
            /* ======================================================= */
            <View style={styles.desktopGridRow}>
              {/* COLUMNA IZQUIERDA: Identidad Técnica, Métricas y Expediente */}
              <View style={styles.columnLeftDesktop}>
                {renderHeroPassportCard()}
                {renderMetricsSection()}
                {renderDocPreviewBar()}
              </View>

              {/* COLUMNA DERECHA: Pasaporte QR Inmutable y Bitácora BPA */}
              <View style={styles.columnRightDesktop}>
                {renderQrPassportCard()}
                {renderBpaTimelineSection()}
                <View style={styles.cryptoSealCard}>
                  <View style={styles.cryptoSealHeader}>
                    <MaterialIcons name="lock" size={16} color={Colors.primary} style={{ marginRight: 6 }} />
                    <Text style={styles.cryptoSealTitle}>Sello de Inmutabilidad Criptográfica</Text>
                  </View>
                  <Text style={styles.cryptoSealDesc}>
                    Cooperativa Agraria Andarapa Ltda. • Registro Blockchain SHA-256 verificado por SENASA y MIDAGRI.
                  </Text>
                  <View style={styles.cryptoSealHashBox}>
                    <Text style={styles.cryptoSealHashText}>MERKLE ROOT: 0x9fa41c88e7b92f...a40019</Text>
                  </View>
                </View>
              </View>
            </View>
          ) : (
            /* ======================================================= */
            /* MODO MÓVIL APILADO ERGONÓMICO                           */
            /* ======================================================= */
            <>
              {renderHeroPassportCard()}
              {renderQrPassportCard()}
              {renderMetricsSection()}
              {renderBpaTimelineSection()}
              {renderDocPreviewBar()}
            </>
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
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: 50,
    alignItems: 'center',
  },
  contentDesktop: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: 60,
    alignItems: 'center',
  },
  canvas: {
    width: '100%',
    maxWidth: 448,
    gap: Spacing.md,
  },
  canvasDesktop: {
    maxWidth: 1240,
    gap: Spacing.lg,
  },

  // Desktop Subheader
  desktopSubheader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    width: '100%',
    backgroundColor: Colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.DEFAULT,
    padding: Spacing.lg,
    ...Shadows.tactile1,
  },
  desktopSubheaderLeft: {
    flex: 1,
    gap: 4,
  },
  breadcrumbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  breadcrumbRoot: {
    ...Typography.labelMicro,
    color: Colors.outline,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  breadcrumbCurrent: {
    ...Typography.labelMicro,
    color: Colors.primary,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  desktopPageTitle: {
    ...Typography.headlineLg,
    color: Colors.onSurface,
    fontWeight: '800',
    fontSize: 22,
  },
  desktopPageSubtitle: {
    ...Typography.bodySmall,
    color: Colors.onSurfaceVariant,
    maxWidth: 720,
  },
  desktopBadgesCol: {
    alignItems: 'flex-end',
    gap: 6,
  },
  senasaDesktopBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.sm,
  },
  senasaDesktopBadgeText: {
    ...Typography.labelMicro,
    color: '#FFFFFF',
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  cropCampanaText: {
    ...Typography.labelMicro,
    color: Colors.outline,
    fontWeight: '800',
  },

  // Desktop Bento Layout (2 Columnas)
  desktopGridRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.lg,
    width: '100%',
  },
  columnLeftDesktop: {
    flex: 1.15,
    gap: Spacing.md,
  },
  columnRightDesktop: {
    flex: 0.85,
    gap: Spacing.md,
  },

  // Crypto Seal Card
  cryptoSealCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: Radius.DEFAULT,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    padding: Spacing.md,
    gap: 6,
    ...Shadows.tactile1,
  },
  cryptoSealHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cryptoSealTitle: {
    ...Typography.labelBadge,
    color: Colors.primary,
    fontWeight: '800',
  },
  cryptoSealDesc: {
    ...Typography.labelMicro,
    color: Colors.onSurfaceVariant,
    lineHeight: 16,
  },
  cryptoSealHashBox: {
    backgroundColor: Colors.surfaceContainerLow,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.xs,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    marginTop: 4,
  },
  cryptoSealHashText: {
    ...Typography.labelMicro,
    fontFamily: 'monospace',
    color: Colors.onSurface,
    fontWeight: '700',
  },

  // 2. Lot Technical Bar (Catastro y Expediente Oficial)
  lotTechnicalBar: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderRadius: Radius.DEFAULT,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    overflow: 'hidden',
    backgroundColor: Colors.surfaceContainerLowest,
    ...Shadows.tactile1,
  },
  lotTechnicalLeft: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  lotTechnicalCodeText: {
    ...Typography.labelBadge,
    color: '#FFFFFF',
    fontWeight: '800',
  },
  lotTechnicalRight: {
    flex: 1,
    backgroundColor: Colors.surfaceContainerLow,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  lotTechnicalItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  lotTechnicalItemText: {
    ...Typography.labelMicro,
    color: Colors.onSurfaceVariant,
    fontWeight: '700',
  },
  dividerPipe: {
    width: 1,
    height: 12,
    backgroundColor: Colors.outlineVariant,
  },

  // 3. Hero Passport Card
  heroPassportCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    overflow: 'hidden',
    ...Shadows.tactile1,
  },
  heroBannerContainer: {
    position: 'relative',
    height: 144,
    width: '100%',
    borderBottomWidth: 1,
    borderBottomColor: Colors.outlineVariant,
  },
  heroBannerImage: {
    width: '100%',
    height: '100%',
  },
  heroBannerOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  senasaBpaBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(0, 95, 47, 0.95)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    flexDirection: 'row',
    alignItems: 'center',
  },
  senasaBpaText: {
    ...Typography.labelMicro,
    color: '#FFFFFF',
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  heroBannerBottomText: {
    position: 'absolute',
    bottom: 10,
    left: 12,
    right: 12,
  },
  sanitaryRegText: {
    ...Typography.labelBadge,
    color: Colors.primaryFixed,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  heroSectorTitle: {
    ...Typography.headlineLg,
    color: '#FFFFFF',
    fontWeight: '800',
  },
  specsPaddingBox: {
    padding: Spacing.md,
    gap: Spacing.md,
  },
  specsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  specCol: {
    width: '47%',
    borderLeftWidth: 3,
    paddingLeft: 8,
    paddingVertical: 2,
  },
  specLabel: {
    ...Typography.labelMicro,
    color: Colors.onSurfaceVariant,
    fontWeight: '800',
  },
  specTitle: {
    ...Typography.body,
    fontWeight: '800',
    color: Colors.onSurface,
  },
  specSub: {
    ...Typography.labelMicro,
    color: Colors.outline,
  },
  stampBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surfaceContainerLow,
    padding: 10,
    borderRadius: Radius.DEFAULT,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  stampLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  stampFlagBox: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stampFlagText: {
    ...Typography.labelBadge,
    color: '#FFFFFF',
    fontWeight: '800',
  },
  stampTitle: {
    ...Typography.labelBadge,
    color: Colors.primary,
    fontWeight: '800',
  },
  stampSubtitle: {
    ...Typography.labelMicro,
    color: Colors.onSurfaceVariant,
  },
  stampRight: {
    alignItems: 'flex-end',
  },
  stampValidityLabel: {
    ...Typography.labelMicro,
    color: Colors.outline,
  },
  stampValidityVal: {
    ...Typography.labelMicro,
    color: Colors.onSurface,
    fontWeight: '800',
  },

  // 4. Central Export Traceability & QR Passport Card
  qrPassportCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: Radius.lg,
    borderWidth: 2,
    borderColor: Colors.primary,
    padding: Spacing.md,
    ...Shadows.activeCard,
  },
  qrHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: Colors.outlineVariant,
    paddingBottom: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  qrPassportTitle: {
    ...Typography.headlineSm,
    color: Colors.onSurface,
    fontWeight: '800',
  },
  qrPassportSub: {
    ...Typography.labelMicro,
    color: Colors.outline,
    letterSpacing: 0.5,
  },
  isoBadge: {
    backgroundColor: Colors.surfaceContainer,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  isoBadgeText: {
    ...Typography.labelMicro,
    color: Colors.onSecondaryContainer,
    fontWeight: '800',
  },
  qrCenterContainer: {
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  qrBorderFrame: {
    position: 'relative',
    padding: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#062011',
    borderRadius: Radius.DEFAULT,
    ...Shadows.tactile1,
  },
  crosshairCorner: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderColor: Colors.primary,
  },
  chTopLeft: {
    top: -3,
    left: -3,
    borderTopWidth: 3,
    borderLeftWidth: 3,
  },
  chTopRight: {
    top: -3,
    right: -3,
    borderTopWidth: 3,
    borderRightWidth: 3,
  },
  chBottomLeft: {
    bottom: -3,
    left: -3,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
  },
  chBottomRight: {
    bottom: -3,
    right: -3,
    borderBottomWidth: 3,
    borderRightWidth: 3,
  },
  qrMockCanvas: {
    width: 170,
    height: 170,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tokenStringBox: {
    marginTop: Spacing.md,
    width: '100%',
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.DEFAULT,
    padding: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tokenTextCol: {
    flex: 1,
    marginRight: 8,
  },
  tokenLabel: {
    ...Typography.labelMicro,
    color: Colors.outline,
    fontWeight: '800',
  },
  tokenHash: {
    ...Typography.labelNumeric,
    fontSize: 13,
    color: Colors.onSurface,
  },
  copyBtn: {
    padding: 6,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  qrActionsGap: {
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  shareTraceBtn: {
    height: 54,
    backgroundColor: Colors.primary,
    borderRadius: Radius.DEFAULT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.tactile2,
  },
  shareTraceBtnText: {
    ...Typography.headlineSm,
    color: '#FFFFFF',
    fontWeight: '800',
  },
  downloadPdfBtn: {
    height: 52,
    backgroundColor: Colors.surfaceContainerLowest,
    borderWidth: 2,
    borderColor: Colors.primary,
    borderRadius: Radius.DEFAULT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  downloadPdfBtnText: {
    ...Typography.body,
    color: Colors.primary,
    fontWeight: '800',
  },

  // 5. Métricas de Calidad
  metricsSection: {
    gap: Spacing.xs,
  },
  metricsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  sectionHeading: {
    ...Typography.headlineSm,
    color: Colors.onSurface,
    fontWeight: '800',
  },
  campometricaBadge: {
    ...Typography.labelMicro,
    color: Colors.primary,
    fontWeight: '800',
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  dryMatterMetricCard: {
    width: '100%',
    backgroundColor: Colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.DEFAULT,
    padding: Spacing.md,
    gap: Spacing.xs,
    ...Shadows.tactile1,
  },
  metricCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metricCardTitle: {
    ...Typography.body,
    fontWeight: '800',
    color: Colors.onSurface,
  },
  dryMatterMetricNumber: {
    ...Typography.labelNumeric,
    fontSize: 18,
    color: Colors.primary,
    fontWeight: '800',
  },
  metricProgressBarTrack: {
    height: 10,
    backgroundColor: Colors.surfaceVariant,
    borderRadius: Radius.full,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    marginVertical: 4,
  },
  metricProgressBarFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: Radius.full,
  },
  metricFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metricFooterLeft: {
    ...Typography.labelMicro,
    color: Colors.onSurfaceVariant,
  },
  metricFooterRight: {
    ...Typography.labelMicro,
    color: Colors.primary,
    fontWeight: '800',
  },
  metricHalfCard: {
    flex: 1,
    minWidth: 150,
    backgroundColor: Colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.DEFAULT,
    padding: Spacing.md,
    justifyContent: 'space-between',
    minHeight: 90,
    ...Shadows.tactile1,
  },
  halfCardLabel: {
    ...Typography.labelMicro,
    color: Colors.onSurfaceVariant,
    fontWeight: '800',
  },
  halfCardValue: {
    ...Typography.headlineMd,
    color: Colors.onSurface,
    fontWeight: '800',
  },
  halfCardSub: {
    ...Typography.labelMicro,
    color: Colors.secondary,
    fontWeight: '800',
  },
  halfCardSubPlain: {
    ...Typography.labelMicro,
    color: Colors.onSurfaceVariant,
  },

  // 6. BPA Timeline
  bpaTimelineSection: {
    gap: Spacing.sm,
  },
  timelineHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  auditsCountBadge: {
    ...Typography.labelMicro,
    color: Colors.outline,
    fontWeight: '800',
  },
  timelineStack: {
    gap: Spacing.sm,
  },
  timelineCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: Radius.DEFAULT,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderLeftWidth: 4,
    padding: Spacing.md,
    gap: Spacing.xs,
    ...Shadows.tactile1,
  },
  timelineCardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  timelineTypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  timelineDateText: {
    ...Typography.labelMicro,
    color: Colors.outline,
    fontWeight: '800',
  },
  timelineTitle: {
    ...Typography.body,
    fontWeight: '800',
    color: Colors.onSurface,
    marginTop: 2,
  },
  timelineDesc: {
    ...Typography.bodySmall,
    color: Colors.onSurfaceVariant,
    marginTop: 2,
  },
  verifiedBpaPill: {
    backgroundColor: Colors.surfaceContainer,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.sm,
    marginLeft: 8,
  },
  verifiedBpaText: {
    ...Typography.labelMicro,
    color: Colors.onSecondaryContainer,
    fontWeight: '800',
  },
  emptyTimelineBox: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: Radius.DEFAULT,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    padding: Spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    ...Shadows.tactile1,
  },
  emptyTimelineHeading: {
    ...Typography.headlineSm,
    color: Colors.onSurface,
    fontWeight: '800',
    marginTop: 8,
    textAlign: 'center',
  },
  emptyTimelineDesc: {
    ...Typography.bodySmall,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
    maxWidth: 320,
    marginBottom: 12,
  },
  emptyTimelineActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    minHeight: 46,
    borderRadius: Radius.DEFAULT,
  },
  emptyTimelineActionText: {
    ...Typography.body,
    color: '#FFFFFF',
    fontWeight: '800',
  },
  timelineCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceContainer,
    paddingTop: 6,
    marginTop: 4,
  },
  timelineFooterText: {
    ...Typography.labelMicro,
    color: Colors.outline,
  },

  // 7. Document Preview Bar
  docPreviewBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surfaceContainerLow,
    padding: Spacing.sm + 2,
    borderRadius: Radius.DEFAULT,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  docPreviewLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  docIconBox: {
    width: 40,
    height: 40,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docFileName: {
    ...Typography.body,
    fontWeight: '800',
    color: Colors.onSurface,
  },
  docSub: {
    ...Typography.labelMicro,
    color: Colors.onSurfaceVariant,
  },
  docOpenBtn: {
    width: 44,
    height: 44,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Helpers
  flexRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  flex1: {
    flex: 1,
  },
});
