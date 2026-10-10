// expo/app/(admin)/parcels.tsx
// Gestión y Catastro de Parcelas Georreferenciadas de Palto Hass - AGRONEX OS
// Andean Botanical Precision • Cero Emojis • Cero Em-Dashes
// Validación Altitudinal RN-04 (2,000 a 3,800 m s.n.m.) • Códigos QR Vectoriales (ISO/IEC 18004)

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  Modal,
  StyleSheet,
  useWindowDimensions,
  Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams, type Href } from 'expo-router';
import { useApp } from '../../src/context/AppProvider';
import { useTheme } from '../../src/theme/ThemeProvider';
import { useResponsive } from '../../src/theme/useResponsive';
import { Radius, Spacing, Typography, Shadows, Fonts } from '../../src/theme/tokens';
import { Icon } from '../../src/theme/icons';
import {
  Card,
  Badge,
  Button,
  Header,
  EmptyState,
  GpsAccuracyChip,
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
import type { ClientAction, Parcel, Lot, Producer } from '../../../packages/contracts/src';

const IRRIGATION_FILTERS = ['TODAS', 'GOTEO', 'GRAVEDAD', 'ASPERSION'] as const;
const STATUS_FILTERS = ['TODAS', 'ACTIVA', 'INACTIVA'] as const;

export default function ParcelsScreen() {
  const router = useRouter();
  const { producerId: paramProducerId } = useLocalSearchParams<{ producerId?: string }>();
  const { snapshot, dispatch } = useApp();
  const { colors, isDark } = useTheme();
  const { isDesktop } = useResponsive();
  const toast = useToast();

  const parcels: Parcel[] = snapshot?.parcels || [];
  const producers: Producer[] = snapshot?.producers || [];
  const lots: Lot[] = snapshot?.lots || [];

  // Modal completo de creación tabulada (ParcelLotModal)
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

  // Validación altitudinal RN-04 reactiva
  const numericAltitude = Number(altitude);
  const isAltitudeValid = isValidAltitude(numericAltitude);

  // Filtrado de parcelas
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

  // Cálculos estadísticos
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
    const aspersion = parcels.filter((p) => p.irrigationType === 'ASPERSION').length;
    const gravedad = parcels.filter((p) => p.irrigationType === 'GRAVEDAD').length;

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
      aspersion,
      gravedad,
      lotCount: linkedLots.length,
      totalTrees,
    };
  }, [parcels, lots]);

  // Manejar creación rápida inline con RN-04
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
      'Parcela Registrada en Catastro',
      `"${name.trim()}" (${alt} msnm) registrada con éxito en el catastro territorial (RN-04).`
    );

    setName('');
    setArea('5000');
    setAltitude('2850');
    setShowInlineForm(false);
  };

  // Abrir modal de Pasaporte QR para una parcela
  const handleOpenQrModal = (parcel: Parcel) => {
    setSelectedParcelForQr(parcel);
    setSelectedLotIndexForQr(0);
    setQrModalVisible(true);
  };

  // Abrir modal para crear lote desde una parcela sin lotes
  const handleOpenLotModalFromParcel = (parcel: Parcel) => {
    setQrModalVisible(false);
    setModalInitialParcelId(parcel.id);
    setParcelLotModalTab('lot');
    setParcelLotModalVisible(true);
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
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Header
        title="Catastro de Parcelas"
        subtitle={`${stats.totalCount} parcelas registradas • ${stats.totalAreaHa} Ha`}
        showBack
        rightAction={
          <Button
            title="+ Nueva Parcela"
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
          {/* Barra Superior de Resumen Estadístico (Desktop & Mobile) */}
          <View style={styles.statsContainer}>
            <View
              style={[
                styles.statBox,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.statHeader}>
                <View style={{ marginRight: 4 }}>
                  <Icon name="parcela" size={16} color={colors.primary} />
                </View>
                <Text style={[styles.statLabel, { color: colors.textMuted }]}>PARCELAS</Text>
              </View>
              <Text style={[styles.statNumber, { color: colors.text }]}>{stats.totalCount}</Text>
              <Text style={[styles.statFootnote, { color: colors.primary }]}>
                {stats.activeCount} activas en padrón
              </Text>
            </View>

            <View
              style={[
                styles.statBox,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.statHeader}>
                <View style={{ marginRight: 4 }}>
                  <Icon name="arbol_palto" size={16} color={colors.primary} />
                </View>
                <Text style={[styles.statLabel, { color: colors.textMuted }]}>SUPERFICIE</Text>
              </View>
              <Text style={[styles.statNumber, { color: colors.text }]}>{stats.totalAreaHa} Ha</Text>
              <Text style={[styles.statFootnote, { color: colors.textSecondary }]}>
                {stats.totalAreaM2.toLocaleString()} m² catastrados
              </Text>
            </View>

            <View
              style={[
                styles.statBox,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.statHeader}>
                <View style={{ marginRight: 4 }}>
                  <Icon name="mountain" size={16} color={colors.primary} />
                </View>
                <Text style={[styles.statLabel, { color: colors.textMuted }]}>ALTITUD MEDIA</Text>
              </View>
              <Text style={[styles.statNumber, { color: colors.text }]}>{stats.avgAlt} msnm</Text>
              <Text style={[styles.statFootnote, { color: colors.primary }]}>
                Rango: {stats.minAlt} a {stats.maxAlt} msnm
              </Text>
            </View>

            <View
              style={[
                styles.statBox,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.statHeader}>
                <View style={{ marginRight: 4 }}>
                  <Icon name="riego" size={16} color={colors.irrigation || colors.primary} />
                </View>
                <Text style={[styles.statLabel, { color: colors.textMuted }]}>RIEGO TECNIFICADO</Text>
              </View>
              <Text style={[styles.statNumber, { color: colors.text }]}>{stats.goteo} Goteo</Text>
              <Text style={[styles.statFootnote, { color: colors.textSecondary }]}>
                {stats.aspersion} Aspersión • {stats.gravedad} Gravedad
              </Text>
            </View>

            <View
              style={[
                styles.statBox,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.statHeader}>
                <View style={{ marginRight: 4 }}>
                  <Icon name="lote_qr" size={16} color={colors.primary} />
                </View>
                <Text style={[styles.statLabel, { color: colors.textMuted }]}>LOTES & QR</Text>
              </View>
              <Text style={[styles.statNumber, { color: colors.text }]}>{stats.lotCount} Lotes</Text>
              <Text style={[styles.statFootnote, { color: colors.harvest || colors.primary }]}>
                {stats.totalTrees} árboles Hass
              </Text>
            </View>
          </View>

          {/* Barra de Búsqueda, Filtros y Acciones */}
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
              <View style={{ marginRight: 8 }}>
                <Icon name="search" size={16} color={colors.textMuted} />
              </View>
              <TextInput
                style={[styles.searchInput, { color: colors.text }]}
                placeholder="Buscar por parcela, productor, comunidad o altitud..."
                placeholderTextColor={colors.textMuted}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              {searchQuery.length > 0 && (
                <Pressable onPress={() => setSearchQuery('')} style={{ padding: 4 }}>
                  <Icon name="close" size={14} color={colors.textMuted} />
                </Pressable>
              )}
            </View>

            {filterProducerId && (
              <View
                style={[
                  styles.producerFilterBanner,
                  { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder },
                ]}
              >
                <View style={{ marginRight: 4 }}>
                  <Icon name="user" size={15} color={colors.primary} />
                </View>
                <Text style={[styles.producerFilterText, { color: colors.primaryDark }]}>
                  Filtrando por:{' '}
                  {producers.find((p) => p.id === filterProducerId)?.fullName || 'Productor'}
                </Text>
                <Pressable
                  onPress={() => setFilterProducerId(null)}
                  style={[
                    styles.producerFilterClearBtn,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <Icon name="close" size={12} color={colors.textSecondary} />
                  <Text style={[styles.producerFilterClearText, { color: colors.textSecondary }]}>
                    Quitar filtro
                  </Text>
                </Pressable>
              </View>
            )}

            <View style={styles.filtersAndActionRow}>
              {/* Filtros de Riego */}
              <View style={styles.chipGroup}>
                <Text style={[styles.filterGroupLabel, { color: colors.textSecondary }]}>Riego:</Text>
                {IRRIGATION_FILTERS.map((opt) => {
                  const isActive = irrigationFilter === opt;
                  return (
                    <Pressable
                      key={opt}
                      onPress={() => setIrrigationFilter(opt)}
                      style={[
                        styles.filterChip,
                        {
                          backgroundColor: isActive ? colors.primary : colors.surfaceSubtle,
                          borderColor: isActive ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          {
                            color: isActive ? '#FFFFFF' : colors.textSecondary,
                            fontWeight: isActive ? '700' : '500',
                          },
                        ]}
                      >
                        {opt}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Filtros de Estado */}
              <View style={styles.chipGroup}>
                <Text style={[styles.filterGroupLabel, { color: colors.textSecondary }]}>Estado:</Text>
                {STATUS_FILTERS.map((opt) => {
                  const isActive = statusFilter === opt;
                  return (
                    <Pressable
                      key={opt}
                      onPress={() => setStatusFilter(opt)}
                      style={[
                        styles.filterChip,
                        {
                          backgroundColor: isActive ? colors.primary : colors.surfaceSubtle,
                          borderColor: isActive ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          {
                            color: isActive ? '#FFFFFF' : colors.textSecondary,
                            fontWeight: isActive ? '700' : '500',
                          },
                        ]}
                      >
                        {opt}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Botón rápido para alternar registro rápido */}
              <Button
                title={showInlineForm ? 'Cerrar Registro Rápido' : 'Registro Rápido'}
                iconName={showInlineForm ? 'close' : 'plus'}
                variant={showInlineForm ? 'secondary' : 'outline'}
                size="sm"
                onPress={() => setShowInlineForm(!showInlineForm)}
              />
            </View>
          </View>

          {/* Formulario Rápido Inline de Parcela con Validador RN-04 */}
          {showInlineForm && (
            <View
              style={[
                styles.formContainer,
                { backgroundColor: colors.surface, borderColor: colors.borderStrong },
              ]}
            >
              <View style={[styles.formHeaderRow, { borderBottomColor: colors.border }]}>
                <View style={styles.formHeaderTitleGroup}>
                  <View style={{ marginRight: 6 }}>
                    <Icon name="parcela" size={18} color={colors.primary} />
                  </View>
                  <Text style={[styles.formTitle, { color: colors.text }]}>
                    Registrar Parcela en Catastro Andarapa
                  </Text>
                </View>
                <Badge
                  size="sm"
                  variant="success"
                  iconName="verified"
                  label="Norma RN-04 (2,000 a 3,800 msnm)"
                />
              </View>

              {formError && (
                <View
                  style={[
                    styles.errorBanner,
                    { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                  ]}
                >
                  <View style={{ marginRight: 6 }}>
                    <Icon name="alert" size={15} color={colors.danger} />
                  </View>
                  <Text style={[styles.errorBannerText, { color: colors.danger }]}>{formError}</Text>
                </View>
              )}

              <View style={isDesktop ? styles.formGrid : styles.formColumn}>
                {/* Columna 1 */}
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
                      placeholder="Ej: Parcela Los Sauces Huaycco"
                      placeholderTextColor={colors.textMuted}
                      value={name}
                      onChangeText={setName}
                    />
                  </View>

                  <View style={styles.inputField}>
                    <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                      DUEÑO DEL TERRENO (PRODUCTOR EMPADRONADO) *
                    </Text>
                    <View style={styles.producerSelectRow}>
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
                                  size={22}
                                  showOnlinePip={false}
                                  style={{ marginRight: 6 }}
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
                  </View>

                  <View style={styles.inputField}>
                    <View style={styles.labelWithValidation}>
                      <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                        ALTURA DEL TERRENO (ALTITUD EN M S.N.M.) *
                      </Text>
                      <Badge
                        size="sm"
                        variant={isAltitudeValid ? 'success' : 'danger'}
                        iconName={isAltitudeValid ? 'verified' : 'alert'}
                        label={isAltitudeValid ? 'RN-04 Válido' : 'Fuera de rango (2000-3800)'}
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

                {/* Columna 2 */}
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
                            <View style={{ marginRight: 4 }}>
                              <Icon
                                name="riego"
                                size={13}
                                color={isSelected ? '#FFFFFF' : colors.primary}
                              />
                            </View>
                            <Text
                              style={[
                                styles.irrigationPillText,
                                {
                                  color: isSelected ? '#FFFFFF' : colors.textSecondary,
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
                    <View style={styles.labelWithBadgeRow}>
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
                  title="Guardar en Catastro"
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
                    : 'Aún no hay parcelas registradas en el catastro territorial de Andarapa.'
                }
                actionLabel="+ Registrar Parcela"
                onAction={() => {
                  setParcelLotModalTab('parcel');
                  setParcelLotModalVisible(true);
                }}
              />
            </Card>
          ) : (
            <View style={isDesktop ? styles.parcelGridDesktop : styles.parcelListMobile}>
              {filteredParcels.map((parcel) => {
                const producer = producers.find((p) => p.id === parcel.producerId);
                const producerName = producer?.fullName || 'Sin titular asignado';
                const producerCommunity = producer?.community || 'Andarapa';
                const areaHa = (parcel.totalAreaM2 / 10000).toFixed(2);

                const parcelLots = lots.filter(
                  (l) => l.parcelId === parcel.id && l.status !== 'ELIMINADO_LOGICO'
                );

                return (
                  <View
                    key={parcel.id}
                    style={[
                      styles.parcelCard,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                      isDesktop && styles.parcelCardDesktop,
                    ]}
                  >
                    {/* Encabezado de Parcela */}
                    <View style={styles.cardHeader}>
                      <View style={{ flex: 1, marginRight: 8 }}>
                        <View style={styles.cardTitleRow}>
                          <View style={{ marginRight: 6 }}>
                            <Icon name="parcela" size={18} color={colors.primary} />
                          </View>
                          <Text
                            style={[styles.cardTitleText, { color: colors.text }]}
                            numberOfLines={1}
                          >
                            {parcel.name}
                          </Text>
                        </View>
                        {/* Coordenadas georreferenciadas WGS84 */}
                        <View style={styles.coordsInlineRow}>
                          <View style={{ marginRight: 4 }}>
                            <Icon name="parcela" size={11} color={colors.textMuted} />
                          </View>
                          <Text style={[styles.geoText, { color: colors.textMuted }]}>
                            WGS84: {Number(parcel.latitude).toFixed(4)}, {Number(parcel.longitude).toFixed(4)}
                          </Text>
                        </View>
                      </View>

                      {/* Badges de Altitud, Riego y Estado */}
                      <View style={styles.headerBadges}>
                        <Badge
                          size="sm"
                          variant="altitude"
                          iconName="mountain"
                          label={`${parcel.altitudeMsnm} msnm`}
                        />
                        <Badge
                          size="sm"
                          variant="irrigation"
                          iconName="riego"
                          label={parcel.irrigationType}
                        />
                        <Badge
                          size="sm"
                          variant={parcel.status === 'ACTIVA' ? 'success' : 'neutral'}
                          label={parcel.status}
                        />
                      </View>
                    </View>

                    {/* Fila del Productor Titular */}
                    <View
                      style={[
                        styles.producerInfoRow,
                        {
                          backgroundColor: colors.surfaceSubtle,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <UserAvatar
                        name={producerName}
                        role="productor"
                        size={28}
                        showOnlinePip={false}
                        style={{ marginRight: 8 }}
                      />
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[styles.producerNameText, { color: colors.text }]}
                          numberOfLines={1}
                        >
                          {producerName}
                        </Text>
                        <Text
                          style={[styles.producerCommunityText, { color: colors.textSecondary }]}
                          numberOfLines={1}
                        >
                          Comunidad: {producerCommunity}
                        </Text>
                      </View>
                    </View>

                    {/* Barra de Métricas Agronómicas */}
                    <View
                      style={[
                        styles.metricsBar,
                        {
                          backgroundColor: colors.surfaceSubtle,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <View style={styles.metricCell}>
                        <Text style={[styles.metricTitle, { color: colors.textMuted }]}>
                          SUPERFICIE
                        </Text>
                        <Text style={[styles.metricValue, { color: colors.text }]}>
                          {parcel.totalAreaM2.toLocaleString()} m²
                        </Text>
                        <Text style={[styles.metricSub, { color: colors.primary }]}>{areaHa} Ha</Text>
                      </View>

                      <View style={styles.metricCell}>
                        <Text style={[styles.metricTitle, { color: colors.textMuted }]}>
                          SISTEMA RIEGO
                        </Text>
                        <View style={styles.metricInlineVal}>
                          <View style={{ marginRight: 3 }}>
                            <Icon name="riego" size={12} color={colors.primary} />
                          </View>
                          <Text style={[styles.metricValue, { color: colors.text }]}>
                            {parcel.irrigationType}
                          </Text>
                        </View>
                        <Text style={[styles.metricSub, { color: colors.primary }]}>Tecnificado</Text>
                      </View>

                      <View style={styles.metricCell}>
                        <Text style={[styles.metricTitle, { color: colors.textMuted }]}>
                          LOTES HASS
                        </Text>
                        <Text style={[styles.metricValue, { color: colors.text }]}>
                          {parcelLots.length} Registrados
                        </Text>
                        <Text style={[styles.metricSub, { color: colors.harvest || colors.primary }]}>
                          {parcelLots.reduce((acc, l) => acc + (l.treeCount || 0), 0)} árboles
                        </Text>
                      </View>
                    </View>

                    {/* Resumen de Lotes Asociados */}
                    <View style={styles.lotsSection}>
                      <Text style={[styles.lotsSectionTitle, { color: colors.textMuted }]}>
                        LOTES ASOCIADOS ({parcelLots.length}):
                      </Text>
                      {parcelLots.length === 0 ? (
                        <Text style={[styles.noLotsText, { color: colors.textMuted }]}>
                          Sin lotes emitidos aún. Emita un lote para habilitar el Pasaporte QR.
                        </Text>
                      ) : (
                        <View style={styles.lotsPillsWrap}>
                          {parcelLots.map((lot) => (
                            <View
                              key={lot.id}
                              style={[
                                styles.lotMiniBadge,
                                {
                                  backgroundColor: colors.primarySoft,
                                  borderColor: colors.primaryBorder,
                                },
                              ]}
                            >
                              <View style={{ marginRight: 4 }}>
                                <Icon name="arbol_palto" size={12} color={colors.primary} />
                              </View>
                              <Text style={[styles.lotMiniBadgeText, { color: colors.primaryDark }]}>
                                {lot.code} ({lot.variety})
                              </Text>
                            </View>
                          ))}
                        </View>
                      )}
                    </View>

                    {/* Acciones de la Tarjeta */}
                    <View style={[styles.cardActionsRow, { borderTopColor: colors.border }]}>
                      <Button
                        title="Ver Lotes"
                        variant="ghost"
                        size="sm"
                        iconName="lot"
                        onPress={() => router.push('/(admin)/lots' as Href)}
                      />

                      <Button
                        title="Pasaporte QR"
                        variant="primary"
                        size="sm"
                        iconName="lote_qr"
                        onPress={() => handleOpenQrModal(parcel)}
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Modal Profesional de Pasaporte QR Vectorial (VAL-ADMIN-002) */}
      {selectedParcelForQr && (
        <Modal
          visible={qrModalVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setQrModalVisible(false)}
        >
          <View style={styles.modalBackdrop}>
            <View
              style={[
                styles.modalCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
                isDesktop && styles.modalCardDesktop,
              ]}
            >
              {/* Cabecera del Modal */}
              <View
                style={[
                  styles.modalHeader,
                  {
                    borderBottomColor: colors.border,
                    backgroundColor: colors.surfaceSubtle,
                  },
                ]}
              >
                <View style={styles.modalHeaderTitleGroup}>
                  <View
                    style={[
                      styles.modalHeaderIconBox,
                      {
                        backgroundColor: colors.primarySoft,
                        borderColor: colors.primaryBorder,
                      },
                    ]}
                  >
                    <Icon name="lote_qr" size={20} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.modalTitle, { color: colors.text }]}>
                      Pasaporte Digital y Trazabilidad
                    </Text>
                    <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
                      {selectedParcelForQr.name} • Andarapa, Apurímac
                    </Text>
                  </View>
                </View>
                <Pressable
                  onPress={() => setQrModalVisible(false)}
                  style={({ pressed }) => [
                    styles.modalCloseBtn,
                    {
                      backgroundColor: pressed ? colors.border : colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Cerrar modal de pasaporte QR"
                >
                  <Icon name="close" size={16} color={colors.textSecondary} />
                </Pressable>
              </View>

              <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                {selectedParcelLots.length === 0 ? (
                  <View style={styles.noLotsModalBox}>
                    <View
                      style={[
                        styles.emptyQrIconWrapper,
                        { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder },
                      ]}
                    >
                      <Icon name="info" size={32} color={colors.primary} />
                    </View>
                    <Text style={[styles.noLotsModalTitle, { color: colors.text }]}>
                      Parcela sin Lotes Asignados
                    </Text>
                    <Text style={[styles.noLotsModalDesc, { color: colors.textSecondary }]}>
                      Los códigos QR de trazabilidad inmutable (RN-01) se vinculan directamente a los
                      lotes productivos. Emita un lote para esta parcela para generar su pasaporte
                      digital oficial.
                    </Text>
                    <Button
                      title="Emitir Lote para esta Parcela"
                      variant="primary"
                      size="sm"
                      iconName="plus"
                      onPress={() => handleOpenLotModalFromParcel(selectedParcelForQr)}
                      style={{ marginTop: Spacing.sm }}
                    />
                  </View>
                ) : (
                  <View style={styles.modalQrContent}>
                    {/* Selector de Lotes si hay más de uno */}
                    {selectedParcelLots.length > 1 && (
                      <View style={styles.lotTabsContainer}>
                        <Text style={[styles.lotTabsTitle, { color: colors.textMuted }]}>
                          SELECCIONAR LOTE:
                        </Text>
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
                                  <View style={{ marginRight: 4 }}>
                                    <Icon
                                      name="lote_qr"
                                      size={13}
                                      color={isSelected ? '#FFFFFF' : colors.primary}
                                    />
                                  </View>
                                  <Text
                                    style={[
                                      styles.lotTabText,
                                      {
                                        color: isSelected ? '#FFFFFF' : colors.text,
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
                      </View>
                    )}

                    {/* Renderizador de QR Vectorial Oficial con SVG */}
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

      {/* Modal Tabulado Completo de Creación de Parcelas y Lotes */}
      <ParcelLotModal
        visible={parcelLotModalVisible}
        onClose={() => setParcelLotModalVisible(false)}
        defaultTab={parcelLotModalTab}
        initialParcelId={modalInitialParcelId}
      />

      {/* Modales para Formulario Rápido Inline */}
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
            `Coordenadas WGS84 actualizadas. Margen: ±${coords.accuracyMeters} m.`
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
            `Coordenadas WGS84 sincronizadas (${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}).`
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
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.sm,
    ...Shadows.tactile1,
  },
  statHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 9,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  statNumber: {
    fontSize: 18,
    fontFamily: Fonts.heading,
    fontWeight: '800',
  },
  statFootnote: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '600',
    marginTop: 1,
  },

  // Barra de Búsqueda y Filtros
  toolbarCard: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.sm,
    gap: Spacing.xs,
    ...Shadows.tactile1,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 40,
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontFamily: Fonts.body,
  },
  producerFilterBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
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
    gap: 3,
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
    marginRight: 2,
  },
  filterChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 11,
    fontFamily: Fonts.body,
  },

  // Formulario
  formContainer: {
    borderWidth: 1,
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
    paddingBottom: Spacing.xs,
  },
  formHeaderTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  formTitle: {
    fontSize: 15,
    fontFamily: Fonts.heading,
    fontWeight: '800',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.sm,
    padding: Spacing.xs,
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
    gap: Spacing.xs,
  },
  inputField: {
    gap: 3,
  },
  inputLabel: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  labelWithValidation: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  textInput: {
    height: 40,
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
    fontSize: 13,
    fontFamily: Fonts.body,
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 38,
    borderWidth: 1,
    borderRadius: Radius.sm,
  },
  irrigationPillText: {
    fontSize: 11,
    fontFamily: Fonts.body,
  },
  labelWithBadgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  inlineGpsActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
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
    borderWidth: 1,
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
  },
  coordsInlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  geoText: {
    fontSize: 10,
    fontFamily: Fonts.mono,
  },
  headerBadges: {
    alignItems: 'flex-end',
    gap: 3,
  },
  producerInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 6,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  producerNameText: {
    fontSize: 12,
    fontFamily: Fonts.body,
    fontWeight: '700',
  },
  producerCommunityText: {
    fontSize: 10,
    fontFamily: Fonts.body,
  },
  metricsBar: {
    flexDirection: 'row',
    borderRadius: Radius.sm,
    padding: Spacing.xs,
    borderWidth: 1,
  },
  metricCell: {
    flex: 1,
    alignItems: 'center',
  },
  metricTitle: {
    fontSize: 8,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  metricValue: {
    fontSize: 12,
    fontFamily: Fonts.mono,
    fontWeight: '800',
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
    letterSpacing: 0.4,
  },
  noLotsText: {
    fontSize: 10,
    fontFamily: Fonts.body,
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
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  lotMiniBadgeText: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '700',
  },
  cardActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: Spacing.xs,
    borderTopWidth: 1,
    paddingTop: 6,
  },

  // Estado Vacío
  emptyContainer: {
    padding: Spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.lg,
  },

  // Modal QR
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 36, 20, 0.65)',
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
    maxWidth: 460,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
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
    fontFamily: Fonts.mono,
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
    padding: Spacing.lg,
    gap: 6,
  },
  emptyQrIconWrapper: {
    width: 52,
    height: 52,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  noLotsModalTitle: {
    fontSize: 15,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    textAlign: 'center',
  },
  noLotsModalDesc: {
    fontSize: 12,
    fontFamily: Fonts.body,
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
    borderWidth: 1,
    borderRadius: Radius.sm,
  },
  lotTabText: {
    fontSize: 11,
    fontFamily: Fonts.mono,
  },
});
