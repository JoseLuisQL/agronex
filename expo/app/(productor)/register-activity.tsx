// expo/app/(productor)/register-activity.tsx
// Cuaderno Digital de Campo - Registro de Labores para el Productor
// Andean Botanical Precision (Enterprise Agritech OS) • Cero Emojis
// Conexión reactiva instantánea (0 ms de latencia visual) con Snapshot y Outbox offline-first.
// Cumple con reglas agronómicas: RN-02 (fecha válida en America/Lima), RN-03 (materia seca >= 21.5% exportación).

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Platform,
  Modal,
  TextInput,
} from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useApp } from '../../src/context/AppProvider';
import { useToast } from '../../src/context/ToastContext';
import { useTheme } from '../../src/theme/ThemeProvider';
import { useResponsive } from '../../src/theme/useResponsive';
import { Radius, Spacing, Fonts, Shadows } from '../../src/theme/tokens';
import { Icon, type SemanticIconName } from '../../src/theme/icons';
import { Header } from '../../src/components/ui/Header';
import { Card, Badge } from '../../src/components/ui';
import { FieldStepper } from '../../src/components/FieldStepper';
import { FieldChipGroup, type FieldChipOption } from '../../src/components/FieldChipGroup';
import { SelectLotModal } from '../../src/components/modals/SelectLotModal';
import { EvidenceInspectModal } from '../../src/components/modals/EvidenceInspectModal';
import { LaborSuccessBadge } from '../../src/components/illustrations';
import {
  MAX_EVIDENCE_PHOTOS,
  mapPickerAssetsToEvidences,
  resizeWebDataUri,
  type PickerAssetLike,
} from '../../src/utils/photoEvidence';
import { SIMPLE_LABORS, type SimpleLaborOption } from '../../src/utils/labors';
import {
  getTodayLimaKey,
  validateNonFutureDate,
  type ActivityType,
  type ActivitySpecificData,
  type ClientAction,
  type Evidence,
  type LocalEvidenceInput,
} from '../../../packages/contracts/src';

function triggerLightHaptic() {
  if (Platform.OS !== 'web') {
    try {
      const Haptics = require('expo-haptics');
      Haptics.impactAsync?.(Haptics.ImpactFeedbackStyle?.Light);
    } catch {
      // Entorno sin soporte de hápticos
    }
  }
}

export { SIMPLE_LABORS, type SimpleLaborOption };

export default function RegisterActivityScreen() {
  const router = useRouter();
  const { lotId } = useLocalSearchParams<{ lotId?: string }>();
  const { snapshot, dispatch } = useApp();
  const toast = useToast();
  const { colors } = useTheme();
  const { isDesktop } = useResponsive();

  const lots = snapshot?.lots || [];
  const defaultLotId = lots[0]?.id || '1';
  const resolvedInitialLotId = lotId && lots.some((l) => l.id === lotId) ? lotId : defaultLotId;

  // Lote y Modales
  const [selectedLotId, setSelectedLotId] = useState(resolvedInitialLotId);
  const [isLotModalVisible, setIsLotModalVisible] = useState(false);
  const [inspectModalVisible, setInspectModalVisible] = useState(false);

  // Tipo de Labor Activa
  const [activityType, setActivityType] = useState<ActivityType>('COSECHA');
  const [photos, setPhotos] = useState<LocalEvidenceInput[]>([]);
  const [inspectIndex, setInspectIndex] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Fechas rápidas de campo (RN-02: No futuras en America/Lima)
  const todayLima = getTodayLimaKey();
  const yesterdayLima = useMemo(() => {
    const parts = todayLima.split('-').map(Number);
    const d = new Date(parts[0], parts[1] - 1, parts[2] - 1);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }, [todayLima]);

  const dayBeforeYesterdayLima = useMemo(() => {
    const parts = todayLima.split('-').map(Number);
    const d = new Date(parts[0], parts[1] - 1, parts[2] - 2);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }, [todayLima]);

  const [date, setDate] = useState(todayLima);
  const [customDateInput, setCustomDateInput] = useState(todayLima);
  const [isCustomDateMode, setIsCustomDateMode] = useState(false);

  const dateOptions: FieldChipOption[] = [
    { key: todayLima, label: 'Hoy', subLabel: 'Labor de hoy', semanticIcon: 'calendar' },
    { key: yesterdayLima, label: 'Ayer', subLabel: 'Labor de ayer', semanticIcon: 'calendar' },
    { key: dayBeforeYesterdayLima, label: 'Anteayer', subLabel: 'Hace 2 días', semanticIcon: 'calendar' },
    { key: 'CUSTOM', label: 'Otra fecha', subLabel: 'Fecha anterior', semanticIcon: 'clock' },
  ];

  const isCurrentDateValid = validateNonFutureDate(date);

  // 1. Cosecha
  const [cratesCount, setCratesCount] = useState(1);
  const [harvestDestiny, setHarvestDestiny] = useState<'EXPORTACION' | 'NACIONAL' | 'AGROINDUSTRIA'>('EXPORTACION');
  const [dryMatter, setDryMatter] = useState(23.4);
  const [caliber, setCaliber] = useState('Calibre 14-16');

  // 2. Riego
  const [irrigationMethod, setIrrigationMethod] = useState<'GOTEO' | 'GRAVEDAD' | 'ASPERSION'>('GOTEO');
  const [durationHours, setDurationHours] = useState(2.5);
  const [waterSource, setWaterSource] = useState('Canal Huaycco Alto');

  // 3. Fertilización
  const [fertilizerType, setFertilizerType] = useState<'ORGANICO' | 'QUIMICO' | 'FOLIARES'>('ORGANICO');
  const [fertilizerName, setFertilizerName] = useState('Biol Enriquecido');
  const [doseKg, setDoseKg] = useState(25);
  const [applicationMethod, setApplicationMethod] = useState<'DRENCH' | 'FOLIAR' | 'AL_SUELO'>('DRENCH');

  // 4. Poda
  const [pruningType, setPruningType] = useState<'SANITARIA' | 'FORMACION' | 'MANTENIMIENTO' | 'REJUVENECIMIENTO'>('SANITARIA');
  const [toolsDisinfectedKey, setToolsDisinfectedKey] = useState('SI');
  const [wasteTreatedKey, setWasteTreatedKey] = useState('SI');

  // 5. Sanidad
  const [targetPest, setTargetPest] = useState('Trips');
  const [productName, setProductName] = useState('Bio-Neem Andino');
  const [waitingPeriodDays, setWaitingPeriodDays] = useState(14);

  // 6. Postcosecha
  const [washDisinfectionKey, setWashDisinfectionKey] = useState('SI');
  const [storageDays, setStorageDays] = useState(3);

  // 7. Aplicación de Insumos
  const [insumoType, setInsumoType] = useState<'ENMIENDA_SUELO' | 'BIOESTIMULANTE' | 'REGULADOR_CRECIMIENTO'>('BIOESTIMULANTE');
  const [insumoName, setInsumoName] = useState('Extracto de Algas');

  // Función de reinicio completo del formulario
  const resetForm = () => {
    setPhotos([]);
    setInspectIndex(0);
    setErrorMsg(null);
    setDate(getTodayLimaKey());
    setCustomDateInput(getTodayLimaKey());
    setIsCustomDateMode(false);
    setCratesCount(1);
    setHarvestDestiny('EXPORTACION');
    setDryMatter(23.4);
    setDurationHours(2.5);
    setDoseKg(25);
    setFertilizerType('ORGANICO');
    setFertilizerName('Biol Enriquecido');
    setWaitingPeriodDays(14);
    setStorageDays(3);
    setWashDisinfectionKey('SI');
  };

  const activeLot = lots.find((l) => l.id === selectedLotId) || lots[0];
  const activeParcel = snapshot?.parcels?.find((p) => p.id === activeLot?.parcelId);
  const activeProducer =
    snapshot?.producers?.find((p) => p.id === activeLot?.producerId) ||
    snapshot?.producers?.find((p) => p.userId === snapshot?.me?.id);

  const estimatedKg = cratesCount * 20;
  const isDryMatterExportPass = dryMatter >= 21.5;

  // Estado del Modal de Éxito
  const [isSuccessModalVisible, setIsSuccessModalVisible] = useState(false);
  const [savedSuccessSummary, setSavedSuccessSummary] = useState('');

  const inspectPhoto = photos[Math.min(inspectIndex, Math.max(0, photos.length - 1))] || null;
  const currentInspectEvidence: Evidence | null = inspectPhoto
    ? {
        id: inspectPhoto.id,
        activityId: 'current-act',
        lotId: selectedLotId,
        localUri: inspectPhoto.localUri,
        remoteUrl: undefined,
        uploadStatus: 'PENDING',
        caption: inspectPhoto.caption || `Foto de labor ${activityType} en ${activeLot?.code || 'LOTE-AND-001'}`,
        capturedAt: inspectPhoto.capturedAt || new Date().toISOString(),
      }
    : null;

  const appendPhotos = (incoming: LocalEvidenceInput[]) => {
    if (incoming.length === 0) return;
    setPhotos((prev) => {
      const merged = [...prev, ...incoming].slice(0, MAX_EVIDENCE_PHOTOS);
      return merged;
    });
  };

  // Manejo de Cámara y Fotos
  const openWebFilePicker = (withCapture: boolean) => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.multiple = true;
    if (withCapture) {
      input.setAttribute('capture', 'environment');
    }
    input.onchange = async (e: Event) => {
      const target = e.target as HTMLInputElement;
      const files = Array.from(target.files || []);
      if (files.length === 0) return;
      const collected: PickerAssetLike[] = [];
      for (const file of files) {
        const rawDataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
          reader.onerror = () => resolve('');
          reader.readAsDataURL(file);
        });
        if (rawDataUrl) {
          const resized = await resizeWebDataUri(rawDataUrl);
          collected.push({
            uri: resized,
            mimeType: 'image/jpeg',
            fileSize: Math.round((resized.length * 3) / 4),
            fileName: file.name,
          });
        }
      }
      if (collected.length > 0) {
        appendPhotos(mapPickerAssetsToEvidences(collected));
      }
    };
    input.click();
  };

  const handleLaunchCamera = async () => {
    triggerLightHaptic();
    if (Platform.OS === 'web') {
      openWebFilePicker(true);
      return;
    }
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      toast.warning('Permiso Requerido', 'Necesitamos acceso a la cámara para tomar la foto en la chacra.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      allowsEditing: false,
    });
    if (!result.canceled && result.assets && result.assets.length > 0) {
      appendPhotos(mapPickerAssetsToEvidences(result.assets));
    }
  };

  const handleLaunchGallery = async () => {
    triggerLightHaptic();
    if (Platform.OS === 'web') {
      openWebFilePicker(false);
      return;
    }
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      toast.warning('Permiso Requerido', 'Necesitamos acceso a la galería para seleccionar evidencias fotográficas.');
      return;
    }
    const remainingSlots = MAX_EVIDENCE_PHOTOS - photos.length;
    if (remainingSlots <= 0) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      allowsEditing: false,
      allowsMultipleSelection: true,
      selectionLimit: remainingSlots,
    });
    if (!result.canceled && result.assets && result.assets.length > 0) {
      appendPhotos(mapPickerAssetsToEvidences(result.assets));
    }
  };

  const removePhoto = (id: string) => {
    triggerLightHaptic();
    setPhotos((prev) => prev.filter((p) => p.id !== id));
    setInspectIndex(0);
  };

  const handleDateSelect = (key: string) => {
    if (key === 'CUSTOM') {
      setIsCustomDateMode(true);
    } else {
      setIsCustomDateMode(false);
      setDate(key);
      setCustomDateInput(key);
    }
  };

  const handleCustomDateChange = (val: string) => {
    setCustomDateInput(val);
    if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
      setDate(val);
    }
  };

  // Guardado de la Labor
  const handleSubmit = (registerAnother = false) => {
    setErrorMsg(null);
    triggerLightHaptic();

    // RN-02: No fechas futuras en zona America/Lima
    if (!validateNonFutureDate(date)) {
      const msg = 'RN-02: La fecha no puede ser futura en la zona horaria de Andarapa (America/Lima).';
      setErrorMsg(msg);
      toast.error('Fecha Inválida (RN-02)', msg);
      return;
    }

    // RN-03: Control de materia seca para exportación
    if (activityType === 'COSECHA' && harvestDestiny === 'EXPORTACION' && dryMatter < 21.5) {
      const msg = 'RN-03: Para exportar palta Hass, la materia seca debe ser de 21.5% o más. Si cosechó antes, elija "Mercado Local".';
      setErrorMsg(msg);
      toast.warning('Criterio de Exportación (RN-03)', msg);
      return;
    }

    // Preparación de datos específicos
    let specificData: ActivitySpecificData;
    switch (activityType) {
      case 'COSECHA':
        specificData = {
          totalKg: estimatedKg,
          boxCount: cratesCount,
          dryMatterPercentage: dryMatter,
          destiny: harvestDestiny,
          caliberDistribution: { [caliber]: cratesCount },
        };
        break;
      case 'RIEGO':
        specificData = {
          method: irrigationMethod,
          durationHours,
          waterSource,
        };
        break;
      case 'FERTILIZACION':
        specificData = {
          fertilizerName,
          fertilizerType,
          doseKg,
          applicationMethod,
        };
        break;
      case 'PODA':
        specificData = {
          pruningType,
          toolsDisinfected: toolsDisinfectedKey === 'SI',
          wasteTreated: wasteTreatedKey === 'SI',
        };
        break;
      case 'SANIDAD':
        specificData = {
          targetPest,
          productName,
          activeIngredient: productName === 'Bio-Neem Andino' ? 'Azadiractina 1%' : 'Azufre elemental',
          dosePerCylinder: '250 ml / 200L',
          waitingPeriodDays,
        };
        break;
      case 'POSTCOSECHA':
        specificData = {
          packagingBatch: 'BATCH-2024-HASS-088',
          washDisinfection: washDisinfectionKey === 'SI',
          temperatureCelsius: 5.5,
          storageDays,
        };
        break;
      case 'APLICACION_INSUMOS':
        specificData = {
          productType: insumoType,
          productName: insumoName,
          doseTotal: '2.5 L/ha',
          purpose: 'Estimular floración y cuajado del fruto',
        };
        break;
    }

    const action: ClientAction = {
      id: crypto.randomUUID(),
      type: 'ACTIVITY_CREATE',
      payload: {
        lotId: selectedLotId,
        producerId: activeProducer?.id || snapshot?.me?.id || '20000002',
        type: activityType,
        date,
        description: `Labor de ${activityType} registrada en ${activeLot?.code || 'LOTE-AND-001'}`,
        specificData,
      },
      localEvidence:
        photos.length > 0
          ? photos.map((p) => ({
              ...p,
              caption: p.caption || `Evidencia de ${activityType} en ${activeLot?.code || 'LOTE-AND-001'}`,
            }))
          : undefined,
    };

    dispatch(action);

    let summaryText = '';
    switch (activityType) {
      case 'COSECHA':
        summaryText = `${cratesCount} jabas cosechadas (~${estimatedKg} kg) con ${dryMatter}% MS (${harvestDestiny})`;
        break;
      case 'RIEGO':
        summaryText = `${durationHours} horas de riego por ${irrigationMethod.toLowerCase()}`;
        break;
      case 'FERTILIZACION':
        summaryText = `${doseKg} kg de ${fertilizerName} (${fertilizerType.toLowerCase()})`;
        break;
      case 'PODA':
        summaryText = `Poda ${pruningType.toLowerCase()} en ${activeLot?.code || 'lote'}`;
        break;
      case 'SANIDAD':
        summaryText = `Control fitosanitario contra ${targetPest} (${productName})`;
        break;
      case 'POSTCOSECHA':
        summaryText = `Clasificación ${caliber} con ${storageDays} días de acopio`;
        break;
      case 'APLICACION_INSUMOS':
        summaryText = `Aplicación de ${insumoName} (${insumoType.toLowerCase()})`;
        break;
      default:
        summaryText = `Labor de ${activityType} registrada`;
    }

    if (registerAnother) {
      toast.success('Trabajo Guardado', 'Se guardó en tu cuaderno local. Listo para anotar otro trabajo.');
      resetForm();
    } else {
      setSavedSuccessSummary(summaryText);
      setIsSuccessModalVisible(true);
    }
  };

  const getLaborAccentColor = (key: SimpleLaborOption['accentKey']) => {
    switch (key) {
      case 'harvest':
        return { main: colors.harvest, soft: colors.harvestSoft };
      case 'irrigation':
        return { main: colors.irrigation, soft: colors.irrigationSoft };
      case 'pruning':
        return { main: colors.pruning, soft: colors.pruningSoft };
      case 'danger':
        return { main: colors.danger, soft: colors.dangerSoft };
      case 'warning':
        return { main: colors.warning, soft: colors.warningSoft };
      case 'primaryDark':
        return { main: colors.primaryDark, soft: colors.primarySoft };
      case 'primary':
      default:
        return { main: colors.primary, soft: colors.primarySoft };
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Header
        title="Anotar Trabajo"
        subtitle={`${activeLot?.code || 'Lote 1'} • ${activeParcel?.name || 'Sector Huaycco'}`}
        showBack
      />

      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.canvas, isDesktop && styles.canvasDesktop]}>
          {/* Mensaje de Error / Alerta RN-02 */}
          {errorMsg ? (
            <Card
              variant="flat"
              style={[
                styles.alertCard,
                {
                  backgroundColor: colors.dangerSoft,
                  borderColor: colors.danger,
                },
              ]}
              accessibilityRole="alert"
            >
              <View style={styles.alertHeaderRow}>
                <Icon name="alert" size={20} color={colors.danger} />
                <Text style={[styles.alertText, { color: colors.danger }]}>
                  {errorMsg}
                </Text>
              </View>
            </Card>
          ) : null}

          {/* SECCIÓN 1: DÓNDE Y CUÁNDO TRABAJASTE (Lote & Fecha RN-02) */}
          <Card style={styles.sectionCard} variant="outlined">
            <View style={styles.sectionHeaderRow}>
              <View style={[styles.stepBadge, { backgroundColor: colors.primary }]}>
                <Text style={styles.stepBadgeText}>1</Text>
              </View>
              <View style={styles.sectionHeaderCol}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  Paso 1 de 4: ¿Dónde y cuándo trabajaste?
                </Text>
                <Text style={[styles.sectionHelper, { color: colors.textMuted }]}>
                  Selecciona el lote de palto y la fecha en que realizaste el trabajo
                </Text>
              </View>
            </View>

            {/* Selector de Lote */}
            <View
              style={[
                styles.lotBox,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={styles.lotLeft}>
                <View style={[styles.lotIconCircle, { backgroundColor: colors.primarySoft }]}>
                  <Icon name="lot" size={22} color={colors.primary} />
                </View>
                <View style={styles.lotMetaCol}>
                  <View style={styles.lotCodeRow}>
                    <Text style={[styles.lotCode, { color: colors.text }]}>
                      {activeLot?.code || 'LOTE-AND-001'}
                    </Text>
                    <Badge variant="success" size="sm" label="HASS" />
                  </View>
                  <Text style={[styles.lotSub, { color: colors.textMuted }]}>
                    {activeParcel?.name || 'Sector Huaycco'} • {activeLot?.treeCount || 340} árboles
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={[
                  styles.changeLotBtn,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.borderStrong,
                  },
                ]}
                onPress={() => {
                  triggerLightHaptic();
                  setIsLotModalVisible(true);
                }}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Cambiar de lote"
              >
                <Text style={[styles.changeLotBtnText, { color: colors.primary }]}>
                  Cambiar
                </Text>
                <Icon name="arrow_right" size={16} color={colors.primary} />
              </TouchableOpacity>
            </View>

            {/* Selector de Fecha de la Labor (RN-02: No futuras en America/Lima) */}
            <View style={styles.dateSelectorContainer}>
              <FieldChipGroup
                label="¿Cuándo realizaste esta labor?"
                helperText="Regla RN-02: No se admiten fechas futuras en Andarapa"
                options={dateOptions}
                selectedKey={isCustomDateMode ? 'CUSTOM' : date}
                onSelect={handleDateSelect}
              />

              {/* Input de Fecha Personalizada */}
              {isCustomDateMode && (
                <View
                  style={[
                    styles.customDateBox,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: colors.borderStrong,
                    },
                  ]}
                >
                  <View style={styles.customDateLabelRow}>
                    <Icon name="calendar" size={18} color={colors.primary} />
                    <Text style={[styles.customDateLabel, { color: colors.text }]}>
                      Ingresar fecha exacta (AAAA-MM-DD):
                    </Text>
                  </View>
                  <TextInput
                    style={[
                      styles.customDateInput,
                      {
                        backgroundColor: colors.surface,
                        borderColor: isCurrentDateValid ? colors.borderStrong : colors.danger,
                        color: colors.text,
                      },
                    ]}
                    value={customDateInput}
                    onChangeText={handleCustomDateChange}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={colors.textMuted}
                    maxLength={10}
                    accessibilityLabel="Fecha de labor AAAA-MM-DD"
                  />
                </View>
              )}

              {/* Indicador de Validación RN-02 */}
              <View style={styles.dateValidationRow}>
                {isCurrentDateValid ? (
                  <View style={styles.validationBadgeOk}>
                    <Icon name="check" size={16} color={colors.primary} />
                    <Text style={[styles.validationTextOk, { color: colors.primary }]}>
                      Fecha conforme (RN-02: {date} en America/Lima)
                    </Text>
                  </View>
                ) : (
                  <View style={styles.validationBadgeErr}>
                    <Icon name="alert" size={16} color={colors.danger} />
                    <Text style={[styles.validationTextErr, { color: colors.danger }]}>
                      Fecha futura no permitida por regla RN-02
                    </Text>
                  </View>
                )}
              </View>
            </View>
          </Card>

          {/* SECCIÓN 2: QUÉ TRABAJO HICISTE HOY (Iconografía Vectorial Limpia) */}
          <Card style={styles.sectionCard} variant="outlined">
            <View style={styles.sectionHeaderRow}>
              <View style={[styles.stepBadge, { backgroundColor: colors.primary }]}>
                <Text style={styles.stepBadgeText}>2</Text>
              </View>
              <View style={styles.sectionHeaderCol}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  Paso 2 de 4: ¿Qué trabajo hiciste hoy?
                </Text>
                <Text style={[styles.sectionHelper, { color: colors.textMuted }]}>
                  Selecciona la labor realizada hoy en tu huerto de palto
                </Text>
              </View>
            </View>

            <View style={styles.laborsGrid}>
              {SIMPLE_LABORS.map((item) => {
                const isSelected = activityType === item.key;
                const { main, soft } = getLaborAccentColor(item.accentKey);
                return (
                  <TouchableOpacity
                    key={item.key}
                    style={[
                      styles.laborBtn,
                      {
                        backgroundColor: isSelected ? soft : colors.surface,
                        borderColor: isSelected ? main : colors.borderStrong,
                      },
                      isSelected && Shadows.tactile1,
                    ]}
                    onPress={() => {
                      triggerLightHaptic();
                      setActivityType(item.key);
                    }}
                    activeOpacity={0.8}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: isSelected }}
                    accessibilityLabel={item.title}
                  >
                    <View
                      style={[
                        styles.laborIconWrap,
                        {
                          backgroundColor: isSelected ? main : colors.surfaceSubtle,
                        },
                      ]}
                    >
                      <Icon
                        name={item.iconName}
                        size={24}
                        color={isSelected ? '#FFFFFF' : main}
                      />
                    </View>

                    <View style={styles.laborTextCol}>
                      <Text
                        style={[
                          styles.laborTitle,
                          { color: isSelected ? main : colors.text },
                        ]}
                      >
                        {item.title}
                      </Text>
                      <Text
                        style={[
                          styles.laborSub,
                          { color: isSelected ? colors.textSecondary : colors.textMuted },
                        ]}
                      >
                        {item.sub}
                      </Text>
                    </View>

                    {isSelected ? (
                      <View style={styles.checkIconWrap}>
                        <Icon name="check" size={18} color={main} />
                      </View>
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>
          </Card>

          {/* SECCIÓN 3: CUÁNTO Y CÓMO LO HICISTE (Steppers Táctiles de Alta Visibilidad) */}
          <Card style={styles.sectionCard} variant="outlined">
            <View style={styles.sectionHeaderRow}>
              <View style={[styles.stepBadge, { backgroundColor: colors.primary }]}>
                <Text style={styles.stepBadgeText}>3</Text>
              </View>
              <View style={styles.sectionHeaderCol}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  Paso 3 de 4: ¿Cuánto y cómo lo hiciste?
                </Text>
                <Text style={[styles.sectionHelper, { color: colors.textMuted }]}>
                  Ingresa las cantidades y detalles de tu labor con los botones grandes
                </Text>
              </View>
            </View>

            {/* DETALLES DE COSECHA */}
            {activityType === 'COSECHA' && (
              <View style={styles.detailsGap}>
                <FieldStepper
                  label="¿Cuántas jabas cosechaste?"
                  value={cratesCount}
                  onChange={setCratesCount}
                  unit="jabas"
                  min={1}
                  max={500}
                  step={1}
                  quickIncrements={[5, 10, 20]}
                  helperText={`Equivale a ~${estimatedKg} kg de fruta fresca (20 kg/jaba)`}
                />

                <FieldChipGroup
                  label="¿A dónde se llevará la fruta?"
                  options={[
                    { key: 'EXPORTACION', label: 'Para Exportar', subLabel: 'Fruta de calidad exterior', semanticIcon: 'harvest' },
                    { key: 'NACIONAL', label: 'Mercado Local', subLabel: 'Venta en Andahuaylas o Lima', semanticIcon: 'lot' },
                    { key: 'AGROINDUSTRIA', label: 'Procesamiento', subLabel: 'Para pulpa o aceite', semanticIcon: 'postcosecha' },
                  ]}
                  selectedKey={harvestDestiny}
                  onSelect={(k) => setHarvestDestiny(k as any)}
                />

                {harvestDestiny === 'EXPORTACION' && (
                  <View style={styles.dryMatterSection}>
                    <FieldStepper
                      label="Materia seca medida (% MS)"
                      value={dryMatter}
                      onChange={setDryMatter}
                      unit="% MS"
                      min={18.0}
                      max={32.0}
                      step={0.1}
                      quickIncrements={[21.5, 22.5, 23.5]}
                      helperText={
                        isDryMatterExportPass
                          ? 'RN-03: Conforme para exportación (≥ 21.5% MS)'
                          : 'RN-03: Insuficiente para exportación (mínimo 21.5% MS)'
                      }
                    />

                    <View
                      style={[
                        styles.dryMatterFeedback,
                        {
                          backgroundColor: isDryMatterExportPass ? colors.primarySoft : colors.warningSoft,
                          borderColor: isDryMatterExportPass ? colors.primary : colors.warning,
                        },
                      ]}
                    >
                      <Icon
                        name={isDryMatterExportPass ? 'check' : 'alert'}
                        size={18}
                        color={isDryMatterExportPass ? colors.primary : colors.warning}
                      />
                      <Text
                        style={[
                          styles.dryMatterFeedbackText,
                          { color: isDryMatterExportPass ? colors.primaryDark : colors.warning },
                        ]}
                      >
                        {isDryMatterExportPass
                          ? 'Materia seca óptima para embarque internacional de palto Hass.'
                          : 'Advertencia: Si exportas con menos de 21.5%, la fruta no madurará adecuadamente.'}
                      </Text>
                    </View>
                  </View>
                )}

                <FieldChipGroup
                  label="Tamaño predominante de la palta"
                  options={[
                    { key: 'Calibre 14-16', label: 'Mediana (14-16)', subLabel: 'Tamaño preferido' },
                    { key: 'Calibre 12-14', label: 'Grande (12-14)', subLabel: 'Palta pesada' },
                    { key: 'Calibre 18-20', label: 'Pequeña (18-20)', subLabel: 'Palta estándar' },
                    { key: 'Descarte', label: 'Segunda / Descarte', subLabel: 'Para mercado local' },
                  ]}
                  selectedKey={caliber}
                  onSelect={setCaliber}
                />
              </View>
            )}

            {/* DETALLES DE RIEGO */}
            {activityType === 'RIEGO' && (
              <View style={styles.detailsGap}>
                <FieldStepper
                  label="¿Cuántas horas regaste?"
                  value={durationHours}
                  onChange={setDurationHours}
                  unit="horas"
                  min={0.5}
                  max={24}
                  step={0.5}
                  quickIncrements={[1, 2, 4]}
                  helperText="Tiempo de apertura de válvulas"
                />

                <FieldChipGroup
                  label="¿Cómo regaste?"
                  options={[
                    { key: 'GOTEO', label: 'Por Goteo', subLabel: 'Mangueras tecnificadas', semanticIcon: 'irrigation' },
                    { key: 'GRAVEDAD', label: 'Por Gravedad', subLabel: 'Surco tradicional', semanticIcon: 'irrigation' },
                    { key: 'ASPERSION', label: 'Por Aspersión', subLabel: 'Microaspersores', semanticIcon: 'irrigation' },
                  ]}
                  selectedKey={irrigationMethod}
                  onSelect={(k) => setIrrigationMethod(k as any)}
                />

                <FieldChipGroup
                  label="¿De dónde vino el agua?"
                  columns={1}
                  options={[
                    { key: 'Canal Huaycco Alto', label: 'Canal Huaycco Alto', subLabel: 'Quebrada natural' },
                    { key: 'Reservorio Comunal', label: 'Reservorio Comunal', subLabel: 'Tanque de Andarapa' },
                    { key: 'Canal Principal', label: 'Canal Principal Andarapa', subLabel: 'Riego general' },
                  ]}
                  selectedKey={waterSource}
                  onSelect={setWaterSource}
                />
              </View>
            )}

            {/* DETALLES DE FERTILIZACIÓN */}
            {activityType === 'FERTILIZACION' && (
              <View style={styles.detailsGap}>
                <FieldChipGroup
                  label="¿Qué tipo de abono usaste?"
                  options={[
                    { key: 'ORGANICO', label: 'Abono Natural', subLabel: 'Biol o compost de la chacra', semanticIcon: 'fertilizacion' },
                    { key: 'FOLIARES', label: 'Foliar a la Hoja', subLabel: 'Nutrición directa', semanticIcon: 'fertilizacion' },
                    { key: 'QUIMICO', label: 'Fertilizante Mineral', subLabel: 'De bolsa o comercial', semanticIcon: 'fertilizacion' },
                  ]}
                  selectedKey={fertilizerType}
                  onSelect={(k) => setFertilizerType(k as any)}
                />

                <FieldChipGroup
                  label="Nombre del abono"
                  options={[
                    { key: 'Biol Enriquecido', label: 'Biol Enriquecido', subLabel: 'Preparado propio' },
                    { key: 'Guano de las Islas', label: 'Guano de las Islas', subLabel: 'Certificado orgánico' },
                    { key: 'Compost Orgánico', label: 'Compost Maduro', subLabel: 'Materia orgánica' },
                    { key: 'Sulfato de Potasio', label: 'Sulfato de Potasio', subLabel: 'Llenado de fruta' },
                  ]}
                  selectedKey={fertilizerName}
                  onSelect={setFertilizerName}
                />

                <FieldStepper
                  label="¿Cuánto echaste en total?"
                  value={doseKg}
                  onChange={setDoseKg}
                  unit="kilos / litros"
                  min={1}
                  max={500}
                  step={5}
                  quickIncrements={[10, 25, 50]}
                  helperText="Dosis total incorporada al lote"
                />

                <FieldChipGroup
                  label="¿Cómo lo aplicaste?"
                  options={[
                    { key: 'DRENCH', label: 'Al pie del árbol (Drench)', subLabel: 'Directo al tronco' },
                    { key: 'AL_SUELO', label: 'Al suelo en corona', subLabel: 'Bajo la copa' },
                    { key: 'FOLIAR', label: 'Fumigado a hojas', subLabel: 'Mochila o bomba' },
                  ]}
                  selectedKey={applicationMethod}
                  onSelect={(k) => setApplicationMethod(k as any)}
                />
              </View>
            )}

            {/* DETALLES DE PODA */}
            {activityType === 'PODA' && (
              <View style={styles.detailsGap}>
                <FieldChipGroup
                  label="¿Qué tipo de poda hiciste?"
                  columns={1}
                  options={[
                    { key: 'SANITARIA', label: 'Poda Sanitaria', subLabel: 'Cortar ramas secas, enfermas o rotas', semanticIcon: 'pruning' },
                    { key: 'FORMACION', label: 'Poda de Formación', subLabel: 'Guiar estructura del árbol joven', semanticIcon: 'pruning' },
                    { key: 'MANTENIMIENTO', label: 'Poda de Luz y Mantenimiento', subLabel: 'Abrir centro para el sol', semanticIcon: 'pruning' },
                  ]}
                  selectedKey={pruningType}
                  onSelect={(k) => setPruningType(k as any)}
                />

                <FieldChipGroup
                  label="¿Desinfectaste las herramientas?"
                  options={[
                    { key: 'SI', label: 'Sí, desinfectado', subLabel: 'Alcohol o hipoclorito', semanticIcon: 'check' },
                    { key: 'NO', label: 'No se desinfectó', subLabel: 'Uso directo', semanticIcon: 'alert' },
                  ]}
                  selectedKey={toolsDisinfectedKey}
                  onSelect={setToolsDisinfectedKey}
                />

                <FieldChipGroup
                  label="¿Sellaste los cortes grandes?"
                  options={[
                    { key: 'SI', label: 'Sí, cortes sellados', subLabel: 'Pasta bordelesa o pintura', semanticIcon: 'check' },
                    { key: 'NO', label: 'Sin pasta selladora', subLabel: 'Corte expuesto', semanticIcon: 'alert' },
                  ]}
                  selectedKey={wasteTreatedKey}
                  onSelect={setWasteTreatedKey}
                />
              </View>
            )}

            {/* DETALLES DE SANIDAD */}
            {activityType === 'SANIDAD' && (
              <View style={styles.detailsGap}>
                <FieldChipGroup
                  label="¿Qué plaga o problema atacó?"
                  options={[
                    { key: 'Trips', label: 'Trips', subLabel: 'Manchas en cáscara' },
                    { key: 'Arañita roja', label: 'Arañita Roja', subLabel: 'Seca hojas' },
                    { key: 'Queresa', label: 'Queresa', subLabel: 'Escama en ramas' },
                    { key: 'Antracnosis', label: 'Antracnosis', subLabel: 'Pudrición o manchas' },
                  ]}
                  selectedKey={targetPest}
                  onSelect={setTargetPest}
                />

                <FieldChipGroup
                  label="¿Qué producto usaste?"
                  options={[
                    { key: 'Bio-Neem Andino', label: 'Bio-Neem Andino', subLabel: 'Aceite de neem' },
                    { key: 'Caldo Sulfocálcico', label: 'Caldo Sulfocálcico', subLabel: 'Azufre y cal' },
                    { key: 'Jabón Potásico', label: 'Jabón Potásico', subLabel: 'Lavado de follaje' },
                    { key: 'Aceite Agrícola', label: 'Aceite Agrícola', subLabel: 'Asfixia queresas' },
                  ]}
                  selectedKey={productName}
                  onSelect={setProductName}
                />

                <FieldStepper
                  label="Días de carencia (Espera antes de cosecha)"
                  value={waitingPeriodDays}
                  onChange={setWaitingPeriodDays}
                  unit="días"
                  min={0}
                  max={60}
                  step={1}
                  quickIncrements={[7, 14, 21]}
                  helperText="Tiempo de carencia obligatorio para certificar residuo cero"
                />
              </View>
            )}

            {/* DETALLES DE POSTCOSECHA */}
            {activityType === 'POSTCOSECHA' && (
              <View style={styles.detailsGap}>
                <FieldChipGroup
                  label="Tamaño seleccionado"
                  options={[
                    { key: 'Calibre 14-16', label: 'Calibre 14-16', subLabel: 'Primera calidad' },
                    { key: 'Calibre 12-14', label: 'Calibre 12-14', subLabel: 'Fruta grande' },
                    { key: 'Calibre 18-20', label: 'Calibre 18-20', subLabel: 'Fruta estándar' },
                  ]}
                  selectedKey={caliber}
                  onSelect={setCaliber}
                />

                <FieldStepper
                  label="Días de acopio antes de entrega"
                  value={storageDays}
                  onChange={setStorageDays}
                  unit="días"
                  min={1}
                  max={30}
                  step={1}
                  quickIncrements={[2, 3, 5]}
                  helperText="Días bajo sombra o cámara de frío"
                />

                <FieldChipGroup
                  label="¿Lavado y desinfectado?"
                  options={[
                    { key: 'SI', label: 'Sí, lavado técnico', subLabel: 'Agua clorada', semanticIcon: 'check' },
                    { key: 'NO', label: 'Sin lavado previo', subLabel: 'Directo a jaba', semanticIcon: 'alert' },
                  ]}
                  selectedKey={washDisinfectionKey}
                  onSelect={setWashDisinfectionKey}
                />
              </View>
            )}

            {/* DETALLES DE INSUMOS */}
            {activityType === 'APLICACION_INSUMOS' && (
              <View style={styles.detailsGap}>
                <FieldChipGroup
                  label="Tipo de insumo"
                  options={[
                    { key: 'BIOESTIMULANTE', label: 'Bioestimulante', subLabel: 'Fuerza y brotes' },
                    { key: 'ENMIENDA_SUELO', label: 'Enmienda de Suelo', subLabel: 'Mejora del suelo' },
                    { key: 'REGULADOR_CRECIMIENTO', label: 'Regulador', subLabel: 'Cuajado de fruto' },
                  ]}
                  selectedKey={insumoType}
                  onSelect={(k) => setInsumoType(k as any)}
                />

                <FieldChipGroup
                  label="Insumo aplicado"
                  options={[
                    { key: 'Extracto de Algas', label: 'Extracto de Algas', subLabel: 'Nutrición natural' },
                    { key: 'Aminoácidos', label: 'Aminoácidos', subLabel: 'Antiestrés' },
                    { key: 'Ácidos Húmicos', label: 'Ácidos Húmicos', subLabel: 'Salud de raíz' },
                  ]}
                  selectedKey={insumoName}
                  onSelect={setInsumoName}
                />
              </View>
            )}
          </Card>

          {/* SECCIÓN 4: EVIDENCIA FOTOGRÁFICA (Preview con expo-image y Transición Suave) */}
          <Card style={styles.sectionCard} variant="outlined">
            <View style={styles.sectionHeaderRow}>
              <View style={[styles.stepBadge, { backgroundColor: colors.primary }]}>
                <Text style={styles.stepBadgeText}>4</Text>
              </View>
              <View style={styles.sectionHeaderCol}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  Paso 4 de 4: Fotos del trabajo (opcional)
                </Text>
                <Text style={[styles.sectionHelper, { color: colors.textMuted }]}>
                  Toma o sube fotos para respaldar tu labor ante la cooperativa y SENASA
                </Text>
              </View>
            </View>

            {photos.length > 0 ? (
              <View style={styles.photosList}>
                {photos.map((item, idx) => (
                  <View
                    key={item.id}
                    style={[
                      styles.photoBox,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.borderStrong,
                      },
                    ]}
                  >
                    {/* Renderizado con expo-image: transición suave y ajuste cover */}
                    <Image
                      source={{ uri: item.localUri }}
                      style={styles.photoImg}
                      contentFit="cover"
                      transition={250}
                    />

                    {/* Barra de Acciones y Zoom/Eliminar */}
                    <View
                      style={[
                        styles.photoActions,
                        {
                          backgroundColor: colors.surface,
                          borderTopColor: colors.border,
                        },
                      ]}
                    >
                      <View style={styles.photoIndexBadge}>
                        <Icon name="camera" size={14} color={colors.textMuted} />
                        <Text style={[styles.photoIndexText, { color: colors.textMuted }]}>
                          Evidencia {idx + 1} de {photos.length}
                        </Text>
                      </View>

                      <View style={styles.photoButtonsRow}>
                        <TouchableOpacity
                          style={[styles.photoViewBtn, { backgroundColor: colors.primary }]}
                          onPress={() => {
                            triggerLightHaptic();
                            setInspectIndex(idx);
                            setInspectModalVisible(true);
                          }}
                          activeOpacity={0.8}
                          accessibilityRole="button"
                          accessibilityLabel={`Ver foto ${idx + 1}`}
                        >
                          <Icon name="eye" size={16} color="#FFFFFF" />
                          <Text style={styles.photoBtnText}>Ver Foto</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[styles.photoDeleteBtn, { backgroundColor: colors.dangerSoft }]}
                          onPress={() => removePhoto(item.id)}
                          activeOpacity={0.8}
                          accessibilityRole="button"
                          accessibilityLabel={`Quitar foto ${idx + 1}`}
                        >
                          <Icon name="trash" size={16} color={colors.danger} />
                          <Text style={[styles.photoDeleteBtnText, { color: colors.danger }]}>
                            Quitar
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                ))}

                {photos.length < MAX_EVIDENCE_PHOTOS && (
                  <View style={styles.addMoreButtonsRow}>
                    <TouchableOpacity
                      style={[
                        styles.addMorePhotoBtn,
                        {
                          borderColor: colors.primary,
                          backgroundColor: colors.primarySoft,
                          flex: 1,
                        },
                      ]}
                      onPress={handleLaunchCamera}
                      activeOpacity={0.85}
                      accessibilityRole="button"
                      accessibilityLabel="Tomar otra foto de evidencia"
                    >
                      <Icon name="camera" size={20} color={colors.primary} />
                      <Text style={[styles.addMorePhotoBtnText, { color: colors.primaryDark }]}>
                        Tomar foto ({photos.length}/{MAX_EVIDENCE_PHOTOS})
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.addMorePhotoBtn,
                        {
                          borderColor: colors.border,
                          backgroundColor: colors.surfaceSubtle,
                          flex: 1,
                        },
                      ]}
                      onPress={handleLaunchGallery}
                      activeOpacity={0.85}
                      accessibilityRole="button"
                      accessibilityLabel="Seleccionar fotos de la galería"
                    >
                      <Icon name="image" size={20} color={colors.text} />
                      <Text style={[styles.addMorePhotoBtnText, { color: colors.text }]}>
                        Galería
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            ) : (
              <View style={styles.photoEmptyPickerContainer}>
                <TouchableOpacity
                  style={[
                    styles.cameraBigBtn,
                    {
                      borderColor: colors.primaryBorder,
                      backgroundColor: colors.surfaceSubtle,
                    },
                  ]}
                  onPress={handleLaunchCamera}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel="Tomar foto con la cámara"
                >
                  <View
                    style={[
                      styles.cameraIconCircle,
                      { backgroundColor: colors.primarySoft },
                    ]}
                  >
                    <Icon name="camera" size={32} color={colors.primary} />
                  </View>
                  <Text style={[styles.cameraBigBtnTitle, { color: colors.text }]}>
                    Tomar Foto con la Cámara
                  </Text>
                  <Text style={[styles.cameraBigBtnSub, { color: colors.textMuted }]}>
                    Toca aquí para capturar evidencia en campo (máximo {MAX_EVIDENCE_PHOTOS} fotos)
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.gallerySecondaryBtn,
                    {
                      borderColor: colors.border,
                      backgroundColor: colors.surface,
                    },
                  ]}
                  onPress={handleLaunchGallery}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel="Seleccionar fotos de la galería"
                >
                  <Icon name="image" size={18} color={colors.primary} />
                  <Text style={[styles.gallerySecondaryBtnText, { color: colors.text }]}>
                    Seleccionar fotos de la galería
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </Card>

          {/* SECCIÓN 5: BOTONES DE GUARDADO Y CONFIRMACIÓN */}
          <View style={styles.saveSection}>
            <TouchableOpacity
              style={[
                styles.saveHeroBtn,
                {
                  backgroundColor: isCurrentDateValid ? colors.primary : colors.surfaceSubtle,
                  borderColor: isCurrentDateValid ? colors.primaryDark : colors.border,
                },
                isCurrentDateValid && Shadows.tactile2,
              ]}
              onPress={() => handleSubmit(false)}
              disabled={!isCurrentDateValid}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Guardar este trabajo"
            >
              <Icon
                name="check"
                size={26}
                color={isCurrentDateValid ? '#FFFFFF' : colors.textMuted}
              />
              <Text
                style={[
                  styles.saveHeroBtnText,
                  { color: isCurrentDateValid ? '#FFFFFF' : colors.textMuted },
                ]}
              >
                GUARDAR ESTE TRABAJO
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.saveSecondaryBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.borderStrong,
                },
              ]}
              onPress={() => handleSubmit(true)}
              disabled={!isCurrentDateValid}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Guardar y anotar otro trabajo"
            >
              <Icon name="plus" size={18} color={colors.primary} />
              <Text style={[styles.saveSecondaryBtnText, { color: colors.primary }]}>
                Guardar y anotar otro trabajo
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* MODALES */}
      <SelectLotModal
        visible={isLotModalVisible}
        onClose={() => setIsLotModalVisible(false)}
        lots={lots}
        selectedLotId={selectedLotId}
        onSelectLot={(newLotId) => {
          setSelectedLotId(newLotId);
          setIsLotModalVisible(false);
        }}
      />

      <EvidenceInspectModal
        visible={inspectModalVisible}
        onClose={() => setInspectModalVisible(false)}
        evidence={currentInspectEvidence}
        lotCode={activeLot?.code || 'LOTE-AND-001'}
      />

      {/* MODAL DE ÉXITO */}
      <Modal
        visible={isSuccessModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setIsSuccessModalVisible(false);
          router.replace('/(productor)');
        }}
      >
        <View style={styles.successModalBackdrop}>
          <View
            style={[
              styles.successModalCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.borderStrong,
              },
            ]}
          >
            <View style={styles.successBadgeWrap}>
              <LaborSuccessBadge width={110} height={110} />
            </View>

            <Text style={[styles.successModalTitle, { color: colors.primary }]}>
              Labor Registrada
            </Text>
            <Text style={[styles.successModalSubtitle, { color: colors.textSecondary }]}>
              El registro se guardó correctamente en el cuaderno del lote.
            </Text>

            {/* Resumen del Trabajo */}
            <View
              style={[
                styles.successSummaryBox,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={styles.successSummaryRow}>
                <Icon name="lot" size={16} color={colors.primary} />
                <Text style={[styles.successSummaryLot, { color: colors.primary }]}>
                  {activeLot?.code || 'LOTE-AND-001'} • {activeParcel?.name || 'Sector Huaycco'}
                </Text>
              </View>
              <Text style={[styles.successSummaryText, { color: colors.text }]}>
                {savedSuccessSummary}
              </Text>
            </View>

            {/* Botones Grandes de Acción de Campo */}
            <View style={styles.successModalActions}>
              <TouchableOpacity
                style={[
                  styles.successPrimaryBtn,
                  {
                    backgroundColor: colors.primary,
                    borderColor: colors.primaryDark,
                  },
                  Shadows.tactile2,
                ]}
                activeOpacity={0.88}
                onPress={() => {
                  triggerLightHaptic();
                  setIsSuccessModalVisible(false);
                  router.replace('/(productor)');
                }}
                accessibilityRole="button"
                accessibilityLabel="Ver mi cuaderno de campo"
              >
                <Icon name="book_open" size={22} color="#FFFFFF" />
                <Text style={styles.successPrimaryBtnText}>VER MI CUADERNO</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.successSecondaryBtn,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.borderStrong,
                  },
                ]}
                activeOpacity={0.85}
                onPress={() => {
                  triggerLightHaptic();
                  setIsSuccessModalVisible(false);
                  resetForm();
                }}
                accessibilityRole="button"
                accessibilityLabel="Anotar otro trabajo en este lote"
              >
                <Icon name="plus" size={18} color={colors.primary} />
                <Text style={[styles.successSecondaryBtnText, { color: colors.primary }]}>
                  Anotar Otro Trabajo
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: 64,
    alignItems: 'center',
  },
  contentDesktop: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
  },
  canvas: {
    width: '100%',
    maxWidth: 680,
    gap: Spacing.md,
  },
  canvasDesktop: {
    maxWidth: 760,
  },
  alertCard: {
    borderWidth: 1.5,
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  alertHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  alertText: {
    flex: 1,
    fontFamily: Fonts.body,
    fontSize: 14,
    fontWeight: '600',
  },
  sectionCard: {
    borderRadius: Radius.lg,
    padding: Spacing.md,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: Spacing.md,
  },
  stepBadge: {
    width: 30,
    height: 30,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  stepBadgeText: {
    fontFamily: Fonts.heading,
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  sectionHeaderCol: {
    flex: 1,
  },
  sectionTitle: {
    fontFamily: Fonts.heading,
    fontSize: 17,
    fontWeight: '700',
  },
  sectionHelper: {
    fontFamily: Fonts.body,
    fontSize: 12,
    marginTop: 2,
  },
  lotBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Radius.md,
    padding: Spacing.sm + 4,
    borderWidth: 1,
  },
  lotLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  lotIconCircle: {
    width: 42,
    height: 42,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lotMetaCol: {
    flex: 1,
  },
  lotCodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  lotCode: {
    fontFamily: Fonts.heading,
    fontSize: 16,
    fontWeight: '800',
  },
  lotSub: {
    fontFamily: Fonts.body,
    fontSize: 12,
    marginTop: 2,
  },
  changeLotBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.sm,
    borderWidth: 1,
    gap: 6,
  },
  changeLotBtnText: {
    fontFamily: Fonts.heading,
    fontSize: 13,
    fontWeight: '700',
  },
  dateSelectorContainer: {
    marginTop: Spacing.md,
    gap: Spacing.xs,
  },
  customDateBox: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.sm,
    gap: 6,
    marginBottom: Spacing.xs,
  },
  customDateLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  customDateLabel: {
    fontFamily: Fonts.heading,
    fontSize: 13,
    fontWeight: '600',
  },
  customDateInput: {
    fontFamily: Fonts.mono,
    fontSize: 15,
    fontWeight: '700',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  dateValidationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  validationBadgeOk: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  validationTextOk: {
    fontFamily: Fonts.body,
    fontSize: 12,
    fontWeight: '600',
  },
  validationBadgeErr: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  validationTextErr: {
    fontFamily: Fonts.body,
    fontSize: 12,
    fontWeight: '700',
  },
  laborsGrid: {
    gap: 8,
  },
  laborBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: Radius.md,
    padding: 12,
    gap: 12,
    minHeight: 58, // Glove-friendly touch target
  },
  laborIconWrap: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  laborTextCol: {
    flex: 1,
  },
  laborTitle: {
    fontFamily: Fonts.heading,
    fontSize: 15,
    fontWeight: '700',
  },
  laborSub: {
    fontFamily: Fonts.body,
    fontSize: 12,
    marginTop: 1,
  },
  checkIconWrap: {
    marginRight: 4,
  },
  detailsGap: {
    gap: Spacing.md,
  },
  dryMatterSection: {
    gap: 8,
  },
  dryMatterFeedback: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  dryMatterFeedbackText: {
    flex: 1,
    fontFamily: Fonts.body,
    fontSize: 12,
    fontWeight: '600',
  },
  photosList: {
    gap: Spacing.sm,
  },
  photoBox: {
    borderRadius: Radius.md,
    overflow: 'hidden',
    borderWidth: 1,
  },
  photoImg: {
    width: '100%',
    height: 220,
  },
  photoActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.sm,
    borderTopWidth: 1,
  },
  photoIndexBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  photoIndexText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    fontWeight: '600',
  },
  photoButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  photoViewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.sm,
    gap: 6,
    minHeight: 44,
  },
  photoBtnText: {
    fontFamily: Fonts.heading,
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  photoDeleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.sm,
    gap: 6,
    minHeight: 44,
  },
  photoDeleteBtnText: {
    fontFamily: Fonts.heading,
    fontSize: 12,
    fontWeight: '700',
  },
  addMoreButtonsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  addMorePhotoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    gap: 8,
    minHeight: 52,
  },
  addMorePhotoBtnText: {
    fontFamily: Fonts.heading,
    fontSize: 14,
    fontWeight: '700',
  },
  photoEmptyPickerContainer: {
    gap: Spacing.sm,
  },
  gallerySecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: 8,
    paddingHorizontal: Spacing.md,
  },
  gallerySecondaryBtnText: {
    fontFamily: Fonts.heading,
    fontSize: 14,
    fontWeight: '600',
  },
  cameraBigBtn: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.md,
    minHeight: 140,
  },
  cameraIconCircle: {
    width: 64,
    height: 64,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  cameraBigBtnTitle: {
    fontFamily: Fonts.heading,
    fontSize: 16,
    fontWeight: '700',
  },
  cameraBigBtnSub: {
    fontFamily: Fonts.body,
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  saveSection: {
    gap: 12,
    marginTop: Spacing.xs,
  },
  saveHeroBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 64, // Botón gigante y cómodo para guantes de campo
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    gap: 10,
  },
  saveHeroBtnText: {
    fontFamily: Fonts.heading,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  saveSecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    gap: 8,
  },
  saveSecondaryBtnText: {
    fontFamily: Fonts.heading,
    fontSize: 14,
    fontWeight: '700',
  },
  successModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(12, 16, 13, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  successModalCard: {
    width: '100%',
    maxWidth: 440,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    alignItems: 'center',
    borderWidth: 1.5,
    ...Shadows.dialog,
  },
  successBadgeWrap: {
    marginBottom: Spacing.sm,
  },
  successModalTitle: {
    fontFamily: Fonts.heading,
    fontSize: 22,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  successModalSubtitle: {
    fontFamily: Fonts.body,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  successSummaryBox: {
    width: '100%',
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.md,
    marginVertical: Spacing.md,
    gap: 4,
  },
  successSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  successSummaryLot: {
    fontFamily: Fonts.heading,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  successSummaryText: {
    fontFamily: Fonts.body,
    fontSize: 14,
    fontWeight: '600',
    marginTop: 2,
  },
  successModalActions: {
    width: '100%',
    gap: 10,
  },
  successPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 56,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    gap: 8,
  },
  successPrimaryBtnText: {
    fontFamily: Fonts.heading,
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  successSecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    gap: 6,
  },
  successSecondaryBtnText: {
    fontFamily: Fonts.heading,
    fontSize: 14,
    fontWeight: '700',
  },
});
