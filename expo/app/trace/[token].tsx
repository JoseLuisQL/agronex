// expo/app/trace/[token].tsx
// Portal Público de Trazabilidad QR (Acceso Libre para Consumidores Nacionales e Internacionales)

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Image,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Typography, Shadows } from '../../src/theme/tokens';
import { Card, Badge, Button } from '../../src/components';
import { apiRequest } from '../../src/api/client';

export default function PublicTraceScreen() {
  const { token } = useLocalSearchParams();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [traceData, setTraceData] = useState<any | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;

    let isMounted = true;
    (async () => {
      setLoading(true);
      const res = await apiRequest<{ ok: boolean; traceData: any }>(
        `/api/trace/${token}`
      );
      if (isMounted) {
        setLoading(false);
        if (res.ok && res.data?.traceData) {
          setTraceData(res.data.traceData);
        } else {
          setErrorMsg(res.error || 'Ficha de trazabilidad no encontrada');
        }
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [token]);

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Verificando trazabilidad oficial del lote...</Text>
        <Text style={styles.loadingSubtext}>Consultando libro de campo inmutable en Andarapa</Text>
      </View>
    );
  }

  if (errorMsg || !traceData) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorIcon}>⚠️</Text>
        <Text style={styles.errorTitle}>Lote No Encontrado</Text>
        <Text style={styles.errorDesc}>
          El código QR escaneado no corresponde a un lote activo en el valle de Andarapa o su ficha ha sido dada de baja.
        </Text>
        <Button
          title="Ir al Portal Principal"
          variant="primary"
          onPress={() => router.replace('/(auth)/login')}
          style={{ marginTop: Spacing.md }}
        />
      </View>
    );
  }

  const { lot, parcel, producer, metrics, activities, evidences } = traceData;

  return (
    <View style={styles.screen}>
      {/* Barra de Certificación Superior */}
      <View style={styles.topCertBar}>
        <View style={styles.certBrandRow}>
          <Text style={styles.certBrandEmoji}>🥑</Text>
          <Text style={styles.certBrandName}>AGRONEX</Text>
          <Text style={styles.certBrandPill}>CERTIFICADO OFICIAL</Text>
        </View>
        <Badge size="sm" variant="altitude" label={`${parcel.altitudeMsnm} msnm`} />
      </View>

      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.webWrapper}>
          {/* Hero del Lote */}
          <Card variant="highlight" style={styles.heroCard}>
            <View style={styles.heroBadgeRow}>
              <Badge size="sm" variant="harvest" label="PALTO HASS DE ALTURA" />
              <Badge size="sm" variant="success" icon="✓" label="ORIGEN CERTIFICADO" />
            </View>

            <Text style={styles.lotTitle}>{lot.code}</Text>
            <Text style={styles.originHeadline}>
              Valle de Andarapa • Andahuaylas, Apurímac, Perú
            </Text>

            <View style={styles.heroImageContainer}>
              <Image
                source={{
                  uri:
                    evidences?.[0]?.remoteUrl ||
                    'https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?w=800',
                }}
                style={styles.heroImage}
                resizeMode="cover"
              />
              <View style={styles.heroOverlayBadge}>
                <Text style={styles.heroOverlayText}>🌲 Parcela: {parcel.name}</Text>
              </View>
            </View>

            {/* Ficha Rápida del Origen */}
            <View style={styles.originGrid}>
              <View style={styles.originItem}>
                <Text style={styles.originLabel}>ALTITUD</Text>
                <Text style={styles.originVal}>🏔️ {parcel.altitudeMsnm} m s.n.m.</Text>
              </View>
              <View style={styles.originItem}>
                <Text style={styles.originLabel}>RIEGO</Text>
                <Text style={styles.originVal}>💧 {parcel.irrigationType}</Text>
              </View>
              <View style={styles.originItem}>
                <Text style={styles.originLabel}>PRODUCTOR</Text>
                <Text style={styles.originVal}>👨‍🌾 {producer.nameInitials} (Huancas)</Text>
              </View>
            </View>
          </Card>

          {/* Calidad de Exportación: Medidor de Materia Seca */}
          <Card variant="default" style={styles.qualityCard}>
            <View style={styles.qualityHeader}>
              <View>
                <Text style={styles.qualityTitle}>Control de Calidad en Cosecha</Text>
                <Text style={styles.qualitySub}>Porcentaje de Materia Seca (Dry Matter)</Text>
              </View>
              <Badge
                size="sm"
                variant={metrics.meetsExportStandard ? 'success' : 'warning'}
                label={metrics.meetsExportStandard ? 'Estándar Exportación Cumplido' : 'Consumo Nacional'}
              />
            </View>

            <View style={styles.meterContainer}>
              <View style={styles.meterValRow}>
                <Text style={styles.meterLargeNumber}>{metrics.maxDryMatterPercentage}%</Text>
                <Text style={styles.meterStandardLabel}>
                  Estándar mínimo internacional: <Text style={styles.bold}>21.5%</Text>
                </Text>
              </View>

              {/* Barra de Progreso Visual */}
              <View style={styles.progressBarBg}>
                <View
                  style={[
                    styles.progressBarFill,
                    { width: `${Math.min((metrics.maxDryMatterPercentage / 30) * 100, 100)}%` },
                  ]}
                />
              </View>
              <View style={styles.progressMarkers}>
                <Text style={styles.progressMarkerText}>18% (Verde)</Text>
                <Text style={styles.progressMarkerHighlight}>21.5% (Exportación)</Text>
                <Text style={styles.progressMarkerText}>28% (Óptimo)</Text>
              </View>
            </View>
          </Card>

          {/* Buenas Prácticas Agrícolas Certificadas */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Historial de Buenas Prácticas (BPA)</Text>
            <Text style={styles.sectionSub}>Registro cronológico auditado en campo</Text>
          </View>

          {activities && activities.length > 0 ? (
            activities.map((act: any) => (
              <Card key={act.id} style={styles.activityCard}>
                <View style={styles.activityTop}>
                  <View style={styles.actTypeBadgeRow}>
                    <Badge
                      size="sm"
                      variant={act.type === 'COSECHA' ? 'harvest' : 'neutral'}
                      label={act.type}
                    />
                    <Text style={styles.actDate}>📅 {act.date}</Text>
                  </View>
                  <Badge size="sm" variant="success" icon="✓" label="Auditado" />
                </View>

                {act.description ? (
                  <Text style={styles.actDesc}>{act.description}</Text>
                ) : null}

                {act.specificData?.dryMatterPercentage ? (
                  <View style={styles.actDataBox}>
                    <Text style={styles.actDataText}>
                      🥑 Materia Seca verificada: {act.specificData.dryMatterPercentage}%
                    </Text>
                  </View>
                ) : null}
              </Card>
            ))
          ) : (
            <Card style={styles.emptyCard}>
              <Text style={styles.emptyText}>No hay labores auditadas visibles.</Text>
            </Card>
          )}

          {/* Galería de Evidencias */}
          {evidences && evidences.length > 0 ? (
            <>
              <View style={[styles.sectionHeader, { marginTop: Spacing.md }]}>
                <Text style={styles.sectionTitle}>Evidencias Fotográficas de Campo</Text>
              </View>
              <View style={styles.evidencesRow}>
                {evidences.map((ev: any) => (
                  <Card key={ev.id} style={styles.evidenceCard}>
                    <Image
                      source={{ uri: ev.remoteUrl }}
                      style={styles.evidenceImg}
                      resizeMode="cover"
                    />
                    {ev.caption ? (
                      <Text style={styles.evidenceCap} numberOfLines={2}>{ev.caption}</Text>
                    ) : null}
                  </Card>
                ))}
              </View>
            </>
          ) : null}

          {/* Sello de Autenticidad */}
          <View style={styles.sealBox}>
            <Text style={styles.sealIcon}>🛡️</Text>
            <Text style={styles.sealTitle}>Certificación Inmutable AGRONEX</Text>
            <Text style={styles.sealText}>
              Este producto cuenta con trazabilidad digital respaldada en el sistema AGRONEX para la Asociación de Productores de Palto Hass de Andarapa, Apurímac, Perú.
            </Text>
          </View>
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
  topCertBar: {
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  certBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  certBrandEmoji: {
    fontSize: 20,
  },
  certBrandName: {
    ...Typography.title3,
    fontWeight: '800',
    color: Colors.primary,
    letterSpacing: 0.5,
  },
  certBrandPill: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.primaryDark,
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.sm,
    letterSpacing: 0.5,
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
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    backgroundColor: Colors.background,
  },
  loadingText: {
    ...Typography.title3,
    color: Colors.text,
    marginTop: Spacing.md,
  },
  loadingSubtext: {
    ...Typography.bodySmall,
    color: Colors.textMuted,
    marginTop: 4,
  },
  errorIcon: {
    fontSize: 48,
    marginBottom: Spacing.sm,
  },
  errorTitle: {
    ...Typography.title2,
    color: Colors.text,
  },
  errorDesc: {
    ...Typography.body,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 4,
    maxWidth: 320,
  },
  heroCard: {
    marginBottom: Spacing.md,
  },
  heroBadgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  lotTitle: {
    ...Typography.hero,
    color: Colors.primaryDark,
    fontWeight: '800',
  },
  originHeadline: {
    ...Typography.body,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
  },
  heroImageContainer: {
    borderRadius: Radius.md,
    overflow: 'hidden',
    position: 'relative',
    marginVertical: Spacing.xs,
  },
  heroImage: {
    width: '100%',
    height: 200,
    backgroundColor: Colors.surfaceSubtle,
  },
  heroOverlayBadge: {
    position: 'absolute',
    bottom: Spacing.sm,
    left: Spacing.sm,
    backgroundColor: 'rgba(10, 36, 20, 0.75)',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  heroOverlayText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  originGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radius.sm,
    padding: Spacing.sm,
    marginTop: Spacing.sm,
  },
  originItem: {
    flex: 1,
  },
  originLabel: {
    fontSize: 8,
    fontWeight: '700',
    color: Colors.textMuted,
    textTransform: 'uppercase',
  },
  originVal: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 2,
  },
  qualityCard: {
    marginBottom: Spacing.md,
  },
  qualityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.sm,
  },
  qualityTitle: {
    ...Typography.title3,
    color: Colors.text,
  },
  qualitySub: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  meterContainer: {
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  meterValRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: Spacing.xs,
  },
  meterLargeNumber: {
    ...Typography.hero,
    fontSize: 36,
    color: Colors.primaryDark,
    fontWeight: '800',
  },
  meterStandardLabel: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
  },
  bold: {
    fontWeight: '800',
    color: Colors.text,
  },
  progressBarBg: {
    height: 12,
    backgroundColor: '#E2E8E4',
    borderRadius: Radius.full,
    overflow: 'hidden',
    marginVertical: Spacing.xs,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: Colors.success,
    borderRadius: Radius.full,
  },
  progressMarkers: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressMarkerText: {
    fontSize: 10,
    color: Colors.textMuted,
  },
  progressMarkerHighlight: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  sectionHeader: {
    marginVertical: Spacing.sm,
  },
  sectionTitle: {
    ...Typography.title2,
    color: Colors.text,
  },
  sectionSub: {
    ...Typography.bodySmall,
    color: Colors.textMuted,
  },
  activityCard: {
    marginBottom: Spacing.sm,
  },
  activityTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  actTypeBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  actDate: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  actDesc: {
    ...Typography.body,
    color: Colors.text,
    marginVertical: 2,
  },
  actDataBox: {
    backgroundColor: Colors.tertiarySoft,
    padding: Spacing.xs + 2,
    borderRadius: Radius.sm,
    marginTop: 4,
  },
  actDataText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.tertiaryDark,
  },
  emptyCard: {
    padding: Spacing.lg,
    alignItems: 'center',
  },
  emptyText: {
    ...Typography.bodySmall,
    color: Colors.textMuted,
  },
  evidencesRow: {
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
  evidenceImg: {
    width: '100%',
    height: 140,
    backgroundColor: Colors.surfaceSubtle,
  },
  evidenceCap: {
    padding: Spacing.xs + 2,
    fontSize: 11,
    color: Colors.textSecondary,
  },
  sealBox: {
    alignItems: 'center',
    padding: Spacing.lg,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    marginVertical: Spacing.lg,
  },
  sealIcon: {
    fontSize: 32,
    marginBottom: Spacing.xs,
  },
  sealTitle: {
    ...Typography.title3,
    color: Colors.primaryDark,
    fontWeight: '800',
  },
  sealText: {
    fontSize: 11,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 16,
  },
});
