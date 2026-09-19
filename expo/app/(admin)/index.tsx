// expo/app/(admin)/index.tsx
// Panel de Control Global del Administrador e Investigador

import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';

export default function AdminDashboard() {
  const router = useRouter();
  const { snapshot } = useApp();

  const producers = snapshot?.producers || [];
  const parcels = snapshot?.parcels || [];
  const lots = snapshot?.lots || [];
  const activities = snapshot?.activities || [];

  const totalAreaM2 = lots.reduce((acc, l) => acc + (Number(l.areaM2) || 0), 0);
  const totalTrees = lots.reduce((acc, l) => acc + (Number(l.treeCount) || 0), 0);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Panel de Control Agronómico</Text>
      <Text style={styles.subtitle}>
        Monitoreo Integral de Palto Hass en Andarapa (Apurímac)
      </Text>

      {/* Grid de Métricas Principales */}
      <View style={styles.grid}>
        <View style={styles.card}>
          <Text style={styles.cardVal}>{producers.length}</Text>
          <Text style={styles.cardLabel}>Productores Padrón</Text>
          <Text style={styles.cardNote}>Muestra N=14 / Población N=60</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardVal}>{parcels.length}</Text>
          <Text style={styles.cardLabel}>Parcelas Georreferenciadas</Text>
          <Text style={styles.cardNote}>2,000 - 3,800 m s.n.m.</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardVal}>{lots.length}</Text>
          <Text style={styles.cardLabel}>Lotes con Código QR</Text>
          <Text style={styles.cardNote}>100% Variedad Hass</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardVal}>{totalTrees}</Text>
          <Text style={styles.cardLabel}>Árboles de Palto</Text>
          <Text style={styles.cardNote}>{(totalAreaM2 / 10000).toFixed(1)} Hectáreas</Text>
        </View>
      </View>

      {/* Tarjeta de Tesis y SPSS */}
      <View style={styles.researchCard}>
        <View style={styles.researchCardHeader}>
          <Text style={styles.researchIcon}>🔬</Text>
          <View style={styles.researchContent}>
            <Text style={styles.researchTitle}>Módulo de Investigación Científica</Text>
            <Text style={styles.researchSubtitle}>
              Prueba T de Student para Muestras Relacionadas (Pretest vs Posttest)
            </Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.researchBtn}
          onPress={() => router.push('/(admin)/research')}
        >
          <Text style={styles.researchBtnText}>Abrir Módulo de Tesis y Descargar SPSS ➔</Text>
        </TouchableOpacity>
      </View>

      {/* Acciones Rápidas */}
      <Text style={styles.sectionTitle}>Gestión de Cadena de Valor</Text>
      <View style={styles.actionRow}>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => router.push('/(admin)/producers')}
        >
          <Text style={styles.actionBtnIcon}>👥</Text>
          <Text style={styles.actionBtnTitle}>Padrón de Productores</Text>
          <Text style={styles.actionBtnDesc}>14 productores de muestra experimental</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => router.push('/(admin)/lots')}
        >
          <Text style={styles.actionBtnIcon}>🥑</Text>
          <Text style={styles.actionBtnTitle}>Lotes y Códigos QR</Text>
          <Text style={styles.actionBtnDesc}>Generación de fichas públicas</Text>
        </TouchableOpacity>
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
    fontSize: 22,
    fontWeight: '900',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 16,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  card: {
    width: '48%',
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardVal: {
    fontSize: 24,
    fontWeight: '900',
    color: Colors.primary,
  },
  cardLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 2,
  },
  cardNote: {
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 4,
  },
  researchCard: {
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 16,
    borderLeftWidth: 5,
    borderLeftColor: Colors.earth,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 20,
  },
  researchCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  researchIcon: {
    fontSize: 28,
    marginRight: 12,
  },
  researchContent: {
    flex: 1,
  },
  researchTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.earth,
  },
  researchSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  researchBtn: {
    backgroundColor: Colors.earth,
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  researchBtnText: {
    color: Colors.textInverse,
    fontSize: 13,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 12,
  },
  actionRow: {
    gap: 10,
  },
  actionBtn: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  actionBtnIcon: {
    fontSize: 22,
    marginBottom: 6,
  },
  actionBtnTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.primary,
  },
  actionBtnDesc: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
});
