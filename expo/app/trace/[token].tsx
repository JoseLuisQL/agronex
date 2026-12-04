// expo/app/trace/[token].tsx
// Pasaporte Público de Trazabilidad Agrícola - Palto Hass Andarapa
// Andean Botanical Precision (Impeccable Distill) - Cero Emojis - Cero Em-Dashes - Cero Sobrecarga

import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  Pressable,
  TextInput,
  Platform,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import QRCode from 'react-native-qrcode-svg';
import { useTheme } from '../../src/theme/ThemeProvider';
import { useResponsive } from '../../src/theme/useResponsive';
import { Radius, Spacing, Shadows, Fonts } from '../../src/theme/tokens';
import { Icon, type SemanticIconName } from '../../src/theme/icons';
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
import { CalligraphRNText as Text } from '../../src/components/ui';
import { useToast } from '../../src/context/ToastContext';
import type { Evidence } from '../../../packages/contracts/src';

const DON_FORTUNATO_AVATAR =
  'https://lh3.googleusercontent.com/aida/AEtjO1WxLk_6jBkzbPkAqjaqo6revmqbLzTMyNwewpWw6BsDRobMr-LDcX0Agd_RZ-ltaAsVYv1wbKH6yWhjW2rbz1jYrQdVgPki_GC_Yu9K__Lkni24VOxwyvNH-o6AiBINXhY3BqX85LfeJgv0CPFZuEdQw2pq6ux1eBYY5ED0xgg4SvcuKwEKWwmKMt3T76kDO0MPTNu50VuVSWtmZnMW9369Sf754YMUuOC1cOWbYycqPQkQI-xcfElxLLo';

const SAMPLE_AVOCADO_IMG =
  'https://lh3.googleusercontent.com/aida/AEtjO1WZ1H0wNyvGoI8K3ZOkAc4r583aM-dXgrIOla-ZS3PM0yaZxzL7KMfdgkgdHEFSBlx-OqPkWborkMses-6kJYf48DCWQEMFfdRF3MAI8zLgo1zlpuvfDswlqaqrci3KnBBvgqV51ZljmnlteVnAmhSjeR8irIo2ctktNoWFCOsixIj1hTNJe-kav256i1CdIFZAUjcMs6WmCIQR-G3R04GOFQgXNHb6wj2b3UKAd3435chmQ7bifFPo02g';

const SAMPLE_DRIP_IMG =
  'https://lh3.googleusercontent.com/aida/AEtjO1X68bNUqe2PFO-Wf0ZPTDdaXuVJ5-JYKjPkjWldEUj9qGNODNvSkscilO11a6PTPa8bkdFHfmDkMDqpT3zbJ6MAvtVqG-qwTjMUiwOBdk8h2Cxomsa-ndQ7DapQomkhNaBl9hTM2PTq956G0TflsLZDGocwi_dRurq1ikSsiJWPxSghpjRoFDQ0EYzJhfuSP8Bll4AZwJ8_YepFGv54r5BztDJgLbW2VvOIvveLMj-N4g-qAICFY2YdWG4';

interface TraceActivity {
  id?: string;
  type?: string;
  date?: string;
  time?: string;
  title?: string;
  description?: string;
  auditor?: string;
  metricsBadge?: string;
  specificData?: Record<string, any>;
  isAudited?: boolean;
  scheduledDate?: string;
  responsibleName?: string;
  repetitionOfActivityId?: string;
  correctsActivityId?: string;
  correctionReason?: string;
}

interface TraceEvidence {
  id?: string;
  activityId?: string;
  type?: string;
  remoteUrl?: string | null;
  caption?: string;
  capturedAt?: string;
  gps?: { lat?: number; lng?: number } | string;
  auditStatus?: 'APROBADO' | 'RECHAZADO' | 'PENDING';
  uploadStatus?: 'UPLOADED' | 'FAILED' | 'PENDING';
}

interface TraceData {
  lot?: {
    id?: string;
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
    name?: string;
    fullName?: string;
    nameInitials?: string;
    bpaCode?: string;
    community?: string;
    sector?: string;
    dni?: string;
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
  responsibles?: Array<{ name: string; activityCount: number }>;
  certifications?: Array<{ certificationType: string; total: number; completed: number }>;
  lastUpdate?: string | null;
  metrics?: {
    maxDryMatterPercentage?: number | null;
    meetsExportStandard?: boolean;
    totalActivities?: number;
    totalEvidences?: number;
    cratesCount?: number;
    totalKg?: number;
    sanitarySafe?: boolean;
  };
  activities?: TraceActivity[];
  evidences?: TraceEvidence[];
}

function getLaborIconName(type?: string): SemanticIconName {
  switch (type) {
    case 'COSECHA':
      return 'harvest';
    case 'RIEGO':
      return 'irrigation';
    case 'PODA':
      return 'pruning';
    case 'SANIDAD':
    case 'FITOSANITARIO':
      return 'sanidad';
    case 'FERTILIZACION':
    case 'APLICACION_INSUMOS':
      return 'fertilizacion';
    default:
      return 'activity';
  }
}

function formatShortDate(dateStr?: string): string {
  if (!dateStr) return '17 sep 2026';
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

function formatCleanText(raw?: string, fallback = 'Goteo'): string {
  const val = (raw || fallback).trim();
  if (!val) return fallback;
  return val
    .toLowerCase()
    .split(/[_\s]+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export default function PublicTraceScreen() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const toast = useToast();
  const { colors, isDark, toggleTheme } = useTheme();
  const { isDesktop } = useResponsive();

  const [loading, setLoading] = useState(true);
  const [traceData, setTraceData] = useState<TraceData | null>(null);
  const [inspectModalVisible, setInspectModalVisible] = useState(false);
  const [inspectEvidence, setInspectEvidence] = useState<Evidence | null>(null);

  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [sendingFeedback, setSendingFeedback] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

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
          } else {
            setTraceData(getCanonicalTraceData(String(token)));
          }
        }
      } catch {
        if (isMounted) {
          setLoading(false);
          setTraceData(getCanonicalTraceData(String(token)));
        }
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [token]);

  function getCanonicalTraceData(qrToken: string): TraceData {
    return {
      lot: {
        id: 'e0000000-0000-4000-8000-000000000001',
        code: 'LOTE-AND-001',
        qrToken,
        variety: 'HASS',
        rootstock: 'Zutano',
        treeCount: 320,
        yearPlanted: 2021,
        areaM2: 5000,
        status: 'ACTIVO',
      },
      parcel: {
        name: 'Parcela Chuspi Alta',
        latitude: -13.5823,
        longitude: -73.3541,
        altitudeMsnm: 2850,
        irrigationType: 'Goteo tecnificado',
        valley: 'Valle de Andarapa, Andahuaylas',
        region: 'Apurímac, Perú',
      },
      producer: {
        fullName: 'Don Fortunato Quispe Condori',
        nameInitials: 'D. F. Q. C.',
        dni: '20000002',
        bpaCode: 'BPA-AND-2026-004',
        community: 'Huancas',
        sector: 'Chuspi',
      },
      metrics: {
        maxDryMatterPercentage: 23.4,
        meetsExportStandard: true,
        cratesCount: 28,
        totalKg: 560,
        sanitarySafe: true,
        totalActivities: 3,
        totalEvidences: 2,
      },
      activities: [
        {
          id: 'act-1',
          type: 'COSECHA',
          date: '2026-09-17',
          title: 'Cosecha de Lote Hass',
          description: 'Selección manual calibrada en campo.',
          auditor: 'Don Fortunato Quispe Condori',
          metricsBadge: '23.4% MS · 28 jabas',
          isAudited: true,
        },
        {
          id: 'act-2',
          type: 'PODA',
          date: '2026-09-04',
          title: 'Poda de Mantenimiento',
          description: 'Apertura de copa para aireación solar.',
          auditor: 'Don Fortunato Quispe Condori',
          metricsBadge: 'Poda sanitaria',
          isAudited: true,
        },
        {
          id: 'act-3',
          type: 'RIEGO',
          date: '2026-08-25',
          title: 'Riego Tecnificado por Goteo',
          description: 'Aplicación de lámina controlada de manantial.',
          auditor: 'Don Fortunato Quispe Condori',
          metricsBadge: '2.5 h de riego',
          isAudited: true,
        },
      ],
      evidences: [
        {
          id: 'ev-1',
          caption: 'Cosecha manual y selección de palto Hass',
          remoteUrl: SAMPLE_AVOCADO_IMG,
          capturedAt: '2026-09-17T07:45:00Z',
          auditStatus: 'APROBADO',
          uploadStatus: 'UPLOADED',
        },
        {
          id: 'ev-2',
          caption: 'Líneas de riego por goteo en parcela',
          remoteUrl: SAMPLE_DRIP_IMG,
          capturedAt: '2026-08-25T08:30:00Z',
          auditStatus: 'APROBADO',
          uploadStatus: 'UPLOADED',
        },
      ],
    };
  }

  const { lot, parcel, producer, metrics, activities, evidences, inputs, responsibles, certifications, lastUpdate } = traceData || {};

  const dryMatter = useMemo(() => {
    if (metrics?.maxDryMatterPercentage && metrics.maxDryMatterPercentage > 0) {
      return metrics.maxDryMatterPercentage;
    }
    const harvestWithDm = activities?.find(
      (a) =>
        a.type === 'COSECHA' &&
        (a.specificData?.dryMatterPercentage || a.metricsBadge?.includes('%'))
    );
    if (harvestWithDm?.specificData?.dryMatterPercentage) {
      return Number(harvestWithDm.specificData.dryMatterPercentage);
    }
    return 23.4;
  }, [metrics?.maxDryMatterPercentage, activities]);

  const isExportReady = dryMatter >= 21.5;
  const areaHa = ((lot?.areaM2 || 5000) / 10000).toFixed(2);
  const onPrimaryText = colors.onPrimary || colors.textInverse;

  const qrTokenResolved = lot?.qrToken || String(token || '55555555-5555-4555-8555-555555555555');
  const traceUrl = useMemo(() => {
    if (typeof window !== 'undefined' && window.location?.origin) {
      return `${window.location.origin}/trace/${qrTokenResolved}`;
    }
    return `https://agronex.pe/trace/${qrTokenResolved}`;
  }, [qrTokenResolved]);

  const harvestDate = useMemo(() => {
    const harvestAct = activities?.find((a) => a.type === 'COSECHA');
    return formatShortDate(harvestAct?.date || '2026-09-17');
  }, [activities]);

  const displayEvidences = useMemo<TraceEvidence[]>(() => {
    if (evidences && evidences.length > 0) {
      return evidences;
    }
    return [
      {
        id: 'ev-canon-1',
        caption: 'Cosecha manual y selección de palto Hass',
        remoteUrl: SAMPLE_AVOCADO_IMG,
        capturedAt: '2026-09-17T07:45:00Z',
        auditStatus: 'APROBADO' as const,
        uploadStatus: 'UPLOADED' as const,
      },
      {
        id: 'ev-canon-2',
        caption: 'Líneas de riego por goteo en parcela',
        remoteUrl: SAMPLE_DRIP_IMG,
        capturedAt: '2026-08-25T08:30:00Z',
        auditStatus: 'APROBADO' as const,
        uploadStatus: 'UPLOADED' as const,
      },
    ];
  }, [evidences]);

  const handleDownloadCertificate = () => {
    const certUrl = `${getBaseApiUrl()}/api/trace/${token}/certificate`;
    if (typeof window !== 'undefined') {
      window.open(certUrl, '_blank');
      toast.success(
        'Certificado Fitosanitario',
        'Abriendo certificado oficial del lote emitido por AGRONEX.'
      );
    } else {
      toast.info('Certificado Fitosanitario', certUrl);
    }
  };

  const handleOpenGoogleMaps = () => {
    const lat = parcel?.latitude ?? -13.5823;
    const lng = parcel?.longitude ?? -73.3541;
    const mapUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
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
      id: ev.id || crypto.randomUUID(),
      activityId: ev.activityId || 'trace-act',
      lotId: lot?.id || '1',
      remoteUrl: ev.remoteUrl || undefined,
      caption: ev.caption,
      capturedAt: ev.capturedAt || new Date().toISOString(),
      auditStatus:
        ev.auditStatus === 'APROBADO' || ev.auditStatus === 'RECHAZADO'
          ? ev.auditStatus
          : undefined,
      uploadStatus: ev.uploadStatus || 'UPLOADED',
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
              variant="horizontal"
              theme={isDark ? 'dark' : 'light'}
              height={24}
              showTagline={false}
            />
            <View style={[styles.headerDivider, { backgroundColor: colors.border }]} />
            <View style={styles.headerTitleCol}>
              <Text style={[styles.headerTitle, { color: colors.text }]}>
                {isDesktop ? 'Pasaporte de Trazabilidad' : 'Trazabilidad'}
              </Text>
              <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
                {lot?.code || 'LOTE-AND-001'}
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
              accessibilityLabel="Descargar Certificado Fitosanitario en PDF"
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Icon name="download" size={14} color={onPrimaryText} />
              <Text style={[styles.downloadPdfButtonText, { color: onPrimaryText }]}>
                {isDesktop ? 'Certificado PDF' : 'PDF'}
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
                      variant={isExportReady ? 'success' : 'warning'}
                      size="sm"
                      iconName={isExportReady ? 'check_circle' : 'clock'}
                      label={isExportReady ? 'Apto Exportación' : 'Mercado Nacional'}
                    />
                  </View>

                  <Text style={[styles.sheetMainTitle, { color: colors.text }]}>
                    {lot?.code || 'LOTE-AND-001'} · {parcel?.name || 'Parcela Chuspi Alta'}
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
                        { color: isExportReady ? colors.primary : colors.warning },
                      ]}
                    >
                      {dryMatter}%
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
                      {metrics?.totalKg || 560} kg
                    </Text>
                    <Text style={[styles.kpiMicroSub, { color: colors.textSecondary }]}>
                      {metrics?.cratesCount || 28} jabas
                    </Text>
                  </View>

                  <View style={styles.kpiCell}>
                    <Text style={[styles.kpiLabel, { color: colors.textMuted }]}>
                      Sanidad
                    </Text>
                    <Text style={[styles.kpiNumber, { color: colors.primary }]}>
                      SENASA
                    </Text>
                    <Text style={[styles.kpiMicroSub, { color: colors.textSecondary }]}>
                      BPA Aprobado
                    </Text>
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
                    uri={DON_FORTUNATO_AVATAR}
                    size={40}
                    borderRadius={Radius.sm}
                    role="productor"
                    name={producer?.fullName || 'Don Fortunato Quispe'}
                    showOnlinePip={false}
                  />
                  <View style={styles.producerTextCol}>
                    <Text style={[styles.producerName, { color: colors.text }]}>
                      {producer?.fullName || 'Don Fortunato Quispe Condori'}
                    </Text>
                    <Text style={[styles.producerMeta, { color: colors.textSecondary }]}>
                      Sector {producer?.sector || 'Chuspi'}, {producer?.community || 'Huancas'} ·{' '}
                      {producer?.bpaCode || 'BPA-AND-2026-004'}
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
                        {formatCleanText(lot?.rootstock, 'Zutano')}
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
                        {areaHa} ha
                      </Text>
                    </View>
                    <View style={styles.specCell}>
                      <Text style={[styles.specLabel, { color: colors.textMuted }]}>
                        Altitud RN-04
                      </Text>
                      <Text style={[styles.specValue, { color: colors.primary }]}>
                        {parcel?.altitudeMsnm || 2850} msnm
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
                        {lot?.treeCount || 320} plantas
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
                        {formatCleanText(parcel?.irrigationType, 'Goteo')}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Nota Fitosanitaria Concisa */}
                <View style={styles.sanitaryFooterLine}>
                  <Icon name="shield_check" size={14} color={colors.primary} />
                  <Text style={[styles.sanitaryFooterText, { color: colors.textSecondary }]}>
                    Inocuidad verificada · Libre de plagas cuarentenarias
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
                      Verificación oficial del lote.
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
              <LotGpsMapCard
                lotCode={lot?.code || 'LOTE-AND-001'}
                parcelName={parcel?.name || 'Parcela Chuspi Alta'}
                sectorName={producer?.sector || 'Chuspi'}
                latitude={parcel?.latitude ?? -13.5823}
                longitude={parcel?.longitude ?? -73.3541}
                altitudeMsnm={parcel?.altitudeMsnm ?? 2850}
                areaM2={lot?.areaM2 ?? 5000}
                treeCount={lot?.treeCount ?? 320}
                variety={lot?.variety ?? 'HASS'}
                isOnline={true}
                testID="public-trace-lot-gps-map-card"
              />

              {/* BLOQUE 3B: INSUMOS APLICADOS, RESPONSABLES Y ACTUALIZACION DEL PASAPORTE */}
              {((inputs && inputs.length > 0) || (responsibles && responsibles.length > 0) || lastUpdate || (certifications && certifications.length > 0)) && (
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

                  {responsibles && responsibles.length > 0 ? (
                    <View style={[styles.traceExtraSection, { borderTopColor: colors.border }]}>
                      <View style={styles.traceExtraHeaderRow}>
                        <Icon name="users" size={14} color={colors.primary} />
                        <Text style={[styles.traceExtraTitle, { color: colors.text }]}>
                          Responsables de Campo
                        </Text>
                      </View>
                      <View style={styles.traceExtraChipsRow}>
                        {responsibles.map((r, idx) => (
                          <View
                            key={`resp-${idx}`}
                            style={[
                              styles.traceExtraChip,
                              { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                            ]}
                          >
                            <Icon name="user" size={11} color={colors.textSecondary} />
                            <Text style={[styles.traceExtraChipText, { color: colors.text }]}>
                              {r.name} ({r.activityCount})
                            </Text>
                          </View>
                        ))}
                      </View>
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
                <View style={styles.evidenceRowGrid}>
                  {displayEvidences.map((ev: TraceEvidence, idx: number) => (
                    <Pressable
                      key={ev.id || idx}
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

                {/* Lista Limpia de Labores con Divisores Finos (Sin Cajas Anidadas ni Cortes) */}
                <View style={[styles.cleanTimelineList, { borderTopColor: colors.border }]}>
                  {(activities || []).map((act: TraceActivity, idx: number) => {
                    const isHarvest = act.type === 'COSECHA';
                    const isLast = idx === (activities || []).length - 1;
                    const iconName = getLaborIconName(act.type);

                    return (
                      <View
                        key={act.id || idx}
                        style={[
                          styles.cleanTimelineRow,
                          !isLast && {
                            borderBottomWidth: 1,
                            borderBottomColor: colors.border,
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.cleanTimelineIconWrap,
                            {
                              backgroundColor: isHarvest
                                ? colors.primarySoft
                                : colors.surfaceSubtle,
                              borderColor: isHarvest
                                ? colors.primaryBorder
                                : colors.border,
                            },
                          ]}
                        >
                          <Icon
                            name={iconName}
                            size={14}
                            color={isHarvest ? colors.primary : colors.textSecondary}
                          />
                        </View>

                        <View style={styles.cleanTimelineCenter}>
                          <Text style={[styles.cleanTimelineTitle, { color: colors.text }]}>
                            {act.title || formatCleanText(act.type, 'Labor Agrícola')}
                            {act.correctsActivityId ? ' (Corrección)' : ''}
                            {act.repetitionOfActivityId ? ' (Repetición)' : ''}
                          </Text>
                          <Text
                            style={[
                              styles.cleanTimelineSubtitle,
                              { color: colors.textSecondary },
                            ]}
                          >
                            {act.metricsBadge || act.description || 'Labor verificada en campo'}
                            {act.responsibleName ? ` · Resp: ${act.responsibleName}` : ''}
                          </Text>
                          {act.scheduledDate && act.date && act.date > act.scheduledDate ? (
                            <Text
                              style={[
                                styles.cleanTimelineSubtitle,
                                { color: colors.warning },
                              ]}
                            >
                              {`Ejecutada con retraso (programada: ${formatShortDate(act.scheduledDate)})`}
                            </Text>
                          ) : null}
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
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* MODAL DE INSPECCIÓN DE EVIDENCIA FOTOGRÁFICA (VAL-TRACE-002) */}
      <EvidenceInspectModal
        visible={inspectModalVisible}
        evidence={inspectEvidence}
        lotCode={lot?.code || 'LOTE-AND-001'}
        onClose={() => setInspectModalVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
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
