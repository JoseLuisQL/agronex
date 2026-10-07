// expo/app/(productor)/register-activity.tsx
// Cuaderno Digital de Campo - Registro Sencillo de Labores para el Productor
// Diseñado para agricultores de Andarapa: fácil de entender, botones táctiles gigantes, cero tecnicismos, cero emojis.
// Cumple con contratos oficiales de AGRONEX, reglas agronómicas (RN-02 fecha válida, RN-03 materia seca >= 21.5% exportación).

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Image,
  Platform,
  Modal,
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
import { FieldStepper } from '../../src/components/FieldStepper';
import { FieldChipGroup } from '../../src/components/FieldChipGroup';
import { SelectLotModal } from '../../src/components/modals/SelectLotModal';
import { EvidenceInspectModal } from '../../src/components/modals/EvidenceInspectModal';
import { LaborSuccessBadge } from '../../src/components/illustrations';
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

interface SimpleLaborOption {
  key: ActivityType;
  title: string;
  sub: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  color: string;
}

const SIMPLE_LABORS: SimpleLaborOption[] = [
  { key: 'COSECHA', title: 'Cosechar', sub: 'Anotar jabas cosechadas', icon: 'shopping-basket', color: '#A25700' },
  { key: 'RIEGO', title: 'Regar', sub: 'Horas y método de riego', icon: 'water-drop', color: '#1D5C7A' },
  { key: 'FERTILIZACION', title: 'Abonar / Biol', sub: 'Nutrición del árbol y suelo', icon: 'eco', color: '#1F6B43' },
  { key: 'PODA', title: 'Podar', sub: 'Limpieza de ramas secas', icon: 'content-cut', color: '#6B3FA0' },
  { key: 'SANIDAD', title: 'Curar Plagas', sub: 'Control de trips y queresas', icon: 'pest-control', color: '#B42318' },
  { key: 'POSTCOSECHA', title: 'Clasificar Fruta', sub: 'Selección y pesado de palta', icon: 'inventory-2', color: '#8A5A12' },
  { key: 'APLICACION_INSUMOS', title: 'Echar Insumo', sub: 'Foliares y bioestimulantes', icon: 'science', color: '#0D766E' },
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

  // Lote y Modales
  const [selectedLotId, setSelectedLotId] = useState(resolvedInitialLotId);
  const [isLotModalVisible, setIsLotModalVisible] = useState(false);
  const [inspectModalVisible, setInspectModalVisible] = useState(false);

  // Tipo de Labor Activa
  const [activityType, setActivityType] = useState<ActivityType>('COSECHA');
  const [date, setDate] = useState(getTodayLimaKey());
  const [photos, setPhotos] = useState<LocalEvidenceInput[]>([]);
  const [inspectIndex, setInspectIndex] = useState(0);
  const [photoError, setPhotoError] = useState(false);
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

  const dateOptions = [
    { key: todayLima, label: 'Hoy', subLabel: 'Labor de hoy' },
    { key: yesterdayLima, label: 'Ayer', subLabel: 'Realizada ayer' },
    { key: dayBeforeYesterdayLima, label: 'Anteayer', subLabel: 'Hace 2 días' },
  ];

  // 1. Cosecha (Valores amigables reales - 1 jaba inicial)
  const [cratesCount, setCratesCount] = useState(1);
  const [harvestDestiny, setHarvestDestiny] = useState<'EXPORTACION' | 'NACIONAL' | 'AGROINDUSTRIA'>('EXPORTACION');
  const [dryMatter, setDryMatter] = useState(23.4);
  const [caliber, setCaliber] = useState('Calibre 14-16');

  // Función de reinicio completo del formulario
  const resetForm = () => {
    setPhotos([]);
    setInspectIndex(0);
    setPhotoError(false);
    setErrorMsg(null);
    setDate(getTodayLimaKey());
    setCratesCount(1);
    setHarvestDestiny('EXPORTACION');
    setDryMatter(23.4);
    setDurationHours(2.0);
    setVolumeM3(15);
    setDoseKg(10);
    setFertilizerType('ORGANICO');
    setFertilizerName('Biol Enriquecido');
    setWaitingPeriodDays(14);
    setTemperatureCelsius(5.5);
    setStorageDays(3);
    setWashDisinfectionKey('SI');
  };

  // 2. Riego
  const [irrigationMethod, setIrrigationMethod] = useState<'GOTEO' | 'GRAVEDAD' | 'ASPERSION'>('GOTEO');
  const [durationHours, setDurationHours] = useState(2.5);
  const [volumeM3, setVolumeM3] = useState(18);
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
  const [packagingBatch] = useState('BATCH-2024-HASS-088');
  const [washDisinfectionKey, setWashDisinfectionKey] = useState('SI');
  const [temperatureCelsius, setTemperatureCelsius] = useState(5.5);
  const [storageDays, setStorageDays] = useState(3);

  // 7. Aplicación de Insumos
  const [insumoType, setInsumoType] = useState<'ENMIENDA_SUELO' | 'BIOESTIMULANTE' | 'REGULADOR_CRECIMIENTO'>('BIOESTIMULANTE');
  const [insumoName, setInsumoName] = useState('Extracto de Algas');
  const [doseTotal, setDoseTotal] = useState('2.5 L/ha');
  const [agronomicPurpose, setAgronomicPurpose] = useState('Estimular floración y cuajado del fruto');

  const activeLot = lots.find((l) => l.id === selectedLotId) || lots[0];
  const activeParcel = snapshot?.parcels?.find((p) => p.id === activeLot?.parcelId);
  const activeProducer =
    snapshot?.producers?.find((p) => p.id === activeLot?.producerId) ||
    snapshot?.producers?.find((p) => p.userId === snapshot?.me?.id);

  const estimatedKg = cratesCount * 20;
  const isDryMatterExportPass = dryMatter >= 21.5;

  // Estado del Modal de Éxito con Emblema de OpenDesign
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
    setPhotoError(false);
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

  const removePhoto = (id: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== id));
    setInspectIndex(0);
  };

  // Guardado de la Labor
  const handleSubmit = (registerAnother = false) => {
    setErrorMsg(null);

    // RN-02: No fechas futuras
    if (!validateNonFutureDate(date)) {
      const msg = 'La fecha no puede ser futura.';
      setErrorMsg(msg);
      toast.error('Fecha inválida', msg);
      return;
    }

    // RN-03: Control de materia seca para exportación
    if (activityType === 'COSECHA' && harvestDestiny === 'EXPORTACION' && dryMatter < 21.5) {
      const msg = 'Para exportar palta Hass, la materia seca debe ser de 21.5% o más. Si cosechó antes, elija "Mercado Nacional".';
      setErrorMsg(msg);
      toast.warning('Atención en Cosecha', msg);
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
          volumeM3,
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
          packagingBatch,
          washDisinfection: washDisinfectionKey === 'SI',
          temperatureCelsius,
          storageDays,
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
        summaryText = `${cratesCount} jabas cosechadas (~${estimatedKg} kg) con ${dryMatter}% de materia seca`;
        break;
      case 'RIEGO':
        summaryText = `${durationHours} horas de riego por ${irrigationMethod === 'GOTEO' ? 'goteo' : 'surco'}`;
        break;
      case 'FERTILIZACION':
        summaryText = `${doseKg} kg de ${fertilizerName}`;
        break;
      case 'PODA':
        summaryText = `Poda ${pruningType.toLowerCase()} en ${activeLot?.code || 'lote'}`;
        break;
      case 'SANIDAD':
        summaryText = `Control fitosanitario contra ${targetPest}`;
        break;
      case 'POSTCOSECHA':
        summaryText = `Clasificación y empaque de fruta`;
        break;
      case 'APLICACION_INSUMOS':
        summaryText = `Aplicación de ${insumoName}`;
        break;
      default:
        summaryText = `Labor de ${activityType} registrada`;
    }

    if (registerAnother) {
      toast.success('Trabajo Guardado', 'Se guardó en tu teléfono. Ya puedes anotar otro trabajo.');
      resetForm();
    } else {
      setSavedSuccessSummary(summaryText);
      setIsSuccessModalVisible(true);
    }
  };

  return (
    <View style={styles.screen}>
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
          <View style={styles.columnWrapper}>
            {/* Mensaje de Ayuda / Error Amigable */}
            {errorMsg ? (
              <View style={styles.alertCard} accessibilityRole="alert">
                <MaterialIcons name="info" size={22} color={Colors.tertiary} style={{ marginRight: 8 }} />
                <Text style={styles.alertText}>{errorMsg}</Text>
              </View>
            ) : null}

            {/* SECCIÓN 1: DÓNDE ESTÁS TRABAJANDO (Lote) */}
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeaderRow}>
                <View style={styles.stepBadge}>
                  <Text style={styles.stepBadgeText}>1</Text>
                </View>
                <Text style={styles.sectionTitle}>¿En qué lote trabajaste?</Text>
              </View>

              <View style={styles.lotBox}>
                <View style={styles.lotLeft}>
                  <MaterialIcons name="nature" size={24} color={Colors.primary} style={{ marginRight: 8 }} />
                  <View>
                    <Text style={styles.lotCode}>{activeLot?.code || 'LOTE-AND-001'}</Text>
                    <Text style={styles.lotSub}>
                      {activeParcel?.name || 'Sector Huaycco'} • Palto Hass
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.changeLotBtn}
                  onPress={() => setIsLotModalVisible(true)}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel="Cambiar de lote"
                >
                  <Text style={styles.changeLotBtnText}>Cambiar</Text>
                  <MaterialIcons name="swap-horiz" size={18} color={Colors.primary} />
                </TouchableOpacity>
              </View>

              {/* Selector de fecha de la labor (RN-02: No futuras en America/Lima) */}
              <View style={{ marginTop: Spacing.md }}>
                <FieldChipGroup
                  label="¿Cuándo realizaste esta labor?"
                  options={dateOptions}
                  selectedKey={date}
                  onSelect={(k) => setDate(k)}
                />
              </View>
            </View>

            {/* SECCIÓN 2: QUÉ TRABAJO HICISTE HOY */}
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeaderRow}>
                <View style={styles.stepBadge}>
                  <Text style={styles.stepBadgeText}>2</Text>
                </View>
                <Text style={styles.sectionTitle}>¿Qué trabajo hiciste hoy?</Text>
              </View>

              <View style={styles.laborsGrid}>
                {SIMPLE_LABORS.map((item) => {
                  const isSelected = activityType === item.key;
                  return (
                    <TouchableOpacity
                      key={item.key}
                      style={[styles.laborBtn, isSelected && styles.laborBtnSelected]}
                      onPress={() => setActivityType(item.key)}
                      activeOpacity={0.8}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      accessibilityLabel={item.title}
                    >
                      <View style={[styles.laborIconWrap, isSelected && styles.laborIconWrapSelected]}>
                        <MaterialIcons
                          name={item.icon}
                          size={24}
                          color={isSelected ? '#FFFFFF' : item.color}
                        />
                      </View>
                      <View style={styles.laborTextCol}>
                        <Text style={[styles.laborTitle, isSelected && styles.laborTitleSelected]}>
                          {item.title}
                        </Text>
                        <Text style={[styles.laborSub, isSelected && styles.laborSubSelected]}>
                          {item.sub}
                        </Text>
                      </View>
                      {isSelected ? (
                        <MaterialIcons name="check-circle" size={20} color={Colors.primary} />
                      ) : null}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* SECCIÓN 3: CUÁNTO Y CÓMO LO HICISTE */}
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeaderRow}>
                <View style={styles.stepBadge}>
                  <Text style={styles.stepBadgeText}>3</Text>
                </View>
                <Text style={styles.sectionTitle}>Detalles del trabajo</Text>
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
                    helperText={`Equivale a ~${estimatedKg} kilos de fruta`}
                  />

                  <FieldChipGroup
                    label="¿A dónde se llevará la fruta?"
                    options={[
                      { key: 'EXPORTACION', label: 'Para Exportar', subLabel: 'Fruta de calidad exterior', iconName: 'flight-takeoff' },
                      { key: 'NACIONAL', label: 'Mercado Local', subLabel: 'Venta en Andahuaylas o Lima', iconName: 'storefront' },
                      { key: 'AGROINDUSTRIA', label: 'Procesamiento', subLabel: 'Para pulpa o aceite', iconName: 'factory' },
                    ]}
                    selectedKey={harvestDestiny}
                    onSelect={(k) => setHarvestDestiny(k as any)}
                  />

                  {harvestDestiny === 'EXPORTACION' && (
                    <FieldStepper
                      label="Materia seca medida"
                      value={dryMatter}
                      onChange={setDryMatter}
                      unit="% MS"
                      min={18.0}
                      max={32.0}
                      step={0.1}
                      quickIncrements={[21.5, 22.5, 23.5]}
                      helperText={isDryMatterExportPass ? 'Apto para exportación (≥ 21.5%)' : 'Aún bajo (mínimo 21.5%)'}
                    />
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
                    helperText="Tiempo que corrió el agua"
                  />

                  <FieldChipGroup
                    label="¿Cómo regaste?"
                    options={[
                      { key: 'GOTEO', label: 'Por Goteo', subLabel: 'Mangueras con goteros', iconName: 'water-drop' },
                      { key: 'GRAVEDAD', label: 'Por Gravedad', subLabel: 'Pase por surco de tierra', iconName: 'waves' },
                      { key: 'ASPERSION', label: 'Por Aspersión', subLabel: 'Aspersores en alto', iconName: 'shower' },
                    ]}
                    selectedKey={irrigationMethod}
                    onSelect={(k) => setIrrigationMethod(k as any)}
                  />

                  <FieldChipGroup
                    label="¿De dónde vino el agua?"
                    columns={1}
                    options={[
                      { key: 'Canal Huaycco Alto', label: 'Canal Huaycco Alto', subLabel: 'Agua de quebrada' },
                      { key: 'Reservorio Comunal', label: 'Reservorio Comunal', subLabel: 'Tanque de la comunidad' },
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
                      { key: 'ORGANICO', label: 'Abono Natural', subLabel: 'Biol o compost de la chacra', iconName: 'eco' },
                      { key: 'FOLIARES', label: 'Foliar a la Hoja', subLabel: 'Fumigado a las hojas', iconName: 'nature' },
                      { key: 'QUIMICO', label: 'Fertilizante Mineral', subLabel: 'De bolsa o comercial', iconName: 'science' },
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
                      { key: 'Sulfato de Potasio', label: 'Sulfato de Potasio', subLabel: 'Para llenado de fruta' },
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
                  />

                  <FieldChipGroup
                    label="¿Cómo lo aplicaste?"
                    options={[
                      { key: 'DRENCH', label: 'Al pie del árbol (Drench)', subLabel: 'Directo al tronco' },
                      { key: 'AL_SUELO', label: 'Al suelo en corona', subLabel: 'Bajo la copa del árbol' },
                      { key: 'FOLIAR', label: 'Fumigado a las hojas', subLabel: 'Con mochila o bomba' },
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
                      { key: 'SANITARIA', label: 'Poda Sanitaria', subLabel: 'Cortar ramas secas, enfermas o rotas', iconName: 'healing' },
                      { key: 'FORMACION', label: 'Poda de Formación', subLabel: 'Guiar el crecimiento del árbol joven', iconName: 'nature-people' },
                      { key: 'MANTENIMIENTO', label: 'Poda de Luz y Mantenimiento', subLabel: 'Abrir el centro para que entre el sol', iconName: 'wb-sunny' },
                    ]}
                    selectedKey={pruningType}
                    onSelect={(k) => setPruningType(k as any)}
                  />

                  <FieldChipGroup
                    label="¿Desinfectaste las tijeras / serrucho?"
                    options={[
                      { key: 'SI', label: 'Sí, desinfectado', subLabel: 'Con alcohol o lejía', iconName: 'verified' },
                      { key: 'NO', label: 'No se desinfectó', subLabel: 'Uso directo', iconName: 'warning' },
                    ]}
                    selectedKey={toolsDisinfectedKey}
                    onSelect={setToolsDisinfectedKey}
                  />

                  <FieldChipGroup
                    label="¿Sellaste los cortes grandes?"
                    options={[
                      { key: 'SI', label: 'Sí, cortes sellados', subLabel: 'Pasta bordelesa o pintura', iconName: 'brush' },
                      { key: 'NO', label: 'Sin pasta selladora', subLabel: 'Corte expuesto', iconName: 'help-outline' },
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
                      { key: 'Trips', label: 'Trips', subLabel: 'Mancha la cáscara de la fruta' },
                      { key: 'Arañita roja', label: 'Arañita Roja', subLabel: 'Seca y amarillea las hojas' },
                      { key: 'Queresa', label: 'Queresa', subLabel: 'Escama en ramas y tronco' },
                      { key: 'Antracnosis', label: 'Antracnosis', subLabel: 'Manchas negras o pudrición' },
                    ]}
                    selectedKey={targetPest}
                    onSelect={setTargetPest}
                  />

                  <FieldChipGroup
                    label="¿Qué producto usaste?"
                    options={[
                      { key: 'Bio-Neem Andino', label: 'Bio-Neem Andino', subLabel: 'Aceite de neem natural' },
                      { key: 'Caldo Sulfocálcico', label: 'Caldo Sulfocálcico', subLabel: 'Azufre y cal hervida' },
                      { key: 'Jabón Potásico', label: 'Jabón Potásico', subLabel: 'Lavado de follaje' },
                      { key: 'Aceite Agrícola', label: 'Aceite Agrícola', subLabel: 'Para asfixiar queresas' },
                    ]}
                    selectedKey={productName}
                    onSelect={setProductName}
                  />

                  <FieldStepper
                    label="Días de espera antes de cosechar"
                    value={waitingPeriodDays}
                    onChange={setWaitingPeriodDays}
                    unit="días"
                    min={0}
                    max={60}
                    step={1}
                    quickIncrements={[7, 14, 21]}
                    helperText="Tiempo de carencia para que no queden residuos"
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
                    label="Días guardado antes de entregar"
                    value={storageDays}
                    onChange={setStorageDays}
                    unit="días"
                    min={1}
                    max={30}
                    step={1}
                    quickIncrements={[2, 3, 5]}
                  />

                  <FieldChipGroup
                    label="¿Lavado y desinfectado?"
                    options={[
                      { key: 'SI', label: 'Sí, agua tratada', subLabel: 'Desinfección de campo', iconName: 'verified' },
                      { key: 'NO', label: 'Sin lavado', subLabel: 'Directo a jaba', iconName: 'help-outline' },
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
                      { key: 'BIOESTIMULANTE', label: 'Bioestimulante', subLabel: 'Para fuerza y brotes' },
                      { key: 'ENMIENDA_SUELO', label: 'Enmienda de Suelo', subLabel: 'Para mejorar la tierra' },
                      { key: 'REGULADOR_CRECIMIENTO', label: 'Regulador', subLabel: 'Para cuajado de fruta' },
                    ]}
                    selectedKey={insumoType}
                    onSelect={(k) => setInsumoType(k as any)}
                  />

                  <FieldChipGroup
                    label="Insumo aplicado"
                    options={[
                      { key: 'Extracto de Algas', label: 'Extracto de Algas', subLabel: 'Nutrición natural' },
                      { key: 'Aminoácidos', label: 'Aminoácidos', subLabel: 'Recuperación de estrés' },
                      { key: 'Ácidos Húmicos', label: 'Ácidos Húmicos', subLabel: 'Salud de raíz' },
                    ]}
                    selectedKey={insumoName}
                    onSelect={setInsumoName}
                  />
                </View>
              )}
            </View>

            {/* SECCIÓN 4: FOTO DEL TRABAJO (OPCIONAL) */}
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeaderRow}>
                <View style={styles.stepBadge}>
                  <Text style={styles.stepBadgeText}>4</Text>
                </View>
                <Text style={styles.sectionTitle}>Foto del trabajo (Opcional)</Text>
              </View>
              <Text style={styles.sectionHelper}>
                Tomar una foto ayuda a comprobar tu labor y da confianza al comprador de tu palta.
              </Text>

              {photos.length > 0 ? (
                <View style={{ gap: Spacing.sm }}>
                  {photos.map((item, idx) => (
                    <View key={item.id} style={styles.photoBox}>
                      <Image
                        source={{ uri: item.localUri }}
                        style={styles.photoImg}
                        resizeMode="cover"
                        onError={() => setPhotoError(true)}
                      />
                      <View style={styles.photoActions}>
                        <TouchableOpacity
                          style={styles.photoViewBtn}
                          onPress={() => {
                            setInspectIndex(idx);
                            setInspectModalVisible(true);
                          }}
                          activeOpacity={0.8}
                          accessibilityRole="button"
                          accessibilityLabel={`Ver foto ${idx + 1}`}
                        >
                          <MaterialIcons name="zoom-in" size={20} color="#FFFFFF" style={{ marginRight: 4 }} />
                          <Text style={styles.photoBtnText}>Ver Foto {idx + 1}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.photoDeleteBtn}
                          onPress={() => removePhoto(item.id)}
                          activeOpacity={0.8}
                          accessibilityRole="button"
                          accessibilityLabel={`Quitar foto ${idx + 1}`}
                        >
                          <MaterialIcons name="delete" size={20} color={Colors.error} style={{ marginRight: 4 }} />
                          <Text style={styles.photoDeleteBtnText}>Quitar</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}

                  {photos.length < MAX_EVIDENCE_PHOTOS && (
                    <TouchableOpacity
                      style={styles.addMorePhotoBtn}
                      onPress={handleLaunchCamera}
                      activeOpacity={0.85}
                      accessibilityRole="button"
                      accessibilityLabel="Tomar otra foto de evidencia"
                    >
                      <MaterialIcons name="add-a-photo" size={22} color={Colors.primary} style={{ marginRight: 8 }} />
                      <Text style={styles.addMorePhotoBtnText}>
                        Agregar otra foto ({photos.length}/{MAX_EVIDENCE_PHOTOS})
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              ) : (
                <TouchableOpacity
                  style={styles.cameraBigBtn}
                  onPress={handleLaunchCamera}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel="Tomar foto con la cámara"
                >
                  <View style={styles.cameraIconCircle}>
                    <MaterialIcons name="photo-camera" size={32} color={Colors.primary} />
                  </View>
                  <Text style={styles.cameraBigBtnTitle}>Tomar Foto con la Cámara</Text>
                  <Text style={styles.cameraBigBtnSub}>Toca aquí para abrir la cámara de tu celular</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* SECCIÓN 5: BOTÓN PRINCIPAL DE GUARDADO */}
            <View style={styles.saveSection}>
              <TouchableOpacity
                style={styles.saveHeroBtn}
                onPress={() => handleSubmit(false)}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="Guardar este trabajo"
              >
                <MaterialIcons name="check" size={28} color="#FFFFFF" style={{ marginRight: 8 }} />
                <Text style={styles.saveHeroBtnText}>GUARDAR ESTE TRABAJO</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.saveSecondaryBtn}
                onPress={() => handleSubmit(true)}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="Guardar y anotar otro trabajo"
              >
                <MaterialIcons name="add" size={20} color={Colors.primary} style={{ marginRight: 6 }} />
                <Text style={styles.saveSecondaryBtnText}>Guardar y anotar otro trabajo</Text>
              </TouchableOpacity>

              {/* Mensaje de Paz Mental (Offline-First) */}
              <View style={styles.offlineReassurance}>
                <MaterialIcons name="shield" size={16} color={Colors.primary} style={{ marginRight: 6 }} />
                <Text style={styles.offlineReassuranceText}>
                  Tu trabajo queda guardado seguro en este celular, no necesitas señal de internet.
                </Text>
              </View>
            </View>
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

      {/* MODAL OFICIAL DE ÉXITO CON EMBLEMA DE OPENDESIGN */}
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
          <View style={styles.successModalCard}>
            {/* Emblema Vectorial Generado en OpenDesign */}
            <View style={styles.successBadgeWrap}>
              <LaborSuccessBadge width={134} height={134} />
            </View>

            <Text style={styles.successModalTitle}>¡Trabajo Guardado Seguro!</Text>
            <Text style={styles.successModalSubtitle}>
              Tu labor quedó registrada en la memoria de este teléfono. No necesitas internet ni señal de celular.
            </Text>

            {/* Resumen del Trabajo */}
            <View style={styles.successSummaryBox}>
              <View style={styles.successSummaryRow}>
                <MaterialIcons name="grass" size={18} color={Colors.primary} style={{ marginRight: 6 }} />
                <Text style={styles.successSummaryLot}>{activeLot?.code || 'LOTE-AND-001'} • {activeParcel?.name || 'Sector Huaycco'}</Text>
              </View>
              <Text style={styles.successSummaryText}>{savedSuccessSummary}</Text>
            </View>

            {/* Botones Grandes de Acción de Campo */}
            <View style={styles.successModalActions}>
              <TouchableOpacity
                style={styles.successPrimaryBtn}
                activeOpacity={0.88}
                onPress={() => {
                  setIsSuccessModalVisible(false);
                  router.replace('/(productor)');
                }}
                accessibilityRole="button"
                accessibilityLabel="Ver mi cuaderno de campo"
              >
                <MaterialIcons name="menu-book" size={24} color="#FFFFFF" style={{ marginRight: 8 }} />
                <Text style={styles.successPrimaryBtnText}>VER MI CUADERNO</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.successSecondaryBtn}
                activeOpacity={0.85}
                onPress={() => {
                  setIsSuccessModalVisible(false);
                  resetForm();
                }}
                accessibilityRole="button"
                accessibilityLabel="Anotar otro trabajo en este lote"
              >
                <MaterialIcons name="add" size={20} color={Colors.primary} style={{ marginRight: 6 }} />
                <Text style={styles.successSecondaryBtnText}>Anotar Otro Trabajo</Text>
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
    backgroundColor: Colors.background,
  },
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: 48,
    alignItems: 'center',
  },
  contentDesktop: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
  },
  canvas: {
    width: '100%',
    maxWidth: 640,
    gap: Spacing.md,
  },
  canvasDesktop: {
    maxWidth: 720,
  },
  columnWrapper: {
    width: '100%',
    gap: Spacing.md,
  },
  alertCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.tertiarySoft,
    borderWidth: 1.5,
    borderColor: Colors.tertiary,
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  alertText: {
    flex: 1,
    fontFamily: Fonts.body,
    fontSize: 14,
    fontWeight: '600',
    color: Colors.onTertiaryFixed,
  },
  sectionCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.border,
    padding: Spacing.md,
    ...Shadows.card,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: Spacing.sm,
  },
  stepBadge: {
    width: 28,
    height: 28,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBadgeText: {
    fontFamily: Fonts.heading,
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  sectionTitle: {
    fontFamily: Fonts.heading,
    fontSize: 17,
    fontWeight: '700',
    color: Colors.ink,
  },
  sectionHelper: {
    fontFamily: Fonts.body,
    fontSize: 13,
    color: Colors.inkMuted,
    marginBottom: Spacing.md,
  },
  lotBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: Radius.md,
    padding: Spacing.sm + 4,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  lotLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  lotCode: {
    fontFamily: Fonts.heading,
    fontSize: 16,
    fontWeight: '800',
    color: Colors.primaryDark,
  },
  lotSub: {
    fontFamily: Fonts.body,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.inkMuted,
  },
  changeLotBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.primaryLine,
    gap: 4,
  },
  changeLotBtnText: {
    fontFamily: Fonts.heading,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
  },
  laborsGrid: {
    gap: 8,
  },
  laborBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    borderRadius: Radius.md,
    padding: 12,
    gap: 12,
  },
  laborBtnSelected: {
    backgroundColor: Colors.primaryFixed,
    borderColor: Colors.primary,
  },
  laborIconWrap: {
    width: 44,
    height: 44,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  laborIconWrapSelected: {
    backgroundColor: Colors.primary,
  },
  laborTextCol: {
    flex: 1,
  },
  laborTitle: {
    fontFamily: Fonts.heading,
    fontSize: 16,
    fontWeight: '700',
    color: Colors.ink,
  },
  laborTitleSelected: {
    color: Colors.primaryDark,
  },
  laborSub: {
    fontFamily: Fonts.body,
    fontSize: 12,
    fontWeight: '500',
    color: Colors.inkMuted,
  },
  laborSubSelected: {
    color: Colors.onPrimaryFixedVariant,
    fontWeight: '600',
  },
  detailsGap: {
    gap: Spacing.sm,
  },
  cameraBigBtn: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: Colors.primaryLine,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.md,
  },
  cameraIconCircle: {
    width: 60,
    height: 60,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primaryFixed,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  cameraBigBtnTitle: {
    fontFamily: Fonts.heading,
    fontSize: 16,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  cameraBigBtnSub: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.inkMuted,
    marginTop: 2,
  },
  photoBox: {
    borderRadius: Radius.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  photoImg: {
    width: '100%',
    height: 200,
  },
  photoActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: Spacing.sm,
    backgroundColor: Colors.surface,
  },
  photoViewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.sm,
  },
  photoBtnText: {
    fontFamily: Fonts.heading,
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  photoDeleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.dangerSoft,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.sm,
  },
  photoDeleteBtnText: {
    fontFamily: Fonts.heading,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.error,
  },
  addMorePhotoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.primary,
    backgroundColor: Colors.surfaceContainerLow,
  },
  addMorePhotoBtnText: {
    fontFamily: Fonts.heading,
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  saveSection: {
    gap: 12,
    marginTop: Spacing.xs,
  },
  saveHeroBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    minHeight: 64, // Botón gigante y cómodo
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.primaryDark,
    ...Shadows.tactile2,
  },
  saveHeroBtnText: {
    fontFamily: Fonts.heading,
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  saveSecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    minHeight: 50,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.primaryLine,
  },
  saveSecondaryBtnText: {
    fontFamily: Fonts.heading,
    fontSize: 15,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  offlineReassurance: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
  },
  offlineReassuranceText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    fontWeight: '500',
    color: Colors.inkMuted,
    textAlign: 'center',
  },

  // Modal Oficial de Éxito con Emblema de OpenDesign
  successModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(27, 46, 33, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  successModalCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Colors.border,
    ...Shadows.dialog,
  },
  successBadgeWrap: {
    marginBottom: Spacing.sm,
  },
  successModalTitle: {
    fontFamily: Fonts.heading,
    fontSize: 22,
    fontWeight: '900',
    color: Colors.primaryDark,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  successModalSubtitle: {
    fontFamily: Fonts.body,
    fontSize: 13,
    color: Colors.ink,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  successSummaryBox: {
    width: '100%',
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.primaryLine,
    padding: Spacing.md,
    marginVertical: Spacing.md,
    gap: 4,
  },
  successSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  successSummaryLot: {
    fontFamily: Fonts.heading,
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
    letterSpacing: 0.3,
  },
  successSummaryText: {
    fontFamily: Fonts.body,
    fontSize: 14,
    fontWeight: '600',
    color: Colors.ink,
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
    backgroundColor: Colors.primary,
    minHeight: 58,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.primaryDark,
    ...Shadows.tactile2,
  },
  successPrimaryBtnText: {
    fontFamily: Fonts.heading,
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  successSecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    minHeight: 48,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.primaryLine,
  },
  successSecondaryBtnText: {
    fontFamily: Fonts.heading,
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
});
