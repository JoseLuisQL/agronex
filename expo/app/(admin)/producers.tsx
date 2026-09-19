// expo/app/(admin)/producers.tsx
// Padrón Oficial de Productores de Palto Hass de Andarapa (Muestra Experimental N=14)

import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Typography } from '../../src/theme/tokens';
import { Card, Badge, Button, Header } from '../../src/components';

// Lista de los 14 productores de muestra de la investigación en Andarapa
const MOCK_14_PRODUCTORES = [
  { dni: '20000001', name: 'Fortunato Quispe Huamán', community: 'Huancas', sector: 'Chuspi', parcels: 2, phone: '984112233' },
  { dni: '20000002', name: 'Benancio Alcarraz Rojas', community: 'Huancas', sector: 'Centro', parcels: 1, phone: '983224455' },
  { dni: '20000003', name: 'Saturnino Cárdenas Vega', community: 'Chuspi', sector: 'Valle Alto', parcels: 1, phone: '982335566' },
  { dni: '20000004', name: 'Teófila Mendoza Palomino', community: 'Chuspi', sector: 'El Mirador', parcels: 2, phone: '981446677' },
  { dni: '20000005', name: 'Celedonio Huamán Bendezú', community: 'Andarapa Centro', sector: 'San Martín', parcels: 1, phone: '980557788' },
  { dni: '20000006', name: 'Justina Vivanco Barrientos', community: 'Andarapa Centro', sector: 'Santa Rosa', parcels: 3, phone: '979668899' },
  { dni: '20000007', name: 'Flabio Gómez Altamirano', community: 'Tullpay', sector: 'Bajo', parcels: 1, phone: '978779900' },
  { dni: '20000008', name: 'Primitiva Carrasco Lima', community: 'Tullpay', sector: 'Alto', parcels: 2, phone: '977880011' },
  { dni: '20000009', name: 'Bonifacio Pillaca Pérez', community: 'Illanya', sector: 'Sector 1', parcels: 1, phone: '976991122' },
  { dni: '20000010', name: 'Herminia Gutiérrez Ramos', community: 'Illanya', sector: 'Sector 2', parcels: 1, phone: '975002233' },
  { dni: '20000011', name: 'Nemesio Sauñe Ccahuana', community: 'Huancas', sector: 'Cuchicancha', parcels: 2, phone: '974113344' },
  { dni: '20000012', name: 'Rosalía Yupanqui Allcca', community: 'Chuspi', sector: 'La Florida', parcels: 1, phone: '973224455' },
  { dni: '20000013', name: 'Wenceslao Cuadros Meza', community: 'Andarapa Centro', sector: 'Progreso', parcels: 2, phone: '972335566' },
  { dni: '20000014', name: 'Epifania Miranda Valenzuela', community: 'Tullpay', sector: 'Pampa', parcels: 1, phone: '971446677' },
];

export default function ProducersScreen() {
  const router = useRouter();
  const { snapshot } = useApp();
  const [filter, setFilter] = useState('');

  const filteredMock = MOCK_14_PRODUCTORES.filter(
    (p) =>
      p.name.toLowerCase().includes(filter.toLowerCase()) ||
      p.dni.includes(filter) ||
      p.community.toLowerCase().includes(filter.toLowerCase()) ||
      p.sector.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <View style={styles.screen}>
      <Header
        title="Padrón de Productores"
        subtitle="Muestra oficial de investigación (N=14) en Andarapa"
        showBack
      />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.webWrapper}>
          {/* Barra de Búsqueda */}
          <Card style={styles.searchCard}>
            <Text style={styles.searchLabel}>BUSCADOR RÁPIDO EN PADRÓN</Text>
            <TextInput
              style={styles.searchInput}
              placeholder="Buscar por DNI, Nombre, Comunidad o Sector..."
              placeholderTextColor={Colors.textMuted}
              value={filter}
              onChangeText={setFilter}
            />
            <View style={styles.filterStatsRow}>
              <Badge
                size="sm"
                variant="altitude"
                label={`${filteredMock.length} productores encontrados`}
              />
              <Text style={styles.totalUniverseText}>Universo Andarapa: 60 productores</Text>
            </View>
          </Card>

          {/* Listado de Productores */}
          {filteredMock.map((prod, idx) => (
            <Card key={prod.dni} style={styles.producerCard}>
              <View style={styles.producerHeader}>
                <View style={styles.indexCircle}>
                  <Text style={styles.indexText}>#{idx + 1}</Text>
                </View>
                <View style={styles.producerNameCol}>
                  <Text style={styles.producerName}>{prod.name}</Text>
                  <Text style={styles.producerDni}>🪪 DNI: {prod.dni} • 📞 {prod.phone}</Text>
                </View>
                <Badge size="sm" variant="success" label="ACTIVO" />
              </View>

              <View style={styles.geoRow}>
                <View style={styles.geoPill}>
                  <Text style={styles.geoLabel}>COMUNIDAD</Text>
                  <Text style={styles.geoVal}>📍 {prod.community}</Text>
                </View>
                <View style={styles.geoPill}>
                  <Text style={styles.geoLabel}>SECTOR</Text>
                  <Text style={styles.geoVal}>📌 {prod.sector}</Text>
                </View>
                <View style={styles.geoPill}>
                  <Text style={styles.geoLabel}>PARCELAS</Text>
                  <Text style={styles.geoVal}>🗺️ {prod.parcels} asignada(s)</Text>
                </View>
              </View>
            </Card>
          ))}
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
  container: {
    flex: 1,
  },
  content: {
    padding: Spacing.md,
    alignItems: 'center',
  },
  webWrapper: {
    width: '100%',
    maxWidth: 720,
  },
  searchCard: {
    marginBottom: Spacing.md,
  },
  searchLabel: {
    ...Typography.badge,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  searchInput: {
    height: 48,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    ...Typography.body,
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  filterStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalUniverseText: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  producerCard: {
    marginBottom: Spacing.sm,
  },
  producerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  indexCircle: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.sm,
  },
  indexText: {
    ...Typography.bodySmall,
    fontWeight: '800',
    color: Colors.primaryDark,
  },
  producerNameCol: {
    flex: 1,
  },
  producerName: {
    ...Typography.title3,
    color: Colors.text,
  },
  producerDni: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  geoRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radius.sm,
    padding: Spacing.xs + 2,
  },
  geoPill: {
    flex: 1,
  },
  geoLabel: {
    fontSize: 8,
    color: Colors.textMuted,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  geoVal: {
    fontSize: 11,
    color: Colors.text,
    fontWeight: '600',
    marginTop: 1,
  },
});
