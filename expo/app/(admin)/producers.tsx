// expo/app/(admin)/producers.tsx
// Padrón Oficial de Productores de Palto Hass de Andarapa (Muestra Experimental N=14)
// REGLA: Cero emojis. Iconografía vectorial estricta con MaterialIcons.

import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Typography, Shadows } from '../../src/theme/tokens';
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
        subtitle="Muestra oficial de investigación (N=14) • Andarapa, Apurímac"
        showBack
      />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.webWrapper}>
          {/* Barra de Búsqueda */}
          <Card style={styles.searchCard}>
            <Text style={styles.searchLabel}>BUSCADOR RÁPIDO EN PADRÓN</Text>
            <View style={styles.searchRow}>
              <MaterialIcons name="search" size={20} color={Colors.textMuted} style={{ marginRight: 6 }} />
              <TextInput
                style={styles.searchInput}
                placeholder="Buscar por DNI, Nombre, Comunidad o Sector..."
                placeholderTextColor={Colors.textMuted}
                value={filter}
                onChangeText={setFilter}
              />
            </View>
            <View style={styles.filterStatsRow}>
              <Badge
                size="sm"
                variant="altitude"
                iconName="people"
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
                  <View style={styles.dniPhoneRow}>
                    <MaterialIcons name="badge" size={13} color={Colors.textMuted} style={{ marginRight: 2 }} />
                    <Text style={styles.producerDni}>DNI: {prod.dni}</Text>
                    <Text style={styles.dotSeparator}>•</Text>
                    <MaterialIcons name="phone" size={13} color={Colors.textMuted} style={{ marginRight: 2 }} />
                    <Text style={styles.producerDni}>{prod.phone}</Text>
                  </View>
                </View>
                <Badge size="sm" variant="success" iconName="check-circle" label="ACTIVO" />
              </View>

              <View style={styles.geoRow}>
                <View style={styles.geoPill}>
                  <Text style={styles.geoLabel}>COMUNIDAD</Text>
                  <View style={styles.geoValRow}>
                    <MaterialIcons name="location-on" size={12} color={Colors.primary} style={{ marginRight: 2 }} />
                    <Text style={styles.geoVal}>{prod.community}</Text>
                  </View>
                </View>
                <View style={styles.geoPill}>
                  <Text style={styles.geoLabel}>SECTOR</Text>
                  <View style={styles.geoValRow}>
                    <MaterialIcons name="place" size={12} color={Colors.primary} style={{ marginRight: 2 }} />
                    <Text style={styles.geoVal}>{prod.sector}</Text>
                  </View>
                </View>
                <View style={styles.geoPill}>
                  <Text style={styles.geoLabel}>PARCELAS</Text>
                  <View style={styles.geoValRow}>
                    <MaterialIcons name="landscape" size={12} color={Colors.primary} style={{ marginRight: 2 }} />
                    <Text style={styles.geoVal}>{prod.parcels} asignada(s)</Text>
                  </View>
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
    backgroundColor: '#F7F9F8',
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
    maxWidth: 720,
  },
  searchCard: {
    marginBottom: Spacing.md,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8E4',
  },
  searchLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#3F4940',
    marginBottom: Spacing.xs,
    letterSpacing: 0.5,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    backgroundColor: '#F0F5EF',
    borderWidth: 1.5,
    borderColor: '#CBD5CF',
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#062011',
  },
  filterStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalUniverseText: {
    fontSize: 11,
    color: '#6F7A6F',
  },
  producerCard: {
    marginBottom: Spacing.sm,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8E4',
    ...Shadows.card,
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
    backgroundColor: '#D7F6DC',
    borderWidth: 1,
    borderColor: '#187A41',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.sm,
  },
  indexText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#005F2F',
  },
  producerNameCol: {
    flex: 1,
  },
  producerName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#062011',
  },
  dniPhoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  producerDni: {
    fontSize: 11,
    color: '#6F7A6F',
  },
  dotSeparator: {
    fontSize: 11,
    color: '#6F7A6F',
    marginHorizontal: 4,
  },
  geoRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
    backgroundColor: '#F0F5EF',
    borderRadius: Radius.sm,
    padding: Spacing.xs + 2,
  },
  geoPill: {
    flex: 1,
  },
  geoLabel: {
    fontSize: 8,
    color: '#6F7A6F',
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  geoValRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 1,
  },
  geoVal: {
    fontSize: 11,
    color: '#062011',
    fontWeight: '600',
  },
});
