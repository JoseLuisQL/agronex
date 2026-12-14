// expo/app/trace/[token].tsx
// Pasaporte Público de Trazabilidad Agrícola - Palto Hass Andarapa
// Andean Clarity System (Impeccable Distill) - Cero Emojis - Cero Em-Dashes - Cero Sobrecarga

import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  Pressable,
  TextInput,
  Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import QRCode from 'react-native-qrcode-svg';
import { useTheme } from '../../src/theme/ThemeProvider';
import { useResponsive } from '../../src/theme/useResponsive';
import { Radius, Spacing, Shadows, Fonts } from '../../src/theme/tokens';
import { Icon } from '../../src/theme/icons';
import { apiRequest, getBaseApiUrl } from '../../src/api/client';
import { resolveMediaUrl } from '../../src/utils/mediaUrl';
import { EvidenceInspectModal } from '../../src/components/modals/EvidenceInspectModal';
import { LotGpsMapCard } from '../../src/components/LotGpsMapCard';
import {
  UserAvatar,
  AgronexLogo,
  Badge,
  Skeleton,
} from '../../src/components';
import { CalligraphRNText as Text, LaborPictogram, IconPlate, SystemIllustration } from '../../src/components/ui';
import { useToast } from '../../src/context/ToastContext';
import type { ActivityType, Evidence } from '../../../packages/contracts/src';

const MISSING_VALUE = 'Sin registro';

interface TraceActivity {
  type?: string;
  date?: string;
  summary?: string;
  publicData?: Record<string, unknown>;
}

interface TraceEvidence {
  remoteUrl?: string | null;
  caption?: string;
  capturedAt?: string;
}

interface TraceData {
  lot?: {
    code?: string;
    areaM2?: number;
    qrToken?: string;
    variety?: string;
    rootstock?: string;
    treeCount?: number;
    yearPlanted?: number;
    status?: string;
  };
  parcel?: {
    name?: string;
    latitude?: number;
    longitude?: number;
    altitudeMsnm?: number;
    irrigationType?: string;
    valley?: string;
    region?: string;
  };
  producer?: {
    nameInitials?: string;
    community?: string;
    sector?: string;
  };
  inputs?: Array<{
    date: string;
    activityType: string;
    productName: string;
    category: string;
    dose: string;
    activeIngredient?: string;
    waitingPeriodDays?: number;
  }>;
  certifications?: Array<{ certificationType: string; total: number; completed: number }>;
  lastUpdate?: string | null;
  metrics?: {
    maxDryMatterPercentage?: number | null;
    meetsExportStandard?: boolean;
    totalActivities?: number;
    totalEvidences?: number;
    cratesCount?: number;
    totalKg?: number;
  };
  activities?: TraceActivity[];
  evidences?: TraceEvidence[];
}

function formatShortDate(dateStr?: string): string {
  if (!dateStr) return 'Sin fecha';
  const clean = dateStr.includes('T') ? dateStr : `${dateStr}T12:00:00Z`;
  const parsed = new Date(clean);
  if (isNaN(parsed.getTime())) return dateStr;
  return parsed
    .toLocaleDateString('es-PE', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
    .replace('.', '');
}

function formatCleanText(raw?: string, fallback = MISSING_VALUE): string {
  if (!raw || !raw.trim()) return fallback;
  const val = raw.trim();
  return val
    .toLowerCase()
    .split(/[_\s]+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function formatPublicTraceError(rawError?: string | null): string {
  const fallback = 'No pudimos abrir este pasaporte. Revisa el código o tu conexión e inténtalo otra vez.';
  if (!rawError || !rawError.trim()) return fallback;
  if (/failed to fetch|networkerror|load failed|fetch|timeout|conexión/i.test(rawError)) {
    return fallback;
  }
  return rawError;
}

export default function PublicTraceScreen() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const router = useRouter();
  const toast = useToast();
  const { colors, isDark, toggleTheme } = useTheme();
  const { isDesktop } = useResponsive();

  const [loading, setLoading] = useState(true);
  const [traceData, setTraceData] = useState<TraceData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [inspectModalVisible, setInspectModalVisible] = useState(false);
  const [inspectEvidence, setInspectEvidence] = useState<Evidence | null>(null);

  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [sendingFeedback, setSendingFeedback] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [manualToken, setManualToken] = useState('');

  useEffect(() => {
    if (!token) return;

    let isMounted = true;
    (async () => {
      setLoading(true);
      try {
        const res = await apiRequest<{ ok: boolean; traceData: TraceData | null }>(
          `/api/trace/${token}`
        );
        if (isMounted) {
          setLoading(false);
          if (res.ok && res.data?.traceData) {
            setTraceData(res.data.traceData);
            setLoadError(null);
          } else {
            setTraceData(null);
            setLoadError(formatPublicTraceError(res.error));
          }
        }
      } catch {
        if (isMounted) {
          setLoading(false);
          setTraceData(null);
          setLoadError(formatPublicTraceError());
        }
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [token]);

  const { lot, parcel, producer, metrics, activities, evidences, inputs, certifications, lastUpdate } = traceData || {};

  const dryMatter = useMemo<number | null>(() => {
    if (
      typeof metrics?.maxDryMatterPercentage === 'number' &&
      metrics.maxDryMatterPercentage > 0
    ) {
      return metrics.maxDryMatterPercentage;
    }
    const harvestWithDm = activities?.find(
      (a) => a.type === 'COSECHA' && a.publicData?.dryMatterPercentage
    );
    if (harvestWithDm?.publicData?.dryMatterPercentage) {
      const parsed = Number(harvestWithDm.publicData.dryMatterPercentage);
      return Number.isFinite(parsed) ? parsed : null;
    }
    return null;
  }, [metrics?.maxDryMatterPercentage, activities]);

  const hasDryMatter = dryMatter !== null;
  const isExportReady = hasDryMatter && dryMatter >= 21.5;
  const dryMatterScalePosition = hasDryMatter
    ? Math.max(0, Math.min(100, ((dryMatter - 15) / (29 - 15)) * 100))
    : 0;
  const areaHa = typeof lot?.areaM2 === 'number' ? (lot.areaM2 / 10000).toFixed(2) : null;
  const onPrimaryText = colors.onPrimary || colors.textInverse;

  const qrTokenResolved = lot?.qrToken || String(token || '');
  const traceUrl = useMemo(() => {
    if (typeof window !== 'undefined' && window.location?.origin) {
      return `${window.location.origin}/trace/${qrTokenResolved}`;
    }
    return `https://agronex.pe/trace/${qrTokenResolved}`;
  }, [qrTokenResolved]);

  const harvestDate = useMemo(() => {
    const harvestAct = [...(activities || [])].reverse().find((a) => a.type === 'COSECHA');
    return harvestAct?.date ? formatShortDate(harvestAct.date) : 'Sin cosecha registrada';
  }, [activities]);

  const displayEvidences = useMemo<TraceEvidence[]>(() => evidences || [], [evidences]);
  const lotCode = lot?.code || MISSING_VALUE;
  const parcelName = parcel?.name || MISSING_VALUE;
  const producerDisplayName = producer?.nameInitials
    ? `Productor asociado ${producer.nameInitials}`
    : 'Productor no registrado';
  const totalHarvestKg = typeof metrics?.totalKg === 'number' ? metrics.totalKg : 0;
  const totalCrates = typeof metrics?.cratesCount === 'number' ? metrics.cratesCount : 0;
  const hasHarvestActivity = Boolean(activities?.some((activity) => activity.type === 'COSECHA'));
  const hasPublicCoordinates =
    typeof parcel?.latitude === 'number' && typeof parcel?.longitude === 'number';

  const handleDownloadCertificate = () => {
    const certUrl = `${getBaseApiUrl()}/api/trace/${token}/certificate`;
    if (typeof window !== 'undefined') {
      window.open(certUrl, '_blank');
      toast.success(
        'Constancia de Trazabilidad',
        'Abriendo constancia operativa del lote emitida por AGRONEX.'
      );
    } else {
      toast.info('Constancia de Trazabilidad', certUrl);
    }
  };

  const handleOpenGoogleMaps = () => {
    if (typeof parcel?.latitude !== 'number' || typeof parcel?.longitude !== 'number') {
      toast.info('Ubicación no registrada', 'Este lote aún no tiene coordenadas GPS públicas.');
      return;
    }
    const mapUrl = `https://www.google.com/maps/search/?api=1&query=${parcel.latitude},${parcel.longitude}`;
    if (typeof window !== 'undefined') {
      window.open(mapUrl, '_blank');
    }
  };

  const handleCopyTraceLink = async () => {
    const url =
      typeof window !== 'undefined'
        ? window.location.href
        : `https://agronex.pe/trace/${token}`;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(url);
      }
      setCopiedLink(true);
      toast.success('Enlace copiado', 'Enlace de trazabilidad listo para compartir.');
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      toast.info('Enlace de Trazabilidad', url);
    }
  };

  const handleOpenEvidence = (ev: TraceEvidence) => {
    setInspectEvidence({
      id: 'public-evidence',
      activityId: 'public-activity',
      lotId: lot?.code || token || 'public-lot',
      remoteUrl: ev.remoteUrl || undefined,
      caption: ev.caption,
      capturedAt: ev.capturedAt || '',
      auditStatus: 'APROBADO',
      uploadStatus: 'UPLOADED',
    });
    setInspectModalVisible(true);
  };

  const handleSendFeedback = async () => {
    if (!feedbackMessage.trim()) {
      toast.error('Mensaje requerido', 'Escribe un comentario breve para el productor.');
      return;
    }

    setSendingFeedback(true);
    try {
      const res = await apiRequest<{ ok: boolean; message: string }>(
        `/api/trace/${token}/feedback`,
        {
          method: 'POST',
          body: JSON.stringify({ message: feedbackMessage.trim() }),
        }
      );

      if (res.ok) {
        setFeedbackSent(true);
        setFeedbackMessage('');
        toast.success(
          'Mensaje enviado',
          'Transmitido al productor y a la Cooperativa Andarapa.'
        );
      } else {
        toast.error('Error al enviar', res.error || 'No se pudo registrar el mensaje.');
      }
    } catch {
      toast.error('Error de conexión', 'Verifica tu conexión a internet.');
    } finally {
      setSendingFeedback(false);
    }
  };

  // Esqueleto geométrico de carga sin saltos de layout (VAL-DS-004)
  if (loading) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <View
          style={[
            styles.mainHeader,
            { backgroundColor: colors.surface, borderBottomColor: colors.border },
          ]}
        >
          <View style={styles.mainHeaderInner}>
            <Skeleton width={160} height={26} borderRadius={Radius.sm} />
            <Skeleton width={100} height={34} borderRadius={Radius.sm} />
          </View>
        </View>

        <ScrollView style={styles.scrollArea} contentContainerStyle={styles.scrollContent}>
          <View style={[styles.pageWrapper, isDesktop && styles.pageWrapperDesktop]}>
            <View style={[styles.bentoContainer, isDesktop && styles.bentoContainerDesktop]}>
              <View style={[styles.column, isDesktop && styles.columnDesktop]}>
                <Skeleton width="100%" height={300} borderRadius={Radius.lg} />
                <Skeleton width="100%" height={180} borderRadius={Radius.lg} />
              </View>
              <View style={[styles.column, isDesktop && styles.columnDesktop]}>
                <Skeleton width="100%" height={360} borderRadius={Radius.lg} />
                <Skeleton width="100%" height={260} borderRadius={Radius.lg} />
              </View>
            </View>
          </View>
        </ScrollView>
      </View>
    );
  }

  if (!traceData) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <View
          style={[
            styles.mainHeader,
            { backgroundColor: colors.surface, borderBottomColor: colors.border },
          ]}
        >
          <View style={styles.mainHeaderInner}>
            <AgronexLogo
              variant={isDesktop ? 'horizontal' : 'symbol'}
              theme={isDark ? 'dark' : 'light'}
              height={isDesktop ? 24 : 30}
              showTagline={false}
            />
          </View>
        </View>
        <View style={styles.errorPageCenter}>
          <View
            style={[
              styles.sheetCard,
              styles.errorCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <IconPlate iconName="shield" tone="warning" size="lg" bordered={false} />
            <Text style={[styles.errorTitle, { color: colors.text }]}>
              Ficha de trazabilidad no disponible
            </Text>
            <Text style={[styles.errorMessage, { color: colors.textSecondary }]}>
              {loadError || 'El código QR no corresponde a un lote público activo.'}
            </Text>
            <View style={styles.manualTokenBlock}>
              <Text style={[styles.manualTokenLabel, { color: colors.textMuted }]}>
                Ingresa el código del pasaporte
              </Text>
              <TextInput
                value={manualToken}
                onChangeText={setManualToken}
                placeholder="Ej. código QR o token del lote"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
                style={[
                  styles.manualTokenInput,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
                accessibilityLabel="Código manual de trazabilidad"
              />
              <Pressable
                onPress={() => {
                  const clean = manualToken.trim();
                  if (clean) router.replace({ pathname: '/trace/[token]', params: { token: clean } });
                }}
                disabled={!manualToken.trim()}
                style={({ pressed }) => [
                  styles.manualTokenButton,
                  {
                    backgroundColor: manualToken.trim() ? colors.primary : colors.surfaceSubtle,
                    opacity: pressed ? 0.88 : 1,
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel="Buscar pasaporte por código manual"
              >
                <Text style={[styles.manualTokenButtonText, { color: manualToken.trim() ? colors.onPrimary : colors.textMuted }]}>
                  Buscar pasaporte
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* CABECERA COMPACTA DE 1 SOLA LÍNEA SIN TEXTOS CORTADOS */}
      <View
        style={[
          styles.mainHeader,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.mainHeaderInner}>
          <View style={styles.headerLeftGroup}>
            <AgronexLogo
              variant={isDesktop ? 'horizontal' : 'symbol'}
              theme={isDark ? 'dark' : 'light'}
              height={isDesktop ? 24 : 30}
              showTagline={false}
            />
            <View style={[styles.headerDivider, { backgroundColor: colors.border }]} />
            <View style={styles.headerTitleCol}>
              <Text style={[styles.headerTitle, { color: colors.text }]}>
                {isDesktop ? 'Pasaporte de Trazabilidad' : 'Trazabilidad'}
              </Text>
              <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
                {lotCode}
              </Text>
            </View>
          </View>

          <View style={styles.headerRightGroup}>
            <Pressable
              onPress={toggleTheme}
              style={({ pressed, hovered }: any) => [
                styles.iconActionBtn,
                {
                  backgroundColor:
                    hovered || pressed ? colors.primarySoft : colors.surfaceSubtle,
                  borderColor: colors.border,
                },
                Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
              ]}
              accessibilityRole="button"
              accessibilityLabel={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Icon
                name={isDark ? 'sun' : 'moon'}
                size={15}
                color={isDark ? colors.warning : colors.textSecondary}
              />
            </Pressable>

            <Pressable
              onPress={handleCopyTraceLink}
              style={({ pressed, hovered }: any) => [
                styles.iconActionBtn,
                {
                  backgroundColor:
                    hovered || pressed ? colors.primarySoft : colors.surfaceSubtle,
                  borderColor: copiedLink ? colors.primary : colors.border,
                },
                Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
              ]}
              accessibilityRole="button"
              accessibilityLabel="Copiar enlace de trazabilidad"
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Icon
                name={copiedLink ? 'check' : 'copy'}
                size={15}
                color={copiedLink ? colors.primary : colors.textSecondary}
              />
            </Pressable>

            <Pressable
              onPress={handleDownloadCertificate}
              style={({ pressed, hovered }: any) => [
                styles.downloadPdfButton,
                {
                  backgroundColor: hovered || pressed ? colors.primaryDark : colors.primary,
                },
                Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
              ]}
              accessibilityRole="button"
              accessibilityLabel="Abrir constancia de trazabilidad imprimible"
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Icon name="download" size={14} color={onPrimaryText} />
              <Text style={[styles.downloadPdfButtonText, { color: onPrimaryText }]}>
                Constancia
              </Text>
            </Pressable>
          </View>
        </View>
      </View>

      <ScrollView style={styles.scrollArea} contentContainerStyle={styles.scrollContent}>
        <View style={[styles.pageWrapper, isDesktop && styles.pageWrapperDesktop]}>
          <View style={[styles.bentoContainer, isDesktop && styles.bentoContainerDesktop]}>
            {/* ==============================================================
                COLUMNA 1: FICHA OFICIAL DEL LOTE + PASAPORTE QR Y CONTACTO
               ============================================================== */}
            <View style={[styles.column, isDesktop && styles.columnDesktop]}>
              {/* BLOQUE 1: FICHA TÉCNICA, CALIDAD RN-03 Y PRODUCTOR TITULAR */}
              <View
                style={[
                  styles.sheetCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                {/* Encabezado Principal del Lote (Alineado y Autoajustable) */}
                <View style={styles.sheetHeaderBlock}>
                  <View style={styles.sheetTopBadgeRow}>
                    <Text style={[styles.sheetOverline, { color: colors.textMuted }]}>
                      PALTO {lot?.variety || 'HASS'} · ANDARAPA
                    </Text>

                    <Badge
                      variant={!hasDryMatter ? 'neutral' : isExportReady ? 'success' : 'warning'}
                      size="sm"
                      iconName={!hasDryMatter ? 'clock' : isExportReady ? 'check_circle' : 'clock'}
                      label={
                        !hasDryMatter
                          ? 'Sin cosecha registrada'
                          : isExportReady
                          ? 'Apto Exportación'
                          : 'Mercado Nacional'
                      }
                    />
                  </View>

                  <Text style={[styles.sheetMainTitle, { color: colors.text }]}>
                    {lotCode} · {parcelName}
                  </Text>
                </View>

                {/* Banda Simétrica de 3 Métricas Clave (3 Líneas Exactas por Celda) */}
                <View
                  style={[
                    styles.kpiStrip,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.kpiCell,
                      styles.cellBorderRight,
                      { borderRightColor: colors.border },
                    ]}
                  >
                    <Text style={[styles.kpiLabel, { color: colors.textMuted }]}>
                      Materia Seca
                    </Text>
                    <Text
                      style={[
                        styles.kpiNumber,
                        {
                          color: !hasDryMatter
                            ? colors.textSecondary
                            : isExportReady
                            ? colors.primary
                            : colors.warning,
                        },
                      ]}
                    >
                      {hasDryMatter ? `${dryMatter}%` : 'Sin datos'}
                    </Text>
                    <Text style={[styles.kpiMicroSub, { color: colors.textSecondary }]}>
                      Norma RN-03
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.kpiCell,
                      styles.cellBorderRight,
                      { borderRightColor: colors.border },
                    ]}
                  >
                    <Text style={[styles.kpiLabel, { color: colors.textMuted }]}>
                      Cosecha
                    </Text>
                    <Text style={[styles.kpiNumber, { color: colors.text }]}>
                      {hasHarvestActivity ? `${totalHarvestKg} kg` : 'Sin datos'}
                    </Text>
                    <Text style={[styles.kpiMicroSub, { color: colors.textSecondary }]}>
                      {hasHarvestActivity ? `${totalCrates} jabas` : 'Sin cosecha'}
                    </Text>
                  </View>

                  <View style={styles.kpiCell}>
                    <Text style={[styles.kpiLabel, { color: colors.textMuted }]}>
                      Registros
                    </Text>
                    <Text style={[styles.kpiNumber, { color: colors.primary }]}>
                      {metrics?.totalActivities ?? (activities || []).length}
                    </Text>
                    <Text style={[styles.kpiMicroSub, { color: colors.textSecondary }]}>
                      {metrics?.totalEvidences ?? displayEvidences.length} evidencias
                    </Text>
                  </View>
                </View>

                {/* Escala editorial de materia seca: rango 15% a 29% con mínimo exportable 21.5% */}
                <View style={styles.dryMatterScaleBlock}>
                  <View style={styles.dryMatterScaleHeader}>
                    <Text style={[styles.dryMatterScaleTitle, { color: colors.text }]}>
                      Materia seca medida
                    </Text>
                    <Text
                      style={[
                        styles.dryMatterScaleValue,
                        { color: !hasDryMatter ? colors.textMuted : isExportReady ? colors.success : colors.warning },
                      ]}
                    >
                      {hasDryMatter ? `${dryMatter}%` : 'Sin datos'}
                    </Text>
                  </View>
                  <View style={styles.dryMatterScaleTrackWrap}>
                    <View style={[styles.dryMatterScaleTrack, { backgroundColor: colors.warningSoft }]}>
                      <View style={[styles.dryMatterScaleGoodZone, { backgroundColor: colors.successSoft }]} />
                      <View style={[styles.dryMatterScaleMinimum, { backgroundColor: colors.warning }]} />
                      {hasDryMatter ? (
                        <View
                          style={[
                            styles.dryMatterScaleMarker,
                            {
                              left: `${dryMatterScalePosition}%`,
                              backgroundColor: isExportReady ? colors.success : colors.warning,
                              borderColor: colors.surface,
                            },
                          ]}
                        />
                      ) : null}
                    </View>
                    <View style={styles.dryMatterScaleLabelsRow}>
                      <Text style={[styles.dryMatterScaleTick, { color: colors.textMuted }]}>15%</Text>
                      <Text style={[styles.dryMatterScaleTick, { color: colors.warning }]}>mínimo 21.5%</Text>
                      <Text style={[styles.dryMatterScaleTick, { color: colors.textMuted }]}>29%</Text>
                    </View>
                  </View>
                </View>

                {/* Fila Limpia del Productor Titular */}
                <View
                  style={[
                    styles.producerInlineRow,
                    { borderTopColor: colors.border, borderBottomColor: colors.border },
                  ]}
                >
                  <UserAvatar
                    size={40}
                    borderRadius={Radius.sm}
                    role="productor"
                    name={producerDisplayName}
                    showOnlinePip={false}
                  />
                  <View style={styles.producerTextCol}>
                    <Text style={[styles.producerName, { color: colors.text }]}>
                      {producerDisplayName}
                    </Text>
                    <Text style={[styles.producerMeta, { color: colors.textSecondary }]}>
                      {[
                        producer?.sector ? `Sector ${producer.sector}` : null,
                        producer?.community || null,
                      ]
                        .filter(Boolean)
                        .join(' · ') || 'Ubicación no registrada'}
                    </Text>
                  </View>
                </View>

                {/* Tabla Técnica Simétrica 3x2 */}
                <View
                  style={[
                    styles.specTable,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={[styles.specRow, { borderBottomColor: colors.border }]}>
                    <View
                      style={[
                        styles.specCell,
                        styles.cellBorderRight,
                        { borderRightColor: colors.border },
                      ]}
                    >
                      <Text style={[styles.specLabel, { color: colors.textMuted }]}>
                        Portainjerto
                      </Text>
                      <Text style={[styles.specValue, { color: colors.text }]}>
                        {formatCleanText(lot?.rootstock)}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.specCell,
                        styles.cellBorderRight,
                        { borderRightColor: colors.border },
                      ]}
                    >
                      <Text style={[styles.specLabel, { color: colors.textMuted }]}>
                        Superficie
                      </Text>
                      <Text style={[styles.specValue, { color: colors.text }]}>
                        {areaHa ? `${areaHa} ha` : MISSING_VALUE}
                      </Text>
                    </View>
                    <View style={styles.specCell}>
                      <Text style={[styles.specLabel, { color: colors.textMuted }]}>
                        Altitud RN-04
                      </Text>
                      <Text style={[styles.specValue, { color: colors.primary }]}>
                        {typeof parcel?.altitudeMsnm === 'number' ? `${parcel.altitudeMsnm} msnm` : MISSING_VALUE}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.specRowLast}>
                    <View
                      style={[
                        styles.specCell,
                        styles.cellBorderRight,
                        { borderRightColor: colors.border },
                      ]}
                    >
                      <Text style={[styles.specLabel, { color: colors.textMuted }]}>
                        Plantación
                      </Text>
                      <Text style={[styles.specValue, { color: colors.text }]}>
                        {typeof lot?.treeCount === 'number' ? `${lot.treeCount} plantas` : MISSING_VALUE}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.specCell,
                        styles.cellBorderRight,
                        { borderRightColor: colors.border },
                      ]}
                    >
                      <Text style={[styles.specLabel, { color: colors.textMuted }]}>
                        Fecha Cosecha
                      </Text>
                      <Text style={[styles.specValue, { color: colors.text }]}>
                        {harvestDate}
                      </Text>
                    </View>
                    <View style={styles.specCell}>
                      <Text style={[styles.specLabel, { color: colors.textMuted }]}>
                        Riego
                      </Text>
                      <Text style={[styles.specValue, { color: colors.text }]}>
                        {formatCleanText(parcel?.irrigationType)}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Nota Fitosanitaria Concisa */}
                <View style={styles.sanitaryFooterLine}>
                  <Icon name="shield_check" size={14} color={colors.primary} />
                  <Text style={[styles.sanitaryFooterText, { color: colors.textSecondary }]}>
                    Información limitada a labores sincronizadas y evidencias aprobadas
                  </Text>
                </View>
              </View>

              {/* BLOQUE 2: PASAPORTE QR (RN-01) Y MENSAJE A COOPERATIVA UNIFICADOS */}
              <View
                style={[
                  styles.sheetCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View
                  style={[
                    styles.traceArtFrame,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <SystemIllustration
                    name="publicTracePassport"
                    contentFit="cover"
                    style={styles.traceArtImage}
                    accessibilityLabel="Ilustración del pasaporte público de trazabilidad"
                  />
                </View>

                <View style={styles.qrHorizontalRow}>
                  <View
                    style={[
                      styles.qrCompactFrame,
                      {
                        backgroundColor: colors.onPrimary,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <QRCode
                      value={traceUrl}
                      size={78}
                      color={colors.primaryDark}
                      backgroundColor={colors.onPrimary}
                      ecl="H"
                      quietZone={4}
                    />
                  </View>

                  <View style={styles.qrMetaColumn}>
                    <Text style={[styles.qrMetaHeading, { color: colors.text }]}>
                      Pasaporte QR (RN-01)
                    </Text>
                    <Text style={[styles.qrMetaSub, { color: colors.textSecondary }]}>
                      Enlace público permanente del lote.
                    </Text>

                    <View style={styles.qrButtonsRow}>
                      <Pressable
                        onPress={handleCopyTraceLink}
                        style={({ pressed, hovered }: any) => [
                          styles.halfBtnPrimary,
                          {
                            backgroundColor:
                              hovered || pressed ? colors.primaryDark : colors.primary,
                          },
                          Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
                        ]}
                        accessibilityRole="button"
                        accessibilityLabel="Copiar enlace del pasaporte QR"
                      >
                        <Icon
                          name={copiedLink ? 'check' : 'copy'}
                          size={13}
                          color={onPrimaryText}
                        />
                        <Text style={[styles.halfBtnPrimaryText, { color: onPrimaryText }]}>
                          {copiedLink ? 'Copiado' : 'Copiar'}
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={handleOpenGoogleMaps}
                        style={({ pressed, hovered }: any) => [
                          styles.halfBtnSecondary,
                          {
                            backgroundColor:
                              hovered || pressed ? colors.primarySoft : colors.surfaceSubtle,
                            borderColor: colors.border,
                          },
                          Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
                        ]}
                        accessibilityRole="button"
                        accessibilityLabel="Abrir ubicación en Google Maps"
                      >
                        <Icon name="external_link" size={13} color={colors.primary} />
                        <Text style={[styles.halfBtnSecondaryText, { color: colors.primary }]}>
                          Google Maps
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                </View>

                {/* Barra Compacta de Mensaje Directo al Productor */}
                <View
                  style={[
                    styles.feedbackCompactSection,
                    { borderTopColor: colors.border },
                  ]}
                >
                  {feedbackSent ? (
                    <View style={styles.feedbackInlineSuccess}>
                      <Icon name="check_circle" size={15} color={colors.primary} />
                      <Text
                        style={[
                          styles.feedbackInlineSuccessText,
                          { color: colors.textSecondary },
                        ]}
                      >
                        Mensaje enviado a la Cooperativa de Andarapa.
                      </Text>
                    </View>
                  ) : (
                    <View style={styles.feedbackInlineForm}>
                      <TextInput
                        style={[
                          styles.feedbackInlineInput,
                          {
                            backgroundColor: colors.surfaceSubtle,
                            borderColor: colors.border,
                            color: colors.text,
                          },
                        ]}
                        placeholder="Mensaje para el productor..."
                        placeholderTextColor={colors.textMuted}
                        value={feedbackMessage}
                        onChangeText={setFeedbackMessage}
                      />
                      <Pressable
                        style={({ pressed, hovered }: any) => [
                          styles.feedbackInlineBtn,
                          {
                            backgroundColor:
                              hovered || pressed ? colors.primaryDark : colors.primary,
                            opacity: sendingFeedback ? 0.7 : 1,
                          },
                          Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
                        ]}
                        onPress={handleSendFeedback}
                        disabled={sendingFeedback}
                        accessibilityRole="button"
                        accessibilityLabel="Enviar mensaje al productor"
                      >
                        <Text
                          style={[
                            styles.feedbackInlineBtnText,
                            { color: onPrimaryText },
                          ]}
                        >
                          {sendingFeedback ? '...' : 'Enviar'}
                        </Text>
                        <Icon name="arrow_right" size={13} color={onPrimaryText} />
                      </Pressable>
                    </View>
                  )}
                </View>
              </View>
            </View>

            {/* ==============================================================
                COLUMNA 2: VISOR GPS INTERACTIVO + HISTORIAL Y EVIDENCIAS
               ============================================================== */}
            <View style={[styles.column, isDesktop && styles.columnDesktop]}>
              {/* BLOQUE 3: MAPA GPS INTERACTIVO DEL LOTE (SATELITAL + CATASTRO) */}
              {hasPublicCoordinates ? (
                <LotGpsMapCard
                  lotCode={lotCode}
                  parcelName={parcelName}
                  sectorName={producer?.sector || MISSING_VALUE}
                  latitude={parcel?.latitude}
                  longitude={parcel?.longitude}
                  altitudeMsnm={parcel?.altitudeMsnm}
                  areaM2={lot?.areaM2}
                  treeCount={lot?.treeCount}
                  variety={lot?.variety || MISSING_VALUE}
                  isOnline={true}
                  testID="public-trace-lot-gps-map-card"
                />
              ) : (
                <View
                  style={[
                    styles.sheetCard,
                    styles.emptyStateCard,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <View
                    style={[
                      styles.emptyIllustrationFrame,
                      {
                        backgroundColor: colors.surfaceSubtle,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <SystemIllustration
                      name="gpsParcel"
                      contentFit="cover"
                      style={styles.emptyIllustrationImage}
                      accessibilityLabel="Ilustración de parcela georreferenciada"
                    />
                  </View>
                  <Text style={[styles.emptyStateText, { color: colors.textSecondary }]}>
                    Este lote aún no publica coordenadas GPS verificables.
                  </Text>
                </View>
              )}

              {/* BLOQUE 3B: INSUMOS APLICADOS, RESPONSABLES Y ACTUALIZACION DEL PASAPORTE */}
              {((inputs && inputs.length > 0) || lastUpdate || (certifications && certifications.length > 0)) && (
                <View
                  style={[
                    styles.sheetCard,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  {inputs && inputs.length > 0 ? (
                    <View style={styles.traceExtraSection}>
                      <View style={styles.traceExtraHeaderRow}>
                        <Icon name="insumos" size={14} color={colors.primary} />
                        <Text style={[styles.traceExtraTitle, { color: colors.text }]}>
                          Insumos Aplicados
                        </Text>
                      </View>
                      {inputs.slice(0, 6).map((inp, idx) => (
                        <View key={`inp-${idx}`} style={styles.traceExtraRow}>
                          <View style={styles.traceExtraRowMain}>
                            <Text style={[styles.traceExtraRowTitle, { color: colors.text }]} numberOfLines={1}>
                              {inp.productName}
                            </Text>
                            <Text style={[styles.traceExtraRowMeta, { color: colors.textSecondary }]} numberOfLines={1}>
                              {inp.category} · {inp.dose}
                              {inp.activeIngredient ? ` · ${inp.activeIngredient}` : ''}
                              {typeof inp.waitingPeriodDays === 'number' ? ` · Carencia ${inp.waitingPeriodDays}d` : ''}
                            </Text>
                          </View>
                          <Text style={[styles.traceExtraRowDate, { color: colors.textMuted }]}>
                            {formatShortDate(inp.date)}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ) : null}

                  {certifications && certifications.length > 0 ? (
                    <View style={[styles.traceExtraSection, { borderTopColor: colors.border }]}>
                      <View style={styles.traceExtraHeaderRow}>
                        <Icon name="shield_check" size={14} color={colors.primary} />
                        <Text style={[styles.traceExtraTitle, { color: colors.text }]}>
                          Certificaciones en Proceso
                        </Text>
                      </View>
                      <View style={styles.traceExtraChipsRow}>
                        {certifications.map((cert, idx) => (
                          <View
                            key={`cert-${idx}`}
                            style={[
                              styles.traceExtraChip,
                              { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                            ]}
                          >
                            <Icon
                              name={cert.completed === cert.total && cert.total > 0 ? 'check-circle' : 'clock'}
                              size={11}
                              color={cert.completed === cert.total && cert.total > 0 ? colors.primary : colors.warning}
                            />
                            <Text style={[styles.traceExtraChipText, { color: colors.text }]}>
                              {cert.certificationType} {cert.completed}/{cert.total}
                            </Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  ) : null}

                  {lastUpdate ? (
                    <View style={[styles.traceExtraFooterRow, { borderTopColor: colors.border }]}>
                      <Icon name="clock" size={12} color={colors.textMuted} />
                      <Text style={[styles.traceExtraFooterText, { color: colors.textMuted }]}>
                        Última actualización del pasaporte: {formatShortDate(lastUpdate.slice(0, 10))}
                      </Text>
                    </View>
                  ) : null}
                </View>
              )}

              {/* BLOQUE 4: HISTORIAL DE LABORES Y EVIDENCIAS FOTOGRÁFICAS UNIFICADAS */}
              <View
                style={[
                  styles.sheetCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={styles.sectionSimpleHeader}>
                  <Text style={[styles.sectionSimpleTitle, { color: colors.text }]}>
                    Evidencias y Labores
                  </Text>
                  <Text style={[styles.sectionSimpleCount, { color: colors.textMuted }]}>
                    {displayEvidences.length} fotos · {(activities || []).length} labores
                  </Text>
                </View>

                {/* Grilla Simétrica de 2 Fotos Compactas */}
                {displayEvidences.length > 0 ? (
                <View style={styles.evidenceRowGrid}>
                  {displayEvidences.map((ev: TraceEvidence, idx: number) => (
                    <Pressable
                      key={idx}
                      style={({ pressed, hovered }: any) => [
                        styles.evidenceCompactTile,
                        {
                          backgroundColor: colors.surfaceSubtle,
                          borderColor: hovered || pressed ? colors.primary : colors.border,
                        },
                        Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
                      ]}
                      onPress={() => handleOpenEvidence(ev)}
                      accessibilityRole="button"
                      accessibilityLabel={`Ampliar evidencia: ${ev.caption || 'Foto de campo'}`}
                    >
                      <View style={styles.evidenceThumbFrame}>
                        {ev.remoteUrl ? (
                          <Image
                            source={{ uri: resolveMediaUrl(ev.remoteUrl) }}
                            style={styles.evidenceExpoImage}
                            contentFit="cover"
                            transition={180}
                            cachePolicy="memory-disk"
                          />
                        ) : (
                          <View
                            style={[
                              styles.evidencePlaceholderBox,
                              { backgroundColor: colors.surfaceSubtle },
                            ]}
                          >
                            <Icon name="image" size={22} color={colors.primary} />
                          </View>
                        )}
                      </View>

                      <View style={styles.evidenceCompactMeta}>
                        <Text
                          style={[styles.evidenceCompactCaption, { color: colors.text }]}
                        >
                          {ev.caption || 'Evidencia de campo'}
                        </Text>
                        <Text
                          style={[styles.evidenceCompactDate, { color: colors.textMuted }]}
                        >
                          {formatShortDate(ev.capturedAt)} · Ampliar
                        </Text>
                      </View>
                    </Pressable>
                  ))}
                </View>
                ) : (
                  <View style={styles.emptyStateCard}>
                    <View
                      style={[
                        styles.emptyIllustrationFrame,
                        {
                          backgroundColor: colors.surfaceSubtle,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <SystemIllustration
                        name="emptyPublicEvidence"
                        contentFit="cover"
                        style={styles.emptyIllustrationImage}
                        accessibilityLabel="Ilustración de evidencias fotográficas vacías"
                      />
                    </View>
                    <Text style={[styles.emptyStateText, { color: colors.textSecondary }]}>
                      Aún no hay evidencias públicas aprobadas para este lote.
                    </Text>
                  </View>
                )}

                {/* Lista Limpia de Labores con Divisores Finos (Sin Cajas Anidadas ni Cortes) */}
                {(activities || []).length > 0 ? (
                <View style={[styles.cleanTimelineList, { borderTopColor: colors.border }]}>
                  {(activities || []).map((act: TraceActivity, idx: number) => {
                    const isLast = idx === (activities || []).length - 1;

                    return (
                      <View
                        key={`${act.type || 'labor'}-${act.date || 'sin-fecha'}-${idx}`}
                        style={[
                          styles.cleanTimelineRow,
                          !isLast && {
                            borderBottomWidth: 1,
                            borderBottomColor: colors.border,
                          },
                        ]}
                      >
                        <LaborPictogram
                          type={(act.type || 'COSECHA') as ActivityType}
                          size={32}
                          bordered={false}
                        />

                        <View style={styles.cleanTimelineCenter}>
                          <Text style={[styles.cleanTimelineTitle, { color: colors.text }]}>
                            {formatCleanText(act.type, 'Labor Agrícola')}
                          </Text>
                          <Text
                            style={[
                              styles.cleanTimelineSubtitle,
                              { color: colors.textSecondary },
                            ]}
                          >
                            {act.summary || 'Labor registrada en campo'}
                          </Text>
                        </View>

                        <Text
                          style={[
                            styles.cleanTimelineDate,
                            { color: colors.textMuted },
                          ]}
                        >
                          {formatShortDate(act.date)}
                        </Text>
                      </View>
                    );
                  })}
                </View>
                ) : (
                  <View style={[styles.emptyStateCard, { borderTopColor: colors.border }]}>
                    <Icon name="activity" size={22} color={colors.textMuted} />
                    <Text style={[styles.emptyStateText, { color: colors.textSecondary }]}>
                      Aún no hay labores sincronizadas para publicación.
                    </Text>
                  </View>
                )}
              </View>
            </View>
          </View>

          <View style={styles.privacyFooter}>
            <Icon name="shield_check" size={15} color={colors.primary} />
            <Text style={[styles.privacyFooterText, { color: colors.textMuted }]}>
              Portal público de trazabilidad. No publica DNI, teléfono, dirección privada ni datos personales del productor.
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* MODAL DE INSPECCIÓN DE EVIDENCIA FOTOGRÁFICA (VAL-TRACE-002) */}
      <EvidenceInspectModal
        visible={inspectModalVisible}
        evidence={inspectEvidence}
        lotCode={lotCode}
        publicMode
        onClose={() => setInspectModalVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  manualTokenBlock: {
    width: '100%',
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  manualTokenLabel: {
    fontFamily: Fonts.body,
    fontSize: 12,
    fontWeight: '700',
  },
  manualTokenInput: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    fontFamily: Fonts.mono,
    fontSize: 14,
  },
  manualTokenButton: {
    minHeight: 48,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  manualTokenButtonText: {
    fontFamily: Fonts.heading,
    fontSize: 14,
    fontWeight: '700',
  },
  dryMatterScaleBlock: {
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
  },
  dryMatterScaleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  dryMatterScaleTitle: {
    fontFamily: Fonts.heading,
    fontSize: 15,
    fontWeight: '700',
  },
  dryMatterScaleValue: {
    fontFamily: Fonts.heading,
    fontSize: 26,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  dryMatterScaleTrackWrap: {
    gap: 6,
  },
  dryMatterScaleTrack: {
    height: 12,
    borderRadius: Radius.full,
    overflow: 'hidden',
    position: 'relative',
  },
  dryMatterScaleGoodZone: {
    position: 'absolute',
    left: '46.4%',
    right: 0,
    top: 0,
    bottom: 0,
  },
  dryMatterScaleMinimum: {
    position: 'absolute',
    left: '46.4%',
    top: 0,
    bottom: 0,
    width: 2,
  },
  dryMatterScaleMarker: {
    position: 'absolute',
    top: -2,
    width: 16,
    height: 16,
    marginLeft: -8,
    borderRadius: Radius.full,
    borderWidth: 2,
  },
  dryMatterScaleLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dryMatterScaleTick: {
    fontFamily: Fonts.mono,
    fontSize: 10,
    fontWeight: '700',
  },
  privacyFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.md,
  },
  privacyFooterText: {
    flexShrink: 1,
    fontFamily: Fonts.body,
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
  },
  errorPageCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.md,
  },
  errorCard: {
    width: '100%',
    maxWidth: 460,
    alignItems: 'center',
    gap: 10,
    paddingVertical: 28,
  },
  errorTitle: {
    fontFamily: Fonts.heading,
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  errorMessage: {
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  emptyStateCard: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 24,
    paddingHorizontal: 16,
  },
  emptyIllustrationFrame: {
    width: '100%',
    maxWidth: 236,
    height: 138,
    borderRadius: Radius.md,
    overflow: 'hidden',
    borderWidth: 1,
    marginBottom: 4,
  },
  emptyIllustrationImage: {
    width: '100%',
    height: '100%',
  },
  emptyStateText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  traceExtraSection: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderTopWidth: 0,
    gap: 6,
  },
  traceExtraHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  traceExtraTitle: {
    fontFamily: Fonts.heading,
    fontSize: 13,
    fontWeight: '700',
  },
  traceExtraRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  traceExtraRowMain: { flex: 1, gap: 1 },
  traceExtraRowTitle: {
    fontFamily: Fonts.heading,
    fontSize: 12,
    fontWeight: '600',
  },
  traceExtraRowMeta: {
    fontFamily: Fonts.body,
    fontSize: 11,
  },
  traceExtraRowDate: {
    fontFamily: Fonts.body,
    fontSize: 11,
  },
  traceExtraChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  traceExtraChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  traceExtraChipText: {
    fontFamily: Fonts.body,
    fontSize: 11,
    fontWeight: '500',
  },
  traceExtraFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderTopWidth: 1,
  },
  traceExtraFooterText: {
    fontFamily: Fonts.body,
    fontSize: 11,
  },

  screen: {
    flex: 1,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  mainHeader: {
    borderBottomWidth: 1,
    paddingVertical: 9,
    ...Shadows.tactile1,
  },
  mainHeaderInner: {
    maxWidth: 1180,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: Spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  headerLeftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  headerDivider: {
    width: 1,
    height: 22,
  },
  headerTitleCol: {
    flex: 1,
    minWidth: 0,
  },
  headerTitle: {
    fontSize: 13.5,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  headerSubtitle: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    fontWeight: '600',
  },
  headerRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconActionBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  downloadPdfButton: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    borderRadius: Radius.sm,
  },
  downloadPdfButtonText: {
    fontSize: 11.5,
    fontFamily: Fonts.heading,
    fontWeight: '700',
  },
  pageWrapper: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    paddingHorizontal: Spacing.md,
    paddingTop: 12,
  },
  pageWrapperDesktop: {
    maxWidth: 1180,
    paddingTop: Spacing.md,
  },
  bentoContainer: {
    gap: 12,
  },
  bentoContainerDesktop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  column: {
    width: '100%',
    gap: 12,
  },
  columnDesktop: {
    flex: 1,
  },
  sheetCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: 14,
    gap: 12,
    ...Shadows.tactile1,
  },
  sheetHeaderBlock: {
    gap: 6,
  },
  sheetTopBadgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  sheetOverline: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '700',
    letterSpacing: 0.4,
    flexShrink: 1,
  },
  sheetMainTitle: {
    fontSize: 16,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    letterSpacing: -0.3,
    lineHeight: 21,
  },
  kpiStrip: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderRadius: Radius.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  kpiCell: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 10,
    justifyContent: 'space-between',
    gap: 2,
  },
  cellBorderRight: {
    borderRightWidth: 1,
  },
  kpiLabel: {
    fontSize: 10,
    fontFamily: Fonts.body,
    fontWeight: '600',
  },
  kpiNumber: {
    fontSize: 16,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    lineHeight: 20,
  },
  kpiMicroSub: {
    fontSize: 9.5,
    fontFamily: Fonts.mono,
    fontWeight: '600',
  },
  producerInlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderBottomWidth: 1,
  },
  producerTextCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  producerName: {
    fontSize: 13.5,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    lineHeight: 18,
  },
  producerMeta: {
    fontSize: 11,
    fontFamily: Fonts.body,
    lineHeight: 15,
  },
  specTable: {
    borderRadius: Radius.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  specRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderBottomWidth: 1,
  },
  specRowLast: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  specCell: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
    justifyContent: 'center',
    gap: 2,
  },
  specLabel: {
    fontSize: 9.5,
    fontFamily: Fonts.body,
    fontWeight: '600',
  },
  specValue: {
    fontSize: 12,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    lineHeight: 16,
  },
  sanitaryFooterLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  sanitaryFooterText: {
    flex: 1,
    fontSize: 11,
    fontFamily: Fonts.body,
    lineHeight: 15,
  },
  traceArtFrame: {
    width: '100%',
    height: 118,
    borderRadius: Radius.md,
    overflow: 'hidden',
    borderWidth: 1,
    marginBottom: 12,
  },
  traceArtImage: {
    width: '100%',
    height: '100%',
  },
  qrHorizontalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  qrCompactFrame: {
    padding: 5,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrMetaColumn: {
    flex: 1,
    gap: 3,
    minWidth: 0,
  },
  qrMetaHeading: {
    fontSize: 13.5,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    lineHeight: 18,
  },
  qrMetaSub: {
    fontSize: 11,
    fontFamily: Fonts.body,
    lineHeight: 15,
  },
  qrButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 5,
  },
  halfBtnPrimary: {
    flex: 1,
    minHeight: 36,
    borderRadius: Radius.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 8,
  },
  halfBtnPrimaryText: {
    fontSize: 11,
    fontFamily: Fonts.heading,
    fontWeight: '700',
  },
  halfBtnSecondary: {
    flex: 1,
    minHeight: 36,
    borderRadius: Radius.sm,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 8,
  },
  halfBtnSecondaryText: {
    fontSize: 11,
    fontFamily: Fonts.heading,
    fontWeight: '600',
  },
  feedbackCompactSection: {
    borderTopWidth: 1,
    paddingTop: 10,
  },
  feedbackInlineForm: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  feedbackInlineInput: {
    flex: 1,
    height: 38,
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: 10,
    fontSize: 12,
    fontFamily: Fonts.body,
  },
  feedbackInlineBtn: {
    height: 38,
    paddingHorizontal: 12,
    borderRadius: Radius.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  feedbackInlineBtnText: {
    fontSize: 11.5,
    fontFamily: Fonts.heading,
    fontWeight: '700',
  },
  feedbackInlineSuccess: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  feedbackInlineSuccessText: {
    fontSize: 11.5,
    fontFamily: Fonts.body,
  },
  sectionSimpleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  sectionSimpleTitle: {
    fontSize: 14.5,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  sectionSimpleCount: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    fontWeight: '600',
  },
  evidenceRowGrid: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
  },
  evidenceCompactTile: {
    flex: 1,
    borderWidth: 1,
    borderRadius: Radius.md,
    overflow: 'hidden',
    justifyContent: 'space-between',
  },
  evidenceThumbFrame: {
    width: '100%',
    height: 92,
  },
  evidenceExpoImage: {
    width: '100%',
    height: '100%',
  },
  evidencePlaceholderBox: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  evidenceCompactMeta: {
    paddingHorizontal: 9,
    paddingVertical: 8,
    gap: 3,
    flex: 1,
    justifyContent: 'space-between',
  },
  evidenceCompactCaption: {
    fontSize: 11.5,
    fontFamily: Fonts.heading,
    fontWeight: '600',
    lineHeight: 15,
  },
  evidenceCompactDate: {
    fontSize: 9.5,
    fontFamily: Fonts.mono,
  },
  cleanTimelineList: {
    borderTopWidth: 1,
    marginTop: 2,
  },
  cleanTimelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    gap: 10,
  },
  cleanTimelineIconWrap: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cleanTimelineCenter: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  cleanTimelineTitle: {
    fontSize: 12.5,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    lineHeight: 16,
  },
  cleanTimelineSubtitle: {
    fontSize: 11,
    fontFamily: Fonts.body,
    lineHeight: 15,
  },
  cleanTimelineDate: {
    fontSize: 10.5,
    fontFamily: Fonts.mono,
    fontWeight: '600',
    flexShrink: 0,
  },
});
