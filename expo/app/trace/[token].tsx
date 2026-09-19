// expo/app/trace/[token].tsx
// Portal Público de Trazabilidad QR (Acceso Libre para Consumidores Nacionales e Internacionales)
// Basado en el diseño exacto de Stitch MCP (Screen 97a18ccfe9a442038cf1a2e3b4c30b15)
// REGLA: Cero emojis. Iconografía vectorial estricta con MaterialIcons.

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
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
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
        <MaterialIcons name="error-outline" size={48} color="#BA1A1A" style={{ marginBottom: Spacing.sm }} />
        <Text style={styles.errorTitle}>Lote No Encontrado</Text>
        <Text style={styles.errorDesc}>
          El código QR escaneado no corresponde a un lote activo en el valle de Andarapa o su ficha ha sido dada de baja.
        </Text>
        <Button
          title="Ir al Portal Principal"
          variant="primary"
          iconName="home"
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
          <MaterialIcons name="eco" size={22} color={Colors.primary} />
          <Text style={styles.certBrandName}>AGRONEX</Text>
          <Text style={styles.certBrandPill}>CERTIFICADO OFICIAL</Text>
        </View>
        <Badge size="sm" variant="altitude" iconName="terrain" label={`${parcel.altitudeMsnm} msnm`} />
      </View>

      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.webWrapper}>
          {/* Hero del Lote */}
          <Card variant="highlight" style={styles.heroCard}>
            <View style={styles.heroBadgeRow}>
              <Badge size="sm" variant="harvest" iconName="shopping-basket" label="PALTO HASS DE ALTURA" />
              <Badge size="sm" variant="success" iconName="verified" label="ORIGEN CERTIFICADO" />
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
                <MaterialIcons name="landscape" size={14} color="#A9FFBC" style={{ marginRight: 4 }} />
                <Text style={styles.heroOverlayText}>Parcela: {parcel.name}</Text>
              </View>
            </View>

            {/* Ficha Rápida del Origen */}
            <View style={styles.originGrid}>
              <View style={styles.originItem}>
                <Text style={styles.originLabel}>ALTITUD</Text>
                <View style={styles.originValRow}>
                  <MaterialIcons name="terrain" size={13} color={Colors.primary} style={{ marginRight: 2 }} />
                  <Text style={styles.originVal}>{parcel.altitudeMsnm} m s.n.m.</Text>
                </View>
              </View>
              <View style={styles.originItem}>
                <Text style={styles.originLabel}>RIEGO</Text>
                <View style={styles.originValRow}>
                  <MaterialIcons name="water-drop" size={13} color={Colors.primary} style={{ marginRight: 2 }} />
                  <Text style={styles.originVal}>{parcel.irrigationType}</Text>
                </View>
              </View>
              <View style={styles.originItem}>
                <Text style={styles.originLabel}>PRODUCTOR</Text>
                <View style={styles.originValRow}>
                  <MaterialIcons name="person" size={13} color={Colors.primary} style={{ marginRight: 2 }} />
                  <Text style={styles.originVal}>{producer.nameInitials} (Huancas)</Text>
                </View>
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
                iconName={metrics.meetsExportStandard ? 'verified' : 'warning'}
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
                    <View style={styles.dateRow}>
                      <MaterialIcons name="schedule" size={12} color={Colors.textMuted} style={{ marginRight: 3 }} />
                      <Text style={styles.actDate}>{act.date}</Text>
                    </View>
                  </View>
                  <Badge size="sm" variant="success" iconName="verified" label="Auditado" />
                </View>

                {act.description ? (
                  <Text style={styles.actDesc}>{act.description}</Text>
                ) : null}

                {act.specificData?.dryMatterPercentage ? (
                  <View style={styles.actDataBox}>
                    <View style={styles.actDataHeader}>
                      <MaterialIcons name="analytics" size={14} color={Colors.tertiaryDark} style={{ marginRight: 4 }} />
                      <Text style={styles.actDataText}>
                        Materia Seca verificada: {act.specificData.dryMatterPercentage}%
                      </Text>
                    </View>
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
            <MaterialIcons name="verified" size={40} color={Colors.primary} style={{ marginBottom: Spacing.xs }} />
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
    backgroundColor: '#F7F9F8',
  },
  topCertBar: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8E4',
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
  certBrandName: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.primary,
    letterSpacing: 0.5,
  },
  certBrandPill: {
    fontSize: 9,
    fontWeight: '800',
    color: '#005F2F',
    backgroundColor: '#D7F6DC',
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
    paddingBottom: 40,
  },
  webWrapper: {
    width: '100%',
    maxWidth: 680,
    gap: Spacing.md,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    backgroundColor: '#F7F9F8',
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
    marginBottom: Spacing.xs,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#187A41',
  },
  heroBadgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  lotTitle: {
    fontSize: 26,
    color: '#005F2F',
    fontWeight: '900',
  },
  originHeadline: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3F4940',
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
    backgroundColor: '#F0F5EF',
  },
  heroOverlayBadge: {
    position: 'absolute',
    bottom: Spacing.sm,
    left: Spacing.sm,
    backgroundColor: 'rgba(6, 32, 17, 0.85)',
    flexDirection: 'row',
    alignItems: 'center',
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
    backgroundColor: '#F0F5EF',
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
    color: '#6F7A6F',
    textTransform: 'uppercase',
  },
  originValRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  originVal: {
    fontSize: 11,
    fontWeight: '700',
    color: '#062011',
  },
  qualityCard: {
    marginBottom: Spacing.xs,
    backgroundColor: '#FFFFFF',
  },
  qualityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.sm,
  },
  qualityTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#062011',
  },
  qualitySub: {
    fontSize: 12,
    color: '#6F7A6F',
  },
  meterContainer: {
    backgroundColor: '#F0F5EF',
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
    fontSize: 36,
    color: '#005F2F',
    fontWeight: '900',
  },
  meterStandardLabel: {
    fontSize: 12,
    color: '#3F4940',
  },
  bold: {
    fontWeight: '800',
    color: '#062011',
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
    backgroundColor: '#005F2F',
    borderRadius: Radius.full,
  },
  progressMarkers: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressMarkerText: {
    fontSize: 10,
    color: '#6F7A6F',
  },
  progressMarkerHighlight: {
    fontSize: 10,
    fontWeight: '700',
    color: '#005F2F',
  },
  sectionHeader: {
    marginVertical: Spacing.xs,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#062011',
  },
  sectionSub: {
    fontSize: 12,
    color: '#6F7A6F',
  },
  activityCard: {
    marginBottom: Spacing.sm,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8E4',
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
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actDate: {
    fontSize: 11,
    color: '#6F7A6F',
  },
  actDesc: {
    fontSize: 13,
    color: '#3F4940',
    marginVertical: 2,
  },
  actDataBox: {
    backgroundColor: '#FFE8D8',
    padding: Spacing.xs + 2,
    borderRadius: Radius.sm,
    marginTop: 4,
    alignSelf: 'flex-start',
  },
  actDataHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actDataText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#7F4300',
  },
  emptyCard: {
    padding: Spacing.lg,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  emptyText: {
    fontSize: 12,
    color: '#6F7A6F',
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
    backgroundColor: '#FFFFFF',
  },
  evidenceImg: {
    width: '100%',
    height: 140,
    backgroundColor: '#F0F5EF',
  },
  evidenceCap: {
    padding: Spacing.xs + 2,
    fontSize: 11,
    color: '#3F4940',
  },
  sealBox: {
    alignItems: 'center',
    padding: Spacing.lg,
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    borderWidth: 2,
    borderColor: '#187A41',
    marginVertical: Spacing.md,
    ...Shadows.card,
  },
  sealTitle: {
    fontSize: 16,
    color: '#005F2F',
    fontWeight: '800',
  },
  sealText: {
    fontSize: 11,
    color: '#6F7A6F',
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 16,
  },
});
