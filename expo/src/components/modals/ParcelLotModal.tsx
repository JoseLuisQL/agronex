// expo/src/components/modals/ParcelLotModal.tsx
// Modal de Alta y Edición de Parcela y Emisión de Lote con Pasaporte QR
// Andean Botanical Precision • Cero Emojis • Cero Em-Dashes
// Validación Altitudinal RN-04 (2,000 a 3,800 m s.n.m.) y Código Inmutable RN-01

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  Pressable,
  TextInput,
  ScrollView,
  TouchableWithoutFeedback,
  Platform,
} from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Spacing, Typography, Shadows, Fonts } from '../../theme/tokens';
import { Icon } from '../../theme/icons';
import { Badge, Button } from '../ui';
import { UserAvatar } from '../UserAvatar';
import { useApp } from '../../context/AppProvider';
import { useToast } from '../../context/ToastContext';
import type { ClientAction, Producer, Parcel } from '../../../../packages/contracts/src';
import { isValidAltitude, isValidLotCode, generateSuggestedLotCode } from '../../utils/formValidation';

export interface ParcelLotModalProps {
  visible: boolean;
  onClose: () => void;
  defaultTab?: 'parcel' | 'lot';
  initialParcelId?: string;
}

export function ParcelLotModal({
  visible,
  onClose,
  defaultTab = 'parcel',
  initialParcelId,
}: ParcelLotModalProps) {
  const { colors, isDark } = useTheme();
  const { snapshot, dispatch } = useApp();
  const toast = useToast();

  const producers: Producer[] = snapshot?.producers || [];
  const parcels: Parcel[] = snapshot?.parcels || [];

  const [activeTab, setActiveTab] = useState<'parcel' | 'lot'>(defaultTab);

  // Formulario Parcela
  const [parcelName, setParcelName] = useState('');
  const [selectedProducerId, setSelectedProducerId] = useState(producers[0]?.id || '');
  const [altitudeMsnm, setAltitudeMsnm] = useState('2850');
  const [latitude, setLatitude] = useState('-13.582300');
  const [longitude, setLongitude] = useState('-73.354100');
  const [totalAreaM2, setTotalAreaM2] = useState('5000');
  const [irrigationType, setIrrigationType] = useState<'GOTEO' | 'GRAVEDAD' | 'ASPERSION'>('GOTEO');

  // Formulario Lote
  const [lotCode, setLotCode] = useState(generateSuggestedLotCode(snapshot?.lots?.length || 0));
  const [selectedParcelId, setSelectedParcelId] = useState(initialParcelId || parcels[0]?.id || '');
  const [variety, setVariety] = useState<'HASS' | 'FUERTE'>('HASS');
  const [rootstock, setRootstock] = useState('Topa Topa');
  const [treeCount, setTreeCount] = useState('180');
  const [yearPlanted, setYearPlanted] = useState('2022');
  const [lotAreaM2, setLotAreaM2] = useState('4500');

  // Inicializar o limpiar campos al abrir el modal
  useEffect(() => {
    if (visible) {
      setActiveTab(defaultTab);
      setParcelName('');
      setAltitudeMsnm('2850');
      setLatitude('-13.582300');
      setLongitude('-73.354100');
      setTotalAreaM2('5000');
      setIrrigationType('GOTEO');
      setSelectedProducerId(producers[0]?.id || '');
      setLotCode(generateSuggestedLotCode(snapshot?.lots?.length || 0));
      setSelectedParcelId(initialParcelId || parcels[0]?.id || '');
      setVariety('HASS');
      setRootstock('Topa Topa');
      setTreeCount('180');
      setYearPlanted('2022');
      setLotAreaM2('4500');
    }
  }, [visible, defaultTab, initialParcelId, producers.length, parcels.length, snapshot?.lots?.length]);

  // Validación de Altitud RN-04
  const numAltitude = Number(altitudeMsnm);
  const isAltitudeValid = isValidAltitude(numAltitude);

  // Validación de Código de Lote RN-01
  const isLotCodeValid = isValidLotCode(lotCode);

  const handleSaveParcel = async () => {
    const cleanName = parcelName.trim();
    if (!cleanName) {
      toast.warning('Dato Requerido', 'Ingrese el nombre de la parcela.');
      return;
    }
    if (!isValidAltitude(numAltitude)) {
      toast.error(
        'Altitud No Permitida (RN-04)',
        'La altitud debe estar dentro del valle de Andarapa: 2,000 a 3,800 m s.n.m.'
      );
      return;
    }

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
    toast.success('Parcela Registrada', `"${cleanName}" guardada en catastro territorial con éxito.`);
    onClose();
  };

  const handleSaveLot = async () => {
    const cleanLotCode = lotCode.trim().toUpperCase();
    if (!isValidLotCode(cleanLotCode)) {
      toast.error(
        'Código Inválido (RN-01)',
        'El código de lote debe tener el formato inmutable correlativo LOTE-AND-XXX.'
      );
      return;
    }

    const selectedParcel = parcels.find((p) => p.id === selectedParcelId) || parcels[0];
    if (!selectedParcel) {
      toast.error('Parcela Requerida', 'Debe seleccionar una parcela existente para asociar el lote.');
      return;
    }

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
        isPublicTraceActive: true,
        status: 'ACTIVO',
      },
    };

    await dispatch(action);
    toast.success(
      'Pasaporte QR Emitido',
      `Lote ${cleanLotCode} emitido con token inmutable para trazabilidad pública.`
    );
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View
              style={[
                styles.modalCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              {/* Header */}
              <View
                style={[
                  styles.modalHeader,
                  {
                    borderBottomColor: colors.border,
                    backgroundColor: colors.surfaceSubtle,
                  },
                ]}
              >
                <View style={styles.headerLeft}>
                  <View
                    style={[
                      styles.headerIconBadge,
                      { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder },
                    ]}
                  >
                    <Icon name="parcela" size={18} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.headerTitle, { color: colors.text }]}>
                      Gestión Catastral: Parcelas y Lotes
                    </Text>
                    <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
                      Validación Altitudinal RN-04 (2,000 a 3,800 msnm) • Andarapa OS
                    </Text>
                  </View>
                </View>
                <Pressable
                  onPress={onClose}
                  style={({ pressed }) => [
                    styles.closeBtn,
                    {
                      backgroundColor: pressed ? colors.border : colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Cerrar modal"
                >
                  <Icon name="close" size={16} color={colors.textSecondary} />
                </Pressable>
              </View>

              {/* Segmented Tab Selector */}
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
                    activeTab === 'parcel' && [
                      styles.tabBtnActive,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ],
                  ]}
                  onPress={() => setActiveTab('parcel')}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: activeTab === 'parcel' }}
                >
                  <View style={{ marginRight: 6 }}>
                    <Icon
                      name="mountain"
                      size={15}
                      color={activeTab === 'parcel' ? colors.primary : colors.textMuted}
                    />
                  </View>
                  <Text
                    style={[
                      styles.tabBtnText,
                      {
                        color: activeTab === 'parcel' ? colors.primaryDark : colors.textSecondary,
                        fontWeight: activeTab === 'parcel' ? '700' : '600',
                      },
                    ]}
                  >
                    1. Datos de Parcela
                  </Text>
                </Pressable>

                <Pressable
                  style={[
                    styles.tabBtn,
                    activeTab === 'lot' && [
                      styles.tabBtnActive,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ],
                  ]}
                  onPress={() => setActiveTab('lot')}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: activeTab === 'lot' }}
                >
                  <View style={{ marginRight: 6 }}>
                    <Icon
                      name="lote_qr"
                      size={15}
                      color={activeTab === 'lot' ? colors.primary : colors.textMuted}
                    />
                  </View>
                  <Text
                    style={[
                      styles.tabBtnText,
                      {
                        color: activeTab === 'lot' ? colors.primaryDark : colors.textSecondary,
                        fontWeight: activeTab === 'lot' ? '700' : '600',
                      },
                    ]}
                  >
                    2. Emisión de Lote & QR
                  </Text>
                </Pressable>
              </View>

              <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {activeTab === 'parcel' ? (
                  /* TAB 1: PARCELA */
                  <View style={styles.formSection}>
                    {/* Nombre Parcela */}
                    <View style={styles.fieldGroup}>
                      <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                        NOMBRE DE LA PARCELA *
                      </Text>
                      <TextInput
                        style={[
                          styles.input,
                          {
                            backgroundColor: colors.surfaceSubtle,
                            borderColor: colors.border,
                            color: colors.text,
                          },
                        ]}
                        value={parcelName}
                        onChangeText={setParcelName}
                        placeholder="Ej: Parcela Chuspi Alta"
                        placeholderTextColor={colors.textMuted}
                      />
                    </View>

                    {/* Productor Asignado */}
                    <View style={styles.fieldGroup}>
                      <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                        PRODUCTOR TITULAR EMPADRONADO *
                      </Text>
                      <View style={styles.producerSelector}>
                        {producers.map((prod) => {
                          const isSelected = selectedProducerId === prod.id;
                          return (
                            <Pressable
                              key={prod.id}
                              style={[
                                styles.producerChip,
                                {
                                  backgroundColor: isSelected ? colors.primarySoft : colors.surfaceSubtle,
                                  borderColor: isSelected ? colors.primary : colors.border,
                                },
                              ]}
                              onPress={() => setSelectedProducerId(prod.id)}
                            >
                              <UserAvatar
                                name={prod.fullName}
                                role="productor"
                                size={22}
                                showOnlinePip={false}
                                style={{ marginRight: 6 }}
                              />
                              <Text
                                style={[
                                  styles.producerChipText,
                                  {
                                    color: isSelected ? colors.primaryDark : colors.text,
                                    fontWeight: isSelected ? '700' : '500',
                                  },
                                ]}
                                numberOfLines={1}
                              >
                                {prod.fullName} ({prod.community})
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>

                    {/* Altitud con Validador RN-04 */}
                    <View style={styles.fieldGroup}>
                      <View style={styles.labelRow}>
                        <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                          ALTITUD CATASTRAL (MSNM) *
                        </Text>
                        <Badge
                          size="sm"
                          variant={isAltitudeValid ? 'success' : 'danger'}
                          iconName={isAltitudeValid ? 'verified' : 'alert'}
                          label={
                            isAltitudeValid
                              ? 'RN-04 Válida (2,000 - 3,800 msnm)'
                              : 'Fuera de Rango Andarapa (RN-04)'
                          }
                        />
                      </View>
                      <TextInput
                        style={[
                          styles.input,
                          {
                            backgroundColor: colors.surfaceSubtle,
                            borderColor: isAltitudeValid ? colors.border : colors.danger,
                            color: colors.text,
                          },
                        ]}
                        value={altitudeMsnm}
                        onChangeText={setAltitudeMsnm}
                        keyboardType="numeric"
                        placeholder="2850"
                        placeholderTextColor={colors.textMuted}
                      />
                      <Text style={[styles.helperText, { color: colors.textMuted }]}>
                        De acuerdo a la norma agronómica RN-04, las parcelas de palto Hass en Andarapa
                        deben ubicarse entre 2,000 y 3,800 metros sobre el nivel del mar.
                      </Text>
                    </View>

                    {/* Coordenadas GPS */}
                    <View style={styles.twoColRow}>
                      <View style={[styles.fieldGroup, styles.flex1]}>
                        <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                          LATITUD (WGS84)
                        </Text>
                        <TextInput
                          style={[
                            styles.input,
                            {
                              backgroundColor: colors.surfaceSubtle,
                              borderColor: colors.border,
                              color: colors.text,
                            },
                          ]}
                          value={latitude}
                          onChangeText={setLatitude}
                          placeholder="-13.582300"
                          placeholderTextColor={colors.textMuted}
                        />
                      </View>
                      <View style={[styles.fieldGroup, styles.flex1]}>
                        <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                          LONGITUD (WGS84)
                        </Text>
                        <TextInput
                          style={[
                            styles.input,
                            {
                              backgroundColor: colors.surfaceSubtle,
                              borderColor: colors.border,
                              color: colors.text,
                            },
                          ]}
                          value={longitude}
                          onChangeText={setLongitude}
                          placeholder="-73.354100"
                          placeholderTextColor={colors.textMuted}
                        />
                      </View>
                    </View>

                    {/* Superficie Total y Riego */}
                    <View style={styles.twoColRow}>
                      <View style={[styles.fieldGroup, styles.flex1]}>
                        <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                          SUPERFICIE TOTAL (M²) *
                        </Text>
                        <TextInput
                          style={[
                            styles.input,
                            {
                              backgroundColor: colors.surfaceSubtle,
                              borderColor: colors.border,
                              color: colors.text,
                            },
                          ]}
                          value={totalAreaM2}
                          onChangeText={setTotalAreaM2}
                          keyboardType="numeric"
                          placeholder="5000"
                          placeholderTextColor={colors.textMuted}
                        />
                      </View>
                      <View style={[styles.fieldGroup, styles.flex1]}>
                        <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                          SISTEMA DE RIEGO
                        </Text>
                        <View style={styles.irrigationSelector}>
                          {(['GOTEO', 'GRAVEDAD', 'ASPERSION'] as const).map((type) => {
                            const isSelected = irrigationType === type;
                            return (
                              <Pressable
                                key={type}
                                style={[
                                  styles.irrigationChip,
                                  {
                                    backgroundColor: isSelected ? colors.primary : colors.surfaceSubtle,
                                    borderColor: isSelected ? colors.primary : colors.border,
                                  },
                                ]}
                                onPress={() => setIrrigationType(type)}
                              >
                                <Text
                                  style={[
                                    styles.irrigationChipText,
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
                    </View>
                  </View>
                ) : (
                  /* TAB 2: LOTE & QR */
                  <View style={styles.formSection}>
                    {/* Código Lote Inmutable */}
                    <View style={styles.fieldGroup}>
                      <View style={styles.labelRow}>
                        <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                          CÓDIGO DE LOTE INMUTABLE (RN-01) *
                        </Text>
                        <Badge
                          size="sm"
                          variant={isLotCodeValid ? 'brand' : 'warning'}
                          iconName={isLotCodeValid ? 'lock' : 'alert'}
                          label={isLotCodeValid ? 'RN-01 Inmutable' : 'Formato LOTE-AND-XXX'}
                        />
                      </View>
                      <TextInput
                        style={[
                          styles.input,
                          {
                            backgroundColor: colors.surfaceSubtle,
                            borderColor: isLotCodeValid ? colors.border : colors.warning,
                            color: colors.text,
                          },
                        ]}
                        value={lotCode}
                        onChangeText={setLotCode}
                        placeholder="LOTE-AND-001"
                        placeholderTextColor={colors.textMuted}
                      />
                      <Text style={[styles.helperText, { color: colors.textMuted }]}>
                        El identificador de lote correlativo no podrá modificarse una vez emitido en el
                        catastro (RN-01).
                      </Text>
                    </View>

                    {/* Parcela Asociada */}
                    <View style={styles.fieldGroup}>
                      <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                        PARCELA ASOCIADA *
                      </Text>
                      <View style={styles.parcelSelector}>
                        {parcels.map((p) => {
                          const isSelected = selectedParcelId === p.id;
                          return (
                            <Pressable
                              key={p.id}
                              style={[
                                styles.parcelChip,
                                {
                                  backgroundColor: isSelected ? colors.primarySoft : colors.surfaceSubtle,
                                  borderColor: isSelected ? colors.primary : colors.border,
                                },
                              ]}
                              onPress={() => setSelectedParcelId(p.id)}
                            >
                              <View style={{ marginRight: 5 }}>
                                <Icon
                                  name="mountain"
                                  size={13}
                                  color={isSelected ? colors.primary : colors.textMuted}
                                />
                              </View>
                              <Text
                                style={[
                                  styles.parcelChipText,
                                  {
                                    color: isSelected ? colors.primaryDark : colors.text,
                                    fontWeight: isSelected ? '700' : '500',
                                  },
                                ]}
                              >
                                {p.name} ({p.altitudeMsnm} msnm)
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>

                    {/* Variedad y Portainjerto */}
                    <View style={styles.twoColRow}>
                      <View style={[styles.fieldGroup, styles.flex1]}>
                        <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                          VARIEDAD BOTÁNICA
                        </Text>
                        <View style={styles.segmentedRow}>
                          {(['HASS', 'FUERTE'] as const).map((v) => {
                            const isSelected = variety === v;
                            return (
                              <Pressable
                                key={v}
                                style={[
                                  styles.segmentedItem,
                                  {
                                    backgroundColor: isSelected ? colors.primary : colors.surfaceSubtle,
                                    borderColor: isSelected ? colors.primary : colors.border,
                                  },
                                ]}
                                onPress={() => setVariety(v)}
                              >
                                <Text
                                  style={[
                                    styles.segmentedItemText,
                                    {
                                      color: isSelected ? '#FFFFFF' : colors.text,
                                      fontWeight: isSelected ? '700' : '600',
                                    },
                                  ]}
                                >
                                  {v}
                                </Text>
                              </Pressable>
                            );
                          })}
                        </View>
                      </View>

                      <View style={[styles.fieldGroup, styles.flex1]}>
                        <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                          PORTAINJERTO
                        </Text>
                        <TextInput
                          style={[
                            styles.input,
                            {
                              backgroundColor: colors.surfaceSubtle,
                              borderColor: colors.border,
                              color: colors.text,
                            },
                          ]}
                          value={rootstock}
                          onChangeText={setRootstock}
                          placeholder="Zutano / Topa Topa"
                          placeholderTextColor={colors.textMuted}
                        />
                      </View>
                    </View>

                    {/* Árboles y Año */}
                    <View style={styles.twoColRow}>
                      <View style={[styles.fieldGroup, styles.flex1]}>
                        <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                          CANTIDAD DE ÁRBOLES
                        </Text>
                        <TextInput
                          style={[
                            styles.input,
                            {
                              backgroundColor: colors.surfaceSubtle,
                              borderColor: colors.border,
                              color: colors.text,
                            },
                          ]}
                          value={treeCount}
                          onChangeText={setTreeCount}
                          keyboardType="numeric"
                          placeholder="180"
                          placeholderTextColor={colors.textMuted}
                        />
                      </View>
                      <View style={[styles.fieldGroup, styles.flex1]}>
                        <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                          AÑO DE PLANTACIÓN
                        </Text>
                        <TextInput
                          style={[
                            styles.input,
                            {
                              backgroundColor: colors.surfaceSubtle,
                              borderColor: colors.border,
                              color: colors.text,
                            },
                          ]}
                          value={yearPlanted}
                          onChangeText={setYearPlanted}
                          keyboardType="numeric"
                          placeholder="2022"
                          placeholderTextColor={colors.textMuted}
                        />
                      </View>
                    </View>

                    {/* Superficie Lote en m² */}
                    <View style={styles.fieldGroup}>
                      <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                        SUPERFICIE DEL LOTE (M²)
                      </Text>
                      <TextInput
                        style={[
                          styles.input,
                          {
                            backgroundColor: colors.surfaceSubtle,
                            borderColor: colors.border,
                            color: colors.text,
                          },
                        ]}
                        value={lotAreaM2}
                        onChangeText={setLotAreaM2}
                        keyboardType="numeric"
                        placeholder="4500"
                        placeholderTextColor={colors.textMuted}
                      />
                    </View>

                    {/* Previsualización Pasaporte QR */}
                    <View
                      style={[
                        styles.qrPreviewCard,
                        {
                          backgroundColor: colors.surfaceSubtle,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <View style={styles.qrPreviewTop}>
                        <View
                          style={[
                            styles.qrPreviewIconBox,
                            {
                              backgroundColor: colors.primarySoft,
                              borderColor: colors.primaryBorder,
                            },
                          ]}
                        >
                          <Icon name="lote_qr" size={22} color={colors.primary} />
                        </View>
                        <View style={styles.qrPreviewMeta}>
                          <Text style={[styles.qrPreviewTitle, { color: colors.text }]}>
                            Pasaporte QR Digital • SENASA
                          </Text>
                          <Text style={[styles.qrPreviewSub, { color: colors.textSecondary }]}>
                            Token inmutable UUID v4 generado automáticamente al emitir el lote.
                          </Text>
                        </View>
                      </View>
                      <View
                        style={[
                          styles.senasaRibbon,
                          {
                            backgroundColor: colors.primaryDark,
                          },
                        ]}
                      >
                        <View style={{ marginRight: 4 }}>
                          <Icon name="verified" size={12} color="#FFFFFF" />
                        </View>
                        <Text style={styles.senasaRibbonText}>
                          ACREDITACIÓN FITOSANITARIA ANDARAPA
                        </Text>
                      </View>
                    </View>
                  </View>
                )}
              </ScrollView>

              {/* Botonera de Acción */}
              <View
                style={[
                  styles.footerRow,
                  {
                    borderTopColor: colors.border,
                    backgroundColor: colors.surfaceSubtle,
                  },
                ]}
              >
                <Button
                  title="Cancelar"
                  variant="outline"
                  size="md"
                  onPress={onClose}
                  style={{ minWidth: 100 }}
                />

                <Button
                  title={activeTab === 'parcel' ? 'Guardar Parcela' : 'Emitir Lote & QR'}
                  variant="primary"
                  size="md"
                  iconName="check_circle"
                  onPress={activeTab === 'parcel' ? handleSaveParcel : handleSaveLot}
                />
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(10, 36, 20, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.sm,
  },
  modalCard: {
    width: '100%',
    maxWidth: 680,
    borderRadius: Radius.lg,
    borderWidth: 1,
    maxHeight: '92%',
    ...Shadows.tactile2,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  headerIconBadge: {
    width: 34,
    height: 34,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: Fonts.heading,
    fontSize: 16,
    fontWeight: '800',
  },
  headerSubtitle: {
    fontFamily: Fonts.body,
    fontSize: 11,
    marginTop: 1,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabSelectorContainer: {
    flexDirection: 'row',
    padding: 4,
    marginHorizontal: Spacing.md,
    marginTop: Spacing.sm,
    marginBottom: Spacing.xs,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    height: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.sm,
  },
  tabBtnActive: {
    borderWidth: 1,
    ...Shadows.tactile1,
  },
  tabBtnText: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  scrollContent: {
    maxHeight: 480,
    paddingHorizontal: Spacing.md,
  },
  formSection: {
    gap: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  fieldGroup: {
    gap: 4,
  },
  fieldLabel: {
    fontFamily: Fonts.mono,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  helperText: {
    fontSize: 10,
    fontFamily: Fonts.body,
    lineHeight: 14,
    marginTop: 2,
  },
  input: {
    height: 44,
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
    fontFamily: Fonts.body,
    fontSize: 13,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  flex1: {
    flex: 1,
  },
  producerSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  producerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
    maxWidth: 220,
  },
  producerChipText: {
    fontFamily: Fonts.body,
    fontSize: 11,
  },
  irrigationSelector: {
    flexDirection: 'row',
    gap: 4,
    height: 44,
  },
  irrigationChip: {
    flex: 1,
    borderWidth: 1,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  irrigationChipText: {
    fontFamily: Fonts.mono,
    fontSize: 10,
  },
  parcelSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  parcelChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  parcelChipText: {
    fontFamily: Fonts.body,
    fontSize: 11,
  },
  segmentedRow: {
    flexDirection: 'row',
    height: 44,
    gap: 4,
  },
  segmentedItem: {
    flex: 1,
    borderWidth: 1,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentedItemText: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  qrPreviewCard: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    gap: Spacing.xs,
    marginTop: 4,
  },
  qrPreviewTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  qrPreviewIconBox: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrPreviewMeta: {
    flex: 1,
  },
  qrPreviewTitle: {
    fontFamily: Fonts.heading,
    fontWeight: '800',
    fontSize: 13,
  },
  qrPreviewSub: {
    fontFamily: Fonts.body,
    fontSize: 11,
    marginTop: 2,
  },
  senasaRibbon: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.xs,
    alignSelf: 'flex-start',
  },
  senasaRibbonText: {
    fontFamily: Fonts.mono,
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 9,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: Spacing.sm,
    borderTopWidth: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
});
