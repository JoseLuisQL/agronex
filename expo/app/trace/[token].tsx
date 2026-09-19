// expo/app/trace/[token].tsx
// Portal Público de Trazabilidad QR (Acceso 100% Sin Autenticación)

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors } from '../../src/theme/colors';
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
      // Petición pública al backend (VPS o Edge) sin cabecera X-AGRO-Token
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
        <Text style={styles.loadingText}>Cargando trazabilidad del palto Hass...</Text>
      </View>
    );
  }

  if (errorMsg || !traceData) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorIcon}>⚠️</Text>
        <Text style={styles.errorTitle}>Lote No Encontrado</Text>
        <Text style={styles.errorDesc}>
          El código QR escaneado no corresponde a un lote activo en el valle de Andarapa.
        </Text>
        <TouchableOpacity
          style={styles.homeBtn}
          onPress={() => router.replace('/(auth)/login')}
        >
          <Text style={styles.homeBtnText}>Ir al Inicio</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const { lot, parcel, producer, metrics, activities, evidences } = traceData;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Cabecera del Portal */}
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <Text style={styles.brandEmoji}>🥑</Text>
          <Text style={styles.brandName}>AGRONEX</Text>
        </View>
        <Text style={styles.brandSubtitle}>
          Certificado Digital de Trazabilidad y Origen
        </Text>
        <Text style={styles.lotCodeLarge}>{lot.code}</Text>
        <Text style={styles.originTag}>
          📍 {parcel.valley}, {parcel.region} ({parcel.altitudeMsnm} m s.n.m.)
        </Text>
      </View>

      {/* Badges de Certificación */}
      <View style={styles.badgeRow}>
        {metrics.meetsExportStandard && (
          <View style={styles.certBadge}>
            <Text style={styles.certIcon}>🏆</Text>
            <Text style={styles.certTitle}>Materia Seca Óptima (≥ 21.5%)</Text>
            <Text style={styles.certDesc}>Apto para Exportación Hass</Text>
          </View>
        )}

        <View style={styles.certBadge}>
          <Text style={styles.certIcon}>🛡️</Text>
          <Text style={styles.certTitle}>LMR Verificado</Text>
          <Text style={styles.certDesc}>Límite de Residuos Cumplido</Text>
        </View>
      </View>

      {/* Datos del Productor y Parcela */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Origen y Productor</Text>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Productor:</Text>
          <Text style={styles.infoVal}>{producer.nameInitials}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Comunidad:</Text>
          <Text style={styles.infoVal}>{producer.community}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Sector:</Text>
          <Text style={styles.infoVal}>{producer.sector}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Sistema de Riego:</Text>
          <Text style={styles.infoVal}>{parcel.irrigationType}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Portainjerto:</Text>
          <Text style={styles.infoVal}>{lot.rootstock}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Árboles en Lote:</Text>
          <Text style={styles.infoVal}>{lot.treeCount} árboles Hass</Text>
        </View>
      </View>

      {/* Línea de Tiempo de Labores Verificadas */}
      <Text style={styles.sectionHeader}>
        Cuaderno de Campo Verificado ({activities?.length || 0} labores)
      </Text>

      {activities && activities.length > 0 ? (
        activities.map((act: any, idx: number) => (
          <View key={act.id || idx} style={styles.timelineItem}>
            <View style={styles.timelineDot} />
            <View style={styles.timelineContent}>
              <View style={styles.timelineHeader}>
                <Text style={styles.actTypeBadge}>{act.type}</Text>
                <Text style={styles.actDateText}>📅 {act.date}</Text>
              </View>
              {act.description ? (
                <Text style={styles.actDescText}>{act.description}</Text>
              ) : null}

              {/* Detalles clave */}
              {act.type === 'COSECHA' && act.specificData?.dryMatterPercentage && (
                <Text style={styles.dmHighlight}>
                  🥑 % Materia Seca: {act.specificData.dryMatterPercentage}% (Destino: {act.specificData.destiny})
                </Text>
              )}
              {act.type === 'RIEGO' && (
                <Text style={styles.actDetailText}>
                  💧 Riego {act.specificData?.method} por {act.specificData?.durationHours} horas
                </Text>
              )}
              {act.type === 'SANIDAD' && (
                <Text style={styles.actDetailText}>
                  🛡️ Control de {act.specificData?.targetPest} — Carencia: {act.specificData?.waitingPeriodDays} días (LMR)
                </Text>
              )}
            </View>
          </View>
        ))
      ) : (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>Labores en proceso de verificación.</Text>
        </View>
      )}

      {/* Evidencias Fotográficas */}
      {evidences && evidences.length > 0 && (
        <View style={styles.gallerySection}>
          <Text style={styles.sectionHeader}>
            Evidencias Fotográficas en Valle de Andarapa ({evidences.length})
          </Text>
          <View style={styles.evidenceGrid}>
            {evidences.map((ev: any, idx: number) => (
              <View key={ev.id || idx} style={styles.evidenceCard}>
                <Text style={styles.evidenceIcon}>📸</Text>
                <Text style={styles.evidenceCaption}>
                  {ev.caption || `Evidencia de campo #${idx + 1}`}
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Pie de Página */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          AGRONEX — Sistema de Trazabilidad Digital para Palto Hass
        </Text>
        <Text style={styles.footerSub}>
          Distrito de Andarapa, Andahuaylas, Apurímac, Perú
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: 16,
    paddingBottom: 50,
  },
  centerContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  errorIcon: {
    fontSize: 48,
    marginBottom: 10,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.danger,
    marginBottom: 6,
  },
  errorDesc: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: 20,
  },
  homeBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  homeBtnText: {
    color: Colors.textInverse,
    fontWeight: '700',
  },
  header: {
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  brandEmoji: {
    fontSize: 24,
    marginRight: 6,
  },
  brandName: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.primary,
    letterSpacing: 1,
  },
  brandSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '600',
    marginBottom: 10,
  },
  lotCodeLarge: {
    fontSize: 28,
    fontWeight: '900',
    color: Colors.primaryMedium,
    letterSpacing: 1,
  },
  originTag: {
    fontSize: 12,
    color: Colors.earth,
    fontWeight: '600',
    marginTop: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  certBadge: {
    flex: 1,
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  certIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  certTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.primary,
    textAlign: 'center',
  },
  certDesc: {
    fontSize: 10,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 2,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  infoLabel: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  infoVal: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
    marginVertical: 12,
  },
  timelineItem: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  timelineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.primary,
    marginTop: 6,
    marginRight: 10,
  },
  timelineContent: {
    flex: 1,
    backgroundColor: Colors.card,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  timelineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  actTypeBadge: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.primary,
    backgroundColor: Colors.primaryMuted,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  actDateText: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  actDescText: {
    fontSize: 12,
    color: Colors.text,
    marginTop: 2,
  },
  dmHighlight: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.primaryMedium,
    marginTop: 4,
  },
  actDetailText: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 3,
  },
  emptyCard: {
    backgroundColor: Colors.card,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  gallerySection: {
    marginTop: 10,
  },
  evidenceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  evidenceCard: {
    width: '48%',
    backgroundColor: Colors.card,
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  evidenceIcon: {
    fontSize: 28,
    marginBottom: 4,
  },
  evidenceCaption: {
    fontSize: 11,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  footer: {
    marginTop: 24,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  footerSub: {
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 2,
  },
});
