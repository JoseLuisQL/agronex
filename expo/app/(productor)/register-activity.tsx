// expo/app/(productor)/register-activity.tsx
// Cuaderno Digital de Campo - Registro Secuencial de Labores (Wizard 4 Pasos)
// Andean Botanical Precision (Enterprise Agritech OS) • Cero Emojis • Cero Em-Dashes
// Conexión reactiva instantánea (0 ms de latencia visual) con Snapshot y Outbox offline-first.
// Cumple con reglas agronómicas: RN-02 (fecha válida en America/Lima), RN-03 (materia seca >= 21.5% exportación).

import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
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
import { Radius, Spacing, Fonts } from '../../src/theme/tokens';
import { Icon } from '../../src/theme/icons';
import { Header } from '../../src/components/ui/Header';
import { Card, Badge, TourTarget, CalligraphRNText as Text } from '../../src/components/ui';
import { subscribeTourWizardStep } from '../../src/services/onboardingService';
import { FieldStepper } from '../../src/components/FieldStepper';
import { FieldChipGroup, type FieldChipOption } from '../../src/components/FieldChipGroup';
import { SelectLotModal } from '../../src/components/modals/SelectLotModal';
import { EvidenceInspectModal } from '../../src/components/modals/EvidenceInspectModal';
import { OnboardingGuideModal } from '../../src/components/modals/OnboardingGuideModal';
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

type WizardStep = 1 | 2 | 3 | 4;

const WIZARD_STEPS: { step: WizardStep; shortLabel: string }[] = [
  { step: 1, shortLabel: 'Lugar' },
  { step: 2, shortLabel: 'Trabajo' },
  { step: 3, shortLabel: 'Detalles' },
  { step: 4, shortLabel: 'Guardar' },
];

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

  // Paso activo del asistente secuencial (1 -> 2 -> 3 -> 4)
  const [currentStep, setCurrentStep] = useState<WizardStep>(1);

  // Sincronización en tiempo real con el recorrido guiado Spotlight
  useEffect(() => {
    const unsubscribe = subscribeTourWizardStep((targetStep) => {
      setCurrentStep(targetStep);
    });
    return unsubscribe;
  }, []);

  // Lote y Modales
  const [selectedLotId, setSelectedLotId] = useState(resolvedInitialLotId);
  const [isLotModalVisible, setIsLotModalVisible] = useState(false);
  const [inspectModalVisible, setInspectModalVisible] = useState(false);
  const [isOnboardingVisible, setIsOnboardingVisible] = useState(false);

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
    { key: todayLima, label: 'Hoy', semanticIcon: 'calendar' },
    { key: yesterdayLima, label: 'Ayer', semanticIcon: 'calendar' },
    { key: dayBeforeYesterdayLima, label: 'Anteayer', semanticIcon: 'calendar' },
    { key: 'CUSTOM', label: 'Otra fecha', semanticIcon: 'clock' },
  ];

  const isCurrentDateValid = validateNonFutureDate(date);

  // Programación y control de labores: responsable, vínculo con programación,
  // repeticiones y correcciones de labores anteriores
  const [responsibleName, setResponsibleName] = useState('');
  const [selectedScheduleId, setSelectedScheduleId] = useState<string | null>(null);
  const [controlMode, setControlMode] = useState<'NORMAL' | 'REPETICION' | 'CORRECCION'>('NORMAL');
  const [linkedActivityId, setLinkedActivityId] = useState<string | null>(null);
  const [correctionReason, setCorrectionReason] = useState('');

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
    setCurrentStep(1);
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
    setSelectedScheduleId(null);
    setControlMode('NORMAL');
    setLinkedActivityId(null);
    setCorrectionReason('');
  };

  const activeLot = lots.find((l) => l.id === selectedLotId) || lots[0];
  const activeParcel = snapshot?.parcels?.find((p) => p.id === activeLot?.parcelId);
  const activeProducer =
    snapshot?.producers?.find((p) => p.id === activeLot?.producerId) ||
    snapshot?.producers?.find((p) => p.userId === snapshot?.me?.id);
  const activeLaborOption =
    SIMPLE_LABORS.find((l) => l.key === activityType) || SIMPLE_LABORS[0];

  // Programaciones pendientes del lote activo (control de labores planificadas)
  const pendingSchedulesForLot = useMemo(() => {
    return (snapshot?.schedules || []).filter(
      (s) => s.lotId === activeLot?.id && s.status === 'PENDIENTE'
    );
  }, [snapshot?.schedules, activeLot?.id]);

  const selectedSchedule = useMemo(() => {
    return pendingSchedulesForLot.find((s) => s.id === selectedScheduleId) || null;
  }, [pendingSchedulesForLot, selectedScheduleId]);

  // Labores anteriores del mismo lote y tipo para corrección o repetición
  const linkablePreviousActivities = useMemo(() => {
    return (snapshot?.activities || [])
      .filter((a) => a.lotId === activeLot?.id && a.type === activityType && !a.deletedAt)
      .slice(0, 6);
  }, [snapshot?.activities, activeLot?.id, activityType]);

  const effectiveResponsibleName =
    responsibleName.trim() || activeProducer?.fullName || snapshot?.me?.name || '';

  const estimatedKg = cratesCount * 20;
  const isDryMatterExportPass = dryMatter >= 21.5;

  const liveSummaryMetrics = useMemo(() => {
    switch (activityType) {
      case 'COSECHA':
        return [
          {
            label: 'Cantidad',
            value: `${cratesCount} ${cratesCount === 1 ? 'jaba' : 'jabas'} (${estimatedKg} kg)`,
          },
          {
            label: 'Destino',
            value:
              harvestDestiny === 'EXPORTACION'
                ? 'Para Exportar'
                : harvestDestiny === 'NACIONAL'
                ? 'Mercado Local'
                : 'Procesamiento',
          },
          ...(harvestDestiny === 'EXPORTACION'
            ? [{ label: 'Madurez', value: `${dryMatter}% MS` }]
            : []),
        ];
      case 'RIEGO':
        return [
          {
            label: 'Duración',
            value: `${durationHours} ${durationHours === 1 ? 'hora' : 'horas'}`,
          },
          {
            label: 'Método',
            value:
              irrigationMethod === 'GOTEO'
                ? 'Por Goteo'
                : irrigationMethod === 'GRAVEDAD'
                ? 'Por Gravedad'
                : 'Por Aspersión',
          },
          { label: 'Agua', value: waterSource },
        ];
      case 'FERTILIZACION':
        return [
          { label: 'Abono', value: fertilizerType === 'ORGANICO' ? 'Natural' : fertilizerType === 'FOLIARES' ? 'A la Hoja' : 'De Bolsa' },
          { label: 'Cantidad', value: `${doseKg} kilos` },
          {
            label: 'Aplicación',
            value:
              applicationMethod === 'DRENCH'
                ? 'Al tronco'
                : applicationMethod === 'AL_SUELO'
                ? 'Al suelo'
                : 'A las hojas',
          },
        ];
      case 'PODA':
        return [
          {
            label: 'Tipo',
            value:
              pruningType === 'SANITARIA'
                ? 'Ramas secas'
                : pruningType === 'FORMACION'
                ? 'Formación'
                : 'Entrada de sol',
          },
          {
            label: 'Herramientas',
            value: toolsDisinfectedKey === 'SI' ? 'Desinfectadas' : 'Sin desinfectar',
          },
        ];
      case 'SANIDAD':
        return [
          { label: 'Plaga', value: targetPest },
          { label: 'Producto', value: productName },
          { label: 'Espera', value: `${waitingPeriodDays} días` },
        ];
      case 'POSTCOSECHA':
        return [
          { label: 'Tamaño', value: caliber },
          { label: 'Guardada', value: `${storageDays} ${storageDays === 1 ? 'día' : 'días'}` },
          { label: 'Lavado', value: washDisinfectionKey === 'SI' ? 'Sí, lavada' : 'Sin lavar' },
        ];
      case 'APLICACION_INSUMOS':
        return [
          {
            label: 'Objetivo',
            value:
              insumoType === 'BIOESTIMULANTE'
                ? 'Fuerza y brotes'
                : insumoType === 'ENMIENDA_SUELO'
                ? 'Mejorar tierra'
                : 'Flor y fruto',
          },
          { label: 'Producto', value: insumoName },
        ];
      default:
        return [{ label: 'Trabajo', value: activeLaborOption.title }];
    }
  }, [
    activityType,
    cratesCount,
    estimatedKg,
    harvestDestiny,
    dryMatter,
    durationHours,
    irrigationMethod,
    waterSource,
    doseKg,
    fertilizerType,
    applicationMethod,
    pruningType,
    toolsDisinfectedKey,
    targetPest,
    productName,
    waitingPeriodDays,
    caliber,
    storageDays,
    washDisinfectionKey,
    insumoType,
    insumoName,
    activeLaborOption.title,
  ]);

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
    setErrorMsg(null);
    if (key === 'CUSTOM') {
      setIsCustomDateMode(true);
    } else {
      setIsCustomDateMode(false);
      setDate(key);
      setCustomDateInput(key);
    }
  };

  const handleCustomDateChange = (val: string) => {
    setErrorMsg(null);
    setCustomDateInput(val);
    if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
      setDate(val);
    }
  };

  // Navegación inteligente entre pasos (Atrás / Continuar)
  const handleSelectStepTab = (target: WizardStep) => {
    triggerLightHaptic();
    if (target > 1 && !validateNonFutureDate(date)) {
      const msg = 'RN-02: La fecha no puede ser futura en la zona horaria de Andarapa (America/Lima).';
      setErrorMsg(msg);
      toast.error('Fecha Inválida (RN-02)', msg);
      return;
    }
    if (target === 4 && activityType === 'COSECHA' && harvestDestiny === 'EXPORTACION' && dryMatter < 21.5) {
      const msg = 'RN-03: Para exportar palta Hass, la materia seca debe ser de 21.5% o más. Si cosechó antes, elija "Mercado Local".';
      setErrorMsg(msg);
      toast.warning('Criterio de Exportación (RN-03)', msg);
      return;
    }
    setErrorMsg(null);
    setCurrentStep(target);
  };

  const handleNextStep = () => {
    triggerLightHaptic();
    setErrorMsg(null);

    if (currentStep === 1) {
      if (!validateNonFutureDate(date)) {
        const msg = 'RN-02: La fecha no puede ser futura en la zona horaria de Andarapa (America/Lima).';
        setErrorMsg(msg);
        toast.error('Fecha Inválida (RN-02)', msg);
        return;
      }
      setCurrentStep(2);
      return;
    }

    if (currentStep === 2) {
      setCurrentStep(3);
      return;
    }

    if (currentStep === 3) {
      if (activityType === 'COSECHA' && harvestDestiny === 'EXPORTACION' && dryMatter < 21.5) {
        const msg = 'RN-03: Para exportar palta Hass, la materia seca debe ser de 21.5% o más. Si cosechó antes, elija "Mercado Local".';
        setErrorMsg(msg);
        toast.warning('Criterio de Exportación (RN-03)', msg);
        return;
      }
      setCurrentStep(4);
    }
  };

  const handlePrevStep = () => {
    triggerLightHaptic();
    setErrorMsg(null);
    if (currentStep > 1) {
      setCurrentStep((prev) => (prev - 1) as WizardStep);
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

    // Validación del control de correcciones: requiere labor vinculada y motivo
    if (controlMode === 'CORRECCION') {
      if (!linkedActivityId) {
        const msg = 'Seleccione la labor anterior que está corrigiendo.';
        setErrorMsg(msg);
        toast.warning('Corrección incompleta', msg);
        return;
      }
      if (correctionReason.trim().length < 5) {
        const msg = 'Ingrese el motivo de la corrección (mínimo 5 caracteres).';
        setErrorMsg(msg);
        toast.warning('Corrección incompleta', msg);
        return;
      }
    }
    if (controlMode === 'REPETICION' && !linkedActivityId) {
      const msg = 'Seleccione la labor anterior que está repitiendo.';
      setErrorMsg(msg);
      toast.warning('Repetición incompleta', msg);
      return;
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
        responsibleName: effectiveResponsibleName || undefined,
        scheduleId: selectedSchedule?.id,
        scheduledDate: selectedSchedule?.plannedDate,
        repetitionOfActivityId:
          controlMode === 'REPETICION' ? linkedActivityId || undefined : undefined,
        correctsActivityId:
          controlMode === 'CORRECCION' ? linkedActivityId || undefined : undefined,
        correctionReason:
          controlMode === 'CORRECCION' ? correctionReason.trim() : undefined,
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

  // PASO 1: DÓNDE Y CUÁNDO TRABAJASTE
  const renderStep1 = () => (
    <Card style={styles.sectionCard} variant="flat">
      <View style={styles.sectionHeaderRow}>
        <View style={[styles.stepBadge, { backgroundColor: colors.primary }]}>
          <Text style={[styles.stepBadgeText, { color: colors.onPrimary }]}>1</Text>
        </View>
        <View style={styles.sectionHeaderCol}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Paso 1 de 4: ¿Dónde y cuándo trabajaste?
          </Text>
        </View>
      </View>

      {/* Selector de Lote */}
      <TourTarget id="prod-step1-lot-date" padding={4} radius={12}>
      <Text style={[styles.fieldSubTitle, { color: colors.textSecondary }]}>
        Chacra o lote:
      </Text>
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
            <Icon name="lot" size={18} color={colors.primary} />
          </View>
          <View style={styles.lotMetaCol}>
            <View style={styles.lotCodeRow}>
              <Text
                style={[styles.lotCode, { color: colors.text }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
              >
                {activeLot?.code || 'LOTE-AND-001'}
              </Text>
              <Badge variant="success" size="sm" label="HASS" />
            </View>
            <Text style={[styles.lotSub, { color: colors.textSecondary }]}>
              {activeParcel?.name || 'Sector Huaycco'} • {activeLot?.treeCount || 340} árboles
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={[
            styles.changeLotBtn,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              alignSelf: 'flex-end',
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
          <Icon name="arrow_right" size={14} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Selector de Fecha de la Labor (RN-02: No futuras en America/Lima) */}
      <View style={styles.dateSelectorContainer}>
        <FieldChipGroup
          label="¿Cuándo realizaste esta labor?"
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
                borderColor: colors.border,
              },
            ]}
          >
            <View style={styles.customDateLabelRow}>
              <Icon name="calendar" size={15} color={colors.primary} />
              <Text style={[styles.customDateLabel, { color: colors.text }]}>
                Fecha (Año-Mes-Día):
              </Text>
            </View>
            <TextInput
              style={[
                styles.customDateInput,
                {
                  backgroundColor: colors.surface,
                  borderColor: isCurrentDateValid ? colors.border : colors.danger,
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
              <Icon name="check" size={14} color={colors.primary} />
              <Text style={[styles.validationTextOk, { color: colors.primary }]}>
                Fecha conforme (RN-02: {date})
              </Text>
            </View>
          ) : (
            <View style={styles.validationBadgeErr}>
              <Icon name="alert" size={14} color={colors.danger} />
              <Text style={[styles.validationTextErr, { color: colors.danger }]}>
                No se permiten fechas futuras (RN-02)
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Control de labores: responsable de campo */}
      <View style={styles.controlSection}>
        <Text style={[styles.fieldSubTitle, { color: colors.textSecondary }]}>
          Responsable que ejecutó la labor:
        </Text>
        <TextInput
          style={[
            styles.customDateInput,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              color: colors.text,
            },
          ]}
          value={responsibleName}
          onChangeText={setResponsibleName}
          placeholder={activeProducer?.fullName || snapshot?.me?.name || 'Nombre del responsable'}
          placeholderTextColor={colors.textMuted}
          maxLength={60}
          accessibilityLabel="Responsable de la labor"
        />
      </View>

      {/* Vínculo con programación de labores pendiente del lote */}
      {pendingSchedulesForLot.length > 0 && (
        <View style={styles.controlSection}>
          <Text style={[styles.fieldSubTitle, { color: colors.textSecondary }]}>
            ¿Esta labor cumple una labor programada?
          </Text>
          <View style={styles.controlChipsRow}>
            <TouchableOpacity
              style={[
                styles.controlChip,
                {
                  backgroundColor:
                    selectedScheduleId === null ? colors.primarySoft : colors.surface,
                  borderColor: selectedScheduleId === null ? colors.primary : colors.border,
                },
              ]}
              onPress={() => {
                triggerLightHaptic();
                setSelectedScheduleId(null);
              }}
              activeOpacity={0.8}
              accessibilityRole="radio"
              accessibilityState={{ selected: selectedScheduleId === null }}
              accessibilityLabel="Sin vínculo a programación"
            >
              <Text
                style={[
                  styles.controlChipText,
                  { color: selectedScheduleId === null ? colors.primary : colors.text },
                ]}
              >
                No aplica
              </Text>
            </TouchableOpacity>
            {pendingSchedulesForLot.slice(0, 4).map((sch) => {
              const isSel = selectedScheduleId === sch.id;
              return (
                <TouchableOpacity
                  key={sch.id}
                  style={[
                    styles.controlChip,
                    {
                      backgroundColor: isSel ? colors.primarySoft : colors.surface,
                      borderColor: isSel ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => {
                    triggerLightHaptic();
                    setSelectedScheduleId(isSel ? null : sch.id);
                    if (!isSel) {
                      setActivityType(sch.activityType);
                    }
                  }}
                  activeOpacity={0.8}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSel }}
                  accessibilityLabel={`Programada ${sch.activityType} para ${sch.plannedDate}`}
                >
                  <Text
                    style={[
                      styles.controlChipText,
                      { color: isSel ? colors.primary : colors.text },
                    ]}
                    numberOfLines={1}
                  >
                    {sch.activityType} {sch.plannedDate.slice(5)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {selectedSchedule && date > selectedSchedule.plannedDate && (
            <View style={styles.validationBadgeErr}>
              <Icon name="clock" size={13} color={colors.harvest} />
              <Text style={[styles.validationTextErr, { color: colors.harvest }]}>
                Labor ejecutada con retraso respecto a lo programado ({selectedSchedule.plannedDate})
              </Text>
            </View>
          )}
        </View>
      )}

      {/* Control de repeticiones y correcciones de labores anteriores */}
      {linkablePreviousActivities.length > 0 && (
        <View style={styles.controlSection}>
          <Text style={[styles.fieldSubTitle, { color: colors.textSecondary }]}>
            Control de la labor:
          </Text>
          <View style={styles.controlChipsRow}>
            {(
              [
                { key: 'NORMAL', label: 'Normal' },
                { key: 'REPETICION', label: 'Repetición' },
                { key: 'CORRECCION', label: 'Corrección' },
              ] as const
            ).map((opt) => {
              const isSel = controlMode === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  style={[
                    styles.controlChip,
                    {
                      backgroundColor: isSel ? colors.primarySoft : colors.surface,
                      borderColor: isSel ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => {
                    triggerLightHaptic();
                    setControlMode(opt.key);
                    if (opt.key === 'NORMAL') {
                      setLinkedActivityId(null);
                      setCorrectionReason('');
                    }
                  }}
                  activeOpacity={0.8}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSel }}
                  accessibilityLabel={`Control ${opt.label}`}
                >
                  <Text
                    style={[
                      styles.controlChipText,
                      { color: isSel ? colors.primary : colors.text },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {controlMode !== 'NORMAL' && (
            <View style={styles.controlSection}>
              <Text style={[styles.fieldSubTitle, { color: colors.textSecondary }]}>
                {controlMode === 'CORRECCION'
                  ? 'Labor anterior que está corrigiendo:'
                  : 'Labor anterior que está repitiendo:'}
              </Text>
              <View style={styles.controlChipsRow}>
                {linkablePreviousActivities.map((prev) => {
                  const isSel = linkedActivityId === prev.id;
                  return (
                    <TouchableOpacity
                      key={prev.id}
                      style={[
                        styles.controlChip,
                        {
                          backgroundColor: isSel ? colors.primarySoft : colors.surface,
                          borderColor: isSel ? colors.primary : colors.border,
                        },
                      ]}
                      onPress={() => {
                        triggerLightHaptic();
                        setLinkedActivityId(isSel ? null : prev.id);
                      }}
                      activeOpacity={0.8}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: isSel }}
                      accessibilityLabel={`Labor del ${prev.date}`}
                    >
                      <Text
                        style={[
                          styles.controlChipText,
                          { color: isSel ? colors.primary : colors.text },
                        ]}
                        numberOfLines={1}
                      >
                        {prev.date}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {controlMode === 'CORRECCION' && (
                <TextInput
                  style={[
                    styles.customDateInput,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      color: colors.text,
                      marginTop: 6,
                    },
                  ]}
                  value={correctionReason}
                  onChangeText={setCorrectionReason}
                  placeholder="Motivo de la corrección (ej: dosis registrada incorrecta)"
                  placeholderTextColor={colors.textMuted}
                  maxLength={120}
                  accessibilityLabel="Motivo de la corrección"
                />
              )}
            </View>
          )}
        </View>
      )}
      </TourTarget>

      {/* Pie de Navegación del Paso 1 */}
      <View style={[styles.wizardFooter, { borderTopColor: colors.border }]}>
        <TouchableOpacity
          style={[
            styles.nextBtn,
            styles.nextBtnFull,
            {
              backgroundColor: isCurrentDateValid ? colors.primary : colors.surfaceSubtle,
              borderColor: isCurrentDateValid ? colors.primaryDark : colors.border,
            },
          ]}
          onPress={handleNextStep}
          disabled={!isCurrentDateValid}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Continuar al paso 2"
        >
          <Text
            style={[
              styles.nextBtnText,
              { color: isCurrentDateValid ? colors.onPrimary : colors.textMuted },
            ]}
          >
            Continuar
          </Text>
          <Icon
            name="arrow_right"
            size={18}
            color={isCurrentDateValid ? colors.onPrimary : colors.textMuted}
          />
        </TouchableOpacity>
      </View>
    </Card>
  );

  // PASO 2: QUÉ TRABAJO HICISTE HOY
  const renderStep2 = () => (
    <Card style={styles.sectionCard} variant="flat">
      <View style={styles.sectionHeaderRow}>
        <View style={[styles.stepBadge, { backgroundColor: colors.primary }]}>
          <Text style={[styles.stepBadgeText, { color: colors.onPrimary }]}>2</Text>
        </View>
        <View style={styles.sectionHeaderCol}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Paso 2 de 4: ¿Qué trabajo hiciste hoy?
          </Text>
        </View>
      </View>

      <TourTarget id="prod-step2-labor-grid" padding={4} radius={12}>
      <View style={styles.laborsGrid}>
        {SIMPLE_LABORS.map((item) => {
          const isSelected = activityType === item.key;
          return (
            <TouchableOpacity
              key={item.key}
              style={[
                styles.laborBtn,
                {
                  backgroundColor: isSelected ? colors.primarySoft : colors.surface,
                  borderColor: isSelected ? colors.primary : colors.border,
                },
              ]}
              onPress={() => {
                triggerLightHaptic();
                setActivityType(item.key);
              }}
              activeOpacity={0.8}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`${item.title}, ${item.sub}`}
            >
              <View
                style={[
                  styles.laborIconWrap,
                  {
                    backgroundColor: isSelected ? colors.primary : colors.surfaceSubtle,
                  },
                ]}
              >
                <Icon
                  name={item.iconName}
                  size={22}
                  color={isSelected ? colors.onPrimary : colors.textSecondary}
                />
              </View>

              <View style={styles.laborTextCol}>
                <Text
                  style={[
                    styles.laborTitle,
                    { color: isSelected ? colors.primary : colors.text },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                >
                  {item.title}
                </Text>
                <Text
                  style={[
                    styles.laborSub,
                    { color: colors.textMuted },
                  ]}
                  numberOfLines={2}
                >
                  {item.sub}
                </Text>
              </View>

              {isSelected ? (
                <Icon name="check" size={15} color={colors.primary} />
              ) : null}
            </TouchableOpacity>
          );
        })}
      </View>
      </TourTarget>

      {/* Pie de Navegación del Paso 2 */}
      <View style={[styles.wizardFooter, { borderTopColor: colors.border }]}>
        <TouchableOpacity
          style={[
            styles.backBtn,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
          onPress={handlePrevStep}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Volver al paso 1"
        >
          <Icon name="arrow_left" size={16} color={colors.text} />
          <Text style={[styles.backBtnText, { color: colors.text }]}>Atrás</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.nextBtn,
            {
              backgroundColor: colors.primary,
              borderColor: colors.primaryDark,
            },
          ]}
          onPress={handleNextStep}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Continuar al paso 3"
        >
          <Text style={[styles.nextBtnText, { color: colors.onPrimary }]}>
            Continuar
          </Text>
          <Icon name="arrow_right" size={18} color={colors.onPrimary} />
        </TouchableOpacity>
      </View>
    </Card>
  );

  // PASO 3: CUÁNTO Y CÓMO LO HICISTE
  const renderStep3 = () => (
    <Card style={styles.sectionCard} variant="flat">
      <View style={styles.sectionHeaderRow}>
        <View style={[styles.stepBadge, { backgroundColor: colors.primary }]}>
          <Text style={[styles.stepBadgeText, { color: colors.onPrimary }]}>3</Text>
        </View>
        <View style={styles.sectionHeaderCol}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Paso 3 de 4: ¿Cuánto y cómo lo hiciste?
          </Text>
        </View>
      </View>

      {/* DETALLES DE COSECHA */}
      {activityType === 'COSECHA' && (
        <View style={styles.detailsGap}>
          <TourTarget id="prod-step3-stepper" padding={4} radius={12}>
            <FieldStepper
              label="¿Cuántas jabas cosechaste?"
              value={cratesCount}
              onChange={setCratesCount}
              unit="jabas"
              min={1}
              max={500}
              step={1}
              helperText={`${estimatedKg} kg aprox.`}
            />
          </TourTarget>

          <FieldChipGroup
            label="¿A dónde se llevará la fruta?"
            options={[
              { key: 'EXPORTACION', label: 'Para Exportar' },
              { key: 'NACIONAL', label: 'Mercado Local' },
              { key: 'AGROINDUSTRIA', label: 'Procesamiento' },
            ]}
            selectedKey={harvestDestiny}
            onSelect={(k) => setHarvestDestiny(k as any)}
            columns={1}
          />

          {harvestDestiny === 'EXPORTACION' && (
            <FieldStepper
              label="Madurez (% materia seca)"
              value={dryMatter}
              onChange={setDryMatter}
              unit="% MS"
              min={18.0}
              max={32.0}
              step={0.1}
              helperText={isDryMatterExportPass ? 'Apta RN-03' : 'Mín. 21.5% RN-03'}
            />
          )}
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
          />

          <FieldChipGroup
            label="¿Cómo regaste?"
            options={[
              { key: 'GOTEO', label: 'Por Goteo' },
              { key: 'GRAVEDAD', label: 'Por Gravedad' },
              { key: 'ASPERSION', label: 'Por Aspersión' },
            ]}
            selectedKey={irrigationMethod}
            onSelect={(k) => setIrrigationMethod(k as any)}
            columns={1}
          />

          <FieldChipGroup
            label="¿De dónde vino el agua?"
            options={[
              { key: 'Canal Huaycco Alto', label: 'Canal Huaycco Alto' },
              { key: 'Reservorio Comunal', label: 'Reservorio Comunal' },
              { key: 'Canal Principal', label: 'Canal Principal' },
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
              { key: 'ORGANICO', label: 'Abono Natural' },
              { key: 'FOLIARES', label: 'Abono a la Hoja' },
              { key: 'QUIMICO', label: 'Abono de Bolsa' },
            ]}
            selectedKey={fertilizerType}
            onSelect={(k) => setFertilizerType(k as any)}
          />

          <FieldStepper
            label="¿Cuánto abono echaste?"
            value={doseKg}
            onChange={setDoseKg}
            unit="kilos"
            min={1}
            max={500}
            step={5}
          />

          <FieldChipGroup
            label="¿Cómo lo aplicaste?"
            options={[
              { key: 'DRENCH', label: 'Al tronco' },
              { key: 'AL_SUELO', label: 'Al suelo' },
              { key: 'FOLIAR', label: 'A las hojas' },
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
            options={[
              { key: 'SANITARIA', label: 'Ramas secas' },
              { key: 'FORMACION', label: 'Formación' },
              { key: 'MANTENIMIENTO', label: 'Entrada de sol' },
            ]}
            selectedKey={pruningType}
            onSelect={(k) => setPruningType(k as any)}
          />

          <FieldChipGroup
            label="¿Desinfectaste las herramientas?"
            options={[
              { key: 'SI', label: 'Sí, desinfectadas' },
              { key: 'NO', label: 'No' },
            ]}
            selectedKey={toolsDisinfectedKey}
            onSelect={setToolsDisinfectedKey}
          />
        </View>
      )}

      {/* DETALLES DE SANIDAD */}
      {activityType === 'SANIDAD' && (
        <View style={styles.detailsGap}>
          <FieldChipGroup
            label="¿Qué plaga o problema atacó?"
            options={[
              { key: 'Trips', label: 'Trips' },
              { key: 'Arañita roja', label: 'Arañita Roja' },
              { key: 'Queresa', label: 'Queresa' },
              { key: 'Antracnosis', label: 'Hongo / Mancha' },
            ]}
            selectedKey={targetPest}
            onSelect={setTargetPest}
          />

          <FieldChipGroup
            label="¿Con qué producto curaste?"
            options={[
              { key: 'Bio-Neem Andino', label: 'Extracto de Neem' },
              { key: 'Caldo Sulfocálcico', label: 'Azufre y Cal' },
              { key: 'Jabón Potásico', label: 'Jabón Agrícola' },
              { key: 'Aceite Agrícola', label: 'Aceite Agrícola' },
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
          />
        </View>
      )}

      {/* DETALLES DE POSTCOSECHA (CLASIFICAR FRUTA) */}
      {activityType === 'POSTCOSECHA' && (
        <View style={styles.detailsGap}>
          <FieldChipGroup
            label="¿Qué tamaño de palta separaste?"
            options={[
              { key: 'Calibre 14-16', label: 'Primera (14-16)' },
              { key: 'Calibre 12-14', label: 'Grande (12-14)' },
              { key: 'Calibre 18-20', label: 'Mediana (18-20)' },
            ]}
            selectedKey={caliber}
            onSelect={setCaliber}
          />

          <FieldStepper
            label="Días guardada en acopio"
            value={storageDays}
            onChange={setStorageDays}
            unit="días"
            min={1}
            max={30}
            step={1}
          />

          <FieldChipGroup
            label="¿Lavaste la fruta?"
            options={[
              { key: 'SI', label: 'Sí, lavada' },
              { key: 'NO', label: 'No, sin lavar' },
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
            label="¿Para qué echaste este producto?"
            options={[
              { key: 'BIOESTIMULANTE', label: 'Fuerza y brotes' },
              { key: 'ENMIENDA_SUELO', label: 'Mejorar tierra' },
              { key: 'REGULADOR_CRECIMIENTO', label: 'Flor y fruto' },
            ]}
            selectedKey={insumoType}
            onSelect={(k) => setInsumoType(k as any)}
          />

          <FieldChipGroup
            label="¿Qué producto aplicaste?"
            options={[
              { key: 'Extracto de Algas', label: 'Extracto de Algas' },
              { key: 'Aminoácidos', label: 'Vitaminas' },
              { key: 'Ácidos Húmicos', label: 'Mejorador de Raíz' },
            ]}
            selectedKey={insumoName}
            onSelect={setInsumoName}
          />
        </View>
      )}

      {/* Pie de Navegación del Paso 3 */}
      <View style={[styles.wizardFooter, { borderTopColor: colors.border }]}>
        <TouchableOpacity
          style={[
            styles.backBtn,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
          onPress={handlePrevStep}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Volver al paso 2"
        >
          <Icon name="arrow_left" size={16} color={colors.text} />
          <Text style={[styles.backBtnText, { color: colors.text }]}>Atrás</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.nextBtn,
            {
              backgroundColor: colors.primary,
              borderColor: colors.primaryDark,
            },
          ]}
          onPress={handleNextStep}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Continuar al paso 4"
        >
          <Text style={[styles.nextBtnText, { color: colors.onPrimary }]}>
            Continuar
          </Text>
          <Icon name="arrow_right" size={18} color={colors.onPrimary} />
        </TouchableOpacity>
      </View>
    </Card>
  );

  // PASO 4: FOTOS DEL TRABAJO (OPCIONAL) Y GUARDAR
  const renderStep4 = () => (
    <Card style={styles.sectionCard} variant="flat">
      <View style={styles.sectionHeaderRow}>
        <View style={[styles.stepBadge, { backgroundColor: colors.primary }]}>
          <Text style={[styles.stepBadgeText, { color: colors.onPrimary }]}>4</Text>
        </View>
        <View style={styles.sectionHeaderCol}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Paso 4 de 4: Fotos del trabajo (opcional)
          </Text>
        </View>
      </View>

      {/* Ficha de Resumen del Trabajo Lista para Guardar */}
      <TourTarget id="prod-step4-photos" padding={4} radius={12} style={{ gap: Spacing.md }}>
      <View
        style={[
          styles.liveSummaryBox,
          {
            backgroundColor: colors.surfaceSubtle,
            borderColor: colors.border,
          },
        ]}
      >
        <View style={styles.liveSummaryTopRow}>
          <View style={styles.liveSummaryTopLeft}>
            <View
              style={[
                styles.liveSummaryIconBadge,
                {
                  backgroundColor: colors.primarySoft,
                  borderColor: colors.primaryBorder,
                },
              ]}
            >
              <Icon name={activeLaborOption.iconName} size={18} color={colors.primary} />
            </View>
            <View style={styles.liveSummaryMetaCol}>
              <Text style={[styles.liveSummaryTitle, { color: colors.text }]}>
                {activeLaborOption.title}
              </Text>
              <Text style={[styles.liveSummarySub, { color: colors.textSecondary }]}>
                {activeLot?.code || 'LOTE-AND-001'} • {date}
              </Text>
            </View>
          </View>

          <Badge
            variant="success"
            size="sm"
            iconName="check_circle"
            label="Listo"
          />
        </View>

        <View
          style={[
            styles.liveSummaryMetricsRow,
            {
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
            },
          ]}
        >
          {liveSummaryMetrics.map((metric, idx) => (
            <View
              key={metric.label}
              style={[
                styles.liveSummaryMetricCell,
                idx > 0 && {
                  borderTopWidth: 1,
                  borderTopColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.liveSummaryMetricLabel, { color: colors.textMuted }]}>
                {metric.label}
              </Text>
              <Text
                style={[styles.liveSummaryMetricValue, { color: colors.text }]}
                numberOfLines={1}
              >
                {metric.value}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* Selector / Vista de Fotos Opcionales */}
      {photos.length > 0 ? (
        <View style={styles.photosList}>
          {photos.map((item, idx) => (
            <View
              key={item.id}
              style={[
                styles.photoBox,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Image
                source={{ uri: item.localUri }}
                style={styles.photoImg}
                contentFit="cover"
                transition={250}
              />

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
                    Foto {idx + 1} de {photos.length}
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
                    <Icon name="eye" size={15} color={colors.onPrimary} />
                    <Text style={[styles.photoBtnText, { color: colors.onPrimary }]}>
                      Ver Foto
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.photoDeleteBtn, { backgroundColor: colors.dangerSoft }]}
                    onPress={() => removePhoto(item.id)}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel={`Quitar foto ${idx + 1}`}
                  >
                    <Icon name="trash" size={15} color={colors.danger} />
                    <Text style={[styles.photoDeleteBtnText, { color: colors.danger }]}>
                      Quitar
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))}

          {photos.length < MAX_EVIDENCE_PHOTOS && (
            <View style={styles.photoPickerRow}>
              <TouchableOpacity
                style={[
                  styles.addMorePhotoBtn,
                  {
                    borderColor: colors.primary,
                    backgroundColor: colors.primarySoft,
                  },
                ]}
                onPress={handleLaunchCamera}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="Tomar otra foto de evidencia"
              >
                <Icon name="camera" size={16} color={colors.primary} />
                <Text style={[styles.addMorePhotoBtnText, { color: colors.primary }]}>
                  Tomar foto ({photos.length}/{MAX_EVIDENCE_PHOTOS})
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.addMorePhotoBtn,
                  {
                    borderColor: colors.border,
                    backgroundColor: colors.surfaceSubtle,
                  },
                ]}
                onPress={handleLaunchGallery}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="Seleccionar fotos de la galería"
              >
                <Icon name="image" size={16} color={colors.text} />
                <Text style={[styles.addMorePhotoBtnText, { color: colors.text }]}>
                  Galería
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      ) : (
        <View style={styles.photoPickerRow}>
          <TouchableOpacity
            style={[
              styles.compactCameraBtn,
              {
                borderColor: colors.primary,
                backgroundColor: colors.primarySoft,
              },
            ]}
            onPress={handleLaunchCamera}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Tomar foto con la cámara"
          >
            <Icon name="camera" size={17} color={colors.primary} />
            <Text style={[styles.compactCameraBtnText, { color: colors.primary }]}>
              Tomar Foto
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.compactCameraBtn,
              {
                borderColor: colors.border,
                backgroundColor: colors.surfaceSubtle,
              },
            ]}
            onPress={handleLaunchGallery}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Seleccionar fotos de la galería"
          >
            <Icon name="image" size={17} color={colors.text} />
            <Text style={[styles.compactCameraBtnText, { color: colors.text }]}>
              Elegir de Galería
            </Text>
          </TouchableOpacity>
        </View>
      )}
      </TourTarget>

      {/* Pie de Navegación y Guardado del Paso 4 */}
      <TourTarget id="prod-wizard-footer" padding={6} radius={14}>
        <View style={[styles.wizardFooterCol, { borderTopColor: colors.border }]}>
<TouchableOpacity
              style={[
                styles.saveHeroBtn,
                {
                  backgroundColor: isCurrentDateValid ? colors.primary : colors.surfaceSubtle,
                  borderColor: isCurrentDateValid ? colors.primaryDark : colors.border,
                },
              ]}
              onPress={() => handleSubmit(false)}
              disabled={!isCurrentDateValid}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Guardar este trabajo"
            >
            <Icon
                name="check"
                size={18}
                color={isCurrentDateValid ? colors.onPrimary : colors.textMuted}
              />
            <Text
                style={[
                  styles.saveHeroBtnText,
                  { color: isCurrentDateValid ? colors.onPrimary : colors.textMuted },
                ]}
            >
                Guardar este Trabajo
            </Text>
            </TouchableOpacity>

          <View style={styles.wizardFooterRow}>
<TouchableOpacity
              style={[
                styles.backBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
              onPress={handlePrevStep}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Volver al paso 3"
            >
              <Icon name="arrow_left" size={16} color={colors.text} />
              <Text style={[styles.backBtnText, { color: colors.text }]}>Atrás</Text>
            </TouchableOpacity>

<TouchableOpacity
            style={[
              styles.saveSecondaryBtn,
                styles.saveSecondaryBtnFlex,
              {
                backgroundColor: colors.surfaceSubtle,
                borderColor: colors.border,
              },
            ]}
            onPress={() => handleSubmit(true)}
            disabled={!isCurrentDateValid}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Guardar y anotar otro"
          >
            <Icon name="plus" size={16} color={colors.primary} />
            <Text style={[styles.saveSecondaryBtnText, { color: colors.primary }]}>
              Guardar y anotar otro
            </Text>
          </TouchableOpacity>
          </View>        </View>
      </TourTarget>
    </Card>
  );

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Header
        title="Anotar Trabajo"
        subtitle={`${activeLot?.code || 'Lote 1'} • ${activeParcel?.name || 'Sector Huaycco'}`}
        showBack
        showHelpTour={true}
        onHelpTourPress={() => setIsOnboardingVisible(true)}
      />

      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.canvas}>
          {/* Barra Superior Minimalista de 4 Pasos en 1 sola línea */}
          <TourTarget id="prod-wizard-steps" padding={6} radius={16}>
            <View
              style={[
                styles.wizardStepperBar,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={styles.wizardTabsRow}>
                {WIZARD_STEPS.map((item) => {
                  const isActive = currentStep === item.step;
                  const isCompleted = currentStep > item.step;
                  return (
                    <TouchableOpacity
                      key={item.step}
                      style={[
                        styles.wizardTab,
                        {
                          backgroundColor: isActive
                            ? colors.primary
                            : isCompleted
                            ? colors.primarySoft
                            : colors.surfaceSubtle,
                          borderColor: isActive || isCompleted ? colors.primary : colors.border,
                        },
                      ]}
                      onPress={() => handleSelectStepTab(item.step)}
                      activeOpacity={0.8}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: isActive }}
                      accessibilityLabel={`Paso ${item.step}: ${item.shortLabel}`}
                    >
                      <View
                        style={[
                          styles.wizardTabCircle,
                          {
                            backgroundColor: isActive
                              ? colors.onPrimary
                              : isCompleted
                              ? colors.primary
                              : colors.surfaceSubtle,
                          },
                        ]}
                      >
                        {isCompleted ? (
                          <Icon name="check" size={11} color={colors.onPrimary} />
                        ) : (
                          <Text
                            style={[
                              styles.wizardTabNum,
                              {
                                color: isActive ? colors.primary : colors.textSecondary,
                              },
                            ]}
                          >
                            {item.step}
                          </Text>
                        )}
                      </View>
                      <Text
                        style={[
                          styles.wizardTabLabel,
                          {
                            color: isActive
                              ? colors.onPrimary
                              : isCompleted
                              ? colors.primary
                              : colors.textSecondary,
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {item.shortLabel}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Resumen compacto del contexto elegido en pasos intermedios (2 y 3) */}
              {currentStep > 1 && currentStep < 4 && (
                <View style={[styles.contextStrip, { borderTopColor: colors.border }]}>
                  <Text style={[styles.contextStripText, { color: colors.textSecondary }]} numberOfLines={1}>
                    {activeLot?.code || 'LOTE-AND-001'} • {date}
                    {currentStep > 2 ? ` • ${activeLaborOption.title}` : ''}
                  </Text>
                </View>
              )}
            </View>
          </TourTarget>

          {/* Mensaje de Error / Alerta RN-02 o RN-03 */}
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
                <Icon name="alert" size={18} color={colors.danger} />
                <Text style={[styles.alertText, { color: colors.danger }]}>
                  {errorMsg}
                </Text>
              </View>
            </Card>
          ) : null}

          {/* Vista Secuencial: Solo el paso actual visible */}
          <TourTarget id="prod-active-step-card" padding={6} radius={16}>
            {currentStep === 1 && renderStep1()}
            {currentStep === 2 && renderStep2()}
            {currentStep === 3 && renderStep3()}
            {currentStep === 4 && renderStep4()}
          </TourTarget>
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

      <OnboardingGuideModal
        visible={isOnboardingVisible}
        onClose={() => setIsOnboardingVisible(false)}
        role="productor"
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
              StyleSheet.absoluteFill,
              {
                backgroundColor: colors.ink,
                opacity: 0.65,
              },
            ]}
          />
          <View
            style={[
              styles.successModalCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={styles.successBadgeWrap}>
              <LaborSuccessBadge width={96} height={96} />
            </View>

            <Text style={[styles.successModalTitle, { color: colors.primary }]}>
              Trabajo Guardado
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

            {/* Botones de Acción de Campo */}
            <View style={styles.successModalActions}>
              <TouchableOpacity
                style={[
                  styles.successPrimaryBtn,
                  {
                    backgroundColor: colors.primary,
                    borderColor: colors.primaryDark,
                  },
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
                <Icon name="book_open" size={20} color={colors.onPrimary} />
                <Text style={[styles.successPrimaryBtnText, { color: colors.onPrimary }]}>
                  VER MI CUADERNO
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.successSecondaryBtn,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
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
  controlSection: {
    marginTop: 10,
    gap: 6,
  },
  controlChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  controlChip: {
    minHeight: 36,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlChipText: {
    fontFamily: Fonts.heading,
    fontSize: 12,
    fontWeight: '600',
  },
  screen: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: 120,
    alignItems: 'center',
  },
  contentDesktop: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
  },
  canvas: {
    width: '100%',
    maxWidth: 560,
    gap: Spacing.sm,
  },
  wizardStepperBar: {
    borderRadius: Radius.lg,
    borderWidth: 0,
    padding: 8,
  },
  wizardTabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  wizardTab: {
    flex: 1,
    minHeight: 52,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 2,
    paddingVertical: 8,
    borderRadius: Radius.md,
    borderWidth: 0,
  },
  wizardTabCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wizardTabNum: {
    fontFamily: Fonts.mono,
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  wizardTabLabel: {
    fontFamily: Fonts.heading,
    fontSize: 10,
    fontWeight: '700',
    textAlign: 'center',
  },
  contextStrip: {
    marginTop: 6,
    paddingTop: 6,
    paddingHorizontal: 6,
    borderTopWidth: 1,
  },
  contextStripText: {
    fontFamily: Fonts.mono,
    fontSize: 11,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  fieldSubTitle: {
    fontFamily: Fonts.body,
    fontSize: 12,
    marginBottom: 6,
  },
  alertCard: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.sm,
  },
  alertHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  alertText: {
    flex: 1,
    fontFamily: Fonts.body,
    fontSize: 13,
    fontWeight: '600',
  },
  sectionCard: {
    borderRadius: Radius.xl,
    padding: Spacing.lg,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: Spacing.md,
  },
  stepBadge: {
    width: 32,
    height: 32,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBadgeText: {
    fontFamily: Fonts.heading,
    fontSize: 14,
    fontWeight: '700',
  },
  sectionHeaderCol: {
    flex: 1,
  },
  sectionTitle: {
    fontFamily: Fonts.heading,
    fontSize: 17,
    fontWeight: '700',
    lineHeight: 24,
  },
  lotBox: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 10,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
  },
  lotLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  lotIconCircle: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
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
    fontFamily: Fonts.mono,
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  lotSub: {
    fontFamily: Fonts.body,
    fontSize: 12,
    marginTop: 1,
  },
  changeLotBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    minHeight: 44,
    borderRadius: Radius.sm,
    borderWidth: 1,
    gap: 4,
  },
  changeLotBtnText: {
    fontFamily: Fonts.heading,
    fontSize: 13,
    fontWeight: '600',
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
    flexShrink: 1,
    maxWidth: '100%',
  },
  validationTextOk: {
    flexShrink: 1,
    fontFamily: Fonts.body,
    fontSize: 12,
    fontWeight: '600',
  },
  validationBadgeErr: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
    maxWidth: '100%',
  },
  validationTextErr: {
    flexShrink: 1,
    fontFamily: Fonts.body,
    fontSize: 12,
    fontWeight: '700',
  },

  // Cuadrícula de labores en 2 columnas limpias
  laborsGrid: {
    flexDirection: 'column',
    gap: 10,
  },
  laborBtn: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: Radius.lg,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
    minHeight: 64,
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
    flexShrink: 1,
  },
  laborTitle: {
    fontFamily: Fonts.heading,
    fontSize: 15,
    fontWeight: '700',
    flexShrink: 1,
  },
  laborSub: {
    fontFamily: Fonts.body,
    fontSize: 12,
    marginTop: 2,
    lineHeight: 16,
  },

  detailsGap: {
    gap: Spacing.sm,
  },

  // Evidencia fotográfica compacta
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
    height: 180,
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
  photoPickerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  addMorePhotoBtn: {
    flex: 1,
    minWidth: 130,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: 6,
    minHeight: 46,
  },
  addMorePhotoBtnText: {
    fontFamily: Fonts.heading,
    fontSize: 13,
    fontWeight: '600',
  },
  compactCameraBtn: {
    flex: 1,
    minWidth: 135,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: 8,
    paddingHorizontal: Spacing.sm,
  },
  compactCameraBtnText: {
    fontFamily: Fonts.heading,
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 1,
    textAlign: 'center',
  },

  // Barra de Navegación por Pasos (Atrás / Continuar)
  wizardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.md,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
  },
  wizardFooterCol: {
    gap: Spacing.xs,
    marginTop: Spacing.md,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
  },
  wizardFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    paddingHorizontal: 16,
    borderRadius: Radius.pill,
    borderWidth: 0,
    gap: 4,
  },
  backBtnText: {
    fontFamily: Fonts.heading,
    fontSize: 14,
    fontWeight: '600',
  },
  nextBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    paddingHorizontal: 20,
    borderRadius: Radius.pill,
    borderWidth: 0,
    gap: 8,
  },
  nextBtnFull: {
    width: '100%',
  },
  nextBtnText: {
    fontFamily: Fonts.heading,
    fontSize: 15,
    fontWeight: '700',
  },

  // Resumen y Botones de Guardado en Paso 4
  liveSummaryBox: {
    borderRadius: Radius.md,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: Spacing.sm,
  },
  liveSummaryTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 10,
    gap: 10,
  },
  liveSummaryTopLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  liveSummaryIconBadge: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveSummaryMetaCol: {
    flex: 1,
  },
  liveSummaryTitle: {
    fontFamily: Fonts.heading,
    fontSize: 15,
    fontWeight: '700',
  },
  liveSummarySub: {
    fontFamily: Fonts.mono,
    fontSize: 12,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
    marginTop: 1,
  },
  liveSummaryMetricsRow: {
    flexDirection: 'column',
    alignItems: 'stretch',
    borderTopWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 2,
  },
  liveSummaryMetricCell: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 9,
    gap: 12,
  },
  liveSummaryMetricLabel: {
    fontFamily: Fonts.body,
    fontSize: 11,
    fontWeight: '600',
  },
  liveSummaryMetricValue: {
    fontFamily: Fonts.heading,
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    flexShrink: 1,
    textAlign: 'right',
  },
  saveHeroBtn: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    paddingHorizontal: 12,
    borderRadius: Radius.pill,
    borderWidth: 0,
    gap: 8,
  },
  saveHeroBtnText: {
    fontFamily: Fonts.heading,
    fontSize: 14,
    fontWeight: '700',
    flexShrink: 1,
    textAlign: 'center',
  },
  saveSecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    borderRadius: Radius.pill,
    borderWidth: 0,
    gap: 6,
  },
  saveSecondaryBtnFlex: {
    flex: 1,
    flexShrink: 1,
    paddingHorizontal: 8,
  },
  saveSecondaryBtnText: {
    fontFamily: Fonts.heading,
    fontSize: 13,
    fontWeight: '600',
  },

  // Modal de éxito
  successModalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  successModalCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    alignItems: 'center',
    borderWidth: 1,
  },
  successBadgeWrap: {
    marginBottom: Spacing.xs,
  },
  successModalTitle: {
    fontFamily: Fonts.heading,
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  successModalSubtitle: {
    fontFamily: Fonts.body,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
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
    gap: 8,
  },
  successPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: 8,
  },
  successPrimaryBtnText: {
    fontFamily: Fonts.heading,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  successSecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 46,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: 6,
  },
  successSecondaryBtnText: {
    fontFamily: Fonts.heading,
    fontSize: 14,
    fontWeight: '600',
  },
});
