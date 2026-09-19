// expo/app/(admin)/research.tsx
// Módulo de Investigación Científica (Tesis Andarapa: Pretest/Posttest N=14 y SPSS)

import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { Colors } from '../../src/theme/colors';
import { apiRequest, getBaseApiUrl } from '../../src/api/client';

const SAMPLE_14_RESULTS = [
  { id: 1, dni: '20000001', name: 'Fortunato Quispe', viPre: 18, viPost: 45, vdPre: 19, vdPost: 47, sus: 85 },
  { id: 2, dni: '20000002', name: 'Benancio Alcarraz', viPre: 17, viPost: 44, vdPre: 18, vdPost: 46, sus: 82 },
  { id: 3, dni: '20000003', name: 'Saturnino Cárdenas', viPre: 19, viPost: 46, vdPre: 20, vdPost: 48, sus: 88 },
  { id: 4, dni: '20000004', name: 'Teófila Mendoza', viPre: 16, viPost: 42, vdPre: 17, vdPost: 44, sus: 80 },
  { id: 5, dni: '20000005', name: 'Celedonio Huamán', viPre: 20, viPost: 47, vdPre: 21, vdPost: 49, sus: 90 },
  { id: 6, dni: '20000006', name: 'Justina Vivanco', viPre: 18, viPost: 45, vdPre: 19, vdPost: 47, sus: 85 },
  { id: 7, dni: '20000007', name: 'Flabio Gómez', viPre: 15, viPost: 41, vdPre: 16, vdPost: 43, sus: 78 },
  { id: 8, dni: '20000008', name: 'Primitiva Carrasco', viPre: 19, viPost: 46, vdPre: 20, vdPost: 48, sus: 88 },
  { id: 9, dni: '20000009', name: 'Bonifacio Pillaca', viPre: 17, viPost: 43, vdPre: 18, vdPost: 45, sus: 80 },
  { id: 10, dni: '20000010', name: 'Herminia Gutiérrez', viPre: 18, viPost: 44, vdPre: 19, vdPost: 46, sus: 82 },
  { id: 11, dni: '20000011', name: 'Nemesio Sauñe', viPre: 20, viPost: 48, vdPre: 22, vdPost: 50, sus: 92 },
  { id: 12, dni: '20000012', name: 'Rosalía Yupanqui', viPre: 16, viPost: 42, vdPre: 17, vdPost: 44, sus: 80 },
  { id: 13, dni: '20000013', name: 'Wenceslao Cuadros', viPre: 19, viPost: 45, vdPre: 20, vdPost: 47, sus: 85 },
  { id: 14, dni: '20000014', name: 'Epifania Miranda', viPre: 17, viPost: 43, vdPre: 18, vdPost: 45, sus: 82 },
];

export default function ResearchScreen() {
  const [downloadMsg, setDownloadMsg] = useState<string | null>(null);

  const handleDownloadSyntax = () => {
    const url = `${getBaseApiUrl()}/api/export/spss/syntax`;
    if (typeof window !== 'undefined') {
      window.open(url, '_blank');
    }
    setDownloadMsg('Archivo descargado: agronex_analisis_spss.sps');
  };

  const handleDownloadData = () => {
    const url = `${getBaseApiUrl()}/api/export/spss/data`;
    if (typeof window !== 'undefined') {
      window.open(url, '_blank');
    }
    setDownloadMsg('Matriz descargada: agronex_matriz_datos.csv');
  };

  // Cálculos estadísticos descriptivos básicos
  const avgViPre = (SAMPLE_14_RESULTS.reduce((a, b) => a + b.viPre, 0) / 14).toFixed(1);
  const avgViPost = (SAMPLE_14_RESULTS.reduce((a, b) => a + b.viPost, 0) / 14).toFixed(1);
  const avgVdPre = (SAMPLE_14_RESULTS.reduce((a, b) => a + b.vdPre, 0) / 14).toFixed(1);
  const avgVdPost = (SAMPLE_14_RESULTS.reduce((a, b) => a + b.vdPost, 0) / 14).toFixed(1);
  const avgSus = (SAMPLE_14_RESULTS.reduce((a, b) => a + b.sus, 0) / 14).toFixed(1);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Matriz de Investigación Científica</Text>
      <Text style={styles.subtitle}>
        Tesis de Grado: Trazabilidad QR en la Gestión Agrícola de Palto Hass en Andarapa
      </Text>

      {downloadMsg && (
        <View style={styles.msgBadge}>
          <Text style={styles.msgText}>✅ {downloadMsg}</Text>
        </View>
      )}

      {/* Botones de Descarga SPSS y CSV */}
      <View style={styles.exportRow}>
        <TouchableOpacity style={styles.spssBtn} onPress={handleDownloadSyntax}>
          <Text style={styles.spssBtnIcon}>📜</Text>
          <Text style={styles.spssBtnText}>Descargar Sintaxis SPSS (.sps)</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.csvBtn} onPress={handleDownloadData}>
          <Text style={styles.spssBtnIcon}>📊</Text>
          <Text style={styles.spssBtnText}>Descargar Matriz CSV</Text>
        </TouchableOpacity>
      </View>

      {/* Resumen Comparativo Pretest vs Posttest */}
      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>Contraste de Medias (N = 14 Productores)</Text>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>VI: Sistema de Información QR</Text>
          <Text style={styles.statValues}>
            Pre: <Text style={styles.preVal}>{avgViPre}</Text> ➔ Post: <Text style={styles.postVal}>{avgViPost}</Text> (+{((Number(avgViPost) - Number(avgViPre)) / Number(avgViPre) * 100).toFixed(0)}%)
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>VD: Gestión Agrícola del Palto Hass</Text>
          <Text style={styles.statValues}>
            Pre: <Text style={styles.preVal}>{avgVdPre}</Text> ➔ Post: <Text style={styles.postVal}>{avgVdPost}</Text> (+{((Number(avgVdPost) - Number(avgVdPre)) / Number(avgVdPre) * 100).toFixed(0)}%)
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Escala de Usabilidad del Sistema (SUS)</Text>
          <Text style={styles.statValues}>
            Puntaje Medio: <Text style={styles.postVal}>{avgSus} / 100</Text> (Grado A - Excelente)
          </Text>
        </View>
      </View>

      {/* Tabla de Datos de la Muestra */}
      <Text style={styles.tableTitle}>Matriz de Productores de Muestra (N = 14)</Text>
      <View style={styles.tableContainer}>
        <View style={styles.tableHeader}>
          <Text style={[styles.th, { width: 30 }]}>#</Text>
          <Text style={[styles.th, { flex: 1 }]}>Productor</Text>
          <Text style={[styles.th, { width: 45 }]}>VI Pre</Text>
          <Text style={[styles.th, { width: 45 }]}>VI Post</Text>
          <Text style={[styles.th, { width: 45 }]}>VD Pre</Text>
          <Text style={[styles.th, { width: 45 }]}>VD Post</Text>
          <Text style={[styles.th, { width: 40 }]}>SUS</Text>
        </View>

        {SAMPLE_14_RESULTS.map((row) => (
          <View key={row.id} style={styles.tableRow}>
            <Text style={[styles.td, { width: 30 }]}>{row.id}</Text>
            <Text style={[styles.td, { flex: 1 }]} numberOfLines={1}>
              {row.name}
            </Text>
            <Text style={[styles.td, { width: 45, color: Colors.textMuted }]}>{row.viPre}</Text>
            <Text style={[styles.td, { width: 45, fontWeight: '700', color: Colors.primary }]}>{row.viPost}</Text>
            <Text style={[styles.td, { width: 45, color: Colors.textMuted }]}>{row.vdPre}</Text>
            <Text style={[styles.td, { width: 45, fontWeight: '700', color: Colors.primary }]}>{row.vdPost}</Text>
            <Text style={[styles.td, { width: 40, fontWeight: '700', color: Colors.earth }]}>{row.sus}</Text>
          </View>
        ))}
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
    paddingBottom: 40,
  },
  title: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 14,
  },
  msgBadge: {
    backgroundColor: Colors.successLight,
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  msgText: {
    color: Colors.success,
    fontWeight: '700',
    fontSize: 12,
  },
  exportRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  spssBtn: {
    flex: 1,
    backgroundColor: Colors.earth,
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  csvBtn: {
    flex: 1,
    backgroundColor: Colors.primary,
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  spssBtnIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  spssBtnText: {
    color: Colors.textInverse,
    fontSize: 11,
    fontWeight: '700',
  },
  summaryCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  summaryTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 12,
  },
  statRow: {
    marginBottom: 10,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '600',
    marginBottom: 2,
  },
  statValues: {
    fontSize: 13,
    color: Colors.text,
  },
  preVal: {
    color: Colors.danger,
    fontWeight: '700',
  },
  postVal: {
    color: Colors.primary,
    fontWeight: '800',
  },
  tableTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 10,
  },
  tableContainer: {
    backgroundColor: Colors.card,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: Colors.cardSubtle,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  th: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    alignItems: 'center',
  },
  td: {
    fontSize: 11,
    color: Colors.text,
    textAlign: 'center',
  },
});
