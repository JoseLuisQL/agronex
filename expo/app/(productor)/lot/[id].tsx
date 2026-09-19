// expo/app/(productor)/lot/[id].tsx
// Detalle Agronómico de Lote de Palto Hass y Ficha de Trazabilidad QR

import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useApp } from '../../../src/context/AppProvider';
import { Colors } from '../../../src/theme/colors';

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
      <View style={styles.centerBox}>
        <Text style={styles.errorTitle}>Lote no encontrado</Text>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backBtnText}>Volver</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const openPublicTrace = () => {
    router.push(`/trace/${lot.qrToken}` as any);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Cabecera del Lote */}
      <View style={styles.headerCard}>
        <View style={styles.titleRow}>
          <Text style={styles.lotCode}>{lot.code}</Text>
          <View style={styles.statusBadge}>
            <Text style={styles.statusBadgeText}>{lot.status}</Text>
          </View>
        </View>
        <Text style={styles.parcelLocation}>
          Parcela: {parcel?.name || 'Sector Andarapa'} ({parcel?.altitudeMsnm || 2800} m s.n.m.)
        </Text>
      </View>

      {/* Ficha Técnica del Cultivo */}
      <View style={styles.specCard}>
        <Text style={styles.specTitle}>Ficha Técnica de Palto</Text>
        <View style={styles.specGrid}>
          <View style={styles.specItem}>
            <Text style={styles.specLabel}>Variedad</Text>
            <Text style={styles.specVal}>{lot.variety}</Text>
          </View>
          <View style={styles.specItem}>
            <Text style={styles.specLabel}>Portainjerto</Text>
            <Text style={styles.specVal}>{lot.rootstock}</Text>
          </View>
          <View style={styles.specItem}>
            <Text style={styles.specLabel}>N° de Árboles</Text>
            <Text style={styles.specVal}>{lot.treeCount}</Text>
          </View>
          <View style={styles.specItem}>
            <Text style={styles.specLabel}>Área Total</Text>
            <Text style={styles.specVal}>{lot.areaM2} m²</Text>
          </View>
          <View style={styles.specItem}>
            <Text style={styles.specLabel}>Año Plantación</Text>
            <Text style={styles.specVal}>{lot.yearPlanted}</Text>
          </View>
          <View style={styles.specItem}>
            <Text style={styles.specLabel}>Sistema de Riego</Text>
            <Text style={styles.specVal}>{parcel?.irrigationType || 'GOTEO'}</Text>
          </View>
        </View>
      </View>

      {/* Banner de Acceso Público QR */}
      <TouchableOpacity style={styles.qrBanner} onPress={openPublicTrace}>
        <Text style={styles.qrIcon}>📱</Text>
        <View style={styles.qrContent}>
          <Text style={styles.qrTitle}>Ficha de Trazabilidad QR Pública</Text>
          <Text style={styles.qrSubtitle}>
            Token inmutable: {lot.qrToken.substring(0, 18)}...
          </Text>
          <Text style={styles.qrAction}>Abrir portal del consumidor ➔</Text>
        </View>
      </TouchableOpacity>

      {/* Historial de Labores */}
      <Text style={styles.sectionTitle}>Labores Registradas ({activities.length})</Text>
      {activities.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>No hay labores registradas para este lote.</Text>
        </View>
      ) : (
        activities.map((act) => (
          <View key={act.id} style={styles.actCard}>
            <View style={styles.actHeader}>
              <Text style={styles.actType}>{act.type}</Text>
              <Text style={styles.actDate}>{act.date}</Text>
            </View>
            {act.description ? <Text style={styles.actDesc}>{act.description}</Text> : null}
            <Text style={styles.actDataPreview}>
              {JSON.stringify(act.specificData).substring(0, 80)}...
            </Text>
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
  centerBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.danger,
    marginBottom: 10,
  },
  backBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  backBtnText: {
    color: Colors.textInverse,
    fontWeight: '700',
  },
  headerCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lotCode: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.primary,
  },
  statusBadge: {
    backgroundColor: Colors.primaryMuted,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },
  parcelLocation: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  specCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  specTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 12,
  },
  specGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  specItem: {
    width: '46%',
    backgroundColor: Colors.cardSubtle,
    padding: 10,
    borderRadius: 8,
  },
  specLabel: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  specVal: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 2,
  },
  qrBanner: {
    backgroundColor: Colors.earthMuted,
    borderWidth: 1,
    borderColor: Colors.earthLight,
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  qrIcon: {
    fontSize: 32,
    marginRight: 12,
  },
  qrContent: {
    flex: 1,
  },
  qrTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.earth,
  },
  qrSubtitle: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  qrAction: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.info,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 10,
  },
  emptyCard: {
    backgroundColor: Colors.card,
    padding: 20,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyText: {
    fontSize: 13,
    color: Colors.textMuted,
  },
  actCard: {
    backgroundColor: Colors.card,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  actHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  actType: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.primary,
  },
  actDate: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  actDesc: {
    fontSize: 13,
    color: Colors.text,
    marginBottom: 4,
  },
  actDataPreview: {
    fontSize: 10,
    color: Colors.textMuted,
    fontFamily: 'monospace',
  },
});
