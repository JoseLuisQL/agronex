// expo/src/components/modals/ParcelLotModal.tsx
// Modal Minimalista de Alta de Parcela y Emisión de Lote con Pasaporte QR
// Andean Botanical Precision - Cero Emojis - Cero Em-Dashes

import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  ScrollView,
  Platform,
} from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Shadows, Fonts } from '../../theme/tokens';
import { Icon } from '../../theme/icons';
import {
  FormModal,
  FormRow,
  FormErrorSummary,
  Input,
  NumberInput,
  SegmentedControl,
  Badge,
  GpsAccuracyChip,
  CalligraphRNText as Text,
} from '../ui';
import { UserAvatar } from '../UserAvatar';
import { GpsPermissionModal } from './GpsPermissionModal';
import { LocationPickerModal } from './LocationPickerModal';
import { useApp } from '../../context/AppProvider';
import { useToast } from '../../context/ToastContext';
import { useBranches } from '../../services/branchService';
import type { ClientAction, Producer, Parcel } from '../../../../packages/contracts/src';
import {
  isValidAltitude,
  isValidLotCode,
  generateSuggestedLotCode,
  validateAltitudeField,
  validateLotCodeField,
  validateAreaField,
} from '../../utils/formValidation';

const A11Y_LABELS = {
  modalTitle: 'Registro de Terrenos y Lotes de Palto',
  step1Tab: 'Paso 1: Datos de Parcela',
  step2Tab: 'Paso 2: Lote de Paltos & QR',
  step1Guide: 'Paso 1 de 2: Registra la información básica de tu chacra o terreno',
  step2Guide: 'Paso 2 de 2: Registra los árboles de palto y emite su pasaporte QR',
  parcelName: 'NOMBRE DE LA PARCELA O CHACRA *',
  producerOwner: 'DUEÑO DEL TERRENO (PRODUCTOR EMPADRONADO) *',
  altitude: 'ALTURA DEL TERRENO (ALTITUD EN M S.N.M.) *',
  gpsLatitude: 'UBICACIÓN GPS (LATITUD)',
  gpsLongitude: 'UBICACIÓN GPS (LONGITUD)',
  totalArea: 'TAMAÑO TOTAL DEL TERRENO (M²) *',
  irrigation: 'FORMA O SISTEMA DE RIEGO',
  lotCode: 'CÓDIGO DE IDENTIFICACIÓN DEL LOTE (RN-01) *',
  associatedParcel: 'CHACRA O PARCELA ASOCIADA *',
  variety: 'VARIEDAD DE PALTA',
  rootstock: 'PATRÓN O PIE DE PLANTA (PORTAINJERTO)',
  treeCount: 'CANTIDAD TOTAL DE ÁRBOLES',
  yearPlanted: 'AÑO EN QUE SE SEMBRÓ EL LOTE',
  lotArea: 'ÁREA DE ESTE LOTE (M²)',
  gpsAcquire: 'Obtener mi ubicación GPS',
  mapSelect: 'Seleccionar en el Mapa',
} as const;

export interface ParcelLotModalProps {
  visible: boolean;
  onClose: () => void;
  defaultTab?: 'parcel' | 'lot';
  mode?: 'parcel' | 'lot' | 'both';
  initialParcelId?: string;
}

export function ParcelLotModal({
  visible,
  onClose,
  defaultTab = 'parcel',
  mode = 'both',
  initialParcelId,
}: ParcelLotModalProps) {
  const { colors } = useTheme();
  const { snapshot, dispatch } = useApp();
  const { activeBranch } = useBranches();
  const toast = useToast();

  const producers: Producer[] = snapshot?.producers || [];
  const parcels: Parcel[] = snapshot?.parcels || [];

  const resolvedTab: 'parcel' | 'lot' =
    mode === 'parcel' ? 'parcel' : mode === 'lot' ? 'lot' : defaultTab;
  const [activeTab, setActiveTab] = useState<'parcel' | 'lot'>(resolvedTab);

  // Formulario Parcela
  const [parcelName, setParcelName] = useState('');
  const [selectedProducerId, setSelectedProducerId] = useState(producers[0]?.id || '');
  const [isProducerPickerOpen, setIsProducerPickerOpen] = useState(false);
  const [producerQuery, setProducerQuery] = useState('');
  const [altitudeMsnm, setAltitudeMsnm] = useState(String(activeBranch.altitudeMsnm));
  const [latitude, setLatitude] = useState(activeBranch.latitude.toFixed(6));
  const [longitude, setLongitude] = useState(activeBranch.longitude.toFixed(6));
  const [totalAreaM2, setTotalAreaM2] = useState('5000');
  const [irrigationType, setIrrigationType] = useState<'GOTEO' | 'GRAVEDAD' | 'ASPERSION'>('GOTEO');

  // Estados de Geolocalización GPS y Selector de Mapa
  const [gpsModalVisible, setGpsModalVisible] = useState(false);
  const [locationPickerVisible, setLocationPickerVisible] = useState(false);
  const [accuracyMeters, setAccuracyMeters] = useState<number | null>(null);

  // Formulario Lote
  const [lotCode, setLotCode] = useState(
    generateSuggestedLotCode(snapshot?.lots?.length || 0, activeBranch.code)
  );
  const [selectedParcelId, setSelectedParcelId] = useState(initialParcelId || parcels[0]?.id || '');
  const [isParcelPickerOpen, setIsParcelPickerOpen] = useState(false);
  const [variety, setVariety] = useState<'HASS' | 'FUERTE'>('HASS');
  const [rootstock, setRootstock] = useState('Topa Topa');
  const [treeCount, setTreeCount] = useState('180');
  const [yearPlanted, setYearPlanted] = useState('2022');
  const [lotAreaM2, setLotAreaM2] = useState('4500');

  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      setActiveTab(mode === 'parcel' ? 'parcel' : mode === 'lot' ? 'lot' : defaultTab);
      setParcelName('');
      setAltitudeMsnm(String(activeBranch.altitudeMsnm));
      setLatitude(activeBranch.latitude.toFixed(6));
      setLongitude(activeBranch.longitude.toFixed(6));
      setTotalAreaM2('5000');
      setIrrigationType('GOTEO');
      setSelectedProducerId(producers[0]?.id || '');
      setIsProducerPickerOpen(false);
      setProducerQuery('');
      setAccuracyMeters(null);
      setGpsModalVisible(false);
      setLocationPickerVisible(false);
      setLotCode(generateSuggestedLotCode(snapshot?.lots?.length || 0, activeBranch.code));
      setSelectedParcelId(initialParcelId || parcels[0]?.id || '');
      setIsParcelPickerOpen(false);
      setVariety('HASS');
      setRootstock('Topa Topa');
      setTreeCount('180');
      setYearPlanted('2022');
      setLotAreaM2('4500');
      setTouched({});
      setSubmitAttempted(false);
      setIsSubmitting(false);
    }
  }, [
    visible,
    defaultTab,
    mode,
    initialParcelId,
    producers.length,
    parcels.length,
    snapshot?.lots?.length,
    activeBranch.altitudeMsnm,
    activeBranch.latitude,
    activeBranch.longitude,
    activeBranch.code,
  ]);

  const numAltitude = Number(altitudeMsnm);
  const isAltitudeValid = isValidAltitude(numAltitude);
  const isLotCodeValid = isValidLotCode(lotCode);

  const selectedProducer = useMemo(
    () => producers.find((p) => p.id === selectedProducerId) || producers[0] || null,
    [producers, selectedProducerId]
  );

  const filteredProducers = useMemo(() => {
    const q = producerQuery.trim().toLowerCase();
    if (!q) return producers;
    return producers.filter(
      (p) =>
        p.fullName.toLowerCase().includes(q) ||
        p.dni.includes(q) ||
        (p.community && p.community.toLowerCase().includes(q))
    );
  }, [producers, producerQuery]);

  const selectedParcelObj = useMemo(
    () => parcels.find((p) => p.id === selectedParcelId) || parcels[0] || null,
    [parcels, selectedParcelId]
  );

  const areaHectares = useMemo(() => {
    const val = Number(totalAreaM2);
    if (!val || Number.isNaN(val)) return '0.00 ha';
    return `${(val / 10000).toFixed(2)} ha`;
  }, [totalAreaM2]);

  const isParcelView = activeTab === 'parcel';

  const parcelNameError =
    parcelName.trim().length === 0
      ? 'Ingrese el nombre de la parcela.'
      : undefined;
  const altitudeError = validateAltitudeField(altitudeMsnm);
  const totalAreaError = validateAreaField(totalAreaM2);
  const lotCodeError = validateLotCodeField(lotCode, activeBranch.code);
  const lotAreaError = validateAreaField(lotAreaM2);

  const isDirty = isParcelView
    ? parcelName.trim().length > 0 ||
      altitudeMsnm !== String(activeBranch.altitudeMsnm) ||
      totalAreaM2 !== '5000'
    : lotAreaM2 !== '4500' || treeCount !== '180';

  const handleSaveParcel = async () => {
    setSubmitAttempted(true);
    const cleanName = parcelName.trim();
    if (!cleanName) {
      toast.warning('Dato Requerido', 'Ingrese el nombre de la parcela.');
      return;
    }
    if (!isValidAltitude(numAltitude)) {
      toast.error(
        'Altitud No Permitida (RN-04)',
        'La altitud debe estar dentro del rango permitido: 2,000 a 3,800 m s.n.m.'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const newParcelId = crypto.randomUUID();
      const action: ClientAction = {
        id: newParcelId,
        type: 'PARCEL_CREATE',
        payload: {
          producerId: selectedProducerId || producers[0]?.id || crypto.randomUUID(),
          name: cleanName,
          latitude: Number(latitude) || -13.5823,
          longitude: Number(longitude) || -73.3541,
          altitudeMsnm: numAltitude,
          totalAreaM2: Number(totalAreaM2) || 5000,
          irrigationType,
          status: 'ACTIVA',
        },
      };

      await dispatch(action);
      toast.success('Parcela Registrada', `"${cleanName}" guardada en catastro.`);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveLot = async () => {
    setSubmitAttempted(true);
    const cleanLotCode = lotCode.trim().toUpperCase();
    if (!isValidLotCode(cleanLotCode)) {
      toast.error(
        'Código Inválido (RN-01)',
        'El código de lote debe tener el formato inmutable LOTE-AND-XXX.'
      );
      return;
    }

    const selectedParcel = parcels.find((p) => p.id === selectedParcelId) || parcels[0];
    if (!selectedParcel) {
      toast.error('Parcela Requerida', 'Seleccione una parcela existente para asociar el lote.');
      return;
    }

    setIsSubmitting(true);
    try {
      const newLotId = crypto.randomUUID();
      const qrToken = crypto.randomUUID();
      const action: ClientAction = {
        id: newLotId,
        type: 'LOT_CREATE',
        payload: {
          parcelId: selectedParcel.id,
          producerId: selectedParcel.producerId,
          code: cleanLotCode,
          variety,
          rootstock,
          treeCount: Number(treeCount) || 180,
          yearPlanted: Number(yearPlanted) || 2022,
          areaM2: Number(lotAreaM2) || 4500,
          qrToken,
          isPublicTraceActive: false,
          status: 'ACTIVO',
        },
      };

      await dispatch(action);
      toast.success(
        'Pasaporte QR Emitido',
        `Lote ${cleanLotCode} emitido como privado. El administrador lo publicará tras registrar autorización.`
      );
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const headerTitle = isParcelView ? 'Nueva Parcela' : 'Nuevo Lote QR';
  const headerSubtitle = isParcelView
    ? `${activeBranch.name} · Altitud RN-04 (2,000 - 3,800 msnm)`
    : `${activeBranch.name} · Pasaporte QR · Norma RN-01`;

  const activeSummaryErrors = submitAttempted
    ? isParcelView
      ? [parcelNameError, altitudeError, totalAreaError]
      : [lotCodeError, lotAreaError]
    : [];

  return (
    <>
      <FormModal
        visible={visible}
        onClose={onClose}
        title={headerTitle}
        subtitle={headerSubtitle}
        iconName={isParcelView ? 'mountain' : 'lote_qr'}
        size="md"
        isDirty={isDirty}
        loading={isSubmitting}
        submitLabel={isParcelView ? 'Guardar Parcela' : 'Emitir Lote QR'}
        submitIconName="check_circle"
        onSubmit={isParcelView ? handleSaveParcel : handleSaveLot}
      >
        <View accessibilityLabel={A11Y_LABELS.modalTitle} style={styles.formWrapper}>
          <FormErrorSummary errors={activeSummaryErrors} />

          {/* Selector de Pestaña solo cuando mode === 'both' */}
          {mode === 'both' && (
            <View
              style={[
                styles.tabSelectorContainer,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.border,
                },
              ]}
            >
              <Pressable
                style={[
                  styles.tabBtn,
                  isParcelView && [
                    styles.tabBtnActive,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ],
                ]}
                onPress={() => {
                  setActiveTab('parcel');
                  setSubmitAttempted(false);
                }}
                accessibilityRole="tab"
                accessibilityLabel={A11Y_LABELS.step1Tab}
                accessibilityState={{ selected: isParcelView }}
              >
                <Icon
                  name="mountain"
                  size={13}
                  color={isParcelView ? colors.primary : colors.textMuted}
                />
                <Text
                  style={[
                    styles.tabBtnText,
                    {
                      color: isParcelView ? colors.primaryDark : colors.textSecondary,
                      fontWeight: isParcelView ? '700' : '600',
                    },
                  ]}
                >
                  Parcela
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.tabBtn,
                  !isParcelView && [
                    styles.tabBtnActive,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ],
                ]}
                onPress={() => {
                  setActiveTab('lot');
                  setSubmitAttempted(false);
                }}
                accessibilityRole="tab"
                accessibilityLabel={A11Y_LABELS.step2Tab}
                accessibilityState={{ selected: !isParcelView }}
              >
                <Icon
                  name="lote_qr"
                  size={13}
                  color={!isParcelView ? colors.primary : colors.textMuted}
                />
                <Text
                  style={[
                    styles.tabBtnText,
                    {
                      color: !isParcelView ? colors.primaryDark : colors.textSecondary,
                      fontWeight: !isParcelView ? '700' : '600',
                    },
                  ]}
                >
                  Lote QR
                </Text>
              </Pressable>
            </View>
          )}

          {isParcelView ? (
            /* FORMULARIO COMPACTO DE PARCELA */
            <View style={styles.formSection} accessibilityLabel={A11Y_LABELS.step1Guide}>
              {/* 1. Nombre de Parcela */}
              <Input
                label="Nombre de Parcela"
                leftIconName="parcela"
                value={parcelName}
                onChangeText={setParcelName}
                onBlur={() => setTouched((prev) => ({ ...prev, parcelName: true }))}
                placeholder="Ej. Los Sauces"
                required
                error={touched.parcelName || submitAttempted ? parcelNameError : undefined}
                accessibilityLabel={A11Y_LABELS.parcelName}
              />

              {/* 2. Selector Compacto de Productor Titular */}
              <View style={styles.fieldGroup}>
                <View style={styles.labelRow}>
                  <Text
                    style={[styles.fieldLabel, { color: colors.textSecondary }]}
                    accessibilityLabel={A11Y_LABELS.producerOwner}
                  >
                    Productor Titular <Text style={{ color: colors.danger }}>*</Text>
                  </Text>
                  <Text style={[styles.helperHint, { color: colors.textMuted }]}>
                    {producers.length} activos
                  </Text>
                </View>

                <Pressable
                  onPress={() => setIsProducerPickerOpen((prev) => !prev)}
                  style={({ pressed }) => [
                    styles.selectorCard,
                    {
                      backgroundColor: isProducerPickerOpen
                        ? colors.primarySoft
                        : pressed
                        ? colors.surface
                        : colors.surfaceSubtle,
                      borderColor: isProducerPickerOpen ? colors.primary : colors.border,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={A11Y_LABELS.producerOwner}
                >
                  {selectedProducer ? (
                    <View style={styles.selectorLeft}>
                      <UserAvatar
                        name={selectedProducer.fullName}
                        role="productor"
                        size={24}
                        showOnlinePip={false}
                      />
                      <View style={styles.selectorTextCol}>
                        <Text
                          style={[styles.selectorTitle, { color: colors.text }]}
                          numberOfLines={1}
                        >
                          {selectedProducer.fullName}
                        </Text>
                        <Text
                          style={[styles.selectorSubtitle, { color: colors.textSecondary }]}
                          numberOfLines={1}
                        >
                          DNI {selectedProducer.dni} · {selectedProducer.community || activeBranch.name}
                        </Text>
                      </View>
                    </View>
                  ) : (
                    <Text style={[styles.selectorTitle, { color: colors.textMuted }]}>
                      Seleccionar productor
                    </Text>
                  )}

                  <View
                    style={[
                      styles.selectorTogglePill,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text style={[styles.selectorToggleText, { color: colors.primary }]}>
                      {isProducerPickerOpen ? 'Cerrar' : 'Cambiar'}
                    </Text>
                    <Icon
                      name={isProducerPickerOpen ? 'chevron_up' : 'chevron_down'}
                      size={12}
                      color={colors.primary}
                    />
                  </View>
                </Pressable>

                {isProducerPickerOpen && (
                  <View
                    style={[
                      styles.dropdownContainer,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.borderStrong,
                      },
                    ]}
                  >
                    <View style={styles.dropdownSearchWrapper}>
                      <Input
                        leftIconName="search"
                        value={producerQuery}
                        onChangeText={setProducerQuery}
                        placeholder="Buscar por nombre o DNI..."
                        clearable
                      />
                    </View>

                    <ScrollView
                      style={styles.dropdownScroll}
                      nestedScrollEnabled
                      showsVerticalScrollIndicator={false}
                    >
                      {filteredProducers.map((prod) => {
                        const isSelected = selectedProducerId === prod.id;
                        return (
                          <Pressable
                            key={prod.id}
                            onPress={() => {
                              setSelectedProducerId(prod.id);
                              setIsProducerPickerOpen(false);
                              setProducerQuery('');
                            }}
                            style={({ pressed }) => [
                              styles.dropdownOptionRow,
                              {
                                backgroundColor: isSelected
                                  ? colors.primarySoft
                                  : pressed
                                  ? colors.surfaceSubtle
                                  : colors.surface,
                                borderBottomColor: colors.border,
                              },
                            ]}
                          >
                            <View style={styles.dropdownOptionLeft}>
                              <UserAvatar
                                name={prod.fullName}
                                role="productor"
                                size={20}
                                showOnlinePip={false}
                              />
                              <View style={styles.flex1}>
                                <Text
                                  style={[
                                    styles.dropdownOptionName,
                                    {
                                      color: isSelected ? colors.primaryDark : colors.text,
                                      fontWeight: isSelected ? '700' : '600',
                                    },
                                  ]}
                                  numberOfLines={1}
                                >
                                  {prod.fullName}
                                </Text>
                                <Text
                                  style={[
                                    styles.dropdownOptionMeta,
                                    { color: colors.textSecondary },
                                  ]}
                                  numberOfLines={1}
                                >
                                  DNI {prod.dni} · {prod.community || activeBranch.name}
                                </Text>
                              </View>
                            </View>
                            {isSelected && (
                              <Icon name="check" size={14} color={colors.primary} />
                            )}
                          </Pressable>
                        );
                      })}
                    </ScrollView>
                  </View>
                )}
              </View>

              {/* 3. Altitud y Superficie en 2 Columnas */}
              <FormRow columns={2} forceRowOnMobile gap="sm">
                <NumberInput
                  label="Altitud"
                  value={altitudeMsnm}
                  onChangeText={setAltitudeMsnm}
                  onBlur={() => setTouched((prev) => ({ ...prev, altitude: true }))}
                  placeholder="2850"
                  unit="msnm"
                  required
                  error={
                    touched.altitude || submitAttempted || !isAltitudeValid
                      ? altitudeError
                      : undefined
                  }
                  labelAccessory={
                    <Badge
                      size="sm"
                      variant={isAltitudeValid ? 'success' : 'danger'}
                      label={isAltitudeValid ? 'RN-04' : 'Fuera'}
                    />
                  }
                  accessibilityLabel={A11Y_LABELS.altitude}
                />

                <NumberInput
                  label="Superficie"
                  value={totalAreaM2}
                  onChangeText={setTotalAreaM2}
                  onBlur={() => setTouched((prev) => ({ ...prev, totalArea: true }))}
                  placeholder="5000"
                  unit="m²"
                  required
                  error={touched.totalArea || submitAttempted ? totalAreaError : undefined}
                  labelAccessory={
                    <Text style={[styles.helperHint, { color: colors.primary }]}>
                      {areaHectares}
                    </Text>
                  }
                  accessibilityLabel={A11Y_LABELS.totalArea}
                />
              </FormRow>

              {/* 4. Sistema de Riego */}
              <SegmentedControl
                label="Sistema de Riego"
                value={irrigationType}
                onChange={setIrrigationType}
                options={[
                  { value: 'GOTEO', label: 'Goteo', iconName: 'droplets' },
                  { value: 'GRAVEDAD', label: 'Gravedad', iconName: 'droplets' },
                  { value: 'ASPERSION', label: 'Aspersión', iconName: 'droplets' },
                ]}
              />

              {/* 5. Coordenadas GPS WGS84 en Bloque Minimalista */}
              <View
                style={[
                  styles.gpsSectionCard,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={styles.gpsHeaderRow}>
                  <View style={styles.gpsHeaderLeft}>
                    <Icon name="gps" size={13} color={colors.primary} />
                    <Text style={[styles.gpsSectionTitle, { color: colors.text }]}>
                      Coordenadas GPS
                    </Text>
                    {accuracyMeters !== null && (
                      <GpsAccuracyChip
                        accuracyMeters={accuracyMeters}
                        onRefresh={() => setGpsModalVisible(true)}
                      />
                    )}
                  </View>

                  <View style={styles.gpsHeaderRight}>
                    <Pressable
                      onPress={() => setGpsModalVisible(true)}
                      hitSlop={6}
                      accessibilityRole="button"
                      accessibilityLabel={A11Y_LABELS.gpsAcquire}
                      style={({ pressed }) => [
                        styles.gpsActionPill,
                        {
                          backgroundColor: pressed ? colors.primarySoft : colors.surface,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Icon name="gps" size={12} color={colors.primary} />
                      <Text style={[styles.gpsActionPillText, { color: colors.primary }]}>
                        Mi GPS
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => setLocationPickerVisible(true)}
                      hitSlop={6}
                      accessibilityRole="button"
                      accessibilityLabel={A11Y_LABELS.mapSelect}
                      style={({ pressed }) => [
                        styles.gpsActionPill,
                        {
                          backgroundColor: pressed ? colors.primarySoft : colors.surface,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Icon name="map" size={12} color={colors.textSecondary} />
                      <Text style={[styles.gpsActionPillText, { color: colors.text }]}>
                        Mapa
                      </Text>
                    </Pressable>
                  </View>
                </View>

                <FormRow columns={2} forceRowOnMobile gap="sm">
                  <NumberInput
                    label="Latitud"
                    value={latitude}
                    onChangeText={setLatitude}
                    placeholder="-13.582300"
                    allowDecimals
                    allowNegative
                    accessibilityLabel={A11Y_LABELS.gpsLatitude}
                  />
                  <NumberInput
                    label="Longitud"
                    value={longitude}
                    onChangeText={setLongitude}
                    placeholder="-73.354100"
                    allowDecimals
                    allowNegative
                    accessibilityLabel={A11Y_LABELS.gpsLongitude}
                  />
                </FormRow>
              </View>
            </View>
          ) : (
            /* FORMULARIO COMPACTO DE LOTE QR */
            <View style={styles.formSection} accessibilityLabel={A11Y_LABELS.step2Guide}>
              {/* 1. Código de Lote Inmutable */}
              <Input
                label="Código de Lote"
                leftIconName="lote_qr"
                value={lotCode}
                onChangeText={setLotCode}
                onBlur={() => setTouched((prev) => ({ ...prev, lotCode: true }))}
                placeholder={`LOTE-${activeBranch.code}-001`}
                autoCapitalize="characters"
                required
                error={
                  touched.lotCode || submitAttempted || !isLotCodeValid
                    ? lotCodeError
                    : undefined
                }
                labelAccessory={
                  <Badge
                    size="sm"
                    variant={isLotCodeValid ? 'brand' : 'warning'}
                    iconName={isLotCodeValid ? 'lock' : 'alert'}
                    label={isLotCodeValid ? 'RN-01' : 'Formato'}
                  />
                }
                accessibilityLabel={A11Y_LABELS.lotCode}
              />

              {/* 2. Selector Compacto de Parcela Asociada */}
              <View style={styles.fieldGroup}>
                <View style={styles.labelRow}>
                  <Text
                    style={[styles.fieldLabel, { color: colors.textSecondary }]}
                    accessibilityLabel={A11Y_LABELS.associatedParcel}
                  >
                    Parcela Asociada <Text style={{ color: colors.danger }}>*</Text>
                  </Text>
                  <Text style={[styles.helperHint, { color: colors.textMuted }]}>
                    {parcels.length} predios
                  </Text>
                </View>

                <Pressable
                  onPress={() => setIsParcelPickerOpen((prev) => !prev)}
                  style={({ pressed }) => [
                    styles.selectorCard,
                    {
                      backgroundColor: isParcelPickerOpen
                        ? colors.primarySoft
                        : pressed
                        ? colors.surface
                        : colors.surfaceSubtle,
                      borderColor: isParcelPickerOpen ? colors.primary : colors.border,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={A11Y_LABELS.associatedParcel}
                >
                  {selectedParcelObj ? (
                    <View style={styles.selectorLeft}>
                      <View
                        style={[
                          styles.parcelIconBadge,
                          {
                            backgroundColor: colors.primarySoft,
                            borderColor: colors.primaryBorder,
                          },
                        ]}
                      >
                        <Icon name="mountain" size={13} color={colors.primary} />
                      </View>
                      <View style={styles.selectorTextCol}>
                        <Text
                          style={[styles.selectorTitle, { color: colors.text }]}
                          numberOfLines={1}
                        >
                          {selectedParcelObj.name}
                        </Text>
                        <Text
                          style={[styles.selectorSubtitle, { color: colors.textSecondary }]}
                          numberOfLines={1}
                        >
                          {selectedParcelObj.altitudeMsnm} msnm · {selectedParcelObj.irrigationType} ·{' '}
                          {(selectedParcelObj.totalAreaM2 / 10000).toFixed(2)} ha
                        </Text>
                      </View>
                    </View>
                  ) : (
                    <Text style={[styles.selectorTitle, { color: colors.textMuted }]}>
                      Seleccionar parcela
                    </Text>
                  )}

                  <View
                    style={[
                      styles.selectorTogglePill,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text style={[styles.selectorToggleText, { color: colors.primary }]}>
                      {isParcelPickerOpen ? 'Cerrar' : 'Cambiar'}
                    </Text>
                    <Icon
                      name={isParcelPickerOpen ? 'chevron_up' : 'chevron_down'}
                      size={12}
                      color={colors.primary}
                    />
                  </View>
                </Pressable>

                {isParcelPickerOpen && (
                  <View
                    style={[
                      styles.dropdownContainer,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.borderStrong,
                      },
                    ]}
                  >
                    <ScrollView
                      style={styles.dropdownScroll}
                      nestedScrollEnabled
                      showsVerticalScrollIndicator={false}
                    >
                      {parcels.map((p) => {
                        const isSelected = selectedParcelId === p.id;
                        return (
                          <Pressable
                            key={p.id}
                            onPress={() => {
                              setSelectedParcelId(p.id);
                              setIsParcelPickerOpen(false);
                            }}
                            style={({ pressed }) => [
                              styles.dropdownOptionRow,
                              {
                                backgroundColor: isSelected
                                  ? colors.primarySoft
                                  : pressed
                                  ? colors.surfaceSubtle
                                  : colors.surface,
                                borderBottomColor: colors.border,
                              },
                            ]}
                          >
                            <View style={styles.dropdownOptionLeft}>
                              <Icon
                                name="mountain"
                                size={13}
                                color={isSelected ? colors.primary : colors.textMuted}
                              />
                              <View style={styles.flex1}>
                                <Text
                                  style={[
                                    styles.dropdownOptionName,
                                    {
                                      color: isSelected ? colors.primaryDark : colors.text,
                                      fontWeight: isSelected ? '700' : '600',
                                    },
                                  ]}
                                  numberOfLines={1}
                                >
                                  {p.name}
                                </Text>
                                <Text
                                  style={[
                                    styles.dropdownOptionMeta,
                                    { color: colors.textSecondary },
                                  ]}
                                  numberOfLines={1}
                                >
                                  {p.altitudeMsnm} msnm · {p.irrigationType} ·{' '}
                                  {(p.totalAreaM2 / 10000).toFixed(2)} ha
                                </Text>
                              </View>
                            </View>
                            {isSelected && (
                              <Icon name="check" size={14} color={colors.primary} />
                            )}
                          </Pressable>
                        );
                      })}
                    </ScrollView>
                  </View>
                )}
              </View>

              {/* 3. Variedad y Portainjerto en 2 Columnas */}
              <FormRow columns={2} forceRowOnMobile gap="sm">
                <SegmentedControl
                  label="Variedad"
                  value={variety}
                  onChange={setVariety}
                  options={[
                    { value: 'HASS', label: 'Hass' },
                    { value: 'FUERTE', label: 'Fuerte' },
                  ]}
                />

                <Input
                  label="Portainjerto"
                  value={rootstock}
                  onChangeText={setRootstock}
                  placeholder="Topa Topa"
                  accessibilityLabel={A11Y_LABELS.rootstock}
                />
              </FormRow>

              {/* 4. Árboles, Año Siembra y Área en 3 Columnas */}
              <FormRow columns={3} forceRowOnMobile gap="sm">
                <NumberInput
                  label="Árboles"
                  value={treeCount}
                  onChangeText={setTreeCount}
                  placeholder="180"
                  accessibilityLabel={A11Y_LABELS.treeCount}
                />

                <NumberInput
                  label="Siembra"
                  value={yearPlanted}
                  onChangeText={setYearPlanted}
                  placeholder="2022"
                  maxLength={4}
                  accessibilityLabel={A11Y_LABELS.yearPlanted}
                />

                <NumberInput
                  label="Área"
                  value={lotAreaM2}
                  onChangeText={setLotAreaM2}
                  onBlur={() => setTouched((prev) => ({ ...prev, lotArea: true }))}
                  placeholder="4500"
                  unit="m²"
                  error={touched.lotArea || submitAttempted ? lotAreaError : undefined}
                  accessibilityLabel={A11Y_LABELS.lotArea}
                />
              </FormRow>
            </View>
          )}
        </View>
      </FormModal>

      {/* Modal de Permisos y Adquisición GPS */}
      <GpsPermissionModal
        visible={gpsModalVisible}
        onClose={() => setGpsModalVisible(false)}
        onLocationAcquired={(coords) => {
          setLatitude(coords.latitude.toFixed(6));
          setLongitude(coords.longitude.toFixed(6));
          setAltitudeMsnm(String(coords.altitudeMsnm));
          setAccuracyMeters(coords.accuracyMeters);
          toast.success(
            'Ubicación GPS Capturada',
            `Coordenadas WGS84 actualizadas (±${coords.accuracyMeters} m).`
          );
        }}
      />

      {/* Modal de Selector Interactivo en Mapa */}
      <LocationPickerModal
        visible={locationPickerVisible}
        onClose={() => setLocationPickerVisible(false)}
        initialLatitude={Number(latitude) || -13.5823}
        initialLongitude={Number(longitude) || -73.3541}
        initialAltitude={Number(altitudeMsnm) || 2850}
        onConfirm={(coords) => {
          setLatitude(coords.latitude.toFixed(6));
          setLongitude(coords.longitude.toFixed(6));
          setAltitudeMsnm(String(coords.altitudeMsnm));
          if (coords.accuracyMeters !== undefined) {
            setAccuracyMeters(coords.accuracyMeters);
          }
          toast.success(
            'Ubicación Fijada en Mapa',
            `Coordenadas WGS84 (${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}).`
          );
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  formWrapper: {
    gap: 10,
  },
  tabSelectorContainer: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.sm,
    gap: 6,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  tabBtnActive: {
    borderWidth: 1,
    ...Shadows.tactile1,
  },
  tabBtnText: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  formSection: {
    gap: 10,
  },
  fieldGroup: {
    gap: 4,
  },
  fieldLabel: {
    fontFamily: Fonts.body,
    fontSize: 12,
    fontWeight: '600',
  },
  helperHint: {
    fontFamily: Fonts.mono,
    fontSize: 10,
    fontWeight: '600',
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  flex1: {
    flex: 1,
    minWidth: 0,
  },
  selectorCard: {
    minHeight: 42,
    borderRadius: Radius.sm,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  selectorLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  selectorTextCol: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  selectorTitle: {
    fontFamily: Fonts.heading,
    fontSize: 12,
    fontWeight: '700',
  },
  selectorSubtitle: {
    fontFamily: Fonts.body,
    fontSize: 10,
  },
  selectorTogglePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: Radius.xs,
    borderWidth: 1,
  },
  selectorToggleText: {
    fontFamily: Fonts.mono,
    fontSize: 10,
    fontWeight: '700',
  },
  parcelIconBadge: {
    width: 24,
    height: 24,
    borderRadius: Radius.xs,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdownContainer: {
    borderWidth: 1,
    borderRadius: Radius.sm,
    overflow: 'hidden',
    marginTop: 2,
  },
  dropdownSearchWrapper: {
    padding: 6,
  },
  dropdownScroll: {
    maxHeight: 148,
  },
  dropdownOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 6,
    minHeight: 40,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 8,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  dropdownOptionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  dropdownOptionName: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  dropdownOptionMeta: {
    fontFamily: Fonts.mono,
    fontSize: 10,
  },
  gpsSectionCard: {
    borderWidth: 1,
    borderRadius: Radius.sm,
    padding: 8,
    gap: 6,
  },
  gpsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  gpsHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
    minWidth: 0,
  },
  gpsSectionTitle: {
    fontFamily: Fonts.body,
    fontSize: 12,
    fontWeight: '600',
  },
  gpsHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  gpsActionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.xs,
    borderWidth: 1,
    minHeight: 28,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  gpsActionPillText: {
    fontFamily: Fonts.mono,
    fontSize: 10,
    fontWeight: '700',
  },
});
