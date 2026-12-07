// expo/app/(admin)/parcels.tsx
// Gestión y Catastro de Parcelas Georreferenciadas de Palto Hass - AGRONEX OS
// Andean Botanical Precision • Cero Emojis • Cero Em-Dashes
// Validación Altitudinal RN-04 (2,000 a 3,800 m s.n.m.) • Códigos QR Vectoriales (ISO/IEC 18004)

import React, { useState, useMemo } from 'react';
import {
  View,
  ScrollView,
  Pressable,
  TextInput,
  StyleSheet,
  Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams, type Href } from 'expo-router';
import { useApp } from '../../src/context/AppProvider';
import { useTheme } from '../../src/theme/ThemeProvider';
import { useResponsive } from '../../src/theme/useResponsive';
import { Radius, Spacing, Shadows, Fonts } from '../../src/theme/tokens';
import { Icon } from '../../src/theme/icons';
import {
  Card,
  Badge,
  Button,
  Header,
  EmptyState,
  GpsAccuracyChip,
  Modal,
  ModalHeader,
  ModalBody,
  CalligraphRNText as Text,
} from '../../src/components/ui';
import { UserAvatar } from '../../src/components/UserAvatar';
import { QrCodeRenderer } from '../../src/components/QrCodeRenderer';
import { useToast } from '../../src/context/ToastContext';
import {
  ParcelLotModal,
  GpsPermissionModal,
  LocationPickerModal,
} from '../../src/components/modals';
import { isValidAltitude } from '../../src/utils/formValidation';
import { useBranches } from '../../src/services/branchService';
import type { ClientAction, Parcel, Lot, Producer } from '../../../packages/contracts/src';

const IRRIGATION_FILTERS = ['TODAS', 'GOTEO', 'GRAVEDAD', 'ASPERSION'] as const;
const STATUS_FILTERS = ['TODAS', 'ACTIVA', 'INACTIVA'] as const;

const IRRIGATION_LABELS: Record<string, string> = {
  TODAS: 'Riego',
  GOTEO: 'Goteo',
  ASPERSION: 'Aspersión',
  GRAVEDAD: 'Gravedad',
};

export default function ParcelsScreen() {
  const router = useRouter();
  const { producerId: paramProducerId } = useLocalSearchParams<{ producerId?: string }>();
  const { snapshot, dispatch } = useApp();
  const { activeBranch, activeBranchBadge } = useBranches();
  const theme = useTheme();
  const colors = theme.colors as typeof theme.colors & { overlay?: string };
  const { isDesktop } = useResponsive();
  const toast = useToast();

  const parcels: Parcel[] = snapshot?.parcels || [];
  const producers: Producer[] = snapshot?.producers || [];
  const lots: Lot[] = snapshot?.lots || [];

  const [parcelLotModalVisible, setParcelLotModalVisible] = useState(false);
  const [parcelLotModalTab, setParcelLotModalTab] = useState<'parcel' | 'lot'>('parcel');
  const [modalInitialParcelId, setModalInitialParcelId] = useState<string | undefined>(undefined);

  // Formulario rápido inline
  const [showInlineForm, setShowInlineForm] = useState(false);
  const [name, setName] = useState('');
  const [altitude, setAltitude] = useState('2850');
  const [area, setArea] = useState('5000');
  const [latitude, setLatitude] = useState('-13.5823');
  const [longitude, setLongitude] = useState('-73.3541');
  const [irrigation, setIrrigation] = useState<'GOTEO' | 'GRAVEDAD' | 'ASPERSION'>('GOTEO');
  const [selectedProducerId, setSelectedProducerId] = useState(producers[0]?.id || '');
  const [formError, setFormError] = useState<string | null>(null);
  const [inlineGpsModalVisible, setInlineGpsModalVisible] = useState(false);
  const [inlineMapModalVisible, setInlineMapModalVisible] = useState(false);
  const [inlineAccuracyMeters, setInlineAccuracyMeters] = useState<number | null>(null);

  // Filtros y Búsqueda
  const [searchQuery, setSearchQuery] = useState('');
  const [irrigationFilter, setIrrigationFilter] = useState<string>('TODAS');
  const [statusFilter, setStatusFilter] = useState<string>('TODAS');
  const [filterProducerId, setFilterProducerId] = useState<string | null>(paramProducerId || null);

  // Estado del Modal de Pasaporte QR
  const [qrModalVisible, setQrModalVisible] = useState(false);
  const [selectedParcelForQr, setSelectedParcelForQr] = useState<Parcel | null>(null);
  const [selectedLotIndexForQr, setSelectedLotIndexForQr] = useState(0);

  const numericAltitude = Number(altitude);
  const isAltitudeValid = isValidAltitude(numericAltitude);

  const filteredParcels = useMemo(() => {
    return parcels.filter((p) => {
      if (filterProducerId && p.producerId !== filterProducerId) {
        return false;
      }
      if (statusFilter !== 'TODAS' && p.status !== statusFilter) {
        return false;
      }
      if (irrigationFilter !== 'TODAS' && p.irrigationType !== irrigationFilter) {
        return false;
      }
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

  const stats = useMemo(() => {
    const totalCount = parcels.length;
    const activeCount = parcels.filter((p) => p.status === 'ACTIVA').length;
    const totalAreaM2 = parcels.reduce((sum, p) => sum + (p.totalAreaM2 || 0), 0);
    const totalAreaHa = (totalAreaM2 / 10000).toFixed(2);

    const altitudes = parcels.map((p) => p.altitudeMsnm || activeBranch.altitudeMsnm);
    const avgAlt =
      altitudes.length > 0
        ? Math.round(altitudes.reduce((a, b) => a + b, 0) / altitudes.length)
        : activeBranch.altitudeMsnm;

    const linkedLots = lots.filter((l) => l.status !== 'ELIMINADO_LOGICO');
    const totalTrees = linkedLots.reduce((sum, l) => sum + (l.treeCount || 0), 0);

    return {
      totalCount,
      activeCount,
      totalAreaM2,
      totalAreaHa,
      avgAlt,
      lotCount: linkedLots.length,
      totalTrees,
    };
  }, [parcels, lots]);

  const lotsByParcelId = useMemo(() => {
    const map = new Map<string, typeof lots>();
    for (const lot of lots) {
      if (lot.status === 'ELIMINADO_LOGICO') continue;
      const arr = map.get(lot.parcelId) || [];
      arr.push(lot);
      map.set(lot.parcelId, arr);
    }
    return map;
  }, [lots]);

  const handleCreateParcelInline = () => {
    setFormError(null);

    if (!name.trim()) {
      const msg = 'El nombre de la parcela es obligatorio.';
      setFormError(msg);
      toast.warning('Dato Obligatorio', msg);
      return;
    }

    const alt = Number(altitude);
    if (!isValidAltitude(alt)) {
      const msg = 'La altitud debe estar entre 2,000 y 3,800 m s.n.m. para Andarapa (RN-04).';
      setFormError(msg);
      toast.error('Altitud No Permitida (RN-04)', msg);
      return;
    }

    const areaM2 = Number(area);
    if (isNaN(areaM2) || areaM2 <= 0) {
      const msg = 'Ingrese una superficie válida en metros cuadrados (m²).';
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
      'Parcela Registrada',
      `"${name.trim()}" (${alt} msnm) registrada en catastro (RN-04).`
    );

    setName('');
    setArea('5000');
    setAltitude('2850');
    setShowInlineForm(false);
  };

  const handleOpenQrModal = (parcel: Parcel) => {
    setSelectedParcelForQr(parcel);
    setSelectedLotIndexForQr(0);
    setQrModalVisible(true);
  };

  const handleOpenLotModalFromParcel = (parcel: Parcel) => {
    setQrModalVisible(false);
    setModalInitialParcelId(parcel.id);
    setParcelLotModalTab('lot');
    setParcelLotModalVisible(true);
  };

  const selectedParcelLots = useMemo(() => {
    if (!selectedParcelForQr) return [];
    return lots.filter(
      (l) => l.parcelId === selectedParcelForQr.id && l.status !== 'ELIMINADO_LOGICO'
    );
  }, [selectedParcelForQr, lots]);

  const activeLotForQr = selectedParcelLots[selectedLotIndexForQr] || null;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Header
        title="Parcelas"
        subtitle={`${activeBranchBadge} · ${stats.totalCount} predios · ${stats.totalAreaHa} ha`}
        showBack
        rightAction={
          <Button
            title="Nueva"
            variant="primary"
            size="sm"
            iconName="plus"
            onPress={() => {
              setParcelLotModalTab('parcel');
              setModalInitialParcelId(undefined);
              setParcelLotModalVisible(true);
            }}
          />
        }
      />

      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.mainWrapper, isDesktop && styles.mainWrapperDesktop]}>
          {/* KPIs Ultra-Compactos (Consistente con Productores) */}
          <View style={styles.kpiRow}>
            <View style={[styles.kpiItem, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Icon name="land-plot" size={14} color={colors.primary} />
              <Text style={[styles.kpiValue, { color: colors.text }]}>{stats.totalCount}</Text>
              <Text style={[styles.kpiLabel, { color: colors.textMuted }]} numberOfLines={1}>
                Total ({stats.activeCount} act.)
              </Text>
            </View>

            <View style={[styles.kpiItem, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Icon name="sprout" size={14} color={colors.primary} />
              <Text style={[styles.kpiValue, { color: colors.text }]}>{stats.totalAreaHa} ha</Text>
              <Text style={[styles.kpiLabel, { color: colors.textMuted }]} numberOfLines={1}>
                Superficie
              </Text>
            </View>

            <View style={[styles.kpiItem, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Icon name="mountain" size={14} color={colors.primary} />
              <Text style={[styles.kpiValue, { color: colors.text }]}>{stats.avgAlt} m</Text>
              <Text style={[styles.kpiLabel, { color: colors.textMuted }]} numberOfLines={1}>
                Altitud Media
              </Text>
            </View>

            <View style={[styles.kpiItem, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Icon name="qr-code" size={14} color={colors.primary} />
              <Text style={[styles.kpiValue, { color: colors.text }]}>{stats.lotCount}</Text>
              <Text style={[styles.kpiLabel, { color: colors.textMuted }]} numberOfLines={1}>
                Lotes QR
              </Text>
            </View>
          </View>

          {/* Buscador y Filtros Compactos (Consistente con Productores) */}
          <View
            style={[
              styles.toolbarCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View
              style={[
                styles.searchRow,
                { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
              ]}
            >
              <Icon name="search" size={16} color={colors.textMuted} />
              <TextInput
                style={[styles.searchInput, { color: colors.text }]}
                placeholder="Buscar por parcela, productor o comunidad..."
                placeholderTextColor={colors.textMuted}
                value={searchQuery}
                onChangeText={setSearchQuery}
                autoCorrect={false}
              />
              {searchQuery.length > 0 && (
                <Pressable
                  onPress={() => setSearchQuery('')}
                  style={styles.clearSearchBtn}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Limpiar texto de búsqueda"
                >
                  <Icon name="x" size={15} color={colors.textMuted} />
                </Pressable>
              )}
              <Text style={[styles.resultCounterText, { color: colors.textMuted }]}>
                {filteredParcels.length}/{parcels.length}
              </Text>
            </View>

            {filterProducerId && (
              <View
                style={[
                  styles.producerFilterBanner,
                  { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder },
                ]}
              >
                <Icon name="user" size={14} color={colors.primary} />
                <Text style={[styles.producerFilterText, { color: colors.primaryDark }]} numberOfLines={1}>
                  Titular: {producers.find((p) => p.id === filterProducerId)?.fullName || 'Productor'}
                </Text>
                <Pressable
                  onPress={() => setFilterProducerId(null)}
                  style={[
                    styles.producerFilterClearBtn,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <Icon name="close" size={11} color={colors.textSecondary} />
                  <Text style={[styles.producerFilterClearText, { color: colors.textSecondary }]}>
                    Ver todas
                  </Text>
                </Pressable>
              </View>
            )}

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filtersScrollRow}
            >
              {STATUS_FILTERS.map((st) => {
                const isActive = statusFilter === st;
                const isRed = st === 'INACTIVA';
                const inactiveCount = Math.max(0, stats.totalCount - stats.activeCount);
                return (
                  <Pressable
                    key={st}
                    onPress={() => setStatusFilter(st)}
                    hitSlop={4}
                    style={[
                      styles.filterChip,
                      {
                        backgroundColor: isActive
                          ? isRed
                            ? colors.danger
                            : colors.primary
                          : colors.surfaceSubtle,
                        borderColor: isActive
                          ? isRed
                            ? colors.danger
                            : colors.primary
                          : colors.border,
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`Filtrar por ${st}`}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        {
                          color: isActive ? colors.onPrimary : colors.textSecondary,
                          fontWeight: isActive ? '700' : '600',
                        },
                      ]}
                    >
                      {st === 'TODAS'
                        ? 'Todos'
                        : st === 'ACTIVA'
                        ? `Activas (${stats.activeCount})`
                        : `Inactivas (${inactiveCount})`}
                    </Text>
                  </Pressable>
                );
              })}

              <View style={[styles.filterDivider, { backgroundColor: colors.border }]} />

              {IRRIGATION_FILTERS.map((opt) => {
                const isSelected = irrigationFilter === opt;
                return (
                  <Pressable
                    key={opt}
                    onPress={() => setIrrigationFilter(opt)}
                    hitSlop={4}
                    style={[
                      styles.filterChip,
                      {
                        backgroundColor: isSelected ? colors.primarySoft : colors.surfaceSubtle,
                        borderColor: isSelected ? colors.primary : colors.border,
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`Filtrar por riego ${opt}`}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        {
                          color: isSelected ? colors.primaryDark : colors.textSecondary,
                          fontWeight: isSelected ? '700' : '500',
                        },
                      ]}
                    >
                      {IRRIGATION_LABELS[opt] || opt}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Formulario Rápido Inline (Opcional) */}
          {showInlineForm && (
            <View
              style={[
                styles.formContainer,
                { backgroundColor: colors.surface, borderColor: colors.borderStrong },
              ]}
            >
              {formError && (
                <View
                  style={[
                    styles.errorBanner,
                    { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                  ]}
                >
                  <Icon name="alert" size={14} color={colors.danger} />
                  <Text style={[styles.errorBannerText, { color: colors.danger }]}>{formError}</Text>
                </View>
              )}

              <View style={isDesktop ? styles.formGrid : styles.formColumn}>
                <View style={styles.formSubCol}>
                  <View style={styles.inputField}>
                    <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                      NOMBRE DE LA PARCELA O CHACRA *
                    </Text>
                    <TextInput
                      style={[
                        styles.textInput,
                        {
                          backgroundColor: colors.surfaceSubtle,
                          borderColor: colors.border,
                          color: colors.text,
                        },
                      ]}
                      placeholder="Ej: Parcela Los Sauces"
                      placeholderTextColor={colors.textMuted}
                      value={name}
                      onChangeText={setName}
                    />
                  </View>

                  <View style={styles.inputField}>
                    <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                      DUEÑO DEL TERRENO (PRODUCTOR EMPADRONADO) *
                    </Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      <View style={styles.producerChipContainer}>
                        {producers.map((p) => {
                          const isSelected = (selectedProducerId || producers[0]?.id) === p.id;
                          return (
                            <Pressable
                              key={p.id}
                              style={[
                                styles.producerChip,
                                {
                                  backgroundColor: isSelected ? colors.primarySoft : colors.surfaceSubtle,
                                  borderColor: isSelected ? colors.primary : colors.border,
                                },
                              ]}
                              onPress={() => setSelectedProducerId(p.id)}
                            >
                              <UserAvatar
                                name={p.fullName}
                                role="productor"
                                size={20}
                                showOnlinePip={false}
                              />
                              <Text
                                style={[
                                  styles.producerChipName,
                                  {
                                    color: isSelected ? colors.primaryDark : colors.text,
                                    fontWeight: isSelected ? '700' : '500',
                                  },
                                ]}
                                numberOfLines={1}
                              >
                                {p.fullName}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </ScrollView>
                  </View>

                  <View style={styles.inputField}>
                    <View style={styles.labelWithValidation}>
                      <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                        ALTURA DEL TERRENO (ALTITUD EN M S.N.M.) *
                      </Text>
                      <Badge
                        size="sm"
                        variant={isAltitudeValid ? 'success' : 'danger'}
                        label={isAltitudeValid ? 'RN-04 OK' : 'Fuera RN-04'}
                      />
                    </View>
                    <TextInput
                      style={[
                        styles.textInput,
                        {
                          backgroundColor: colors.surfaceSubtle,
                          borderColor: isAltitudeValid ? colors.border : colors.danger,
                          color: colors.text,
                        },
                      ]}
                      value={altitude}
                      onChangeText={setAltitude}
                      keyboardType="numeric"
                      placeholder="2850"
                      placeholderTextColor={colors.textMuted}
                    />
                  </View>
                </View>

                <View style={styles.formSubCol}>
                  <View style={styles.inputField}>
                    <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                      TAMAÑO TOTAL DEL TERRENO (M²) *
                    </Text>
                    <TextInput
                      style={[
                        styles.textInput,
                        {
                          backgroundColor: colors.surfaceSubtle,
                          borderColor: colors.border,
                          color: colors.text,
                        },
                      ]}
                      value={area}
                      onChangeText={setArea}
                      keyboardType="numeric"
                      placeholder="5000"
                      placeholderTextColor={colors.textMuted}
                    />
                  </View>

                  <View style={styles.inputField}>
                    <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                      FORMA O SISTEMA DE RIEGO
                    </Text>
                    <View style={styles.irrigationOptionRow}>
                      {(['GOTEO', 'GRAVEDAD', 'ASPERSION'] as const).map((type) => {
                        const isSelected = irrigation === type;
                        return (
                          <Pressable
                            key={type}
                            style={[
                              styles.irrigationPill,
                              {
                                backgroundColor: isSelected ? colors.primary : colors.surfaceSubtle,
                                borderColor: isSelected ? colors.primary : colors.border,
                              },
                            ]}
                            onPress={() => setIrrigation(type)}
                          >
                            <Text
                              style={[
                                styles.irrigationPillText,
                                {
                                  color: isSelected ? colors.onPrimary : colors.textSecondary,
                                  fontWeight: isSelected ? '700' : '600',
                                },
                              ]}
                            >
                              {type}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>

                  <View style={styles.inputField}>
                    <View style={styles.labelWithValidation}>
                      <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                        UBICACIÓN GPS (LATITUD, LONGITUD)
                      </Text>
                      {inlineAccuracyMeters !== null && (
                        <GpsAccuracyChip
                          accuracyMeters={inlineAccuracyMeters}
                          onRefresh={() => setInlineGpsModalVisible(true)}
                        />
                      )}
                    </View>

                    <View style={styles.inlineGpsActionsRow}>
                      <Button
                        title="Obtener mi ubicación GPS"
                        variant="outline"
                        size="sm"
                        iconName="gps"
                        onPress={() => setInlineGpsModalVisible(true)}
                      />
                      <Button
                        title="Seleccionar en el Mapa"
                        variant="secondary"
                        size="sm"
                        iconName="map"
                        onPress={() => setInlineMapModalVisible(true)}
                      />
                    </View>

                    <View style={styles.coordsRow}>
                      <TextInput
                        style={[
                          styles.textInput,
                          {
                            flex: 1,
                            backgroundColor: colors.surfaceSubtle,
                            borderColor: colors.border,
                            color: colors.text,
                          },
                        ]}
                        value={latitude}
                        onChangeText={setLatitude}
                        placeholder="Lat: -13.5823"
                        placeholderTextColor={colors.textMuted}
                      />
                      <TextInput
                        style={[
                          styles.textInput,
                          {
                            flex: 1,
                            backgroundColor: colors.surfaceSubtle,
                            borderColor: colors.border,
                            color: colors.text,
                          },
                        ]}
                        value={longitude}
                        onChangeText={setLongitude}
                        placeholder="Lng: -73.3541"
                        placeholderTextColor={colors.textMuted}
                      />
                    </View>
                  </View>
                </View>
              </View>

              <View style={[styles.formActionsRow, { borderTopColor: colors.border }]}>
                <Button
                  title="Cancelar"
                  variant="outline"
                  size="sm"
                  onPress={() => setShowInlineForm(false)}
                />
                <Button
                  title="Guardar"
                  variant="primary"
                  size="sm"
                  iconName="check_circle"
                  onPress={handleCreateParcelInline}
                />
              </View>
            </View>
          )}

          {/* Listado de Parcelas Catastradas */}
          {filteredParcels.length === 0 ? (
            <Card
              style={[
                styles.emptyContainer,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <EmptyState
                icon="parcela"
                title="No se encontraron parcelas"
                description={
                  searchQuery || irrigationFilter !== 'TODAS'
                    ? 'Intente modificar los filtros o el término de búsqueda.'
                    : 'Aún no hay parcelas registradas en el catastro.'
                }
                actionLabel="Nueva Parcela"
                onAction={() => {
                  setParcelLotModalTab('parcel');
                  setParcelLotModalVisible(true);
                }}
              />
            </Card>
          ) : isDesktop ? (
            /* TABLA DE ESCRITORIO (Consistente con Productores) */
            <Card
              style={[
                styles.tableCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.tableScrollContainer}
              >
                <View style={styles.tableInner}>
                  <View
                    style={[
                      styles.tableHeader,
                      {
                        backgroundColor: colors.surfaceSubtle,
                        borderBottomColor: colors.border,
                      },
                    ]}
                  >
                    <View style={styles.colName}>
                      <Text style={[styles.th, { color: colors.textSecondary }]}>PARCELA</Text>
                    </View>
                    <View style={styles.colProducer}>
                      <Text style={[styles.th, { color: colors.textSecondary }]}>PRODUCTOR · COMUNIDAD</Text>
                    </View>
                    <View style={styles.colArea}>
                      <Text style={[styles.th, { color: colors.textSecondary }]}>SUPERFICIE · ALTITUD</Text>
                    </View>
                    <View style={styles.colIrrigation}>
                      <Text style={[styles.th, { color: colors.textSecondary }]}>RIEGO</Text>
                    </View>
                    <View style={styles.colLots}>
                      <Text style={[styles.th, { color: colors.textSecondary }]}>LOTES QR</Text>
                    </View>
                    <View style={styles.colStatus}>
                      <Text style={[styles.th, { color: colors.textSecondary }]}>ESTADO</Text>
                    </View>
                    <View style={styles.colActions}>
                      <Text style={[styles.th, { color: colors.textSecondary, textAlign: 'right' }]}>
                        ACCIONES
                      </Text>
                    </View>
                  </View>

                  {filteredParcels.map((parcel) => {
                    const producer = producers.find((p) => p.id === parcel.producerId);
                    const producerName = producer?.fullName || 'Sin titular';
                    const producerCommunity = producer?.community || 'Andarapa';
                    const areaHa = (parcel.totalAreaM2 / 10000).toFixed(2);
                    const irrigationLabel =
                      IRRIGATION_LABELS[parcel.irrigationType] || parcel.irrigationType;
                    const parcelLots = lotsByParcelId.get(parcel.id) || [];
                    const primaryLotCode = parcelLots[0]?.code;
                    const extraLotsCount = Math.max(0, parcelLots.length - 1);
                    const isInactive = parcel.status === 'INACTIVA';

                    return (
                      <View
                        key={parcel.id}
                        style={[
                          styles.tableRow,
                          {
                            backgroundColor: colors.surface,
                            borderBottomColor: colors.border,
                          },
                          isInactive && { opacity: 0.78 },
                        ]}
                      >
                        <View style={styles.colName}>
                          <View style={styles.nameCellRow}>
                            <View
                              style={[
                                styles.entityAvatarTable,
                                {
                                  backgroundColor: colors.primarySoft,
                                  borderColor: colors.border,
                                },
                              ]}
                            >
                              <Icon name="land-plot" size={14} color={colors.primary} />
                            </View>
                            <Text
                              style={[
                                styles.parcelNameTable,
                                { color: isInactive ? colors.textMuted : colors.text },
                              ]}
                              numberOfLines={1}
                            >
                              {parcel.name}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.colProducer}>
                          <Text style={[styles.geoTextPrimary, { color: colors.text }]} numberOfLines={1}>
                            {producerName} · {producerCommunity}
                          </Text>
                        </View>

                        <View style={styles.colArea}>
                          <Text style={[styles.monoTableText, { color: colors.textSecondary }]}>
                            {areaHa} ha · {parcel.altitudeMsnm} m
                          </Text>
                        </View>

                        <View style={styles.colIrrigation}>
                          <Badge size="sm" variant="neutral" label={irrigationLabel} />
                        </View>

                        <View style={styles.colLots}>
                          <Badge
                            size="sm"
                            variant={primaryLotCode ? 'success' : 'neutral'}
                            label={
                              primaryLotCode
                                ? `${primaryLotCode}${extraLotsCount > 0 ? ` +${extraLotsCount}` : ''}`
                                : 'Sin lotes'
                            }
                          />
                        </View>

                        <View style={styles.colStatus}>
                          <Badge
                            size="sm"
                            variant={isInactive ? 'danger' : 'success'}
                            label={isInactive ? 'INACTIVA' : 'ACTIVA'}
                          />
                        </View>

                        <View style={styles.colActions}>
                          <Pressable
                            hitSlop={6}
                            style={({ pressed }) => [
                              styles.iconBtn,
                              { backgroundColor: pressed ? colors.border : colors.surfaceSubtle },
                            ]}
                            onPress={() => router.push('/(admin)/lots' as Href)}
                            accessibilityRole="button"
                            accessibilityLabel={`Ver lotes de ${parcel.name}`}
                          >
                            <Icon name="sprout" size={13} color={colors.textSecondary} />
                          </Pressable>

                          <Pressable
                            hitSlop={6}
                            style={({ pressed }) => [
                              styles.iconBtn,
                              { backgroundColor: pressed ? colors.border : colors.surfaceSubtle },
                            ]}
                            onPress={() => handleOpenLotModalFromParcel(parcel)}
                            accessibilityRole="button"
                            accessibilityLabel={`Emitir lote en ${parcel.name}`}
                          >
                            <Icon name="plus" size={13} color={colors.primary} />
                          </Pressable>

                          <Pressable
                            hitSlop={6}
                            style={({ pressed }) => [
                              styles.iconBtn,
                              { backgroundColor: pressed ? colors.border : colors.primarySoft },
                            ]}
                            onPress={() => handleOpenQrModal(parcel)}
                            accessibilityRole="button"
                            accessibilityLabel={`Ver código QR de ${parcel.name}`}
                          >
                            <Icon name="qr-code" size={13} color={colors.primary} />
                          </Pressable>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </ScrollView>
            </Card>
          ) : (
            /* TARJETAS MÓVILES COMPACTAS Y SIMÉTRICAS (Idénticas a Productores) */
            <View style={styles.cardsListMobile}>
              {filteredParcels.map((parcel) => {
                const producer = producers.find((p) => p.id === parcel.producerId);
                const producerName = producer?.fullName || 'Sin titular';
                const producerCommunity = producer?.community || 'Andarapa';
                const areaHa = (parcel.totalAreaM2 / 10000).toFixed(2);
                const irrigationLabel =
                  IRRIGATION_LABELS[parcel.irrigationType] || parcel.irrigationType;

                const parcelLots = lotsByParcelId.get(parcel.id) || [];
                const primaryLotCode = parcelLots[0]?.code;
                const extraLotsCount = Math.max(0, parcelLots.length - 1);
                const isInactive = parcel.status === 'INACTIVA';

                return (
                  <View
                    key={parcel.id}
                    style={[
                      styles.parcelCardMobile,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                      isInactive && { opacity: 0.82 },
                    ]}
                  >
                    {/* Fila Principal: Icono + Nombre + Subtítulo Compacto + Estado */}
                    <View style={styles.cardHeaderMobile}>
                      <View
                        style={[
                          styles.entityAvatarMobile,
                          {
                            backgroundColor: colors.primarySoft,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        <Icon name="land-plot" size={17} color={colors.primary} />
                      </View>

                      <View style={styles.cardIdentityCol}>
                        <Text
                          style={[
                            styles.cardParcelName,
                            { color: isInactive ? colors.textMuted : colors.text },
                          ]}
                          numberOfLines={1}
                        >
                          {parcel.name}
                        </Text>
                        <Text
                          style={[styles.cardSubMeta, { color: colors.textSecondary }]}
                          numberOfLines={1}
                        >
                          {producerName} · {producerCommunity} · {areaHa} ha · {parcel.altitudeMsnm} m · {irrigationLabel}
                        </Text>
                      </View>

                      <Badge
                        size="sm"
                        variant={isInactive ? 'danger' : 'success'}
                        label={isInactive ? 'INACTIVA' : 'ACTIVA'}
                      />
                    </View>

                    {/* Barra Inferior de Acciones Simétrica */}
                    <View style={[styles.cardActionsBarMobile, { borderTopColor: colors.border }]}>
                      <View style={styles.actionsLeftMobile}>
                        <Pressable
                          hitSlop={6}
                          style={({ pressed }) => [
                            styles.mobilePillBtnOutline,
                            {
                              backgroundColor: pressed ? colors.border : colors.surfaceSubtle,
                              borderColor: colors.border,
                            },
                          ]}
                          onPress={() => router.push('/(admin)/lots' as Href)}
                          accessibilityRole="button"
                          accessibilityLabel={`Ver lotes de ${parcel.name}`}
                        >
                          <Icon name="sprout" size={12} color={colors.textSecondary} />
                          <Text style={[styles.mobilePillBtnText, { color: colors.textSecondary }]}>
                            {primaryLotCode
                              ? `${primaryLotCode}${extraLotsCount > 0 ? ` +${extraLotsCount}` : ''}`
                              : 'Lotes'}
                          </Text>
                        </Pressable>
                      </View>

                      <View style={styles.actionsRightMobile}>
                        <Pressable
                          hitSlop={6}
                          style={({ pressed }) => [
                            styles.iconBtn,
                            { backgroundColor: pressed ? colors.border : colors.surfaceSubtle },
                          ]}
                          onPress={() => handleOpenLotModalFromParcel(parcel)}
                          accessibilityRole="button"
                          accessibilityLabel={`Emitir lote en ${parcel.name}`}
                        >
                          <Icon name="plus" size={13} color={colors.primary} />
                        </Pressable>

                        <Pressable
                          hitSlop={6}
                          style={[
                            styles.iconBtn,
                            { backgroundColor: colors.primarySoft },
                          ]}
                          onPress={() => handleOpenQrModal(parcel)}
                          accessibilityRole="button"
                          accessibilityLabel={`Ver código QR de ${parcel.name}`}
                        >
                          <Icon name="qr-code" size={13} color={colors.primary} />
                        </Pressable>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Modal de Pasaporte QR Vectorial */}
      {selectedParcelForQr && (
        <Modal
          visible={qrModalVisible}
          onClose={() => setQrModalVisible(false)}
          size="sm"
        >
          <ModalHeader
            title="Pasaporte QR"
            subtitle={`${selectedParcelForQr.name} · Andarapa`}
            iconName="lote_qr"
            onClose={() => setQrModalVisible(false)}
          />
          <ModalBody>
            {selectedParcelLots.length === 0 ? (
              <View style={styles.noLotsModalBox}>
                <View
                  style={[
                    styles.emptyQrIconWrapper,
                    { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder },
                  ]}
                >
                  <Icon name="info" size={28} color={colors.primary} />
                </View>
                <Text style={[styles.noLotsModalTitle, { color: colors.text }]}>
                  Sin Lotes Asignados
                </Text>
                <Text style={[styles.noLotsModalDesc, { color: colors.textSecondary }]}>
                  Emita un lote productivo para generar el pasaporte QR de esta parcela.
                </Text>
                <Button
                  title="Emitir Lote QR"
                  variant="primary"
                  size="sm"
                  iconName="plus"
                  onPress={() => handleOpenLotModalFromParcel(selectedParcelForQr)}
                  style={{ marginTop: Spacing.xs }}
                />
              </View>
            ) : (
              <View style={styles.modalQrContent}>
                {selectedParcelLots.length > 1 && (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={styles.lotTabsRow}>
                      {selectedParcelLots.map((lot, idx) => {
                        const isSelected = selectedLotIndexForQr === idx;
                        return (
                          <Pressable
                            key={lot.id}
                            style={[
                              styles.lotTab,
                              {
                                backgroundColor: isSelected ? colors.primary : colors.surfaceSubtle,
                                borderColor: isSelected ? colors.primary : colors.border,
                              },
                            ]}
                            onPress={() => setSelectedLotIndexForQr(idx)}
                          >
                            <Text
                              style={[
                                styles.lotTabText,
                                {
                                  color: isSelected ? colors.onPrimary : colors.text,
                                  fontWeight: isSelected ? '700' : '600',
                                },
                              ]}
                            >
                              {lot.code}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </ScrollView>
                )}

                {activeLotForQr && (
                  <QrCodeRenderer
                    token={activeLotForQr.qrToken}
                    size={isDesktop ? 200 : 176}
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
                    onOpenTrace={() => {
                      setQrModalVisible(false);
                      router.push(`/trace/${activeLotForQr.qrToken}` as Href);
                    }}
                  />
                )}
              </View>
            )}
          </ModalBody>
        </Modal>
      )}

      {/* Modal de Alta de Parcela o Lote (Modo Enfocado) */}
      <ParcelLotModal
        visible={parcelLotModalVisible}
        onClose={() => setParcelLotModalVisible(false)}
        defaultTab={parcelLotModalTab}
        mode={parcelLotModalTab}
        initialParcelId={modalInitialParcelId}
      />

      <GpsPermissionModal
        visible={inlineGpsModalVisible}
        onClose={() => setInlineGpsModalVisible(false)}
        onLocationAcquired={(coords) => {
          setLatitude(coords.latitude.toFixed(6));
          setLongitude(coords.longitude.toFixed(6));
          setAltitude(String(coords.altitudeMsnm));
          setInlineAccuracyMeters(coords.accuracyMeters);
          toast.success(
            'Ubicación GPS Capturada',
            `Coordenadas WGS84 (±${coords.accuracyMeters} m).`
          );
        }}
      />

      <LocationPickerModal
        visible={inlineMapModalVisible}
        onClose={() => setInlineMapModalVisible(false)}
        initialLatitude={Number(latitude) || -13.5823}
        initialLongitude={Number(longitude) || -73.3541}
        initialAltitude={Number(altitude) || 2850}
        onConfirm={(coords) => {
          setLatitude(coords.latitude.toFixed(6));
          setLongitude(coords.longitude.toFixed(6));
          setAltitude(String(coords.altitudeMsnm));
          if (coords.accuracyMeters !== undefined) {
            setInlineAccuracyMeters(coords.accuracyMeters);
          }
          toast.success(
            'Ubicación Fijada en Mapa',
            `Coordenadas (${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}).`
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  content: {
    padding: Spacing.sm,
    paddingBottom: 36,
    alignItems: 'center',
  },
  contentDesktop: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: 56,
  },
  mainWrapper: {
    width: '100%',
    maxWidth: 1120,
    gap: 10,
  },
  mainWrapperDesktop: {
    maxWidth: 1240,
    gap: 12,
  },

  // KPIs Compactos (Idénticos a Productores)
  kpiRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    width: '100%',
  },
  kpiItem: {
    flex: 1,
    minWidth: '47%',
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  kpiValue: {
    fontSize: 15,
    fontFamily: Fonts.heading,
    fontWeight: '800',
  },
  kpiLabel: {
    fontSize: 11,
    fontFamily: Fonts.body,
    flex: 1,
  },

  // Toolbar
  toolbarCard: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: 10,
    gap: 8,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 38,
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: 10,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontFamily: Fonts.body,
  },
  clearSearchBtn: {
    padding: 4,
  },
  resultCounterText: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    fontWeight: '700',
  },
  producerFilterBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    borderWidth: 1,
    gap: 6,
  },
  producerFilterText: {
    fontSize: 12,
    fontFamily: Fonts.body,
    fontWeight: '700',
    flex: 1,
  },
  producerFilterClearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.xs,
    borderWidth: 1,
  },
  producerFilterClearText: {
    fontSize: 10,
    fontFamily: Fonts.body,
    fontWeight: '600',
  },
  filtersScrollRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 11,
    fontFamily: Fonts.body,
  },
  filterDivider: {
    width: 1,
    height: 18,
    marginHorizontal: 2,
  },

  // Formulario Rápido Inline
  formContainer: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: Radius.sm,
    padding: 8,
  },
  errorBannerText: {
    fontSize: 12,
    fontFamily: Fonts.body,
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
    gap: 8,
  },
  inputField: {
    gap: 4,
  },
  inputLabel: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  labelWithValidation: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  textInput: {
    height: 38,
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: 10,
    fontSize: 13,
    fontFamily: Fonts.body,
  },
  producerChipContainer: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  producerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderWidth: 1,
    borderRadius: Radius.full,
  },
  producerChipName: {
    fontSize: 11,
    fontFamily: Fonts.body,
    maxWidth: 140,
  },
  irrigationOptionRow: {
    flexDirection: 'row',
    gap: 6,
  },
  irrigationPill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: 36,
    borderWidth: 1,
    borderRadius: Radius.sm,
  },
  irrigationPillText: {
    fontSize: 11,
    fontFamily: Fonts.body,
  },
  inlineGpsActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  coordsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  formActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    borderTopWidth: 1,
    paddingTop: 8,
  },

  // Tabla Desktop (Idéntica a Productores)
  tableCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
    padding: 0,
  },
  tableScrollContainer: {
    minWidth: '100%',
  },
  tableInner: {
    minWidth: 1020,
    width: '100%',
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  th: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  colName: {
    flex: 1,
    minWidth: 210,
    paddingRight: 8,
  },
  nameCellRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  entityAvatarTable: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  parcelNameTable: {
    fontSize: 13,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    flex: 1,
  },
  colProducer: {
    width: 220,
    paddingRight: 8,
  },
  geoTextPrimary: {
    fontSize: 12,
    fontFamily: Fonts.body,
  },
  colArea: {
    width: 140,
  },
  monoTableText: {
    fontSize: 12,
    fontFamily: Fonts.mono,
  },
  colIrrigation: {
    width: 110,
  },
  colLots: {
    width: 140,
  },
  colStatus: {
    width: 100,
  },
  colActions: {
    width: 120,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Tarjetas Móviles (Idénticas a Productores)
  cardsListMobile: {
    gap: 8,
    width: '100%',
  },
  parcelCardMobile: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: 12,
    gap: 10,
  },
  cardHeaderMobile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  entityAvatarMobile: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardIdentityCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  cardParcelName: {
    fontSize: 14,
    fontFamily: Fonts.heading,
    fontWeight: '700',
  },
  cardSubMeta: {
    fontSize: 11,
    fontFamily: Fonts.body,
  },
  cardActionsBarMobile: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    gap: 8,
  },
  actionsLeftMobile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  mobilePillBtnOutline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    minHeight: 32,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  mobilePillBtnText: {
    fontSize: 11,
    fontFamily: Fonts.body,
    fontWeight: '700',
  },
  actionsRightMobile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  // Estado Vacío
  emptyContainer: {
    padding: Spacing.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.lg,
  },

  // Modal QR
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.sm,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '90%',
    borderRadius: Radius.lg,
    borderWidth: 1,
    ...Shadows.tactile2,
    overflow: 'hidden',
  },
  modalCardDesktop: {
    maxWidth: 450,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  modalHeaderTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 8,
  },
  modalHeaderIconBox: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 14,
    fontFamily: Fonts.heading,
    fontWeight: '800',
  },
  modalSubtitle: {
    fontSize: 11,
    fontFamily: Fonts.body,
  },
  modalCloseBtn: {
    width: 30,
    height: 30,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
    padding: Spacing.md,
    gap: 6,
  },
  emptyQrIconWrapper: {
    width: 48,
    height: 48,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noLotsModalTitle: {
    fontSize: 14,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    textAlign: 'center',
  },
  noLotsModalDesc: {
    fontSize: 12,
    fontFamily: Fonts.body,
    textAlign: 'center',
    lineHeight: 17,
  },
  lotTabsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 6,
  },
  lotTab: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderRadius: Radius.sm,
  },
  lotTabText: {
    fontSize: 11,
    fontFamily: Fonts.mono,
  },
});
