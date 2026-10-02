// expo/src/components/modals/ParcelLotModal.tsx
// Modal de Alta y Edición de Parcela y Emisión de Lote con Pasaporte QR
// Basado en el Sistema de Diseño Stitch MCP (Screen 5947302ed8e14ae58352c07de1ca1669) • Cero Emojis

import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  TouchableWithoutFeedback,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Colors } from '../../theme/colors';
import { Radius, Spacing, Typography, Shadows, Fonts } from '../../theme/tokens';
import { useApp } from '../../context/AppProvider';
import { useToast } from '../../context/ToastContext';
import type { ClientAction, Producer, Parcel } from '../../../../packages/contracts/src';
import { isValidAltitude, isValidLotCode, generateSuggestedLotCode } from '../../utils/formValidation';

interface ParcelLotModalProps {
  visible: boolean;
  onClose: () => void;
  defaultTab?: 'parcel' | 'lot';
}

export function ParcelLotModal({
  visible,
  onClose,
  defaultTab = 'parcel',
}: ParcelLotModalProps) {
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
  const [totalAreaM2, setTotalAreaM2] = useState('');
  const [irrigationType, setIrrigationType] = useState<'GOTEO' | 'GRAVEDAD' | 'ASPERSION'>('GOTEO');

  // Formulario Lote
  const [lotCode, setLotCode] = useState(generateSuggestedLotCode(snapshot?.lots?.length || 0));
  const [selectedParcelId, setSelectedParcelId] = useState(parcels[0]?.id || '');
  const [variety, setVariety] = useState<'HASS' | 'FUERTE'>('HASS');
  const [rootstock, setRootstock] = useState('Topa Topa');
  const [treeCount, setTreeCount] = useState('');
  const [yearPlanted, setYearPlanted] = useState('2022');
  const [lotAreaM2, setLotAreaM2] = useState('');
  const [isPublicTraceActive, setIsPublicTraceActive] = useState(true);

  // Inicializar o limpiar campos al abrir el modal
  React.useEffect(() => {
    if (visible) {
      setActiveTab(defaultTab);
      setParcelName('');
      setAltitudeMsnm('2850');
      setLatitude('-13.582300');
      setLongitude('-73.354100');
      setTotalAreaM2('');
      setIrrigationType('GOTEO');
      setSelectedProducerId(producers[0]?.id || '');
      setLotCode(generateSuggestedLotCode(snapshot?.lots?.length || 0));
      setSelectedParcelId(parcels[0]?.id || '');
      setVariety('HASS');
      setRootstock('Topa Topa');
      setTreeCount('');
      setYearPlanted('2022');
      setLotAreaM2('');
      setIsPublicTraceActive(true);
    }
  }, [visible, defaultTab, producers.length, parcels.length, snapshot?.lots?.length]);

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
      toast.error('Altitud No Permitida (RN-04)', 'La altitud debe estar dentro del valle de Andarapa: 2,000 a 3,800 m s.n.m.');
      return;
    }

    const newParcelId = crypto.randomUUID();
    const action: ClientAction = {
      id: newParcelId,
      type: 'PARCEL_CREATE',
      payload: {
        producerId: selectedProducerId,
        name: parcelName.trim(),
        latitude: Number(latitude) || -13.5823,
        longitude: Number(longitude) || -73.3541,
        altitudeMsnm: numAltitude,
        totalAreaM2: Number(totalAreaM2) || 10000,
        irrigationType,
        status: 'ACTIVA',
      },
    };

    await dispatch(action);
    toast.success('Parcela Registrada', '0 ms de latencia: Parcela guardada en outbox (RN-04).');
    onClose();
  };

  const handleSaveLot = async () => {
    const cleanLotCode = lotCode.trim().toUpperCase();
    if (!isValidLotCode(cleanLotCode)) {
      toast.error('Código Inválido (RN-01)', 'El código de lote debe tener el formato inmutable LOTE-AND-XXX.');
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
        treeCount: Number(treeCount) || 200,
        yearPlanted: Number(yearPlanted) || 2021,
        areaM2: Number(lotAreaM2) || 5000,
        qrToken,
        isPublicTraceActive,
        status: 'ACTIVO',
      },
    };

    await dispatch(action);
    toast.success('Pasaporte QR Emitido', `Pasaporte digital emitido con código ${lotCode}. Trazabilidad pública activa.`);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={styles.modalCard}>
              {/* Header */}
              <View style={styles.modalHeader}>
                <View style={styles.headerLeft}>
                  <MaterialIcons name="add-business" size={24} color={Colors.primary} style={{ marginRight: 8 }} />
                  <View>
                    <Text style={styles.headerTitle}>Gestión Catastral • Parcelas y Lotes</Text>
                    <Text style={styles.headerSubtitle}>
                      Validación Altitudinal RN-04 (2,000 - 3,800 msnm) • Andarapa OS
                    </Text>
                  </View>
                </View>
                <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
                  <MaterialIcons name="close" size={20} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>

              {/* Segmented Tab Selector */}
              <View style={styles.tabSelectorRow}>
                <TouchableOpacity
                  style={[styles.tabBtn, activeTab === 'parcel' && styles.tabBtnActive]}
                  onPress={() => setActiveTab('parcel')}
                  activeOpacity={0.8}
                >
                  <MaterialIcons
                    name="terrain"
                    size={18}
                    color={activeTab === 'parcel' ? '#FFFFFF' : Colors.primary}
                    style={{ marginRight: 6 }}
                  />
                  <Text style={[styles.tabBtnText, activeTab === 'parcel' && styles.tabBtnTextActive]}>
                    1. Datos de Parcela
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.tabBtn, activeTab === 'lot' && styles.tabBtnActive]}
                  onPress={() => setActiveTab('lot')}
                  activeOpacity={0.8}
                >
                  <MaterialIcons
                    name="qr-code-2"
                    size={18}
                    color={activeTab === 'lot' ? '#FFFFFF' : Colors.primary}
                    style={{ marginRight: 6 }}
                  />
                  <Text style={[styles.tabBtnText, activeTab === 'lot' && styles.tabBtnTextActive]}>
                    2. Emisión de Lote & QR
                  </Text>
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {activeTab === 'parcel' ? (
                  /* TAB 1: PARCELA */
                  <View style={styles.formSection}>
                    {/* Nombre Parcela */}
                    <View style={styles.fieldGroup}>
                      <Text style={styles.fieldLabel}>NOMBRE DE PARCELA</Text>
                      <TextInput
                        style={styles.input}
                        value={parcelName}
                        onChangeText={setParcelName}
                        placeholder="Ej: Parcela Chuspi Alta"
                        placeholderTextColor={Colors.textMuted}
                      />
                    </View>

                    {/* Productor Asignado */}
                    <View style={styles.fieldGroup}>
                      <Text style={styles.fieldLabel}>PRODUCTOR TITULAR EMPADRONADO</Text>
                      <View style={styles.producerSelector}>
                        {producers.map((prod) => (
                          <TouchableOpacity
                            key={prod.id}
                            style={[
                              styles.producerChip,
                              selectedProducerId === prod.id && styles.producerChipSelected,
                            ]}
                            onPress={() => setSelectedProducerId(prod.id)}
                            activeOpacity={0.8}
                          >
                            <MaterialIcons
                              name="person"
                              size={16}
                              color={selectedProducerId === prod.id ? '#FFFFFF' : Colors.primary}
                              style={{ marginRight: 4 }}
                            />
                            <Text
                              style={[
                                styles.producerChipText,
                                selectedProducerId === prod.id && styles.producerChipTextSelected,
                              ]}
                            >
                              {prod.fullName} ({prod.community})
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>

                    {/* Altitud con Validador RN-04 */}
                    <View style={styles.fieldGroup}>
                      <View style={styles.labelRow}>
                        <Text style={styles.fieldLabel}>ALTITUD CATASTRAL (MSNM)</Text>
                        <View
                          style={[
                            styles.altitudeBadge,
                            isAltitudeValid ? styles.altitudeBadgeOk : styles.altitudeBadgeWarn,
                          ]}
                        >
                          <MaterialIcons
                            name={isAltitudeValid ? 'check-circle' : 'error-outline'}
                            size={12}
                            color={isAltitudeValid ? Colors.primary : Colors.error}
                            style={{ marginRight: 4 }}
                          />
                          <Text
                            style={[
                              styles.altitudeBadgeText,
                              { color: isAltitudeValid ? Colors.primary : Colors.error },
                            ]}
                          >
                            {isAltitudeValid ? 'RN-04 VÁLIDA (2000-3800)' : 'FUERA DE RANGO'}
                          </Text>
                        </View>
                      </View>
                      <TextInput
                        style={[styles.input, !isAltitudeValid && styles.inputError]}
                        value={altitudeMsnm}
                        onChangeText={setAltitudeMsnm}
                        keyboardType="numeric"
                        placeholder="2850"
                        placeholderTextColor={Colors.textMuted}
                      />
                    </View>

                    {/* Coordenadas GPS */}
                    <View style={styles.twoColRow}>
                      <View style={[styles.fieldGroup, styles.flex1]}>
                        <Text style={styles.fieldLabel}>LATITUD (WGS84)</Text>
                        <TextInput
                          style={styles.input}
                          value={latitude}
                          onChangeText={setLatitude}
                          placeholder="-13.582300"
                          placeholderTextColor={Colors.textMuted}
                        />
                      </View>
                      <View style={[styles.fieldGroup, styles.flex1]}>
                        <Text style={styles.fieldLabel}>LONGITUD (WGS84)</Text>
                        <TextInput
                          style={styles.input}
                          value={longitude}
                          onChangeText={setLongitude}
                          placeholder="-73.354100"
                          placeholderTextColor={Colors.textMuted}
                        />
                      </View>
                    </View>

                    {/* Superficie Total y Riego */}
                    <View style={styles.twoColRow}>
                      <View style={[styles.fieldGroup, styles.flex1]}>
                        <Text style={styles.fieldLabel}>SUPERFICIE TOTAL (M²)</Text>
                        <TextInput
                          style={styles.input}
                          value={totalAreaM2}
                          onChangeText={setTotalAreaM2}
                          keyboardType="numeric"
                          placeholder="12500"
                          placeholderTextColor={Colors.textMuted}
                        />
                      </View>
                      <View style={[styles.fieldGroup, styles.flex1]}>
                        <Text style={styles.fieldLabel}>TIPO DE RIEGO</Text>
                        <View style={styles.irrigationSelector}>
                          {(['GOTEO', 'GRAVEDAD', 'ASPERSION'] as const).map((type) => (
                            <TouchableOpacity
                              key={type}
                              style={[
                                styles.irrigationChip,
                                irrigationType === type && styles.irrigationChipSelected,
                              ]}
                              onPress={() => setIrrigationType(type)}
                            >
                              <Text
                                style={[
                                  styles.irrigationChipText,
                                  irrigationType === type && styles.irrigationChipTextSelected,
                                ]}
                              >
                                {type}
                              </Text>
                            </TouchableOpacity>
                          ))}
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
                        <Text style={styles.fieldLabel}>CÓDIGO DE LOTE INMUTABLE (RN-01)</Text>
                        <MaterialIcons name="lock" size={14} color={Colors.textMuted} />
                      </View>
                      <TextInput
                        style={[styles.input, !isLotCodeValid && styles.inputError]}
                        value={lotCode}
                        onChangeText={setLotCode}
                        placeholder="LOTE-AND-001"
                        placeholderTextColor={Colors.textMuted}
                      />
                    </View>

                    {/* Parcela Asociada */}
                    <View style={styles.fieldGroup}>
                      <Text style={styles.fieldLabel}>PARCELA ASOCIADA</Text>
                      <View style={styles.parcelSelector}>
                        {parcels.map((p) => (
                          <TouchableOpacity
                            key={p.id}
                            style={[
                              styles.parcelChip,
                              selectedParcelId === p.id && styles.parcelChipSelected,
                            ]}
                            onPress={() => setSelectedParcelId(p.id)}
                          >
                            <Text
                              style={[
                                styles.parcelChipText,
                                selectedParcelId === p.id && styles.parcelChipTextSelected,
                              ]}
                            >
                              {p.name} ({p.altitudeMsnm} msnm)
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>

                    {/* Variedad y Portainjerto */}
                    <View style={styles.twoColRow}>
                      <View style={[styles.fieldGroup, styles.flex1]}>
                        <Text style={styles.fieldLabel}>VARIEDAD BOTÁNICA</Text>
                        <View style={styles.segmentedRow}>
                          {(['HASS', 'FUERTE'] as const).map((v) => (
                            <TouchableOpacity
                              key={v}
                              style={[
                                styles.segmentedItem,
                                variety === v && styles.segmentedItemActive,
                              ]}
                              onPress={() => setVariety(v)}
                            >
                              <Text
                                style={[
                                  styles.segmentedItemText,
                                  variety === v && styles.segmentedItemTextActive,
                                ]}
                              >
                                {v}
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </View>
                      </View>

                      <View style={[styles.fieldGroup, styles.flex1]}>
                        <Text style={styles.fieldLabel}>PORTAINJERTO</Text>
                        <TextInput
                          style={styles.input}
                          value={rootstock}
                          onChangeText={setRootstock}
                          placeholder="Zutano / Duke 7"
                          placeholderTextColor={Colors.textMuted}
                        />
                      </View>
                    </View>

                    {/* Árboles y Año */}
                    <View style={styles.twoColRow}>
                      <View style={[styles.fieldGroup, styles.flex1]}>
                        <Text style={styles.fieldLabel}>CANTIDAD DE ÁRBOLES</Text>
                        <TextInput
                          style={styles.input}
                          value={treeCount}
                          onChangeText={setTreeCount}
                          keyboardType="numeric"
                          placeholder="320"
                          placeholderTextColor={Colors.textMuted}
                        />
                      </View>
                      <View style={[styles.fieldGroup, styles.flex1]}>
                        <Text style={styles.fieldLabel}>AÑO DE PLANTACIÓN</Text>
                        <TextInput
                          style={styles.input}
                          value={yearPlanted}
                          onChangeText={setYearPlanted}
                          keyboardType="numeric"
                          placeholder="2021"
                          placeholderTextColor={Colors.textMuted}
                        />
                      </View>
                    </View>

                    {/* Previsualización Pasaporte QR */}
                    <View style={styles.qrPreviewCard}>
                      <View style={styles.qrPreviewTop}>
                        <MaterialIcons name="qr-code-scanner" size={24} color={Colors.primary} />
                        <View style={styles.qrPreviewMeta}>
                          <Text style={styles.qrPreviewTitle}>Pasaporte QR Digital • SENASA</Text>
                          <Text style={styles.qrPreviewSub}>
                            Token inmutable UUID v4 generado automáticamente al emitir
                          </Text>
                        </View>
                      </View>
                      <View style={styles.senasaRibbon}>
                        <MaterialIcons name="verified" size={14} color="#FFFFFF" style={{ marginRight: 4 }} />
                        <Text style={styles.senasaRibbonText}>ACREDITACIÓN FITOSANITARIA ANDARAPA</Text>
                      </View>
                    </View>
                  </View>
                )}
              </ScrollView>

              {/* Botonera de Acción */}
              <View style={styles.footerRow}>
                <TouchableOpacity style={styles.cancelBtn} activeOpacity={0.8} onPress={onClose}>
                  <Text style={styles.cancelBtnText}>Cancelar</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.saveBtn}
                  activeOpacity={0.85}
                  onPress={activeTab === 'parcel' ? handleSaveParcel : handleSaveLot}
                >
                  <MaterialIcons name="check-circle" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={styles.saveBtnText}>
                    {activeTab === 'parcel' ? 'Guardar Parcela' : 'Emitir Lote & Pasaporte QR'}
                  </Text>
                </TouchableOpacity>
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
    padding: Spacing.md,
  },
  modalCard: {
    width: '100%',
    maxWidth: 680,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    maxHeight: '90%',
    ...Shadows.tactile2,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    marginBottom: Spacing.sm,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    fontFamily: Fonts.heading,
    fontSize: 18,
    color: Colors.ink,
    fontWeight: '800',
  },
  headerSubtitle: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceContainerLow,
  },
  tabSelectorRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginVertical: Spacing.sm,
  },
  tabBtn: {
    flex: 1,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceContainerLow,
  },
  tabBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  tabBtnText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '700',
  },
  tabBtnTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  scrollContent: {
    maxHeight: 460,
  },
  formSection: {
    gap: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  fieldGroup: {
    gap: 4,
  },
  fieldLabel: {
    fontFamily: Fonts.mono,
    fontSize: 10,
    color: Colors.textSecondary,
    fontWeight: '800',
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.surfaceContainerLow,
    fontFamily: Fonts.body,
    fontSize: 13,
    color: Colors.ink,
    fontWeight: '600',
  },
  inputError: {
    borderColor: Colors.danger,
  },
  altitudeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  altitudeBadgeOk: {
    backgroundColor: Colors.primaryLight,
  },
  altitudeBadgeWarn: {
    backgroundColor: Colors.dangerSoft,
  },
  altitudeBadgeText: {
    fontFamily: Fonts.mono,
    fontWeight: '800',
    fontSize: 9,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  flex1: {
    flex: 1,
  },
  producerSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  producerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceContainerLow,
  },
  producerChipSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  producerChipText: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.ink,
    fontWeight: '700',
  },
  producerChipTextSelected: {
    color: '#FFFFFF',
  },
  irrigationSelector: {
    flexDirection: 'row',
    gap: 4,
  },
  irrigationChip: {
    flex: 1,
    height: 48,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceContainerLow,
  },
  irrigationChipSelected: {
    backgroundColor: Colors.primaryDark,
    borderColor: Colors.primaryDark,
  },
  irrigationChipText: {
    fontFamily: Fonts.mono,
    color: Colors.textSecondary,
    fontWeight: '700',
    fontSize: 10,
  },
  irrigationChipTextSelected: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  parcelSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  parcelChip: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceContainerLow,
  },
  parcelChipSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  parcelChipText: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.ink,
    fontWeight: '700',
  },
  parcelChipTextSelected: {
    color: '#FFFFFF',
  },
  segmentedRow: {
    flexDirection: 'row',
    height: 48,
    gap: 4,
  },
  segmentedItem: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceContainerLow,
  },
  segmentedItemActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  segmentedItemText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.ink,
    fontWeight: '700',
  },
  segmentedItemTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  qrPreviewCard: {
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: Spacing.sm,
    ...Shadows.tactile1,
  },
  qrPreviewTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  qrPreviewMeta: {
    flex: 1,
  },
  qrPreviewTitle: {
    fontFamily: Fonts.heading,
    color: Colors.ink,
    fontWeight: '800',
    fontSize: 15,
  },
  qrPreviewSub: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  senasaRibbon: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primaryDark,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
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
    gap: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.md,
    marginTop: Spacing.sm,
  },
  cancelBtn: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: 10,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceContainerLow,
  },
  cancelBtnText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '700',
  },
  saveBtn: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: 10,
    borderRadius: Radius.sm,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    ...Shadows.tactile1,
  },
  saveBtnText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: '800',
  },
});
