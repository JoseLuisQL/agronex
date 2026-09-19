// expo/app/(productor)/index.tsx
// Dashboard Principal del Productor Agrícola

import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  FlatList,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';

export default function ProductorDashboard() {
  const router = useRouter();
  const { snapshot, outbox } = useApp();

  const producer = snapshot?.producers[0];
  const parcels = snapshot?.parcels || [];
  const lots = snapshot?.lots || [];
  const activities = snapshot?.activities || [];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Tarjeta de Productor y Ubicación */}
      <View style={styles.welcomeCard}>
        <Text style={styles.communityTag}>
          📍 Comunidad: {producer?.community || 'Huancas'} — Sector: {producer?.sector || 'Chuspi'}
        </Text>
        <Text style={styles.welcomeTitle}>
          {producer?.fullName || 'Productor Agrícola'}
        </Text>
        <Text style={styles.dniSubtitle}>DNI: {producer?.dni || '20000002'}</Text>
      </View>

      {/* Métricas Resumen */}
      <View style={styles.metricsRow}>
        <View style={styles.metricBox}>
          <Text style={styles.metricVal}>{parcels.length}</Text>
          <Text style={styles.metricLabel}>Parcelas</Text>
        </View>
        <View style={styles.metricBox}>
          <Text style={styles.metricVal}>{lots.length}</Text>
          <Text style={styles.metricLabel}>Lotes Hass</Text>
        </View>
        <View style={styles.metricBox}>
          <Text style={styles.metricVal}>{activities.length}</Text>
          <Text style={styles.metricLabel}>Labores</Text>
        </View>
        <View style={[styles.metricBox, outbox.length > 0 && styles.metricBoxPending]}>
          <Text style={styles.metricVal}>{outbox.length}</Text>
          <Text style={styles.metricLabel}>En Outbox</Text>
        </View>
      </View>

      {/* Botón de Acción Rápida: Registrar Labor */}
      <TouchableOpacity
        style={styles.recordBtn}
        onPress={() => router.push('/(productor)/register-activity')}
      >
        <Text style={styles.recordBtnIcon}>📝</Text>
        <View style={styles.recordBtnContent}>
          <Text style={styles.recordBtnTitle}>Registrar Labor en Campo</Text>
          <Text style={styles.recordBtnSubtitle}>
            Riego, Cosecha, Poda, Fertilizaciones (0 ms offline)
          </Text>
        </View>
      </TouchableOpacity>

      {/* Sección Mis Lotes de Palto Hass */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Mis Lotes de Palto Hass</Text>
        <Text style={styles.sectionCounter}>{lots.length} lotes registrados</Text>
      </View>

      {lots.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>No hay lotes asignados a este productor.</Text>
        </View>
      ) : (
        lots.map((lot) => (
          <TouchableOpacity
            key={lot.id}
            style={styles.lotCard}
            onPress={() => router.push(`/(productor)/lot/${lot.id}` as any)}
          >
            <View style={styles.lotCardHeader}>
              <Text style={styles.lotCode}>{lot.code}</Text>
              <View style={styles.varietyBadge}>
                <Text style={styles.varietyBadgeText}>Variedad {lot.variety}</Text>
              </View>
            </View>
            <Text style={styles.lotDetails}>
              🌱 {lot.treeCount} árboles | Portainjerto: {lot.rootstock}
            </Text>
            <Text style={styles.lotDetails}>
              📐 Área: {lot.areaM2} m² | Año de Plantación: {lot.yearPlanted}
            </Text>
            <View style={styles.lotFooter}>
              <Text style={styles.qrLinkText}>Ver Ficha de Trazabilidad QR ➔</Text>
            </View>
          </TouchableOpacity>
        ))
      )}

      {/* Sección Actividades Recientes */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Historial Reciente de Labores</Text>
        <Text style={styles.sectionCounter}>{activities.length} labores</Text>
      </View>

      {activities.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>
            Aún no has registrado labores en el cuaderno de campo.
          </Text>
        </View>
      ) : (
        activities.slice(0, 5).map((act) => (
          <View key={act.id} style={styles.actCard}>
            <View style={styles.actCardHeader}>
              <Text style={styles.actTypeBadge}>{act.type}</Text>
              <Text style={styles.actDate}>📅 {act.date}</Text>
            </View>
            {act.description ? (
              <Text style={styles.actDesc}>{act.description}</Text>
            ) : null}
            {act.evidenceCount > 0 ? (
              <Text style={styles.actEvidence}>📷 {act.evidenceCount} foto(s) adjunta(s)</Text>
            ) : null}
          </View>
        ))
      )}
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
    paddingBottom: 40,
  },
  welcomeCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderLeftWidth: 5,
    borderLeftColor: Colors.primary,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  communityTag: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.earth,
    marginBottom: 4,
  },
  welcomeTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
  },
  dniSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  metricBox: {
    flex: 1,
    backgroundColor: Colors.card,
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  metricBoxPending: {
    borderColor: Colors.warning,
    backgroundColor: Colors.warningLight,
  },
  metricVal: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.primary,
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginTop: 2,
  },
  recordBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  recordBtnIcon: {
    fontSize: 28,
    marginRight: 14,
  },
  recordBtnContent: {
    flex: 1,
  },
  recordBtnTitle: {
    color: Colors.textInverse,
    fontSize: 16,
    fontWeight: '800',
  },
  recordBtnSubtitle: {
    color: Colors.pulpLight,
    fontSize: 12,
    marginTop: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    marginTop: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  sectionCounter: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  emptyCard: {
    backgroundColor: Colors.card,
    borderRadius: 10,
    padding: 20,
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyText: {
    fontSize: 13,
    color: Colors.textMuted,
    fontStyle: 'italic',
  },
  lotCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  lotCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  lotCode: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.primary,
  },
  varietyBadge: {
    backgroundColor: Colors.primaryMuted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  varietyBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },
  lotDetails: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  lotFooter: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  qrLinkText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.info,
  },
  actCard: {
    backgroundColor: Colors.card,
    borderRadius: 10,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  actCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  actTypeBadge: {
    backgroundColor: Colors.earthMuted,
    color: Colors.earth,
    fontWeight: '800',
    fontSize: 11,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  actDate: {
    fontSize: 12,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  actDesc: {
    fontSize: 13,
    color: Colors.text,
    marginBottom: 4,
  },
  actEvidence: {
    fontSize: 11,
    color: Colors.primaryMedium,
    fontWeight: '700',
  },
});
