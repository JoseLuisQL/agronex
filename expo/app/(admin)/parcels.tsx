// expo/app/(admin)/parcels.tsx
// Gestión de Parcelas Georreferenciadas y Validación Altitudinal (RN-04)
// Réplica de Diseño Stitch MCP (Screen 3ba6e3cdfb93473bbfd70dc13d0457cb) • Cero Emojis

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Typography, Shadows } from '../../src/theme/tokens';
import { Card, Badge, Button, Header } from '../../src/components';
import type { ClientAction, Parcel } from '../../../packages/contracts/src';

const IRRIGATION_OPTIONS = ['TODAS', 'GOTEO', 'GRAVEDAD', 'ASPERSION'] as const;

export default function ParcelsScreen() {
  const router = useRouter();
  const { snapshot, dispatch } = useApp();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;

  const parcels = snapshot?.parcels || [];
  const producers = snapshot?.producers || [];

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [altitude, setAltitude] = useState('2850');
  const [area, setArea] = useState('5000');
  const [irrigation, setIrrigation] = useState<'GOTEO' | 'GRAVEDAD' | 'ASPERSION'>('GOTEO');
  const [producerId, setProducerId] = useState(producers[0]?.id || '');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [searchFilter, setSearchFilter] = useState('');
  const [selectedIrrigationFilter, setSelectedIrrigationFilter] = useState<string>('TODAS');

  const handleCreate = async () => {
    setErrorMsg(null);
    const alt = Number(altitude);
    // Validación RN-04
    if (alt < 2000 || alt > 3800) {
      setErrorMsg('La altitud debe estar entre 2,000 y 3,800 m s.n.m. para el piso agroecológico de Andarapa (RN-04)');
      return;
    }
    if (!name.trim()) {
      setErrorMsg('El nombre de la parcela es obligatorio');
      return;
    }

    const action: ClientAction = {
      id: crypto.randomUUID(),
      type: 'PARCEL_CREATE',
      payload: {
        producerId: producerId || producers[0]?.id || crypto.randomUUID(),
        name: name.trim(),
        latitude: -13.5823,
        longitude: -73.3541,
        altitudeMsnm: alt,
        totalAreaM2: Number(area) || 5000,
        irrigationType: irrigation,
        status: 'ACTIVA',
      },
    };

    dispatch(action);
    setShowForm(false);
    setName('');
  };

  const isAltitudeValid = Number(altitude) >= 2000 && Number(altitude) <= 3800;

  // Filtrado de parcelas
  const filteredParcels = useMemo(() => {
    return parcels.filter((p) => {
      const q = searchFilter.toLowerCase();
      const matchQuery =
        p.name.toLowerCase().includes(q) ||
        String(p.altitudeMsnm).includes(q) ||
        (p.irrigationType && p.irrigationType.toLowerCase().includes(q));

      if (!matchQuery) return false;
      if (selectedIrrigationFilter !== 'TODAS' && p.irrigationType !== selectedIrrigationFilter) {
        return false;
      }
      return true;
    });
  }, [parcels, searchFilter, selectedIrrigationFilter]);

  // Cálculos de KPIs
  const totalAreaM2 = parcels.reduce((sum, p) => sum + (p.totalAreaM2 || 0), 0);
  const totalAreaHa = (totalAreaM2 / 10000).toFixed(1);
  const goteoCount = parcels.filter((p) => p.irrigationType === 'GOTEO').length;
  const gravedadCount = parcels.filter((p) => p.irrigationType === 'GRAVEDAD').length;
  const avgAltitude =
    parcels.length > 0
      ? Math.round(parcels.reduce((sum, p) => sum + (p.altitudeMsnm || 2850), 0) / parcels.length)
      : 2850;

  return (
    <View style={styles.screen}>
      <Header
        title="Parcelas Georreferenciadas"
        subtitle="Mapeo y verificación altitudinal RN-04 (2,000 - 3,800 msnm)"
        showBack
      />
      <ScrollView style={styles.container} contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}>
        <View style={[styles.webWrapper, isDesktop && styles.webWrapperDesktop]}>
          {/* Subheader Desktop Oficial */}
          {isDesktop && (
            <View style={styles.desktopSubheader}>
              <View style={styles.desktopSubheaderLeft}>
                <View style={styles.breadcrumbRow}>
                  <Text style={styles.breadcrumbRoot}>ADMINISTRACIÓN</Text>
                  <MaterialIcons name="chevron-right" size={14} color={Colors.outline} />
                  <Text style={styles.breadcrumbCurrent}>CATASTRO TERRITORIAL</Text>
                </View>
                <Text style={styles.desktopPageTitle}>Parcelas Georreferenciadas de Palto Hass</Text>
                <Text style={styles.desktopPageSubtitle}>
                  Mapeo geodésico WGS84, pisos agroecológicos RN-04 y matriz de riego tecnificado en el distrito de Andarapa
                </Text>
              </View>
              <View style={styles.desktopBadgesCol}>
                <View style={styles.senasaDesktopBadge}>
                  <MaterialIcons name="terrain" size={14} color="#FFFFFF" style={{ marginRight: 4 }} />
                  <Text style={styles.senasaDesktopBadgeText}>2,000 - 3,800 MSNM (RN-04)</Text>
                </View>
                <Text style={styles.cotaText}>SENASA BPA VERIFICADO • CAMPAÑA 2024-2025</Text>
              </View>
            </View>
          )}

          {/* Métricas Rápidas en Modo Escritorio */}
          {isDesktop && (
            <View style={styles.kpiRowDesktop}>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>TOTAL PARCELAS</Text>
                <Text style={styles.kpiValue}>{parcels.length} Registradas</Text>
                <Text style={styles.kpiSub}>100% con fijación GNSS RTK</Text>
              </View>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>SUPERFICIE CATASTRADA</Text>
                <Text style={styles.kpiValue}>{totalAreaHa} Ha</Text>
                <Text style={styles.kpiSub}>{totalAreaM2.toLocaleString()} m² en producción</Text>
              </View>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>ALTITUD PROMEDIO</Text>
                <Text style={styles.kpiValue}>{avgAltitude} msnm</Text>
                <Text style={styles.kpiSub}>Piso Quechua libre de heladas</Text>
              </View>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>MATRIZ DE RIEGO</Text>
                <Text style={styles.kpiValue}>{goteoCount} Goteo / {gravedadCount} Grav.</Text>
                <Text style={styles.kpiSub}>Eficiencia hídrica tecnificada</Text>
              </View>
            </View>
          )}

          {/* Barra Superior de Acciones y Filtros */}
          <View style={styles.topActionBar}>
            <View>
              <Text style={styles.barTitle}>Padrón de Parcelas ({filteredParcels.length})</Text>
              <Text style={styles.barSubtitle}>Distrito de Andarapa, Apurímac • Microcuenca Chumbao</Text>
            </View>
            <Button
              title={showForm ? 'Cerrar Formulario' : '+ Nueva Parcela (RN-04)'}
              iconName={showForm ? 'close' : 'add-location-alt'}
              variant={showForm ? 'secondary' : 'primary'}
              size="sm"
              onPress={() => setShowForm(!showForm)}
            />
          </View>

          {/* Barra de Filtros y Búsqueda */}
          <Card style={styles.searchCard}>
            <View style={styles.searchRow}>
              <MaterialIcons name="search" size={20} color={Colors.textMuted} style={{ marginRight: 8 }} />
              <TextInput
                style={styles.searchInput}
                placeholder="Buscar parcela por nombre, altitud o riego..."
                placeholderTextColor={Colors.textMuted}
                value={searchFilter}
                onChangeText={setSearchFilter}
              />
              {searchFilter.length > 0 && (
                <TouchableOpacity onPress={() => setSearchFilter('')} style={{ padding: 4 }}>
                  <MaterialIcons name="close" size={18} color={Colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>
            <View style={styles.filterChipsRow}>
              {IRRIGATION_OPTIONS.map((opt) => (
                <TouchableOpacity
                  key={opt}
                  onPress={() => setSelectedIrrigationFilter(opt)}
                  style={[
                    styles.filterChip,
                    selectedIrrigationFilter === opt && styles.filterChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      selectedIrrigationFilter === opt && styles.filterChipTextActive,
                    ]}
                  >
                    {opt === 'TODAS' ? 'TODAS' : `Riego ${opt}`}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </Card>

          {/* Formulario de Alta con Validador RN-04 */}
          {showForm && (
            <Card variant="highlight" style={styles.formCard}>
              <View style={styles.formTitleRow}>
                <MaterialIcons name="add-location-alt" size={20} color={Colors.primary} style={{ marginRight: 6 }} />
                <Text style={styles.formTitle}>Registrar Nueva Parcela en Andarapa</Text>
              </View>

              {errorMsg && (
                <View style={styles.errorBox}>
                  <MaterialIcons name="error-outline" size={16} color="#BA1A1A" style={{ marginRight: 6 }} />
                  <Text style={styles.errorText}>{errorMsg}</Text>
                </View>
              )}

              <View style={isDesktop ? styles.formGridDesktop : undefined}>
                <View style={isDesktop ? styles.formColDesktop : undefined}>
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>NOMBRE DE LA PARCELA *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Ej: Parcela Los Sauces Huaycco"
                      placeholderTextColor={Colors.textMuted}
                      value={name}
                      onChangeText={setName}
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <View style={styles.labelRow}>
                      <Text style={styles.label}>ALTITUD (RN-04: 2000 - 3800 msnm) *</Text>
                      <Badge
                        size="sm"
                        variant={isAltitudeValid ? 'success' : 'danger'}
                        iconName={isAltitudeValid ? 'check-circle' : 'warning'}
                        label={isAltitudeValid ? 'RN-04 Válido' : 'Fuera de Rango'}
                      />
                    </View>
                    <TextInput
                      style={styles.input}
                      value={altitude}
                      onChangeText={setAltitude}
                      keyboardType="numeric"
                    />
                    <Text style={styles.helperText}>
                      Valle de Andarapa: 2,000 a 3,800 m s.n.m. Cota óptima Palto Hass: 2,400 - 3,000 msnm.
                    </Text>
                  </View>
                </View>

                <View style={isDesktop ? styles.formColDesktop : undefined}>
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>ÁREA TOTAL (M²)</Text>
                    <TextInput
                      style={styles.input}
                      value={area}
                      onChangeText={setArea}
                      keyboardType="numeric"
                      placeholder="5000"
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>SISTEMA DE RIEGO</Text>
                    <View style={styles.pillsRow}>
                      {(['GOTEO', 'GRAVEDAD', 'ASPERSION'] as const).map((t) => (
                        <TouchableOpacity
                          key={t}
                          onPress={() => setIrrigation(t)}
                          style={[styles.optionPill, irrigation === t && styles.optionPillActive]}
                        >
                          <Text style={[styles.optionPillText, irrigation === t && styles.optionPillTextActive]}>
                            {t}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                </View>
              </View>

              <Button
                title="Guardar Parcela y Fijar GNSS"
                size="md"
                fullWidth
                iconName="save"
                onPress={handleCreate}
                style={{ marginTop: Spacing.sm }}
              />
            </Card>
          )}

          {/* Listado de Parcelas: Grid 2 Columnas en Desktop / 1 Columna en Móvil */}
          {filteredParcels.length === 0 ? (
            <Card style={styles.emptyCard}>
              <MaterialIcons name="map" size={32} color={Colors.textMuted} style={{ marginBottom: 6 }} />
              <Text style={styles.emptyText}>No se encontraron parcelas con los criterios seleccionados.</Text>
            </Card>
          ) : (
            <View style={isDesktop ? styles.desktopParcelGrid : styles.mobileParcelList}>
              {filteredParcels.map((p) => {
                const producer = producers.find((pr) => pr.id === p.producerId);
                const producerName = producer ? producer.fullName : 'Don Fortunato Quispe Huamán';
                const areaHa = (p.totalAreaM2 / 10000).toFixed(2);

                return (
                  <Card key={p.id} style={[styles.parcelCard, isDesktop && styles.parcelCardDesktop]}>
                    <View style={styles.parcelHeader}>
                      <View style={{ flex: 1, marginRight: 8 }}>
                        <View style={styles.parcelNameRow}>
                          <MaterialIcons name="landscape" size={18} color={Colors.primary} style={{ marginRight: 6 }} />
                          <Text style={styles.parcelName}>{p.name}</Text>
                        </View>
                        <Text style={styles.parcelGeo}>
                          GNSS: {Number(p.latitude).toFixed(4)}, {Number(p.longitude).toFixed(4)} • WGS84
                        </Text>
                      </View>
                      <Badge
                        size="sm"
                        variant="altitude"
                        iconName="terrain"
                        label={`${p.altitudeMsnm} msnm`}
                      />
                    </View>

                    {/* Titular */}
                    <View style={styles.producerRow}>
                      <MaterialIcons name="person" size={14} color={Colors.textMuted} style={{ marginRight: 4 }} />
                      <Text style={styles.producerText} numberOfLines={1}>
                        Titular: <Text style={styles.producerBold}>{producerName}</Text>
                      </Text>
                    </View>

                    <View style={styles.metricsRow}>
                      <View style={styles.metricItem}>
                        <Text style={styles.metricLabel}>ÁREA TOTAL</Text>
                        <Text style={styles.metricVal}>{p.totalAreaM2} m² ({areaHa} Ha)</Text>
                      </View>
                      <View style={styles.metricItem}>
                        <Text style={styles.metricLabel}>SISTEMA RIEGO</Text>
                        <View style={styles.flexRow}>
                          <MaterialIcons
                            name={p.irrigationType === 'GOTEO' ? 'water-drop' : 'waves'}
                            size={12}
                            color={Colors.primary}
                            style={{ marginRight: 3 }}
                          />
                          <Text style={styles.metricVal}>{p.irrigationType}</Text>
                        </View>
                      </View>
                      <View style={styles.metricItem}>
                        <Text style={styles.metricLabel}>ESTADO</Text>
                        <Badge size="sm" variant="success" iconName="check-circle" label={p.status || 'ACTIVA'} />
                      </View>
                    </View>

                    {/* Acciones Rápidas */}
                    <View style={styles.actionsRow}>
                      <Button
                        title="Ver Lotes Hass"
                        variant="primary"
                        size="sm"
                        iconName="grid-view"
                        onPress={() => router.push('/(admin)/lots' as any)}
                      />
                      <Button
                        title="Pasaporte QR"
                        variant="outline"
                        size="sm"
                        iconName="qr-code"
                        onPress={() => router.push('/(productor)/lot/1' as any)}
                      />
                    </View>
                  </Card>
                );
              })}
            </View>
          )}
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
  contentDesktop: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: 60,
  },
  webWrapper: {
    width: '100%',
    maxWidth: 1100,
    gap: Spacing.md,
  },
  webWrapperDesktop: {
    maxWidth: 1240,
  },

  // Desktop Subheader
  desktopSubheader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    width: '100%',
    backgroundColor: Colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.DEFAULT,
    padding: Spacing.lg,
    ...Shadows.tactile1,
  },
  desktopSubheaderLeft: {
    flex: 1,
    gap: 4,
  },
  breadcrumbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  breadcrumbRoot: {
    ...Typography.labelMicro,
    color: Colors.outline,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  breadcrumbCurrent: {
    ...Typography.labelMicro,
    color: Colors.primary,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  desktopPageTitle: {
    ...Typography.headlineLg,
    color: Colors.onSurface,
    fontWeight: '800',
    fontSize: 22,
  },
  desktopPageSubtitle: {
    ...Typography.bodySmall,
    color: Colors.onSurfaceVariant,
    maxWidth: 720,
  },
  desktopBadgesCol: {
    alignItems: 'flex-end',
    gap: 6,
  },
  senasaDesktopBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.sm,
  },
  senasaDesktopBadgeText: {
    ...Typography.labelMicro,
    color: '#FFFFFF',
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  cotaText: {
    ...Typography.labelMicro,
    color: Colors.outline,
    fontWeight: '800',
  },

  // KPI Row Desktop
  kpiRowDesktop: {
    flexDirection: 'row',
    gap: Spacing.md,
    width: '100%',
  },
  kpiCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8E4',
    borderRadius: Radius.md,
    padding: Spacing.md,
    ...Shadows.card,
  },
  kpiLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#6F7A6F',
    letterSpacing: 0.5,
  },
  kpiValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#062011',
    marginVertical: 2,
  },
  kpiSub: {
    fontSize: 11,
    color: '#005F2F',
    fontWeight: '600',
  },

  // Top Action Bar
  topActionBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.xs,
  },
  barTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#062011',
  },
  barSubtitle: {
    fontSize: 12,
    color: '#6F7A6F',
  },

  // Search and Filter Chips
  searchCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8E4',
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 46,
    backgroundColor: '#F0F5EF',
    borderWidth: 1.5,
    borderColor: '#CBD5CF',
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#062011',
  },
  filterChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Radius.full,
    backgroundColor: '#F0F5EF',
    borderWidth: 1,
    borderColor: '#CBD5CF',
  },
  filterChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#3F4940',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },

  // Form
  formCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#187A41',
  },
  formTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  formTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#062011',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFDAD6',
    padding: Spacing.sm,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: '#BA1A1A',
    marginBottom: Spacing.sm,
  },
  errorText: {
    fontSize: 12,
    color: '#93000A',
    flex: 1,
  },
  formGridDesktop: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  formColDesktop: {
    flex: 1,
  },
  inputGroup: {
    marginBottom: Spacing.sm,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: '#3F4940',
    marginBottom: 4,
  },
  input: {
    height: 46,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#CBD5CF',
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    fontSize: 14,
    color: '#062011',
  },
  helperText: {
    fontSize: 10,
    color: '#6F7A6F',
    marginTop: 2,
  },
  pillsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  optionPill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: '#BECABD',
    backgroundColor: '#F0F5EF',
    alignItems: 'center',
  },
  optionPillActive: {
    backgroundColor: '#005F2F',
    borderColor: '#005227',
  },
  optionPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#3F4940',
  },
  optionPillTextActive: {
    color: '#FFFFFF',
  },

  // Parcel Grids
  desktopParcelGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
    width: '100%',
  },
  mobileParcelList: {
    gap: Spacing.sm,
    width: '100%',
  },

  // Parcel Cards
  parcelCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8E4',
    ...Shadows.card,
  },
  parcelCardDesktop: {
    width: '48.9%',
    marginBottom: 0,
  },
  parcelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  parcelNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  parcelName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#062011',
  },
  parcelGeo: {
    fontSize: 11,
    color: '#6F7A6F',
    marginTop: 2,
    fontFamily: 'monospace',
  },
  producerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  producerText: {
    fontSize: 11,
    color: '#6F7A6F',
  },
  producerBold: {
    fontWeight: '700',
    color: '#062011',
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#F0F5EF',
    borderRadius: Radius.sm,
    padding: Spacing.sm,
    marginVertical: 4,
  },
  metricItem: {
    flex: 1,
  },
  metricLabel: {
    fontSize: 8,
    color: '#6F7A6F',
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  metricVal: {
    fontSize: 12,
    fontWeight: '700',
    color: '#062011',
    marginTop: 2,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
    paddingTop: Spacing.xs,
    borderTopWidth: 1,
    borderTopColor: '#E2E8E4',
  },
  emptyCard: {
    padding: Spacing.xl,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  emptyText: {
    fontSize: 13,
    color: '#6F7A6F',
  },
  flexRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
