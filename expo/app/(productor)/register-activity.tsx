// expo/app/(productor)/register-activity.tsx
// Cuaderno Digital de Campo - Registro de Labores con Cero Latencia (Offline-First)
// Soporte Completo de las 7 Labores Agronómicas de Palto Hass en Andarapa
// Soporte Responsivo Escritorio / Tablet / Móvil
// REGLAS: Cero emojis. Iconografía vectorial con MaterialIcons. Cero em-dashes ni en-dashes.

import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Image,
  Switch,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import * as ImagePicker from 'expo-image-picker';
import { useApp } from '../../src/context/AppProvider';
import { useToast } from '../../src/context/ToastContext';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Typography, Shadows, Fonts } from '../../src/theme/tokens';
import { Header } from '../../src/components/Header';
import { UserAvatar } from '../../src/components/UserAvatar';
import { SelectLotModal } from '../../src/components/modals/SelectLotModal';
import { EvidenceInspectModal } from '../../src/components/modals/EvidenceInspectModal';
import {
  MAX_EVIDENCE_PHOTOS,
  mapPickerAssetsToEvidences,
  resizeWebDataUri,
  type PickerAssetLike,
} from '../../src/utils/photoEvidence';
import {
  getTodayLimaKey,
  validateNonFutureDate,
  type ActivityType,
  type ActivitySpecificData,
  type ClientAction,
  type Evidence,
  type LocalEvidenceInput,
} from '../../../packages/contracts/src';

interface LaborOption {
  key: ActivityType;
  label: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  sub: string;
}

const LABOR_ITEMS: LaborOption[] = [
  { key: 'COSECHA', label: 'Cosecha', icon: 'shopping-basket', sub: 'Materia seca y jabas' },
  { key: 'RIEGO', label: 'Riego', icon: 'water-drop', sub: 'Goteo y volumen' },
  { key: 'FERTILIZACION', label: 'Fertilización', icon: 'eco', sub: 'Nutrición y biol' },
  { key: 'PODA', label: 'Poda', icon: 'content-cut', sub: 'Sanitaria y formación' },
  { key: 'SANIDAD', label: 'Sanidad', icon: 'pest-control', sub: 'Control de plagas' },
  { key: 'POSTCOSECHA', label: 'Postcosecha', icon: 'inventory-2', sub: 'Empaque y cámara' },
  { key: 'APLICACION_INSUMOS', label: 'Insumos', icon: 'science', sub: 'Bioestimulantes' },
];

export default function RegisterActivityScreen() {
  const router = useRouter();
  const { lotId } = useLocalSearchParams<{ lotId?: string }>();
  const { snapshot, dispatch } = useApp();
  const toast = useToast();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;

  const lots = snapshot?.lots || [];
  const defaultLotId = lots[0]?.id || '1';
  const resolvedInitialLotId = lotId && lots.some((l) => l.id === lotId) ? lotId : defaultLotId;

  // Modal states
  const [selectedLotId, setSelectedLotId] = useState(resolvedInitialLotId);
  const [isLotModalVisible, setIsLotModalVisible] = useState(false);
  const [inspectModalVisible, setInspectModalVisible] = useState(false);

  // General Activity State
  const [activityType, setActivityType] = useState<ActivityType>('COSECHA');
  const [date, setDate] = useState(getTodayLimaKey());
  const [photos, setPhotos] = useState<LocalEvidenceInput[]>([]);
  const [inspectIndex, setInspectIndex] = useState(0);
  const [photoError, setPhotoError] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // 1. Cosecha State (RN-03)
  const [dryMatter, setDryMatter] = useState('23.4');
  const [cratesCount, setCratesCount] = useState(28);
  const [caliber, setCaliber] = useState('Calibre 14-16');
  const [harvestDestiny, setHarvestDestiny] = useState<'EXPORTACION' | 'NACIONAL' | 'AGROINDUSTRIA'>('EXPORTACION');

  // 2. Riego State
  const [irrigationMethod, setIrrigationMethod] = useState<'GOTEO' | 'GRAVEDAD' | 'ASPERSION'>('GOTEO');
  const [durationHours, setDurationHours] = useState('2.5');
  const [volumeM3, setVolumeM3] = useState('18.5');
  const [waterSource, setWaterSource] = useState('Canal Huaycco Alto');

  // 3. Fertilización State
  const [fertilizerName, setFertilizerName] = useState('Biol Enriquecido');
  const [fertilizerType, setFertilizerType] = useState<'ORGANICO' | 'QUIMICO' | 'FOLIARES'>('ORGANICO');
  const [doseKg, setDoseKg] = useState('25.0');
  const [applicationMethod, setApplicationMethod] = useState<'DRENCH' | 'FOLIAR' | 'AL_SUELO'>('DRENCH');

  // 4. Poda State
  const [pruningType, setPruningType] = useState<'FORMACION' | 'MANTENIMIENTO' | 'SANITARIA' | 'REJUVENECIMIENTO'>('SANITARIA');
  const [toolsDisinfected, setToolsDisinfected] = useState(true);
  const [wasteTreated, setWasteTreated] = useState(true);

  // 5. Sanidad State
  const [targetPest, setTargetPest] = useState('Trips');
  const [productName, setProductName] = useState('Bio-Neem Andino');
  const [activeIngredient, setActiveIngredient] = useState('Azadiractina 1%');
  const [dosePerCylinder, setDosePerCylinder] = useState('250 ml / 200L');
  const [waitingPeriodDays, setWaitingPeriodDays] = useState('14');

  // 6. Postcosecha State
  const [packagingBatch, setPackagingBatch] = useState('BATCH-2024-HASS-088');
  const [washDisinfection, setWashDisinfection] = useState(true);
  const [temperatureCelsius, setTemperatureCelsius] = useState('5.5');
  const [storageDays, setStorageDays] = useState('3');

  // 7. Aplicación de Insumos State
  const [insumoType, setInsumoType] = useState<'ENMIENDA_SUELO' | 'BIOESTIMULANTE' | 'REGULADOR_CRECIMIENTO'>('BIOESTIMULANTE');
  const [insumoName, setInsumoName] = useState('Extracto de Algas');
  const [doseTotal, setDoseTotal] = useState('2.5 L/ha');
  const [agronomicPurpose, setAgronomicPurpose] = useState('Estimular cuajado y tolerancia a estres hidrico');

  const activeLot = lots.find((l) => l.id === selectedLotId) || lots[0];
  const activeParcel = snapshot?.parcels?.find((p) => p.id === activeLot?.parcelId);
  const activeProducer =
    snapshot?.producers?.find((p) => p.id === activeLot?.producerId) ||
    snapshot?.producers?.find((p) => p.userId === snapshot?.me?.id);

  const adjustCrates = (amount: number) => {
    setCratesCount((prev) => Math.max(1, prev + amount));
  };

  const isDryMatterExportPass = Number(dryMatter) >= 21.5;
  const estimatedKg = cratesCount * 20;

  const inspectPhoto = photos[Math.min(inspectIndex, Math.max(0, photos.length - 1))] || null;
  const currentInspectEvidence: Evidence | null = inspectPhoto
    ? {
        id: inspectPhoto.id,
        activityId: 'current-act',
        lotId: selectedLotId,
        localUri: inspectPhoto.localUri,
        remoteUrl: undefined,
        uploadStatus: 'PENDING',
        caption:
          inspectPhoto.caption ||
          `Evidencia de ${activityType} - Lote ${activeLot?.code || '01'}`,
        capturedAt: inspectPhoto.capturedAt || new Date().toISOString(),
      }
    : null;

  const appendPhotos = (incoming: LocalEvidenceInput[]) => {
    if (incoming.length === 0) return;
    setPhotos((prev) => {
      const merged = [...prev, ...incoming].slice(0, MAX_EVIDENCE_PHOTOS);
      if (prev.length + incoming.length > MAX_EVIDENCE_PHOTOS) {
        toast.info(
          'Limite de evidencias',
          `Se admiten hasta ${MAX_EVIDENCE_PHOTOS} fotos por labor; se conservaron las primeras ${merged.length}.`
        );
      }
      return merged;
    });
    setPhotoError(false);
  };

  // Fallback web: input DOM con capture=environment (camara) o multiple (galeria)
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
    if (Platform.OS === 'web') {
      openWebFilePicker(true);
      return;
    }
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      toast.warning(
        'Permiso de cámara requerido',
        'Habilite el permiso de cámara en la configuración del dispositivo para registrar evidencias fotográficas.'
      );
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.7 });
    if (!result.canceled && result.assets && result.assets.length > 0) {
      appendPhotos(mapPickerAssetsToEvidences(result.assets, { caption: 'Captura de campo' }));
    }
  };

  const handlePickFromGallery = async () => {
    if (Platform.OS === 'web') {
      openWebFilePicker(false);
      return;
    }
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      toast.warning(
        'Permiso de galería requerido',
        'Habilite el permiso de almacenamiento para adjuntar evidencias desde la galería.'
      );
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
      allowsMultipleSelection: true,
      selectionLimit: MAX_EVIDENCE_PHOTOS,
    });
    if (!result.canceled && result.assets && result.assets.length > 0) {
      appendPhotos(mapPickerAssetsToEvidences(result.assets));
    }
  };

  const removePhoto = (id: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== id));
    setInspectIndex(0);
  };

  const handleSubmit = (registerAnother = false) => {
    setErrorMsg(null);

    // RN-02: Prohibicion de fechas futuras
    if (!validateNonFutureDate(date)) {
      const msg = 'RN-02: No se permiten labores con fechas futuras en la zona horaria de Andarapa.';
      setErrorMsg(msg);
      toast.error('Fecha No Permitida (RN-02)', msg);
      return;
    }

    // RN-03: Control de materia seca en cosecha para exportacion
    if (activityType === 'COSECHA' && harvestDestiny === 'EXPORTACION' && Number(dryMatter) < 21.5) {
      const msg = 'RN-03: Para exportacion de palto Hass la materia seca debe ser >= 21.5%. Cambie el destino o verifique la muestra.';
      setErrorMsg(msg);
      toast.warning('Materia Seca Insuficiente (RN-03)', msg);
      return;
    }

    // Construccion de datos especificos segun labor
    let specificData: ActivitySpecificData;
    switch (activityType) {
      case 'COSECHA':
        specificData = {
          totalKg: estimatedKg,
          boxCount: cratesCount,
          dryMatterPercentage: Number(dryMatter),
          destiny: harvestDestiny,
          caliberDistribution: { [caliber]: cratesCount },
        };
        break;
      case 'RIEGO':
        specificData = {
          method: irrigationMethod,
          durationHours: Number(durationHours) || 2.5,
          volumeM3: Number(volumeM3) || 18.5,
          waterSource,
        };
        break;
      case 'FERTILIZACION':
        specificData = {
          fertilizerName,
          fertilizerType,
          doseKg: Number(doseKg) || 25,
          applicationMethod,
        };
        break;
      case 'PODA':
        specificData = {
          pruningType,
          toolsDisinfected,
          wasteTreated,
        };
        break;
      case 'SANIDAD':
        specificData = {
          targetPest,
          productName,
          activeIngredient,
          dosePerCylinder,
          waitingPeriodDays: Number(waitingPeriodDays) || 14,
        };
        break;
      case 'POSTCOSECHA':
        specificData = {
          packagingBatch,
          washDisinfection,
          temperatureCelsius: Number(temperatureCelsius) || 5.5,
          storageDays: Number(storageDays) || 3,
        };
        break;
      case 'APLICACION_INSUMOS':
        specificData = {
          productType: insumoType,
          productName: insumoName,
          doseTotal,
          purpose: agronomicPurpose,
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
        description: `Labor de ${activityType} registrada en ${activeLot?.code || 'LOTE-AND-001'} - Andarapa`,
        specificData,
      },
      localEvidence:
        photos.length > 0
          ? photos.map((p) => ({
              ...p,
              caption:
                p.caption ||
                `Evidencia fotográfica ${activityType} - ${activeLot?.code || 'LOTE-AND-001'}`,
            }))
          : undefined,
    };

    dispatch(action);

    if (registerAnother) {
      toast.success(
        'Labor Guardada (0 ms)',
        'Guardado en almacenamiento local del dispositivo. Puede ingresar la siguiente labor.'
      );
      setCratesCount(28);
    } else {
      toast.success(
        'Labor Guardada en Dispositivo',
        '0 ms de latencia: Registro guardado en almacenamiento local y encolado en outbox.',
        {
          action: {
            label: 'Ver Cuaderno',
            onPress: () => router.replace('/(productor)'),
          },
        }
      );
      setTimeout(() => {
        router.replace('/(productor)');
      }, 700);
    }
  };

  return (
    <View style={styles.screen}>
      {/* 1. Cabecera Oficial Unificada */}
      <Header
        title="Registro de Labor"
        subtitle={`${activeLot?.code || 'LOTE-AND-001'} • ${activeParcel?.altitudeMsnm ? `${activeParcel.altitudeMsnm.toLocaleString()} msnm` : '2,850 msnm'}`}
        showBack
      />

      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.canvas, isDesktop && styles.canvasDesktop]}>
          {/* ======================================================= */}
          {/* COLUMNA 1 (En Móvil: Apilado | En Escritorio: Izquierda) */}
          {/* ======================================================= */}
          <View style={[styles.columnWrapper, isDesktop && styles.columnLeftDesktop]}>
            {errorMsg ? (
              <View style={styles.errorAlertCard} accessibilityRole="alert" accessibilityLiveRegion="assertive">
                <View style={styles.errorAlertHeader}>
                  <MaterialIcons name="error-outline" size={18} color={Colors.danger} style={{ marginRight: 6 }} />
                  <Text style={styles.errorAlertTitle}>ATENCIÓN AGRONÓMICA</Text>
                </View>
                <Text style={styles.errorAlertBody}>{errorMsg}</Text>
              </View>
            ) : null}

            {/* 1. Selector de Lote y Parcela */}
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <View style={styles.flexRow}>
                  <MaterialIcons name="location-on" size={18} color={Colors.primary} style={{ marginRight: 6 }} />
                  <Text style={styles.cardCategoryLabel}>LOTE Y PARCELA SELECCIONADA</Text>
                </View>
                <TouchableOpacity
                  style={styles.changeLotBtn}
                  activeOpacity={0.7}
                  onPress={() => setIsLotModalVisible(true)}
                  accessibilityRole="button"
                  accessibilityLabel="Cambiar de Lote Seleccionado"
                >
                  <Text style={styles.changeLotBtnText}>Cambiar Lote</Text>
                  <MaterialIcons name="swap-horiz" size={16} color={Colors.primary} />
                </TouchableOpacity>
              </View>

              <View style={styles.lotInfoBox}>
                <View style={styles.lotInfoHeader}>
                  <Text style={styles.lotTitle}>
                    {activeLot?.code || 'LOTE-AND-001'} - Variedad {activeLot?.variety || 'Hass'}
                  </Text>
                  <View style={styles.activeStatusBadge}>
                    <Text style={styles.activeStatusText}>
                      {activeLot?.status === 'ACTIVO' ? 'ACTIVO' : 'EN PRODUCCIÓN'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.lotMetaText}>
                  Parcela {activeParcel?.name || 'Chuspi Alta'} • {activeLot?.areaM2 ? `${(activeLot.areaM2 / 10000).toFixed(2)} Ha` : '0.5 Ha'} • {activeLot?.treeCount || 180} árboles
                </Text>
              </View>
            </View>

            {/* 2. Selector de Tipo de Labor (7 Labores) */}
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <View style={styles.flexRow}>
                  <MaterialIcons name="engineering" size={18} color={Colors.primary} style={{ marginRight: 6 }} />
                  <Text style={styles.cardCategoryLabel}>TIPO DE LABOR AGRONÓMICA</Text>
                </View>
              </View>

              <View style={styles.laborsGrid}>
                {LABOR_ITEMS.map((item) => {
                  const isSelected = activityType === item.key;
                  return (
                    <TouchableOpacity
                      key={item.key}
                      style={[
                        styles.laborCard,
                        isSelected && styles.laborCardSelected,
                      ]}
                      onPress={() => setActivityType(item.key)}
                      activeOpacity={0.8}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      accessibilityLabel={`Labor ${item.label}. ${item.sub}`}
                    >
                      <View style={styles.laborCardTop}>
                        <MaterialIcons
                          name={item.icon}
                          size={20}
                          color={isSelected ? Colors.primary : Colors.onSurfaceVariant}
                        />
                        {isSelected && <MaterialIcons name="check-circle" size={16} color={Colors.primary} />}
                      </View>
                      <Text style={[styles.laborCardName, isSelected && styles.laborCardNameSelected]}>
                        {item.label}
                      </Text>
                      <Text style={styles.laborCardSub} numberOfLines={1}>
                        {item.sub}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* 3. Formularios Dinámicos por Tipo de Labor */}

            {/* CASO A: COSECHA */}
            {activityType === 'COSECHA' && (
              <View style={styles.card}>
                <View style={styles.cardHeaderRowBorder}>
                  <View style={styles.flexRow}>
                    <MaterialIcons name="shopping-basket" size={18} color={Colors.primary} style={{ marginRight: 6 }} />
                    <Text style={styles.cardTitle}>Control de Cosecha y Materia Seca</Text>
                  </View>
                  <View style={styles.normaBadge}>
                    <Text style={styles.normaBadgeText}>SENASA / RN-03</Text>
                  </View>
                </View>

                {/* Materia Seca % */}
                <View style={styles.fieldBlock}>
                  <View style={styles.flexRowBetween}>
                    <Text style={styles.inputLabel}>MATERIA SECA (% MS)</Text>
                    <View
                      style={[
                        styles.exportStatusBadge,
                        isDryMatterExportPass ? styles.exportPassBadge : styles.exportWarnBadge,
                      ]}
                    >
                      <MaterialIcons
                        name={isDryMatterExportPass ? 'check' : 'schedule'}
                        size={12}
                        color={isDryMatterExportPass ? Colors.primary : Colors.tertiary}
                        style={{ marginRight: 3 }}
                      />
                      <Text
                        style={[
                          styles.exportStatusText,
                          { color: isDryMatterExportPass ? Colors.primary : Colors.tertiary },
                        ]}
                      >
                        {isDryMatterExportPass ? 'Apto Exportación (≥ 21.5%)' : 'Destino Nacional (< 21.5%)'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.dryMatterDisplayRow}>
                    <Text style={styles.dryMatterBigNumber}>{dryMatter}%</Text>
                    <View style={styles.presetsRow}>
                      {['21.5', '22.5', '23.4', '24.0'].map((val) => (
                        <TouchableOpacity
                          key={val}
                          style={[styles.presetChip, dryMatter === val && styles.presetChipActive]}
                          onPress={() => setDryMatter(val)}
                        >
                          <Text style={[styles.presetChipText, dryMatter === val && styles.presetChipTextActive]}>
                            {val}%
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  {/* Barra de progreso de Materia Seca */}
                  <View style={styles.gaugeContainer}>
                    <View style={styles.gaugeTrack}>
                      <View style={styles.gaugeMinThresholdMarker} />
                      <View
                        style={[
                          styles.gaugeFill,
                          { width: `${Math.min(100, Math.max(10, ((Number(dryMatter) - 18) / 8) * 100))}%` },
                        ]}
                      />
                    </View>
                    <View style={styles.gaugeLabelsRow}>
                      <Text style={styles.gaugeLabelText}>18.0% Base</Text>
                      <Text style={styles.gaugeLabelMin}>21.5% Mínimo Legal</Text>
                      <Text style={styles.gaugeLabelIdeal}>26.0% Óptimo</Text>
                    </View>
                  </View>
                </View>

                {/* Conteo de Jabas */}
                <View style={styles.fieldBlock}>
                  <View style={styles.flexRowBetween}>
                    <Text style={styles.inputLabel}>JABAS COSECHADAS (1 JABA ≈ 20 KG)</Text>
                    <Text style={styles.estimatedKgLabel}>~{estimatedKg} kg estimados</Text>
                  </View>

                  <View style={styles.cratesDisplayBox}>
                    <Text style={styles.cratesCountLarge}>{cratesCount}</Text>
                    <Text style={styles.cratesUnitText}>jabas de campo</Text>
                  </View>

                  <View style={styles.stepperButtonsRow}>
                    <TouchableOpacity
                      style={styles.stepperBtn}
                      onPress={() => adjustCrates(-1)}
                      accessibilityLabel="Disminuir una jaba"
                    >
                      <Text style={styles.stepperBtnText}>-1</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.stepperBtn, styles.stepperBtnPrimary]}
                      onPress={() => adjustCrates(1)}
                      accessibilityLabel="Aumentar una jaba"
                    >
                      <Text style={[styles.stepperBtnText, styles.stepperBtnTextPrimary]}>+1 Jaba</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.stepperBtn}
                      onPress={() => adjustCrates(5)}
                      accessibilityLabel="Aumentar cinco jabas"
                    >
                      <Text style={styles.stepperBtnText}>+5</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.stepperBtn}
                      onPress={() => adjustCrates(10)}
                      accessibilityLabel="Aumentar diez jabas"
                    >
                      <Text style={styles.stepperBtnText}>+10</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Calibre Predominante */}
                <View style={styles.fieldBlock}>
                  <Text style={styles.inputLabel}>CALIBRE PREDOMINANTE</Text>
                  <View style={styles.presetsRow}>
                    {['Calibre 12-14', 'Calibre 14-16', 'Calibre 18-20', 'Descarte'].map((c) => (
                      <TouchableOpacity
                        key={c}
                        style={[styles.presetChip, caliber === c && styles.presetChipActive]}
                        onPress={() => setCaliber(c)}
                      >
                        <Text style={[styles.presetChipText, caliber === c && styles.presetChipTextActive]}>
                          {c}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {/* Destino de Cosecha */}
                <View style={styles.fieldBlock}>
                  <Text style={styles.inputLabel}>DESTINO COMERCIAL</Text>
                  <View style={styles.presetsRow}>
                    {(['EXPORTACION', 'NACIONAL', 'AGROINDUSTRIA'] as const).map((dest) => (
                      <TouchableOpacity
                        key={dest}
                        style={[styles.presetChip, harvestDestiny === dest && styles.presetChipActive]}
                        onPress={() => setHarvestDestiny(dest)}
                      >
                        <Text style={[styles.presetChipText, harvestDestiny === dest && styles.presetChipTextActive]}>
                          {dest}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </View>
            )}

            {/* CASO B: RIEGO */}
            {activityType === 'RIEGO' && (
              <View style={styles.card}>
                <View style={styles.cardHeaderRowBorder}>
                  <View style={styles.flexRow}>
                    <MaterialIcons name="water-drop" size={18} color={Colors.primary} style={{ marginRight: 6 }} />
                    <Text style={styles.cardTitle}>Parámetros de Riego</Text>
                  </View>
                </View>

                <View style={styles.formFieldsGap}>
                  <View>
                    <Text style={styles.inputLabel}>MÉTODO DE RIEGO</Text>
                    <View style={styles.presetsRow}>
                      {(['GOTEO', 'GRAVEDAD', 'ASPERSION'] as const).map((m) => (
                        <TouchableOpacity
                          key={m}
                          style={[styles.presetChip, irrigationMethod === m && styles.presetChipActive]}
                          onPress={() => setIrrigationMethod(m)}
                        >
                          <Text style={[styles.presetChipText, irrigationMethod === m && styles.presetChipTextActive]}>
                            {m}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  <View style={styles.twoColInputs}>
                    <View style={styles.flex1}>
                      <Text style={styles.inputLabel}>DURACIÓN (HORAS)</Text>
                      <TextInput
                        style={styles.textInputBox}
                        keyboardType="numeric"
                        value={durationHours}
                        onChangeText={setDurationHours}
                      />
                    </View>
                    <View style={styles.flex1}>
                      <Text style={styles.inputLabel}>VOLUMEN (M³)</Text>
                      <TextInput
                        style={styles.textInputBox}
                        keyboardType="numeric"
                        value={volumeM3}
                        onChangeText={setVolumeM3}
                      />
                    </View>
                  </View>

                  <View>
                    <Text style={styles.inputLabel}>FUENTE DE AGUA</Text>
                    <TextInput
                      style={styles.textInputBox}
                      value={waterSource}
                      onChangeText={setWaterSource}
                      placeholder="Canal o reservorio"
                      placeholderTextColor={Colors.outline}
                    />
                  </View>
                </View>
              </View>
            )}

            {/* CASO C: FERTILIZACIÓN */}
            {activityType === 'FERTILIZACION' && (
              <View style={styles.card}>
                <View style={styles.cardHeaderRowBorder}>
                  <View style={styles.flexRow}>
                    <MaterialIcons name="eco" size={18} color={Colors.primary} style={{ marginRight: 6 }} />
                    <Text style={styles.cardTitle}>Fertilización y Nutrición</Text>
                  </View>
                </View>

                <View style={styles.formFieldsGap}>
                  <View>
                    <Text style={styles.inputLabel}>TIPO DE FERTILIZANTE</Text>
                    <View style={styles.presetsRow}>
                      {(['ORGANICO', 'QUIMICO', 'FOLIARES'] as const).map((t) => (
                        <TouchableOpacity
                          key={t}
                          style={[styles.presetChip, fertilizerType === t && styles.presetChipActive]}
                          onPress={() => setFertilizerType(t)}
                        >
                          <Text style={[styles.presetChipText, fertilizerType === t && styles.presetChipTextActive]}>
                            {t}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  <View>
                    <Text style={styles.inputLabel}>PRODUCTO O INSUMO</Text>
                    <TextInput
                      style={styles.textInputBox}
                      value={fertilizerName}
                      onChangeText={setFertilizerName}
                      placeholder="Ej: Biol Enriquecido, Guano de las Islas"
                      placeholderTextColor={Colors.outline}
                    />
                  </View>

                  <View style={styles.twoColInputs}>
                    <View style={styles.flex1}>
                      <Text style={styles.inputLabel}>DOSIS TOTAL (KG)</Text>
                      <TextInput
                        style={styles.textInputBox}
                        keyboardType="numeric"
                        value={doseKg}
                        onChangeText={setDoseKg}
                      />
                    </View>
                    <View style={styles.flex1}>
                      <Text style={styles.inputLabel}>MÉTODO</Text>
                      <View style={styles.presetsRow}>
                        {(['DRENCH', 'FOLIAR', 'AL_SUELO'] as const).map((am) => (
                          <TouchableOpacity
                            key={am}
                            style={[styles.presetChipSmall, applicationMethod === am && styles.presetChipActive]}
                            onPress={() => setApplicationMethod(am)}
                          >
                            <Text style={[styles.presetChipText, applicationMethod === am && styles.presetChipTextActive]}>
                              {am}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>
                  </View>
                </View>
              </View>
            )}

            {/* CASO D: PODA */}
            {activityType === 'PODA' && (
              <View style={styles.card}>
                <View style={styles.cardHeaderRowBorder}>
                  <View style={styles.flexRow}>
                    <MaterialIcons name="content-cut" size={18} color={Colors.primary} style={{ marginRight: 6 }} />
                    <Text style={styles.cardTitle}>Manejo de Poda</Text>
                  </View>
                </View>

                <View style={styles.formFieldsGap}>
                  <View>
                    <Text style={styles.inputLabel}>TIPO DE PODA</Text>
                    <View style={styles.presetsRow}>
                      {(['FORMACION', 'MANTENIMIENTO', 'SANITARIA', 'REJUVENECIMIENTO'] as const).map((p) => (
                        <TouchableOpacity
                          key={p}
                          style={[styles.presetChipSmall, pruningType === p && styles.presetChipActive]}
                          onPress={() => setPruningType(p)}
                        >
                          <Text style={[styles.presetChipText, pruningType === p && styles.presetChipTextActive]}>
                            {p}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  <View style={styles.switchRow}>
                    <View style={styles.flex1}>
                      <Text style={styles.switchLabel}>Herramientas Desinfectadas</Text>
                      <Text style={styles.switchSub}>Alcohol al 70% o hipoclorito entre arboles</Text>
                    </View>
                    <Switch
                      value={toolsDisinfected}
                      onValueChange={setToolsDisinfected}
                      trackColor={{ true: Colors.primary, false: Colors.surfaceVariant }}
                    />
                  </View>

                  <View style={styles.switchRow}>
                    <View style={styles.flex1}>
                      <Text style={styles.switchLabel}>Restos y Cortes Sellados</Text>
                      <Text style={styles.switchSub}>Pasta bordelesa o sellador fungico</Text>
                    </View>
                    <Switch
                      value={wasteTreated}
                      onValueChange={setWasteTreated}
                      trackColor={{ true: Colors.primary, false: Colors.surfaceVariant }}
                    />
                  </View>
                </View>
              </View>
            )}

            {/* CASO E: SANIDAD */}
            {activityType === 'SANIDAD' && (
              <View style={styles.card}>
                <View style={styles.cardHeaderRowBorder}>
                  <View style={styles.flexRow}>
                    <MaterialIcons name="pest-control" size={18} color={Colors.primary} style={{ marginRight: 6 }} />
                    <Text style={styles.cardTitle}>Control Fitosanitario</Text>
                  </View>
                </View>

                <View style={styles.formFieldsGap}>
                  <View>
                    <Text style={styles.inputLabel}>PLAGA O ENFERMEDAD OBJETIVO</Text>
                    <View style={styles.presetsRow}>
                      {['Trips', 'Arañita roja', 'Queresa', 'Antracnosis', 'Phytophthora'].map((pl) => (
                        <TouchableOpacity
                          key={pl}
                          style={[styles.presetChipSmall, targetPest === pl && styles.presetChipActive]}
                          onPress={() => setTargetPest(pl)}
                        >
                          <Text style={[styles.presetChipText, targetPest === pl && styles.presetChipTextActive]}>
                            {pl}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  <View style={styles.twoColInputs}>
                    <View style={styles.flex1}>
                      <Text style={styles.inputLabel}>PRODUCTO</Text>
                      <TextInput
                        style={styles.textInputBox}
                        value={productName}
                        onChangeText={setProductName}
                        placeholder="Nombre comercial"
                        placeholderTextColor={Colors.outline}
                      />
                    </View>
                    <View style={styles.flex1}>
                      <Text style={styles.inputLabel}>INGREDIENTE ACTIVO</Text>
                      <TextInput
                        style={styles.textInputBox}
                        value={activeIngredient}
                        onChangeText={setActiveIngredient}
                        placeholder="Ingrediente activo"
                        placeholderTextColor={Colors.outline}
                      />
                    </View>
                  </View>

                  <View style={styles.twoColInputs}>
                    <View style={styles.flex1}>
                      <Text style={styles.inputLabel}>DOSIS POR CILINDRO</Text>
                      <TextInput
                        style={styles.textInputBox}
                        value={dosePerCylinder}
                        onChangeText={setDosePerCylinder}
                      />
                    </View>
                    <View style={styles.flex1}>
                      <Text style={styles.inputLabel}>CARENCIA (DÍAS LMR)</Text>
                      <TextInput
                        style={styles.textInputBox}
                        keyboardType="numeric"
                        value={waitingPeriodDays}
                        onChangeText={setWaitingPeriodDays}
                      />
                    </View>
                  </View>
                </View>
              </View>
            )}

            {/* CASO F: POSTCOSECHA */}
            {activityType === 'POSTCOSECHA' && (
              <View style={styles.card}>
                <View style={styles.cardHeaderRowBorder}>
                  <View style={styles.flexRow}>
                    <MaterialIcons name="inventory-2" size={18} color={Colors.primary} style={{ marginRight: 6 }} />
                    <Text style={styles.cardTitle}>Manejo Postcosecha y Empaque</Text>
                  </View>
                </View>

                <View style={styles.formFieldsGap}>
                  <View>
                    <Text style={styles.inputLabel}>CÓDIGO DE LOTE DE EMPAQUE</Text>
                    <TextInput
                      style={styles.textInputBox}
                      value={packagingBatch}
                      onChangeText={setPackagingBatch}
                    />
                  </View>

                  <View style={styles.twoColInputs}>
                    <View style={styles.flex1}>
                      <Text style={styles.inputLabel}>TEMPERATURA CÁMARA (°C)</Text>
                      <TextInput
                        style={styles.textInputBox}
                        keyboardType="numeric"
                        value={temperatureCelsius}
                        onChangeText={setTemperatureCelsius}
                      />
                    </View>
                    <View style={styles.flex1}>
                      <Text style={styles.inputLabel}>DÍAS DE ACOPIO</Text>
                      <TextInput
                        style={styles.textInputBox}
                        keyboardType="numeric"
                        value={storageDays}
                        onChangeText={setStorageDays}
                      />
                    </View>
                  </View>

                  <View style={styles.switchRow}>
                    <View style={styles.flex1}>
                      <Text style={styles.switchLabel}>Lavado y Desinfección</Text>
                      <Text style={styles.switchSub}>Agua tratada con ozono o hipoclorito</Text>
                    </View>
                    <Switch
                      value={washDisinfection}
                      onValueChange={setWashDisinfection}
                      trackColor={{ true: Colors.primary, false: Colors.surfaceVariant }}
                    />
                  </View>
                </View>
              </View>
            )}

            {/* CASO G: INSUMOS */}
            {activityType === 'APLICACION_INSUMOS' && (
              <View style={styles.card}>
                <View style={styles.cardHeaderRowBorder}>
                  <View style={styles.flexRow}>
                    <MaterialIcons name="science" size={18} color={Colors.primary} style={{ marginRight: 6 }} />
                    <Text style={styles.cardTitle}>Enmiendas y Bioestimulantes</Text>
                  </View>
                </View>

                <View style={styles.formFieldsGap}>
                  <View>
                    <Text style={styles.inputLabel}>TIPO DE INSUMO</Text>
                    <View style={styles.presetsRow}>
                      {(['ENMIENDA_SUELO', 'BIOESTIMULANTE', 'REGULADOR_CRECIMIENTO'] as const).map((t) => (
                        <TouchableOpacity
                          key={t}
                          style={[styles.presetChipSmall, insumoType === t && styles.presetChipActive]}
                          onPress={() => setInsumoType(t)}
                        >
                          <Text style={[styles.presetChipText, insumoType === t && styles.presetChipTextActive]}>
                            {t}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  <View style={styles.twoColInputs}>
                    <View style={styles.flex1}>
                      <Text style={styles.inputLabel}>PRODUCTO</Text>
                      <TextInput
                        style={styles.textInputBox}
                        value={insumoName}
                        onChangeText={setInsumoName}
                      />
                    </View>
                    <View style={styles.flex1}>
                      <Text style={styles.inputLabel}>DOSIS TOTAL</Text>
                      <TextInput
                        style={styles.textInputBox}
                        value={doseTotal}
                        onChangeText={setDoseTotal}
                      />
                    </View>
                  </View>

                  <View>
                    <Text style={styles.inputLabel}>PROPÓSITO AGRONÓMICO</Text>
                    <TextInput
                      style={styles.textInputBox}
                      value={agronomicPurpose}
                      onChangeText={setAgronomicPurpose}
                    />
                  </View>
                </View>
              </View>
            )}
          </View>

          {/* ======================================================= */}
          {/* COLUMNA 2 (En Movil: Apilado | En Escritorio: Derecha)   */}
          {/* ======================================================= */}
          <View style={[styles.columnWrapper, isDesktop && styles.columnRightDesktop]}>
            {/* 4. Temporalidad y Productor Titular */}
            <View style={styles.card}>
              <View style={styles.cardHeaderRowBorder}>
                <View style={styles.flexRow}>
                  <MaterialIcons name="calendar-month" size={18} color={Colors.primary} style={{ marginRight: 6 }} />
                  <Text style={styles.cardTitle}>Fecha y Responsable</Text>
                </View>
              </View>

              <View style={styles.formFieldsGap}>
                <View>
                  <Text style={styles.inputLabel}>FECHA DE LA LABOR (AMERICA/LIMA)</Text>
                  <View style={styles.timestampBox}>
                    <View style={styles.flexRow}>
                      <MaterialIcons name="schedule" size={18} color={Colors.secondary} style={{ marginRight: 6 }} />
                      <Text style={styles.timestampText}>{date}</Text>
                    </View>
                    <View style={styles.validDateBadge}>
                      <Text style={styles.validDateBadgeText}>RN-02 VÁLIDA</Text>
                    </View>
                  </View>
                </View>

                <View>
                  <Text style={styles.inputLabel}>PRODUCTOR TITULAR</Text>
                  <View style={styles.operatorBox}>
                    <UserAvatar
                      name={activeProducer?.fullName || snapshot?.me?.name || 'Productor'}
                      size={40}
                      role="productor"
                      showOnlinePip={false}
                    />
                    <View style={styles.operatorTextContainer}>
                      <Text style={styles.operatorName}>
                        {activeProducer?.fullName || snapshot?.me?.name || 'Productor Titular'}
                      </Text>
                      <Text style={styles.operatorSub}>
                        DNI: {activeProducer?.dni || snapshot?.me?.dni || '---'} • {activeProducer?.community || 'Andarapa'}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            </View>

            {/* 5. Evidencia Fotográfica */}
            <View style={styles.card}>
              <View style={styles.cardHeaderRowBorder}>
                <View style={styles.flexRow}>
                  <MaterialIcons name="photo-camera" size={18} color={Colors.primary} style={{ marginRight: 6 }} />
                  <Text style={styles.cardTitle}>Evidencia Fotográfica (Opcional)</Text>
                </View>
              </View>

              <View style={styles.photoContainer}>
                {inspectPhoto && !photoError ? (
                  <>
                    <View style={styles.photoWrapper}>
                      <Image
                        source={{ uri: inspectPhoto.localUri }}
                        style={styles.photoImg}
                        resizeMode="cover"
                        onError={() => setPhotoError(true)}
                      />
                      <View style={styles.photoActionsOverlay}>
                        <TouchableOpacity
                          style={styles.photoInspectBtn}
                          activeOpacity={0.8}
                          onPress={() => setInspectModalVisible(true)}
                          accessibilityRole="button"
                          accessibilityLabel="Inspeccionar foto capturada"
                        >
                          <MaterialIcons name="zoom-in" size={18} color="#FFFFFF" style={{ marginRight: 4 }} />
                          <Text style={styles.photoInspectBtnText}>Ver</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.photoDeleteBtn}
                          activeOpacity={0.8}
                          onPress={() => removePhoto(inspectPhoto.id)}
                          accessibilityRole="button"
                          accessibilityLabel={`Eliminar foto ${photos.indexOf(inspectPhoto) + 1} de ${photos.length}`}
                        >
                          <MaterialIcons name="delete" size={18} color={Colors.error} style={{ marginRight: 4 }} />
                          <Text style={styles.photoDeleteBtnText}>Quitar</Text>
                        </TouchableOpacity>
                      </View>
                      {photos.length > 1 && (
                        <View style={styles.photoCountBadge}>
                          <Text style={styles.photoCountBadgeText}>
                            {photos.indexOf(inspectPhoto) + 1} / {photos.length}
                          </Text>
                        </View>
                      )}
                    </View>

                    {photos.length > 1 && (
                      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.thumbnailsRow}>
                        {photos.map((p, index) => (
                          <TouchableOpacity
                            key={p.id}
                            style={[styles.thumbnailBox, p.id === inspectPhoto.id && styles.thumbnailBoxActive]}
                            onPress={() => setInspectIndex(index)}
                            accessibilityRole="button"
                            accessibilityLabel={`Ver foto ${index + 1}`}
                          >
                            <Image source={{ uri: p.localUri }} style={styles.thumbnailImg} resizeMode="cover" />
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    )}
                  </>
                ) : (
                  <View style={styles.photoEmptyCard}>
                    <MaterialIcons
                      name={photoError ? 'broken-image' : 'add-a-photo'}
                      size={28}
                      color={photoError ? Colors.error : Colors.primary}
                    />
                    <Text style={styles.photoEmptyTitle}>
                      {photoError ? 'Error al cargar imagen' : 'Sin Foto Adjunta'}
                    </Text>
                    <Text style={styles.photoEmptySub}>
                      {photoError
                        ? 'Reintente capturar la foto con la camara de campo.'
                        : `Registro de evidencia visual para auditoria tecnica (hasta ${MAX_EVIDENCE_PHOTOS} fotos).`}
                    </Text>
                    <View style={styles.photoActionsRow}>
                      <TouchableOpacity
                        style={styles.photoCaptureActionBtn}
                        activeOpacity={0.85}
                        onPress={handleLaunchCamera}
                        accessibilityRole="button"
                        accessibilityLabel="Capturar Foto Testigo con la Camara"
                      >
                        <MaterialIcons name="camera-alt" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
                        <Text style={styles.photoCaptureActionBtnText}>
                          {photoError ? 'Reintentar Captura' : 'Cámara'}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.photoGalleryBtn}
                        activeOpacity={0.85}
                        onPress={handlePickFromGallery}
                        accessibilityRole="button"
                        accessibilityLabel="Adjuntar Evidencia desde la Galeria"
                      >
                        <MaterialIcons name="photo-library" size={18} color={Colors.primary} style={{ marginRight: 6 }} />
                        <Text style={styles.photoGalleryBtnText}>Galería</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </View>

              {/* Georreferencia de Parcela */}
              <View style={styles.parcelGeoRow}>
                <MaterialIcons name="pin-drop" size={14} color={Colors.primary} style={{ marginRight: 4 }} />
                <Text style={styles.parcelGeoText}>
                  Ubicación Parcela: {activeParcel?.latitude ? activeParcel.latitude.toFixed(4) : '-13.6214'}, {activeParcel?.longitude ? activeParcel.longitude.toFixed(4) : '-73.3421'}
                </Text>
              </View>
            </View>

            {/* 6. Acciones de Guardado */}
            <View style={styles.actionsContainer}>
              <TouchableOpacity
                style={styles.saveMainBtn}
                activeOpacity={0.85}
                onPress={() => handleSubmit(false)}
                accessibilityRole="button"
                accessibilityLabel="Guardar Labor en Cuaderno de Campo"
              >
                <MaterialIcons name="save" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
                <Text style={styles.saveMainBtnText}>Guardar Labor</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.saveAnotherBtn}
                activeOpacity={0.85}
                onPress={() => handleSubmit(true)}
                accessibilityRole="button"
                accessibilityLabel="Guardar y Registrar Otra Labor"
              >
                <MaterialIcons name="post-add" size={20} color={Colors.primary} style={{ marginRight: 8 }} />
                <Text style={styles.saveAnotherBtnText}>Guardar y Registrar Otra</Text>
              </TouchableOpacity>

              <Text style={styles.saveHelpText}>
                Guardado local instantaneo (0 ms de latencia). Se sincronizara automaticamente al detectar conexion.
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* MODAL 1: SELECTOR DE LOTE */}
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

      {/* MODAL 2: INSPECTOR DE EVIDENCIA */}
      <EvidenceInspectModal
        visible={inspectModalVisible}
        onClose={() => setInspectModalVisible(false)}
        evidence={currentInspectEvidence}
        lotCode={activeLot?.code || 'LOTE-AND-001'}
      />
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
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: 40,
    alignItems: 'center',
  },
  contentDesktop: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
  },
  canvas: {
    width: '100%',
    maxWidth: 600,
    gap: Spacing.md,
  },
  canvasDesktop: {
    maxWidth: 1200,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.lg,
  },
  columnWrapper: {
    width: '100%',
    gap: Spacing.md,
  },
  columnLeftDesktop: {
    flex: 1.15,
    gap: Spacing.md,
  },
  columnRightDesktop: {
    flex: 0.85,
    gap: Spacing.md,
  },

  // Screen header
  screenHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pageTitle: {
    ...Typography.headlineLg,
    fontFamily: Fonts.heading,
    color: Colors.ink,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  pageSubtitle: {
    ...Typography.bodySmall,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
  },
  altitudeAnchorBox: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    alignItems: 'flex-end',
  },
  altitudeAnchorLabel: {
    ...Typography.labelMicro,
    color: Colors.primary,
    fontWeight: '800',
  },
  altitudeAnchorValue: {
    ...Typography.labelNumeric,
    fontFamily: Fonts.mono,
    color: Colors.primaryDark,
    fontWeight: '800',
  },

  // Errors
  errorAlertCard: {
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1,
    borderColor: Colors.danger,
    borderRadius: Radius.DEFAULT,
    padding: Spacing.sm,
  },
  errorAlertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  errorAlertTitle: {
    ...Typography.labelMicro,
    color: Colors.danger,
    fontWeight: '800',
  },
  errorAlertBody: {
    ...Typography.bodySmall,
    fontFamily: Fonts.body,
    color: Colors.danger,
    fontWeight: '600',
  },

  // Cards
  card: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    ...Shadows.tactile1,
    gap: Spacing.sm,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardHeaderRowBorder: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingBottom: Spacing.xs,
  },
  cardCategoryLabel: {
    ...Typography.labelMicro,
    color: Colors.primary,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  cardTitle: {
    ...Typography.titleSmall,
    fontFamily: Fonts.heading,
    color: Colors.ink,
    fontWeight: '800',
  },

  // Lot Selector Card
  changeLotBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  changeLotBtnText: {
    ...Typography.labelMicro,
    color: Colors.primary,
    fontWeight: '800',
  },
  lotInfoBox: {
    backgroundColor: Colors.surfaceContainerLow,
    padding: Spacing.sm,
    borderRadius: Radius.DEFAULT,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 2,
  },
  lotInfoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lotTitle: {
    ...Typography.titleSmall,
    fontFamily: Fonts.heading,
    color: Colors.ink,
    fontWeight: '800',
  },
  activeStatusBadge: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
  },
  activeStatusText: {
    ...Typography.labelMicro,
    color: Colors.primary,
    fontWeight: '800',
  },
  lotMetaText: {
    ...Typography.bodySmall,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
  },

  // Labors Grid
  laborsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  laborCard: {
    flexBasis: '48%',
    flexGrow: 1,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.DEFAULT,
    padding: 10,
    minHeight: 68,
    justifyContent: 'space-between',
  },
  laborCardSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
    borderWidth: 2,
  },
  laborCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  laborCardName: {
    ...Typography.labelMedium,
    color: Colors.ink,
    fontWeight: '700',
  },
  laborCardNameSelected: {
    color: Colors.primaryDark,
    fontWeight: '800',
  },
  laborCardSub: {
    ...Typography.labelMicro,
    color: Colors.textSecondary,
  },

  // Badges
  normaBadge: {
    backgroundColor: Colors.surfaceContainerHigh,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
  },
  normaBadgeText: {
    ...Typography.labelMicro,
    color: Colors.textSecondary,
    fontWeight: '700',
  },

  // Field blocks & inputs
  fieldBlock: {
    gap: 6,
  },
  inputLabel: {
    ...Typography.labelMicro,
    color: Colors.textSecondary,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  exportStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
  },
  exportPassBadge: {
    backgroundColor: Colors.primaryLight,
  },
  exportWarnBadge: {
    backgroundColor: Colors.warningSoft,
  },
  exportStatusText: {
    ...Typography.labelMicro,
    fontWeight: '800',
  },
  dryMatterDisplayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dryMatterBigNumber: {
    fontSize: 28,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    color: Colors.primary,
  },
  gaugeContainer: {
    gap: 4,
  },
  gaugeTrack: {
    height: 8,
    backgroundColor: Colors.surfaceContainerHighest,
    borderRadius: 4,
    overflow: 'hidden',
    position: 'relative',
  },
  gaugeFill: {
    height: '100%',
    backgroundColor: Colors.primary,
  },
  gaugeMinThresholdMarker: {
    position: 'absolute',
    left: '43.75%',
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: Colors.error,
    zIndex: 2,
  },
  gaugeLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  gaugeLabelText: {
    ...Typography.labelMicro,
    color: Colors.textMuted,
  },
  gaugeLabelMin: {
    ...Typography.labelMicro,
    color: Colors.error,
    fontWeight: '700',
  },
  gaugeLabelIdeal: {
    ...Typography.labelMicro,
    color: Colors.primary,
    fontWeight: '700',
  },

  // Presets
  presetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  presetChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  presetChipSmall: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  presetChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  presetChipText: {
    ...Typography.labelMicro,
    color: Colors.ink,
    fontWeight: '700',
  },
  presetChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },

  // Crates
  estimatedKgLabel: {
    ...Typography.labelMicro,
    color: Colors.primary,
    fontWeight: '700',
  },
  cratesDisplayBox: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    backgroundColor: Colors.surfaceContainerLow,
    padding: Spacing.sm,
    borderRadius: Radius.DEFAULT,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cratesCountLarge: {
    fontSize: 24,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    color: Colors.ink,
  },
  cratesUnitText: {
    ...Typography.bodySmall,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
  },
  stepperButtonsRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  stepperBtn: {
    flex: 1,
    minHeight: 46,
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: Radius.sm,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  stepperBtnPrimary: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  stepperBtnText: {
    ...Typography.labelMedium,
    color: Colors.ink,
    fontWeight: '700',
  },
  stepperBtnTextPrimary: {
    color: '#FFFFFF',
    fontWeight: '800',
  },

  // Form inputs
  formFieldsGap: {
    gap: Spacing.sm,
  },
  twoColInputs: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  textInputBox: {
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: Fonts.body,
    color: Colors.ink,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainerLow,
    padding: Spacing.sm,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  switchLabel: {
    ...Typography.labelMedium,
    color: Colors.ink,
    fontWeight: '700',
  },
  switchSub: {
    ...Typography.labelMicro,
    color: Colors.textSecondary,
  },

  // Timestamp & Operator
  timestampBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainerLow,
    padding: 10,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  timestampText: {
    ...Typography.labelMedium,
    fontFamily: Fonts.mono,
    color: Colors.ink,
    fontWeight: '700',
  },
  validDateBadge: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
  },
  validDateBadgeText: {
    ...Typography.labelMicro,
    color: Colors.primaryDark,
    fontWeight: '800',
  },
  operatorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainerLow,
    padding: 10,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  operatorTextContainer: {
    flex: 1,
  },
  operatorName: {
    ...Typography.titleSmall,
    fontFamily: Fonts.heading,
    color: Colors.ink,
    fontWeight: '800',
  },
  operatorSub: {
    ...Typography.labelMicro,
    color: Colors.textSecondary,
  },

  // Photo
  photoContainer: {
    borderRadius: Radius.DEFAULT,
    overflow: 'hidden',
  },
  photoWrapper: {
    width: '100%',
    height: 180,
    position: 'relative',
    borderRadius: Radius.DEFAULT,
    overflow: 'hidden',
  },
  photoImg: {
    width: '100%',
    height: '100%',
  },
  photoActionsOverlay: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    flexDirection: 'row',
    gap: 8,
  },
  photoInspectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.sm,
  },
  photoInspectBtnText: {
    ...Typography.labelMicro,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  photoDeleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.95)',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: Radius.sm,
  },
  photoDeleteBtnText: {
    ...Typography.labelMicro,
    color: Colors.error,
    fontWeight: '700',
  },
  photoEmptyCard: {
    minHeight: 110,
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderStyle: 'dashed',
    borderRadius: Radius.DEFAULT,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.sm,
    gap: 4,
  },
  photoEmptyTitle: {
    ...Typography.labelMedium,
    color: Colors.ink,
    fontWeight: '700',
  },
  photoEmptySub: {
    ...Typography.labelMicro,
    color: Colors.textSecondary,
    textAlign: 'center',
    maxWidth: 240,
  },
  photoCaptureActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderRadius: Radius.sm,
    marginTop: 4,
    minHeight: 44,
  },
  photoCaptureActionBtnText: {
    ...Typography.labelMedium,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  photoActionsRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
    marginTop: 4,
  },
  photoGalleryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primary,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderRadius: Radius.sm,
    marginTop: 4,
    minHeight: 44,
  },
  photoGalleryBtnText: {
    ...Typography.labelMedium,
    color: Colors.primary,
    fontWeight: '700',
  },
  photoCountBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(6, 32, 17, 0.75)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.xs,
  },
  photoCountBadgeText: {
    ...Typography.labelMicro,
    color: '#FFFFFF',
    fontWeight: '800',
  },
  thumbnailsRow: {
    flexDirection: 'row',
    marginTop: Spacing.xs,
  },
  thumbnailBox: {
    width: 56,
    height: 56,
    borderRadius: Radius.sm,
    overflow: 'hidden',
    marginRight: Spacing.xs,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  thumbnailBoxActive: {
    borderColor: Colors.primary,
  },
  thumbnailImg: {
    width: '100%',
    height: '100%',
  },
  parcelGeoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 2,
  },
  parcelGeoText: {
    ...Typography.labelMicro,
    color: Colors.textMuted,
    fontFamily: Fonts.mono,
  },

  // Actions
  actionsContainer: {
    gap: Spacing.sm,
  },
  saveMainBtn: {
    minHeight: 54,
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.tactile2,
  },
  saveMainBtnText: {
    ...Typography.titleSmall,
    fontFamily: Fonts.heading,
    color: '#FFFFFF',
    fontWeight: '800',
  },
  saveAnotherBtn: {
    minHeight: 50,
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.md,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  saveAnotherBtnText: {
    ...Typography.labelMedium,
    fontFamily: Fonts.heading,
    color: Colors.primary,
    fontWeight: '800',
  },
  saveHelpText: {
    ...Typography.labelMicro,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 14,
  },

  // Layout utils
  flexRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  flexRowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  flex1: {
    flex: 1,
  },
});
