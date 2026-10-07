// expo/app/(admin)/parcels.tsx
// Gestión y Catastro de Parcelas Georreferenciadas de Palto Hass
// Validación Altitudinal RN-04 (2,000 - 3,800 m s.n.m.) • Microcuenca Andarapa
// Generador Profesional de Códigos QR Vectoriales (ISO/IEC 18004) • Cero Emojis

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  StyleSheet,
  useWindowDimensions,
  Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams, type Href } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Typography, Shadows, Fonts } from '../../src/theme/tokens';
import { Card, Badge, Button, Header, UserAvatar, QrCodeRenderer, EmptyState, useToast } from '../../src/components';
import type { ClientAction, Parcel, Lot, Producer } from '../../../packages/contracts/src';

const IRRIGATION_FILTERS = ['TODAS', 'GOTEO', 'GRAVEDAD', 'ASPERSION'] as const;
const STATUS_FILTERS = ['TODAS', 'ACTIVA', 'INACTIVA'] as const;

export default function ParcelsScreen() {
  const router = useRouter();
  const { producerId: paramProducerId } = useLocalSearchParams<{ producerId?: string }>();
  const { snapshot, dispatch } = useApp();
  const toast = useToast();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;

  const parcels: Parcel[] = snapshot?.parcels || [];
  const producers: Producer[] = snapshot?.producers || [];
  const lots: Lot[] = snapshot?.lots || [];

  // Estado del formulario de creación
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [altitude, setAltitude] = useState('2850');
  const [area, setArea] = useState('5000');
  const [latitude, setLatitude] = useState('-13.5823');
  const [longitude, setLongitude] = useState('-73.3541');
  const [irrigation, setIrrigation] = useState<'GOTEO' | 'GRAVEDAD' | 'ASPERSION'>('GOTEO');
  const [selectedProducerId, setSelectedProducerId] = useState(producers[0]?.id || '');
  const [formError, setFormError] = useState<string | null>(null);

  // Filtros y Búsqueda
  const [searchQuery, setSearchQuery] = useState('');
  const [irrigationFilter, setIrrigationFilter] = useState<string>('TODAS');
  const [statusFilter, setStatusFilter] = useState<string>('TODAS');
  const [filterProducerId, setFilterProducerId] = useState<string | null>(paramProducerId || null);

  // Estado del Modal de Pasaporte QR
  const [qrModalVisible, setQrModalVisible] = useState(false);
  const [selectedParcelForQr, setSelectedParcelForQr] = useState<Parcel | null>(null);
  const [selectedLotIndexForQr, setSelectedLotIndexForQr] = useState(0);

  // Validación altitudinal RN-04 reactiva
  const numericAltitude = Number(altitude);
  const isAltitudeValid = numericAltitude >= 2000 && numericAltitude <= 3800;

  // Filtrado de parcelas con datos reales
  const filteredParcels = useMemo(() => {
    return parcels.filter((p) => {
      // Filtro de productor si viene de la pantalla de productores
      if (filterProducerId && p.producerId !== filterProducerId) {
        return false;
      }
      // Filtro de estado
      if (statusFilter !== 'TODAS' && p.status !== statusFilter) {
        return false;
      }
      // Filtro de riego
      if (irrigationFilter !== 'TODAS' && p.irrigationType !== irrigationFilter) {
        return false;
      }
      // Filtro de texto de búsqueda
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      const producer = producers.find((pr) => pr.id === p.producerId);
      const producerName = producer?.fullName?.toLowerCase() || '';
      const producerCommunity = producer?.community?.toLowerCase() || '';
      const parcelName = p.name.toLowerCase();
      const altStr = String(p.altitudeMsnm);
      const irrStr = p.irrigationType.toLowerCase();

      return (
        parcelName.includes(q) ||
        producerName.includes(q) ||
        producerCommunity.includes(q) ||
        altStr.includes(q) ||
        irrStr.includes(q)
      );
    });
  }, [parcels, producers, searchQuery, irrigationFilter, statusFilter, filterProducerId]);

  // Cálculos estadísticos estrictamente basados en datos reales
  const stats = useMemo(() => {
    const totalCount = parcels.length;
    const activeCount = parcels.filter((p) => p.status === 'ACTIVA').length;
    const totalAreaM2 = parcels.reduce((sum, p) => sum + (p.totalAreaM2 || 0), 0);
    const totalAreaHa = (totalAreaM2 / 10000).toFixed(2);

    const altitudes = parcels.map((p) => p.altitudeMsnm || 2850);
    const minAlt = altitudes.length > 0 ? Math.min(...altitudes) : 2850;
    const maxAlt = altitudes.length > 0 ? Math.max(...altitudes) : 2850;
    const avgAlt =
      altitudes.length > 0
        ? Math.round(altitudes.reduce((a, b) => a + b, 0) / altitudes.length)
        : 2850;

    const goteo = parcels.filter((p) => p.irrigationType === 'GOTEO').length;
    const aspersión = parcels.filter((p) => p.irrigationType === 'ASPERSION').length;
    const gravedad = parcels.filter((p) => p.irrigationType === 'GRAVEDAD').length;

    // Lotes y árboles asociados a las parcelas existentes
    const linkedLots = lots.filter((l) => l.status !== 'ELIMINADO_LOGICO');
    const totalTrees = linkedLots.reduce((sum, l) => sum + (l.treeCount || 0), 0);

    return {
      totalCount,
      activeCount,
      totalAreaM2,
      totalAreaHa,
      minAlt,
      maxAlt,
      avgAlt,
      goteo,
      aspersión,
      gravedad,
      lotCount: linkedLots.length,
      totalTrees,
    };
  }, [parcels, lots]);

  // Manejar creación de parcela con validación estricta RN-04
  const handleCreateParcel = () => {
    setFormError(null);

    if (!name.trim()) {
      const msg = 'El nombre de la parcela es obligatorio.';
      setFormError(msg);
      toast.warning('Dato Obligatorio', msg);
      return;
    }

    const alt = Number(altitude);
    if (isNaN(alt) || alt < 2000 || alt > 3800) {
      const msg = 'La altitud debe estar entre 2,000 y 3,800 m s.n.m. para Andarapa (RN-04).';
      setFormError(msg);
      toast.error('Altitud No Permitida (RN-04)', msg);
      return;
    }

    const areaM2 = Number(area);
    if (isNaN(areaM2) || areaM2 <= 0) {
      const msg = 'Ingrese un área válida en metros cuadrados (m²).';
      setFormError(msg);
      toast.warning('Superficie Inválida', msg);
      return;
    }

    const lat = Number(latitude);
    const lng = Number(longitude);
    if (isNaN(lat) || isNaN(lng)) {
      const msg = 'Las coordenadas geográficas deben ser números válidos.';
      setFormError(msg);
      toast.warning('Coordenadas Inválidas', msg);
      return;
    }

    const targetProducerId = selectedProducerId || producers[0]?.id || crypto.randomUUID();

    const action: ClientAction = {
      id: crypto.randomUUID(),
      type: 'PARCEL_CREATE',
      payload: {
        producerId: targetProducerId,
        name: name.trim(),
        latitude: lat,
        longitude: lng,
        altitudeMsnm: alt,
        totalAreaM2: areaM2,
        irrigationType: irrigation,
        status: 'ACTIVA',
      },
    };

    dispatch(action);
    toast.success(
      'Parcela Registrada en Catastro',
      `"${name.trim()}" (${alt} msnm) registrada correctamente en el catastro territorial (RN-04).`
    );

    // Resetear formulario
    setName('');
    setArea('5000');
    setAltitude('2850');
    setShowForm(false);
  };

  // Abrir modal de Pasaporte QR para una parcela
  const handleOpenQrModal = (parcel: Parcel) => {
    setSelectedParcelForQr(parcel);
    setSelectedLotIndexForQr(0);
    setQrModalVisible(true);
  };

  // Lotes de la parcela seleccionada para el QR
  const selectedParcelLots = useMemo(() => {
    if (!selectedParcelForQr) return [];
    return lots.filter(
      (l) => l.parcelId === selectedParcelForQr.id && l.status !== 'ELIMINADO_LOGICO'
    );
  }, [selectedParcelForQr, lots]);

  const activeLotForQr = selectedParcelLots[selectedLotIndexForQr] || null;

  return (
    <View style={styles.screen}>
      <Header
        title="Catastro de Parcelas"
        subtitle={`${stats.totalCount} parcelas • ${stats.totalAreaHa} Ha • Andarapa`}
        showBack
      />

      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.mainWrapper, isDesktop && styles.mainWrapperDesktop]}>
          {/* Barra Superior Compacta de Resumen Estadístico (Desktop & Mobile) */}
          <View style={styles.statsContainer}>
            <View style={styles.statBox}>
              <View style={styles.statHeader}>
                <MaterialIcons name="landscape" size={16} color={Colors.primary} />
                <Text style={styles.statLabel}>PARCELAS</Text>
              </View>
              <Text style={styles.statNumber}>{stats.totalCount}</Text>
              <Text style={styles.statFootnote}>{stats.activeCount} activas</Text>
            </View>

            <View style={styles.statBox}>
              <View style={styles.statHeader}>
                <MaterialIcons name="straighten" size={16} color={Colors.primary} />
                <Text style={styles.statLabel}>SUPERFICIE</Text>
              </View>
              <Text style={styles.statNumber}>{stats.totalAreaHa} Ha</Text>
              <Text style={styles.statFootnote}>{stats.totalAreaM2.toLocaleString()} m²</Text>
            </View>

            <View style={styles.statBox}>
              <View style={styles.statHeader}>
                <MaterialIcons name="terrain" size={16} color="#0284C7" />
                <Text style={styles.statLabel}>ALTITUD MEDIA</Text>
              </View>
              <Text style={styles.statNumber}>{stats.avgAlt} msnm</Text>
              <Text style={styles.statFootnote}>{stats.minAlt} - {stats.maxAlt} msnm</Text>
            </View>

            <View style={styles.statBox}>
              <View style={styles.statHeader}>
                <MaterialIcons name="water-drop" size={16} color="#0D9488" />
                <Text style={styles.statLabel}>RIEGO TECNIFICADO</Text>
              </View>
              <Text style={styles.statNumber}>{stats.goteo} Goteo</Text>
              <Text style={styles.statFootnote}>
                {stats.aspersión} Asp. • {stats.gravedad} Grav.
              </Text>
            </View>

            <View style={styles.statBox}>
              <View style={styles.statHeader}>
                <MaterialIcons name="qr-code-2" size={16} color="#A25700" />
                <Text style={styles.statLabel}>LOTES & QR</Text>
              </View>
              <Text style={styles.statNumber}>{stats.lotCount} Lotes</Text>
              <Text style={styles.statFootnote}>{stats.totalTrees} árboles Hass</Text>
            </View>
          </View>

          {/* Barra de Búsqueda, Filtros y Acción Principal */}
          <View style={styles.toolbarCard}>
            <View style={styles.searchRow}>
              <MaterialIcons name="search" size={18} color={Colors.textMuted} style={{ marginRight: 8 }} />
              <TextInput
                style={styles.searchInput}
                placeholder="Buscar por parcela, productor, comunidad o altitud..."
                placeholderTextColor={Colors.textMuted}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')} style={{ padding: 4 }}>
                  <MaterialIcons name="close" size={16} color={Colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>

            {filterProducerId && (
              <View style={styles.producerFilterBanner}>
                <MaterialIcons name="person" size={16} color={Colors.primary} />
                <Text style={styles.producerFilterText}>
                  Filtrando por:{' '}
                  {producers.find((p) => p.id === filterProducerId)?.fullName || 'Productor'}
                </Text>
                <TouchableOpacity
                  onPress={() => setFilterProducerId(null)}
                  style={styles.producerFilterClearBtn}
                  activeOpacity={0.7}
                >
                  <MaterialIcons name="close" size={14} color={Colors.textSecondary} />
                  <Text style={styles.producerFilterClearText}>Quitar filtro</Text>
                </TouchableOpacity>
              </View>
            )}

            <View style={styles.filtersAndActionRow}>
              {/* Filtros de Riego */}
              <View style={styles.chipGroup}>
                <Text style={styles.filterGroupLabel}>Riego:</Text>
                {IRRIGATION_FILTERS.map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    onPress={() => setIrrigationFilter(opt)}
                    style={[
                      styles.filterChip,
                      irrigationFilter === opt && styles.filterChipActive,
                    ]}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        irrigationFilter === opt && styles.filterChipTextActive,
                      ]}
                    >
                      {opt}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Filtros de Estado */}
              <View style={styles.chipGroup}>
                <Text style={styles.filterGroupLabel}>Estado:</Text>
                {STATUS_FILTERS.map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    onPress={() => setStatusFilter(opt)}
                    style={[
                      styles.filterChip,
                      statusFilter === opt && styles.filterChipActive,
                    ]}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        statusFilter === opt && styles.filterChipTextActive,
                      ]}
                    >
                      {opt}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Botón de apertura de formulario */}
              <Button
                title={showForm ? 'Cerrar Registro' : '+ Nueva Parcela'}
                iconName={showForm ? 'close' : 'add-location-alt'}
                variant={showForm ? 'secondary' : 'primary'}
                size="sm"
                onPress={() => setShowForm(!showForm)}
              />
            </View>
          </View>

          {/* Formulario Compacto de Alta de Parcela con Validador RN-04 */}
          {showForm && (
            <Card variant="highlight" style={styles.formContainer}>
              <View style={styles.formHeaderRow}>
                <View style={styles.formHeaderTitleGroup}>
                  <MaterialIcons name="add-location-alt" size={20} color={Colors.primary} />
                  <Text style={styles.formTitle}>Registrar Parcela en Catastro Andarapa</Text>
                </View>
                <Badge
                  size="sm"
                  variant="success"
                  iconName="verified"
                  label="Norma RN-04 (2,000 - 3,800 msnm)"
                />
              </View>

              {formError && (
                <View style={styles.errorBanner}>
                  <MaterialIcons name="error-outline" size={16} color="#BA1A1A" style={{ marginRight: 6 }} />
                  <Text style={styles.errorBannerText}>{formError}</Text>
                </View>
              )}

              <View style={isDesktop ? styles.formGrid : styles.formColumn}>
                {/* Columna 1 */}
                <View style={styles.formSubCol}>
                  <View style={styles.inputField}>
                    <Text style={styles.inputLabel}>NOMBRE DE LA PARCELA *</Text>
                    <TextInput
                      style={styles.textInput}
                      placeholder="Ej: Parcela Los Sauces Huaycco"
                      placeholderTextColor={Colors.textMuted}
                      value={name}
                      onChangeText={setName}
                    />
                  </View>

                  <View style={styles.inputField}>
                    <Text style={styles.inputLabel}>PRODUCTOR TITULAR EMPADRONADO *</Text>
                    <View style={styles.producerSelectRow}>
                      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }}>
                        <View style={styles.producerChipContainer}>
                          {producers.map((p) => {
                            const isSelected = (selectedProducerId || producers[0]?.id) === p.id;
                            return (
                              <TouchableOpacity
                                key={p.id}
                                style={[styles.producerChip, isSelected && styles.producerChipActive]}
                                onPress={() => setSelectedProducerId(p.id)}
                                activeOpacity={0.7}
                              >
                                <UserAvatar
                                  name={p.fullName}
                                  role="productor"
                                  size={22}
                                  showOnlinePip={false}
                                  style={{ marginRight: 6 }}
                                />
                                <Text
                                  style={[styles.producerChipName, isSelected && styles.producerChipNameActive]}
                                  numberOfLines={1}
                                >
                                  {p.fullName}
                                </Text>
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                      </ScrollView>
                    </View>
                  </View>

                  <View style={styles.inputField}>
                    <View style={styles.labelWithValidation}>
                      <Text style={styles.inputLabel}>ALTITUD (MSNM) *</Text>
                      <Badge
                        size="sm"
                        variant={isAltitudeValid ? 'success' : 'danger'}
                        iconName={isAltitudeValid ? 'check-circle' : 'warning'}
                        label={isAltitudeValid ? 'RN-04 Válido' : 'Fuera de rango (2000-3800)'}
                      />
                    </View>
                    <TextInput
                      style={[styles.textInput, !isAltitudeValid && styles.textInputError]}
                      value={altitude}
                      onChangeText={setAltitude}
                      keyboardType="numeric"
                      placeholder="2850"
                    />
                  </View>
                </View>

                {/* Columna 2 */}
                <View style={styles.formSubCol}>
                  <View style={styles.inputField}>
                    <Text style={styles.inputLabel}>SUPERFICIE TOTAL (M²) *</Text>
                    <TextInput
                      style={styles.textInput}
                      value={area}
                      onChangeText={setArea}
                      keyboardType="numeric"
                      placeholder="5000"
                    />
                  </View>

                  <View style={styles.inputField}>
                    <Text style={styles.inputLabel}>SISTEMA DE RIEGO</Text>
                    <View style={styles.irrigationOptionRow}>
                      {(['GOTEO', 'GRAVEDAD', 'ASPERSION'] as const).map((type) => (
                        <TouchableOpacity
                          key={type}
                          style={[
                            styles.irrigationPill,
                            irrigation === type && styles.irrigationPillActive,
                          ]}
                          onPress={() => setIrrigation(type)}
                          activeOpacity={0.7}
                        >
                          <MaterialIcons
                            name={
                              type === 'GOTEO'
                                ? 'water-drop'
                                : type === 'ASPERSION'
                                ? 'grain'
                                : 'waves'
                            }
                            size={14}
                            color={irrigation === type ? '#FFFFFF' : Colors.primary}
                            style={{ marginRight: 4 }}
                          />
                          <Text
                            style={[
                              styles.irrigationPillText,
                              irrigation === type && styles.irrigationPillTextActive,
                            ]}
                          >
                            {type}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  <View style={styles.inputField}>
                    <Text style={styles.inputLabel}>COORDENADAS WGS84 (LATITUD, LONGITUD)</Text>
                    <View style={styles.coordsRow}>
                      <TextInput
                        style={[styles.textInput, { flex: 1 }]}
                        value={latitude}
                        onChangeText={setLatitude}
                        placeholder="Lat: -13.5823"
                        placeholderTextColor={Colors.textMuted}
                      />
                      <TextInput
                        style={[styles.textInput, { flex: 1 }]}
                        value={longitude}
                        onChangeText={setLongitude}
                        placeholder="Lng: -73.3541"
                        placeholderTextColor={Colors.textMuted}
                      />
                    </View>
                  </View>
                </View>
              </View>

              <View style={styles.formActionsRow}>
                <Button
                  title="Cancelar"
                  variant="outline"
                  size="sm"
                  onPress={() => setShowForm(false)}
                />
                <Button
                  title="Guardar en Catastro"
                  variant="primary"
                  size="sm"
                  iconName="save"
                  onPress={handleCreateParcel}
                />
              </View>
            </Card>
          )}

          {/* Listado de Parcelas */}
          {filteredParcels.length === 0 ? (
            <Card style={styles.emptyContainer}>
              <EmptyState
                icon="map"
                title="No se encontraron parcelas"
                description={
                  searchQuery || irrigationFilter !== 'TODAS'
                    ? 'Intente modificar los filtros o el término de búsqueda.'
                    : 'Aún no hay parcelas registradas en el catastro.'
                }
              />
            </Card>
          ) : (
            <View style={isDesktop ? styles.parcelGridDesktop : styles.parcelListMobile}>
              {filteredParcels.map((parcel) => {
                const producer = producers.find((p) => p.id === parcel.producerId);
                const producerName = producer?.fullName || 'Sin titular asignado';
                const producerCommunity = producer?.community || 'Andarapa';
                const areaHa = (parcel.totalAreaM2 / 10000).toFixed(2);

                // Lotes vinculados
                const parcelLots = lots.filter(
                  (l) => l.parcelId === parcel.id && l.status !== 'ELIMINADO_LOGICO'
                );

                return (
                  <Card
                    key={parcel.id}
                    style={[styles.parcelCard, isDesktop && styles.parcelCardDesktop]}
                  >
                    {/* Encabezado de Parcela */}
                    <View style={styles.cardHeader}>
                      <View style={{ flex: 1, marginRight: 8 }}>
                        <View style={styles.cardTitleRow}>
                          <MaterialIcons name="landscape" size={17} color={Colors.primary} style={{ marginRight: 5 }} />
                          <Text style={styles.cardTitleText} numberOfLines={1}>
                            {parcel.name}
                          </Text>
                        </View>
                        <Text style={styles.geoText}>
                          WGS84: {Number(parcel.latitude).toFixed(4)}, {Number(parcel.longitude).toFixed(4)}
                        </Text>
                      </View>

                      <View style={styles.headerBadges}>
                        <Badge
                          size="sm"
                          variant="altitude"
                          iconName="terrain"
                          label={`${parcel.altitudeMsnm} msnm`}
                        />
                        <Badge
                          size="sm"
                          variant={parcel.status === 'ACTIVA' ? 'success' : 'neutral'}
                          label={parcel.status}
                        />
                      </View>
                    </View>

                    {/* Fila de Titular */}
                    <View style={styles.producerInfoRow}>
                      <UserAvatar
                        name={producerName}
                        role="productor"
                        size={28}
                        showOnlinePip={false}
                        style={{ marginRight: 8 }}
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.producerNameText} numberOfLines={1}>
                          {producerName}
                        </Text>
                        <Text style={styles.producerCommunityText} numberOfLines={1}>
                          Comunidad: {producerCommunity}
                        </Text>
                      </View>
                    </View>

                    {/* Fila de Datos Agronómicos Reales */}
                    <View style={styles.metricsBar}>
                      <View style={styles.metricCell}>
                        <Text style={styles.metricTitle}>SUPERFICIE</Text>
                        <Text style={styles.metricValue}>{parcel.totalAreaM2.toLocaleString()} m²</Text>
                        <Text style={styles.metricSub}>{areaHa} Ha</Text>
                      </View>

                      <View style={styles.metricCell}>
                        <Text style={styles.metricTitle}>RIEGO</Text>
                        <View style={styles.metricInlineVal}>
                          <MaterialIcons
                            name={
                              parcel.irrigationType === 'GOTEO'
                                ? 'water-drop'
                                : parcel.irrigationType === 'ASPERSION'
                                ? 'grain'
                                : 'waves'
                            }
                            size={12}
                            color={Colors.primary}
                            style={{ marginRight: 3 }}
                          />
                          <Text style={styles.metricValue}>{parcel.irrigationType}</Text>
                        </View>
                        <Text style={styles.metricSub}>Tecnificado</Text>
                      </View>

                      <View style={styles.metricCell}>
                        <Text style={styles.metricTitle}>LOTES HASS</Text>
                        <Text style={styles.metricValue}>{parcelLots.length} Registrados</Text>
                        <Text style={styles.metricSub}>
                          {parcelLots.reduce((acc, l) => acc + (l.treeCount || 0), 0)} árboles
                        </Text>
                      </View>
                    </View>

                    {/* Resumen de Lotes y Códigos QR */}
                    <View style={styles.lotsSection}>
                      <Text style={styles.lotsSectionTitle}>
                        LOTES ASOCIADOS ({parcelLots.length}):
                      </Text>
                      {parcelLots.length === 0 ? (
                        <Text style={styles.noLotsText}>
                          Sin lotes emitidos aún. Emita un lote para habilitar el Pasaporte QR.
                        </Text>
                      ) : (
                        <View style={styles.lotsPillsWrap}>
                          {parcelLots.map((lot) => (
                            <View key={lot.id} style={styles.lotMiniBadge}>
                              <MaterialIcons name="eco" size={12} color={Colors.primary} style={{ marginRight: 3 }} />
                              <Text style={styles.lotMiniBadgeText}>
                                {lot.code} ({lot.variety})
                              </Text>
                            </View>
                          ))}
                        </View>
                      )}
                    </View>

                    {/* Acciones de la Tarjeta */}
                    <View style={styles.cardActionsRow}>
                      <Button
                        title="Ver Lotes"
                        variant="ghost"
                        size="sm"
                        iconName="grid-view"
                        onPress={() => router.push('/(admin)/lots' as Href)}
                      />

                      <Button
                        title="Pasaporte QR"
                        variant="primary"
                        size="sm"
                        iconName="qr-code-2"
                        onPress={() => handleOpenQrModal(parcel)}
                      />
                    </View>
                  </Card>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Modal Profesional de Pasaporte QR Vectorial */}
      {selectedParcelForQr && (
        <Modal
          visible={qrModalVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setQrModalVisible(false)}
        >
          <View style={styles.modalBackdrop}>
            <View style={[styles.modalCard, isDesktop && styles.modalCardDesktop]}>
              {/* Cabecera del Modal */}
              <View style={styles.modalHeader}>
                <View style={styles.modalHeaderTitleGroup}>
                  <MaterialIcons name="qr-code-2" size={24} color={Colors.primary} style={{ marginRight: 8 }} />
                  <View>
                    <Text style={styles.modalTitle}>Pasaporte Digital y Trazabilidad</Text>
                    <Text style={styles.modalSubtitle}>
                      {selectedParcelForQr.name} • Andarapa, Apurímac
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={() => setQrModalVisible(false)}
                  style={styles.modalCloseBtn}
                  activeOpacity={0.7}
                >
                  <MaterialIcons name="close" size={20} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                {selectedParcelLots.length === 0 ? (
                  <View style={styles.noLotsModalBox}>
                    <MaterialIcons name="info-outline" size={32} color={Colors.primary} style={{ marginBottom: 8 }} />
                    <Text style={styles.noLotsModalTitle}>Parcela sin Lotes Asignados</Text>
                    <Text style={styles.noLotsModalDesc}>
                      Los códigos QR de trazabilidad inmutable (RN-01) se vinculan a los lotes productivos.
                      Debe registrar al menos un lote para esta parcela para generar su Pasaporte Digital.
                    </Text>
                    <Button
                      title="Ir a Gestión de Lotes"
                      variant="primary"
                      size="sm"
                      iconName="add-business"
                      onPress={() => {
                        setQrModalVisible(false);
                        router.push('/(admin)/lots' as Href);
                      }}
                      style={{ marginTop: Spacing.md }}
                    />
                  </View>
                ) : (
                  <View style={styles.modalQrContent}>
                    {/* Selector de Lotes si hay más de uno */}
                    {selectedParcelLots.length > 1 && (
                      <View style={styles.lotTabsContainer}>
                        <Text style={styles.lotTabsTitle}>Seleccionar Lote:</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                          <View style={styles.lotTabsRow}>
                            {selectedParcelLots.map((lot, idx) => {
                              const isSelected = selectedLotIndexForQr === idx;
                              return (
                                <TouchableOpacity
                                  key={lot.id}
                                  style={[styles.lotTab, isSelected && styles.lotTabActive]}
                                  onPress={() => setSelectedLotIndexForQr(idx)}
                                  activeOpacity={0.7}
                                >
                                  <MaterialIcons
                                    name="qr-code"
                                    size={14}
                                    color={isSelected ? '#FFFFFF' : Colors.primary}
                                    style={{ marginRight: 4 }}
                                  />
                                  <Text
                                    style={[styles.lotTabText, isSelected && styles.lotTabTextActive]}
                                  >
                                    {lot.code}
                                  </Text>
                                </TouchableOpacity>
                              );
                            })}
                          </View>
                        </ScrollView>
                      </View>
                    )}

                    {/* Renderizador de QR Especializado */}
                    {activeLotForQr && (
                      <QrCodeRenderer
                        token={activeLotForQr.qrToken}
                        size={isDesktop ? 210 : 180}
                        ecl="H"
                        meta={{
                          lotCode: activeLotForQr.code,
                          parcelName: selectedParcelForQr.name,
                          producerName:
                            producers.find((p) => p.id === selectedParcelForQr.producerId)?.fullName ||
                            'Productor Andarapa',
                          variety: activeLotForQr.variety,
                          altitudeMsnm: selectedParcelForQr.altitudeMsnm,
                        }}
                        showActions={true}
                        showMetaCard={true}
                        onOpenTrace={(url) => {
                          setQrModalVisible(false);
                          router.push(`/trace/${activeLotForQr.qrToken}` as Href);
                        }}
                      />
                    )}
                  </View>
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}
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
    padding: Spacing.sm,
    paddingBottom: 40,
    alignItems: 'center',
  },
  contentDesktop: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: 60,
  },
  mainWrapper: {
    width: '100%',
    maxWidth: 1120,
    gap: Spacing.sm,
  },
  mainWrapperDesktop: {
    maxWidth: 1240,
    gap: Spacing.md,
  },

  // Resumen Estadístico
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
    width: '100%',
  },
  statBox: {
    flex: 1,
    minWidth: 140,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.sm,
    ...Shadows.tactile1,
  },
  statHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 9,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 0.5,
  },
  statNumber: {
    fontSize: 18,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    color: Colors.ink,
  },
  statFootnote: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    color: Colors.primary,
    fontWeight: '600',
    marginTop: 1,
  },

  // Barra de Búsqueda y Filtros
  toolbarCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.sm,
    gap: Spacing.xs,
    ...Shadows.tactile1,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 40,
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontFamily: Fonts.body,
    color: Colors.ink,
  },
  producerFilterBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainerHigh,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 6,
  },
  producerFilterText: {
    fontSize: 12,
    fontFamily: Fonts.body,
    fontWeight: '700',
    color: Colors.ink,
    flex: 1,
  },
  producerFilterClearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
    backgroundColor: Colors.surface,
    borderRadius: Radius.xs,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  producerFilterClearText: {
    fontSize: 10,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  filtersAndActionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  chipGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
  },
  filterGroupLabel: {
    fontSize: 11,
    fontFamily: Fonts.body,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginRight: 2,
  },
  filterChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterChipText: {
    fontSize: 11,
    fontFamily: Fonts.body,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },

  // Formulario
  formContainer: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.sm,
    ...Shadows.tactile1,
  },
  formHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingBottom: Spacing.xs,
  },
  formHeaderTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  formTitle: {
    fontSize: 15,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    color: Colors.ink,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1,
    borderColor: Colors.danger,
    borderRadius: Radius.sm,
    padding: Spacing.xs,
  },
  errorBannerText: {
    fontSize: 12,
    fontFamily: Fonts.body,
    color: Colors.danger,
    flex: 1,
  },
  formGrid: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  formColumn: {
    gap: Spacing.sm,
  },
  formSubCol: {
    flex: 1,
    gap: Spacing.xs,
  },
  inputField: {
    gap: 3,
  },
  inputLabel: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    color: Colors.textSecondary,
    letterSpacing: 0.4,
  },
  labelWithValidation: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  textInput: {
    height: 40,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
    fontSize: 13,
    fontFamily: Fonts.body,
    color: Colors.ink,
  },
  textInputError: {
    borderColor: Colors.danger,
  },
  producerSelectRow: {
    height: 42,
    justifyContent: 'center',
  },
  producerChipContainer: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  producerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 5,
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.full,
  },
  producerChipActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.borderStrong,
  },
  producerChipName: {
    fontSize: 11,
    fontFamily: Fonts.body,
    fontWeight: '700',
    color: Colors.ink,
    maxWidth: 140,
  },
  producerChipNameActive: {
    color: Colors.primary,
  },
  irrigationOptionRow: {
    flexDirection: 'row',
    gap: 6,
  },
  irrigationPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 38,
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
  },
  irrigationPillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  irrigationPillText: {
    fontSize: 11,
    fontFamily: Fonts.body,
    fontWeight: '700',
    color: Colors.primary,
  },
  irrigationPillTextActive: {
    color: '#FFFFFF',
  },
  coordsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  formActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.xs,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.xs,
  },

  // Grid de Parcelas
  parcelGridDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    width: '100%',
  },
  parcelListMobile: {
    gap: Spacing.sm,
    width: '100%',
  },

  // Tarjeta de Parcela
  parcelCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.sm,
    gap: Spacing.xs,
    ...Shadows.tactile1,
  },
  parcelCardDesktop: {
    width: '49.1%',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardTitleText: {
    fontSize: 15,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    color: Colors.ink,
  },
  geoText: {
    fontSize: 10,
    color: Colors.textMuted,
    fontFamily: Fonts.mono,
    marginTop: 1,
  },
  headerBadges: {
    alignItems: 'flex-end',
    gap: 3,
  },
  producerInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainerLow,
    padding: 6,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  producerNameText: {
    fontSize: 12,
    fontFamily: Fonts.body,
    fontWeight: '700',
    color: Colors.ink,
  },
  producerCommunityText: {
    fontSize: 10,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
  },
  metricsBar: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: Radius.sm,
    padding: Spacing.xs,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  metricCell: {
    flex: 1,
    alignItems: 'center',
  },
  metricTitle: {
    fontSize: 8,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 0.4,
  },
  metricValue: {
    fontSize: 12,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    color: Colors.ink,
    marginTop: 1,
  },
  metricInlineVal: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 1,
  },
  metricSub: {
    fontSize: 9,
    fontFamily: Fonts.mono,
    color: Colors.primary,
    fontWeight: '600',
  },
  lotsSection: {
    paddingVertical: 2,
    gap: 3,
  },
  lotsSectionTitle: {
    fontSize: 9,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 0.4,
  },
  noLotsText: {
    fontSize: 10,
    fontFamily: Fonts.body,
    color: Colors.textMuted,
    fontStyle: 'italic',
  },
  lotsPillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  lotMiniBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  lotMiniBadgeText: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '700',
    color: Colors.primary,
  },
  cardActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: Spacing.xs,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 6,
  },

  // Estado Vacío
  emptyContainer: {
    padding: Spacing.xl,
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
  },
  emptyTitle: {
    fontSize: 15,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    color: Colors.ink,
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 12,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    maxWidth: 320,
  },

  // Modal QR
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(12, 59, 36, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.sm,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '90%',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.tactile2,
    overflow: 'hidden',
  },
  modalCardDesktop: {
    maxWidth: 460,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.surfaceContainerLow,
  },
  modalHeaderTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  modalTitle: {
    fontSize: 15,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    color: Colors.ink,
  },
  modalSubtitle: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    color: Colors.textSecondary,
  },
  modalCloseBtn: {
    padding: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceContainerHigh,
  },
  modalBody: {
    padding: Spacing.md,
  },
  modalQrContent: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
  noLotsModalBox: {
    alignItems: 'center',
    padding: Spacing.lg,
    gap: 6,
  },
  noLotsModalTitle: {
    fontSize: 16,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    color: Colors.ink,
    textAlign: 'center',
  },
  noLotsModalDesc: {
    fontSize: 12,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  lotTabsContainer: {
    width: '100%',
    gap: 4,
    marginBottom: 4,
  },
  lotTabsTitle: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 0.5,
  },
  lotTabsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  lotTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
  },
  lotTabActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  lotTabText: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    fontWeight: '700',
    color: Colors.primary,
  },
  lotTabTextActive: {
    color: '#FFFFFF',
  },
});
