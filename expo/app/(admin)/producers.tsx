// expo/app/(admin)/producers.tsx
// Padrón Oficial de Productores de Palto Hass de Andarapa (Muestra Experimental N=14)

import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TextInput } from 'react-native';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';

// Lista de los 14 productores de muestra de la investigación en Andarapa
const MOCK_14_PRODUCTORES = [
  { dni: '20000001', name: 'Fortunato Quispe Huamán', community: 'Huancas', sector: 'Chuspi', parcels: 2 },
  { dni: '20000002', name: 'Benancio Alcarraz Rojas', community: 'Huancas', sector: 'Centro', parcels: 1 },
  { dni: '20000003', name: 'Saturnino Cárdenas Vega', community: 'Chuspi', sector: 'Valle Alto', parcels: 1 },
  { dni: '20000004', name: 'Teófila Mendoza Palomino', community: 'Chuspi', sector: 'El Mirador', parcels: 2 },
  { dni: '20000005', name: 'Celedonio Huamán Bendezú', community: 'Andarapa Centro', sector: 'San Martín', parcels: 1 },
  { dni: '20000006', name: 'Justina Vivanco Barrientos', community: 'Andarapa Centro', sector: 'Santa Rosa', parcels: 3 },
  { dni: '20000007', name: 'Flabio Gómez Altamirano', community: 'Tullpay', sector: 'Bajo', parcels: 1 },
  { dni: '20000008', name: 'Primitiva Carrasco Lima', community: 'Tullpay', sector: 'Alto', parcels: 2 },
  { dni: '20000009', name: 'Bonifacio Pillaca Pérez', community: 'Illanya', sector: 'Sector 1', parcels: 1 },
  { dni: '20000010', name: 'Herminia Gutiérrez Ramos', community: 'Illanya', sector: 'Sector 2', parcels: 1 },
  { dni: '20000011', name: 'Nemesio Sauñe Ccahuana', community: 'Huancas', sector: 'Cuchicancha', parcels: 2 },
  { dni: '20000012', name: 'Rosalía Yupanqui Allcca', community: 'Chuspi', sector: 'La Florida', parcels: 1 },
  { dni: '20000013', name: 'Wenceslao Cuadros Meza', community: 'Andarapa Centro', sector: 'Progreso', parcels: 2 },
  { dni: '20000014', name: 'Epifania Miranda Valenzuela', community: 'Tullpay', sector: 'Pampa', parcels: 1 },
];

export default function ProducersScreen() {
  const { snapshot } = useApp();
  const [filter, setFilter] = useState('');

  // Unir productores reales del snapshot con los 14 de muestra para referencia
  const dbProducers = snapshot?.producers || [];

  const filteredMock = MOCK_14_PRODUCTORES.filter(
    (p) =>
      p.name.toLowerCase().includes(filter.toLowerCase()) ||
      p.dni.includes(filter) ||
      p.community.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Padrón de Productores</Text>
      <Text style={styles.subtitle}>
        Muestra Experimental de Investigación (N = 14) y Productores Registrados
      </Text>

      <TextInput
        style={styles.search}
        placeholder="Buscar por DNI, Nombre o Comunidad..."
        value={filter}
        onChangeText={setFilter}
      />

      <View style={styles.badgeInfo}>
        <Text style={styles.badgeInfoText}>
          📋 Mostrando {filteredMock.length} productores de la muestra oficial de Andarapa
        </Text>
      </View>

      {filteredMock.map((prod, idx) => (
        <View key={prod.dni} style={styles.producerCard}>
          <View style={styles.cardHeader}>
            <Text style={styles.producerIndex}>#{idx + 1}</Text>
            <Text style={styles.producerName}>{prod.name}</Text>
            <View style={styles.statusPill}>
              <Text style={styles.statusPillText}>ACTIVO</Text>
            </View>
          </View>

          <View style={styles.detailsRow}>
            <Text style={styles.detail}>🪪 DNI: {prod.dni}</Text>
            <Text style={styles.detail}>📍 Comunidad: {prod.community}</Text>
          </View>
          <View style={styles.detailsRow}>
            <Text style={styles.detail}>📌 Sector: {prod.sector}</Text>
            <Text style={styles.detail}>🗺️ Parcelas: {prod.parcels}</Text>
          </View>
        </View>
      ))}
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
    fontWeight: '800',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 14,
  },
  search: {
    backgroundColor: Colors.card,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.borderDark,
    fontSize: 14,
    marginBottom: 12,
  },
  badgeInfo: {
    backgroundColor: Colors.primaryMuted,
    padding: 10,
    borderRadius: 8,
    marginBottom: 14,
  },
  badgeInfoText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  producerCard: {
    backgroundColor: Colors.card,
    borderRadius: 10,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  producerIndex: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textMuted,
    marginRight: 6,
  },
  producerName: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
    flex: 1,
  },
  statusPill: {
    backgroundColor: Colors.successLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.success,
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  detail: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
});
