// expo/app/(productor)/register-activity.tsx
// Cuaderno Digital de Campo - Registro Secuencial de Labores (Wizard 4 Pasos)
// Andean Clarity System (Enterprise Agritech OS) • Cero Emojis • Cero Em-Dashes
// Conexión reactiva instantánea (0 ms de latencia visual) con Snapshot y Outbox offline-first.
// Cumple con reglas agronómicas: RN-02 (fecha válida en America/Lima), RN-03 (materia seca >= 21.5% exportación).

import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  View,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Platform,
  Modal,
  TextInput,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useApp } from '../../src/context/AppProvider';
import { useToast } from '../../src/context/ToastContext';
import { useTheme } from '../../src/theme/ThemeProvider';
import { useResponsive } from '../../src/theme/useResponsive';
import { Radius, Spacing, Fonts } from '../../src/theme/tokens';
import { getTimingConfig, useReducedMotion } from '../../src/theme/motion';
import { Icon } from '../../src/theme/icons';
import { Header } from '../../src/components/ui/Header';
import {
  Card,
  Badge,
  TourTarget,
  Input,
  CalendarDatePicker,
  CalligraphRNText as Text,
  LaborPictogram,
  IconPlate,
  SyncStatusPill,
  SystemIllustration,
  MotionFadeIn,
} from '../../src/components/ui';
import { subscribeTourWizardStep } from '../../src/services/onboardingService';
import { FieldStepper } from '../../src/components/FieldStepper';
import { FieldChipGroup, type FieldChipOption } from '../../src/components/FieldChipGroup';
import { SelectLotModal } from '../../src/components/modals/SelectLotModal';
import { EvidenceInspectModal } from '../../src/components/modals/EvidenceInspectModal';
import { OnboardingGuideModal } from '../../src/components/modals/OnboardingGuideModal';
import {
  MAX_EVIDENCE_PHOTOS,
  mapPickerAssetsToEvidences,
  resizeWebDataUri,
  type PickerAssetLike,
} from '../../src/utils/photoEvidence';
import { SIMPLE_LABORS, type SimpleLaborOption } from '../../src/utils/labors';
import {
  getTodayLimaKey,
  getSpecificDataSchema,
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

type WebCursorStyle = ViewStyle & { cursor: 'pointer' };
const webCursorPointerStyle: WebCursorStyle = { cursor: 'pointer' };

type WizardStep = 1 | 2 | 3 | 4;

const WIZARD_STEPS: { step: WizardStep; shortLabel: string; iconName: string }[] = [
  { step: 1, shortLabel: 'Lugar', iconName: 'parcela' },
  { step: 2, shortLabel: 'Trabajo', iconName: 'grid_view' },
  { step: 3, shortLabel: 'Detalles', iconName: 'clipboard_check' },
  { step: 4, shortLabel: 'Guardar', iconName: 'camera' },
];

function WizardProgressConnector({ progress, color }: { progress: number; color: string }) {
  const reducedMotion = useReducedMotion();
  const animatedProgress = useSharedValue(progress);

  useEffect(() => {
    animatedProgress.value = withTiming(
      progress,
      getTimingConfig('fast', reducedMotion)
    );
  }, [animatedProgress, progress, reducedMotion]);

  const animatedProgressStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: animatedProgress.value }],
  }));

  return (
    <Animated.View
      style={[
        styles.wizardConnectorProgress,
        { backgroundColor: color },
        animatedProgressStyle,
      ]}
    />
  );
}

const CLASSIFICATION_CALIBER_OPTIONS: FieldChipOption[] = [
  { key: 'Calibre 12', label: 'Calibre 12' },
  { key: 'Calibre 14', label: 'Calibre 14' },
  { key: 'Calibre 16', label: 'Calibre 16' },
  { key: 'Calibre 18', label: 'Calibre 18' },
  { key: 'Calibre 20', label: 'Calibre 20' },
  { key: 'Descarte', label: 'Descarte' },
];

interface ClassificationCaliberRow {
  caliber: string;
  kg: string;
}

// El prototipo aprobado prioriza seis trabajos frecuentes en una grilla 2 x 3.
// Las labores estacionales o administrativas quedan disponibles, pero fuera del primer vistazo.
const PRIMARY_LABOR_KEYS: ActivityType[] = [
  'COSECHA',
  'RIEGO',
  'PODA',
  'SANIDAD',
  'FERTILIZACION',
  'SELECCION',
];

const PRIMARY_LABOR_OPTIONS = PRIMARY_LABOR_KEYS
  .map((key) => SIMPLE_LABORS.find((labor) => labor.key === key))
  .filter((labor): labor is SimpleLaborOption => Boolean(labor));

const SECONDARY_LABOR_OPTIONS = SIMPLE_LABORS.filter(
  (labor) => !PRIMARY_LABOR_KEYS.includes(labor.key)
);

function parseOptionalNumber(value: string): number | undefined {
  const normalized = value.trim().replace(',', '.');
  if (!normalized) return undefined;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function optionalText(value: string): string | undefined {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export default function RegisterActivityScreen() {
  const router = useRouter();
  const { lotId, scheduleId } = useLocalSearchParams<{ lotId?: string; scheduleId?: string }>();
  const { snapshot, dispatch } = useApp();
  const toast = useToast();
  const { colors } = useTheme();
  const { isDesktop } = useResponsive();

  const lots = snapshot?.lots || [];
  const defaultLotId = lots[0]?.id || '1';
  const resolvedInitialLotId = lotId && lots.some((l) => l.id === lotId) ? lotId : defaultLotId;

  // Paso activo del asistente secuencial (1 -> 2 -> 3 -> 4)
  const [currentStep, setCurrentStep] = useState<WizardStep>(1);
  const wizardScrollRef = useRef<ScrollView>(null);
  const laborAdvanceTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const appliedScheduleParamRef = useRef<string | null>(null);

  const clearLaborAdvanceTimeout = () => {
    if (laborAdvanceTimeoutRef.current) {
      clearTimeout(laborAdvanceTimeoutRef.current);
      laborAdvanceTimeoutRef.current = null;
    }
  };

  // Sincronización en tiempo real con el recorrido guiado Spotlight
  useEffect(() => {
    const unsubscribe = subscribeTourWizardStep((targetStep) => {
      setCurrentStep(targetStep);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    wizardScrollRef.current?.scrollTo({ y: 0, animated: true });
    if (currentStep !== 2) {
      clearLaborAdvanceTimeout();
    }
  }, [currentStep]);

  useEffect(() => {
    return () => clearLaborAdvanceTimeout();
  }, []);

  // Lote y Modales
  const [selectedLotId, setSelectedLotId] = useState(resolvedInitialLotId);
  const [isLotModalVisible, setIsLotModalVisible] = useState(false);
  const [inspectModalVisible, setInspectModalVisible] = useState(false);
  const [isOnboardingVisible, setIsOnboardingVisible] = useState(false);
  const [showStep1Advanced, setShowStep1Advanced] = useState(false);
  const [showMoreLaborTypes, setShowMoreLaborTypes] = useState(false);

  // Tipo de Labor Activa
  const [activityType, setActivityType] = useState<ActivityType>('COSECHA');
  const [laborWasChosen, setLaborWasChosen] = useState(false);

  useEffect(() => {
    if (SECONDARY_LABOR_OPTIONS.some((labor) => labor.key === activityType)) {
      setShowMoreLaborTypes(true);
    }
  }, [activityType]);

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
  const [irrigationMethod, setIrrigationMethod] = useState<'GOTEO' | 'GRAVEDAD' | 'ASPERSION' | 'MICROASPERSION' | 'SURCOS' | 'OTRO'>('GOTEO');
  const [durationHours, setDurationHours] = useState(2.5);
  const [waterSource, setWaterSource] = useState('Canal Huaycco Alto');

  // 3. Fertilización
  const [fertilizerType, setFertilizerType] = useState<'ORGANICO' | 'QUIMICO' | 'FOLIARES' | 'ORGANOMINERAL' | 'BIOL' | 'ABONO_VERDE'>('ORGANICO');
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

  // Detalle técnico ampliado de labores históricas
  const [irrigationVolumeM3, setIrrigationVolumeM3] = useState('');
  const [irrigationSector, setIrrigationSector] = useState('');
  const [irrigationPressure, setIrrigationPressure] = useState('');
  const [irrigationObservations, setIrrigationObservations] = useState('');
  const [nutrientComposition, setNutrientComposition] = useState('');
  const [phenologicalStage, setPhenologicalStage] = useState('');
  const [fertilizerEquipment, setFertilizerEquipment] = useState('');
  const [fertilizerInputsDetail, setFertilizerInputsDetail] = useState('');
  const [pruningToolsUsed, setPruningToolsUsed] = useState('');
  const [pruningAffectedTrees, setPruningAffectedTrees] = useState('');
  const [pruningResidueManagement, setPruningResidueManagement] = useState('');
  const [sanidadActiveIngredient, setSanidadActiveIngredient] = useState('Azadiractina 1%');
  const [sanidadDosePerCylinder, setSanidadDosePerCylinder] = useState('250 ml / 200L');
  const [sanidadApplicationMethod, setSanidadApplicationMethod] = useState<'MOCHILA' | 'TRACTOR' | 'DRON' | 'MANUAL' | 'OTRO'>('MOCHILA');
  const [sanidadEquipment, setSanidadEquipment] = useState('');
  const [sanidadIncidenceLevel, setSanidadIncidenceLevel] = useState<'BAJA' | 'MEDIA' | 'ALTA'>('MEDIA');
  const [sanidadInputsDetail, setSanidadInputsDetail] = useState('');
  const [harvestMethod, setHarvestMethod] = useState<'MANUAL' | 'COMBINADA' | 'OTRO'>('MANUAL');
  const [harvestCrewCount, setHarvestCrewCount] = useState('');
  const [selectionInFieldKey, setSelectionInFieldKey] = useState('SI');
  const [harvestTransportMethod, setHarvestTransportMethod] = useState('');
  const [packagingBatch, setPackagingBatch] = useState('');
  const [postTemperature, setPostTemperature] = useState('5.5');
  const [postProcessType, setPostProcessType] = useState<'LAVADO' | 'DESINFECCION' | 'ENCERADO' | 'SECADO' | 'ALMACENAMIENTO' | 'OTRO'>('DESINFECCION');
  const [postPackagingType, setPostPackagingType] = useState('');
  const [postSelectionMethod, setPostSelectionMethod] = useState('');
  const [postInputsUsed, setPostInputsUsed] = useState('');
  const [insumoDose, setInsumoDose] = useState('2.5 L/ha');
  const [insumoPurpose, setInsumoPurpose] = useState('Estimular floración y cuajado del fruto');
  const [insumoApplicationMethod, setInsumoApplicationMethod] = useState<'DRENCH' | 'FOLIAR' | 'AL_SUELO' | 'OTRO'>('FOLIAR');
  const [insumoEquipment, setInsumoEquipment] = useState('');
  const [insumoInputsDetail, setInsumoInputsDetail] = useState('');

  // Nuevas labores agrícolas ampliadas
  const [preparacionWorkType, setPreparacionWorkType] = useState<'LIMPIEZA' | 'ARADO' | 'RASTRA' | 'NIVELACION' | 'APORQUE' | 'OTRO'>('LIMPIEZA');
  const [preparacionMethod, setPreparacionMethod] = useState<'MANUAL' | 'MECANICO' | 'MIXTO'>('MANUAL');
  const [preparacionMachinery, setPreparacionMachinery] = useState('');
  const [preparacionDepth, setPreparacionDepth] = useState('');
  const [preparacionArea, setPreparacionArea] = useState('');
  const [preparacionInputs, setPreparacionInputs] = useState('');
  const [preparacionDetail, setPreparacionDetail] = useState('');

  const [siembraMethod, setSiembraMethod] = useState<'PLANTILLA_INJERTADA' | 'TRANSPLANTE' | 'SIEMBRA_DIRECTA' | 'REPLANTE'>('PLANTILLA_INJERTADA');
  const [siembraVariety, setSiembraVariety] = useState<'HASS' | 'FUERTE' | 'OTRO'>('HASS');
  const [siembraRootstock, setSiembraRootstock] = useState('Topa Topa');
  const [siembraPlantsCount, setSiembraPlantsCount] = useState('');
  const [siembraHolesCount, setSiembraHolesCount] = useState('');
  const [siembraDensity, setSiembraDensity] = useState('');
  const [siembraInputs, setSiembraInputs] = useState('');
  const [siembraDetail, setSiembraDetail] = useState('');

  const [deshierboMethod, setDeshierboMethod] = useState<'MANUAL' | 'MECANICO' | 'QUIMICO' | 'MULCH' | 'COBERTURA_VIVA'>('MANUAL');
  const [deshierboTools, setDeshierboTools] = useState('');
  const [deshierboHerbicide, setDeshierboHerbicide] = useState('');
  const [deshierboDose, setDeshierboDose] = useState('');
  const [deshierboArea, setDeshierboArea] = useState('');
  const [deshierboSpecies, setDeshierboSpecies] = useState('');
  const [deshierboDetail, setDeshierboDetail] = useState('');

  const [mantenimientoType, setMantenimientoType] = useState<'TUTORADO' | 'ACLAREO_FRUTOS' | 'MANEJO_COBERTURA' | 'REPARACION_INFRAESTRUCTURA' | 'MULCH' | 'OTRO'>('TUTORADO');
  const [mantenimientoMethodDetail, setMantenimientoMethodDetail] = useState('');
  const [mantenimientoMaterials, setMantenimientoMaterials] = useState('');
  const [mantenimientoAffectedTrees, setMantenimientoAffectedTrees] = useState('');
  const [mantenimientoDetail, setMantenimientoDetail] = useState('');

  const [seleccionTotalKg, setSeleccionTotalKg] = useState('');
  const [seleccionSelectedKg, setSeleccionSelectedKg] = useState('');
  const [seleccionRejectedKg, setSeleccionRejectedKg] = useState('0');
  const [seleccionCriteria, setSeleccionCriteria] = useState('');
  const [seleccionRejectionReason, setSeleccionRejectionReason] = useState('');
  const [seleccionDestination, setSeleccionDestination] = useState<'EXPORTACION' | 'NACIONAL' | 'AGROINDUSTRIA'>('EXPORTACION');
  const [seleccionDetail, setSeleccionDetail] = useState('');

  const [clasificacionTotalKg, setClasificacionTotalKg] = useState('');
  const [clasificacionRows, setClasificacionRows] = useState<ClassificationCaliberRow[]>([
    { caliber: 'Calibre 14', kg: '' },
  ]);
  const [clasificacionMethod, setClasificacionMethod] = useState<'MANUAL' | 'MECANICA' | 'OPTICA'>('MANUAL');
  const [clasificacionPackaging, setClasificacionPackaging] = useState('');
  const [clasificacionNotes, setClasificacionNotes] = useState('');
  const [clasificacionDestination, setClasificacionDestination] = useState<'EXPORTACION' | 'NACIONAL' | 'AGROINDUSTRIA'>('EXPORTACION');

  // Función de reinicio completo del formulario. Evita contaminar el siguiente
  // registro con insumos, métodos o cantidades de una labor anterior.
  const resetForm = () => {
    setCurrentStep(1);
    setPhotos([]);
    setInspectIndex(0);
    setErrorMsg(null);
    setDate(getTodayLimaKey());
    setIsCustomDateMode(false);
    setActivityType('COSECHA');
    setLaborWasChosen(false);
    setResponsibleName('');
    setSelectedScheduleId(null);
    setControlMode('NORMAL');
    setLinkedActivityId(null);
    setCorrectionReason('');

    setCratesCount(1);
    setHarvestDestiny('EXPORTACION');
    setDryMatter(23.4);
    setCaliber('Calibre 14-16');
    setHarvestMethod('MANUAL');
    setHarvestCrewCount('');
    setSelectionInFieldKey('SI');
    setHarvestTransportMethod('');

    setIrrigationMethod('GOTEO');
    setDurationHours(2.5);
    setWaterSource('Canal Huaycco Alto');
    setIrrigationVolumeM3('');
    setIrrigationSector('');
    setIrrigationPressure('');
    setIrrigationObservations('');

    setFertilizerType('ORGANICO');
    setFertilizerName('Biol Enriquecido');
    setDoseKg(25);
    setApplicationMethod('DRENCH');
    setNutrientComposition('');
    setPhenologicalStage('');
    setFertilizerEquipment('');
    setFertilizerInputsDetail('');

    setPruningType('SANITARIA');
    setToolsDisinfectedKey('SI');
    setWasteTreatedKey('SI');
    setPruningToolsUsed('');
    setPruningAffectedTrees('');
    setPruningResidueManagement('');

    setTargetPest('Trips');
    setProductName('Bio-Neem Andino');
    setWaitingPeriodDays(14);
    setSanidadActiveIngredient('Azadiractina 1%');
    setSanidadDosePerCylinder('250 ml / 200L');
    setSanidadApplicationMethod('MOCHILA');
    setSanidadEquipment('');
    setSanidadIncidenceLevel('MEDIA');
    setSanidadInputsDetail('');

    setWashDisinfectionKey('SI');
    setStorageDays(3);
    setPackagingBatch('');
    setPostTemperature('5.5');
    setPostProcessType('DESINFECCION');
    setPostPackagingType('');
    setPostSelectionMethod('');
    setPostInputsUsed('');

    setInsumoType('BIOESTIMULANTE');
    setInsumoName('Extracto de Algas');
    setInsumoDose('2.5 L/ha');
    setInsumoPurpose('Estimular floración y cuajado del fruto');
    setInsumoApplicationMethod('FOLIAR');
    setInsumoEquipment('');
    setInsumoInputsDetail('');

    setPreparacionWorkType('LIMPIEZA');
    setPreparacionMethod('MANUAL');
    setPreparacionMachinery('');
    setPreparacionDepth('');
    setPreparacionArea('');
    setPreparacionInputs('');
    setPreparacionDetail('');

    setSiembraMethod('PLANTILLA_INJERTADA');
    setSiembraVariety('HASS');
    setSiembraRootstock('Topa Topa');
    setSiembraPlantsCount('');
    setSiembraHolesCount('');
    setSiembraDensity('');
    setSiembraInputs('');
    setSiembraDetail('');

    setDeshierboMethod('MANUAL');
    setDeshierboTools('');
    setDeshierboHerbicide('');
    setDeshierboDose('');
    setDeshierboArea('');
    setDeshierboSpecies('');
    setDeshierboDetail('');

    setMantenimientoType('TUTORADO');
    setMantenimientoMethodDetail('');
    setMantenimientoMaterials('');
    setMantenimientoAffectedTrees('');
    setMantenimientoDetail('');

    setSeleccionTotalKg('');
    setSeleccionSelectedKg('');
    setSeleccionRejectedKg('0');
    setSeleccionCriteria('');
    setSeleccionRejectionReason('');
    setSeleccionDestination('EXPORTACION');
    setSeleccionDetail('');

    setClasificacionTotalKg('');
    setClasificacionRows([{ caliber: 'Calibre 14', kg: '' }]);
    setClasificacionMethod('MANUAL');
    setClasificacionPackaging('');
    setClasificacionNotes('');
    setClasificacionDestination('EXPORTACION');
  };

  // Igual que en el prototipo Andean Clarity: elegir el pictograma ya es la acción.
  // El sistema confirma visualmente la tarjeta y avanza solo; no exige buscar un botón al final.
  const handleSelectLabor = (type: ActivityType) => {
    triggerLightHaptic();
    setActivityType(type);
    setLaborWasChosen(true);
    clearLaborAdvanceTimeout();
    laborAdvanceTimeoutRef.current = setTimeout(() => {
      laborAdvanceTimeoutRef.current = null;
      setErrorMsg(null);
      setCurrentStep(3);
    }, 140);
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

  // Deep link desde recordatorios nativos: precargar la labor programada sin
  // sobrescribir una edición manual posterior del agricultor.
  useEffect(() => {
    if (!scheduleId || appliedScheduleParamRef.current === scheduleId) return;
    const linkedSchedule = (snapshot?.schedules || []).find(
      (schedule) => schedule.id === scheduleId && schedule.status === 'PENDIENTE'
    );
    if (!linkedSchedule) return;

    appliedScheduleParamRef.current = scheduleId;
    setSelectedLotId((current) =>
      lots.some((lot) => lot.id === linkedSchedule.lotId) ? linkedSchedule.lotId : current
    );
    setSelectedScheduleId(linkedSchedule.id);
    setActivityType(linkedSchedule.activityType);
  }, [lots, scheduleId, snapshot?.schedules]);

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

  useEffect(() => {
    const exportDryMatterInvalid =
      activityType === 'COSECHA' && harvestDestiny === 'EXPORTACION' && dryMatter < 21.5;
    if (!exportDryMatterInvalid && errorMsg?.includes('RN-03')) {
      setErrorMsg(null);
    }
  }, [activityType, harvestDestiny, dryMatter, errorMsg]);

  const updateClassificationRow = (
    index: number,
    key: keyof ClassificationCaliberRow,
    value: string
  ) => {
    setClasificacionRows((current) =>
      current.map((row, rowIndex) => (rowIndex === index ? { ...row, [key]: value } : row))
    );
  };

  const addClassificationRow = () => {
    setClasificacionRows((current) => {
      if (current.length >= CLASSIFICATION_CALIBER_OPTIONS.length) return current;
      const used = new Set(current.map((row) => row.caliber));
      const nextCaliber =
        CLASSIFICATION_CALIBER_OPTIONS.find((option) => !used.has(option.key))?.key || 'Descarte';
      return [...current, { caliber: nextCaliber, kg: '' }];
    });
  };

  const removeClassificationRow = (index: number) => {
    setClasificacionRows((current) =>
      current.length <= 1 ? current : current.filter((_, rowIndex) => rowIndex !== index)
    );
  };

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
          { label: 'Proceso', value: postProcessType.toLowerCase() },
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
    postProcessType,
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
    }
  };

  const buildSpecificData = (): ActivitySpecificData | undefined => {
    let specificData: ActivitySpecificData | undefined;
    switch (activityType) {
      case 'COSECHA':
        specificData = {
          totalKg: estimatedKg,
          boxCount: cratesCount,
          dryMatterPercentage: dryMatter,
          destiny: harvestDestiny,
          predominantCaliber: caliber,
          harvestMethod,
          crewCount: parseOptionalNumber(harvestCrewCount),
          selectionInField: selectionInFieldKey === 'SI',
          transportMethod: optionalText(harvestTransportMethod),
        };
        break;
      case 'RIEGO':
        specificData = {
          method: irrigationMethod,
          durationHours,
          volumeM3: parseOptionalNumber(irrigationVolumeM3),
          waterSource,
          irrigationSector: optionalText(irrigationSector),
          systemPressure: optionalText(irrigationPressure),
          observations: optionalText(irrigationObservations),
        };
        break;
      case 'FERTILIZACION':
        specificData = {
          fertilizerName,
          fertilizerType,
          doseKg,
          applicationMethod,
          nutrientComposition: optionalText(nutrientComposition),
          phenologicalStage: optionalText(phenologicalStage),
          applicationEquipment: optionalText(fertilizerEquipment),
          inputsDetail: optionalText(fertilizerInputsDetail),
        };
        break;
      case 'PODA':
        specificData = {
          pruningType,
          toolsDisinfected: toolsDisinfectedKey === 'SI',
          wasteTreated: wasteTreatedKey === 'SI',
          toolsUsed: optionalText(pruningToolsUsed),
          affectedTrees: parseOptionalNumber(pruningAffectedTrees),
          residueManagement: optionalText(pruningResidueManagement),
        };
        break;
      case 'SANIDAD':
        specificData = {
          targetPest,
          productName,
          activeIngredient: sanidadActiveIngredient,
          dosePerCylinder: sanidadDosePerCylinder,
          waitingPeriodDays,
          applicationMethod: sanidadApplicationMethod,
          applicationEquipment: optionalText(sanidadEquipment),
          incidenceLevel: sanidadIncidenceLevel,
          inputsDetail: optionalText(sanidadInputsDetail),
        };
        break;
      case 'POSTCOSECHA':
        specificData = {
          packagingBatch,
          washDisinfection: washDisinfectionKey === 'SI',
          temperatureCelsius: parseOptionalNumber(postTemperature) ?? Number.NaN,
          storageDays,
          processType: postProcessType,
          packagingType: optionalText(postPackagingType),
          selectionMethod: optionalText(postSelectionMethod),
          inputsUsed: optionalText(postInputsUsed),
        };
        break;
      case 'APLICACION_INSUMOS':
        specificData = {
          productType: insumoType,
          productName: insumoName,
          doseTotal: insumoDose,
          purpose: insumoPurpose,
          applicationMethod: insumoApplicationMethod,
          applicationEquipment: optionalText(insumoEquipment),
          inputsDetail: optionalText(insumoInputsDetail),
        };
        break;
      case 'PREPARACION_TERRENO':
        specificData = {
          workType: preparacionWorkType,
          method: preparacionMethod,
          machineryUsed: optionalText(preparacionMachinery),
          depthCm: parseOptionalNumber(preparacionDepth),
          areaWorkedM2: parseOptionalNumber(preparacionArea),
          inputsUsed: optionalText(preparacionInputs),
          workDetail: optionalText(preparacionDetail),
        };
        break;
      case 'SIEMBRA':
        specificData = {
          plantingMethod: siembraMethod,
          variety: siembraVariety,
          rootstock: optionalText(siembraRootstock),
          plantsCount: parseOptionalNumber(siembraPlantsCount) ?? Number.NaN,
          holesCount: parseOptionalNumber(siembraHolesCount),
          plantingDensity: optionalText(siembraDensity),
          inputsUsed: optionalText(siembraInputs),
          workDetail: optionalText(siembraDetail),
        };
        break;
      case 'DESHIERBO':
        specificData = {
          method: deshierboMethod,
          toolsUsed: optionalText(deshierboTools),
          herbicideName: optionalText(deshierboHerbicide),
          dose: optionalText(deshierboDose),
          areaWorkedM2: parseOptionalNumber(deshierboArea),
          weedSpecies: optionalText(deshierboSpecies),
          workDetail: optionalText(deshierboDetail),
        };
        break;
      case 'MANTENIMIENTO_CULTIVO':
        specificData = {
          maintenanceType: mantenimientoType,
          methodDetail: mantenimientoMethodDetail,
          materialsUsed: optionalText(mantenimientoMaterials),
          affectedTrees: parseOptionalNumber(mantenimientoAffectedTrees),
          workDetail: optionalText(mantenimientoDetail),
        };
        break;
      case 'SELECCION':
        specificData = {
          totalKg: parseOptionalNumber(seleccionTotalKg) ?? Number.NaN,
          selectedKg: parseOptionalNumber(seleccionSelectedKg) ?? Number.NaN,
          rejectedKg: parseOptionalNumber(seleccionRejectedKg) ?? 0,
          selectionCriteria: seleccionCriteria
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean),
          rejectionReason: optionalText(seleccionRejectionReason),
          destination: seleccionDestination,
          workDetail: optionalText(seleccionDetail),
        };
        break;
      case 'CLASIFICACION':
        specificData = {
          totalKg: parseOptionalNumber(clasificacionTotalKg) ?? Number.NaN,
          caliberDistribution: Object.fromEntries(
            clasificacionRows.map((row) => [row.caliber, parseOptionalNumber(row.kg) ?? Number.NaN])
          ),
          classificationMethod: clasificacionMethod,
          packagingType: optionalText(clasificacionPackaging),
          caliberNotes: optionalText(clasificacionNotes),
          destination: clasificacionDestination,
        };
        break;
    }

    return specificData;
  };

  const validateSpecificStep = (): boolean => {
    const candidate = buildSpecificData();
    if (!candidate) {
      const msg = 'Seleccione un tipo de labor válido.';
      setErrorMsg(msg);
      toast.error('Labor inválida', msg);
      return false;
    }
    const validation = getSpecificDataSchema(activityType).safeParse(candidate);
    if (!validation.success) {
      const detailMsg =
        validation.error.issues[0]?.message || 'Complete correctamente los detalles de la labor.';
      setErrorMsg(detailMsg);
      toast.warning('Detalle técnico incompleto', detailMsg);
      return false;
    }
    return true;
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
    if (target === 4 && !validateSpecificStep()) {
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
      clearLaborAdvanceTimeout();
      setCurrentStep(3);
      return;
    }

    if (currentStep === 3) {
      if (!validateSpecificStep()) {
        return;
      }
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
    clearLaborAdvanceTimeout();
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
    let specificData = buildSpecificData();

    if (!specificData) {
      const msg = 'Seleccione un tipo de labor válido.';
      setErrorMsg(msg);
      toast.error('Labor inválida', msg);
      return;
    }

    const specificValidation = getSpecificDataSchema(activityType).safeParse(specificData);
    if (!specificValidation.success) {
      const detailMsg = specificValidation.error.issues[0]?.message || 'Complete correctamente los detalles de la labor.';
      const msg = `${detailMsg} Regrese al paso 3 para corregir el detalle técnico.`;
      setErrorMsg(msg);
      toast.warning('Detalles incompletos', msg);
      return;
    }
    specificData = specificValidation.data as ActivitySpecificData;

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
        summaryText = `Proceso de ${postProcessType.toLowerCase()} con ${storageDays} días de almacenamiento`;
        break;
      case 'APLICACION_INSUMOS':
        summaryText = `Aplicación de ${insumoName} (${insumoType.toLowerCase()})`;
        break;
      case 'PREPARACION_TERRENO':
        summaryText = `Preparación de terreno: ${preparacionWorkType.toLowerCase()} por método ${preparacionMethod.toLowerCase()}`;
        break;
      case 'SIEMBRA':
        summaryText = `Siembra de ${parseOptionalNumber(siembraPlantsCount) || 0} plantas de palto ${siembraVariety.toLowerCase()}`;
        break;
      case 'DESHIERBO':
        summaryText = `Deshierbo ${deshierboMethod.toLowerCase()} en ${activeLot?.code || 'el lote'}`;
        break;
      case 'MANTENIMIENTO_CULTIVO':
        summaryText = `Mantenimiento del cultivo: ${mantenimientoType.toLowerCase().replace(/_/g, ' ')}`;
        break;
      case 'SELECCION':
        summaryText = `Selección de ${seleccionSelectedKg || 0} kg de fruta para ${seleccionDestination.toLowerCase()}`;
        break;
      case 'CLASIFICACION':
        summaryText = `Clasificación de ${clasificacionTotalKg || 0} kg por ${clasificacionMethod.toLowerCase()}`;
        break;
      default:
        summaryText = `Labor de ${activeLaborOption.title} registrada`;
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
            ¿Dónde y cuándo trabajaste?
          </Text>
        </View>
      </View>

      {/* Selector de Lote */}
      <TourTarget id="prod-step1-lot-date" padding={4} radius={12}>
      <Text style={[styles.fieldSubTitle, { color: colors.textSecondary }]}>
        Lote donde trabajaste:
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
          <IconPlate iconName="parcela" tone="primary" size="md" bordered={false} />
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

        {/* Selector interactivo de fecha personalizada */}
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
            <CalendarDatePicker
              label="Fecha personalizada de la labor"
              value={date}
              onChange={(nextDate) => {
                setErrorMsg(null);
                setDate(nextDate);
              }}
              maxDate={todayLima}
              required
              helperText="Toque el campo para abrir el calendario y seleccionar día, mes y año."
              error={!isCurrentDateValid ? 'No puedes usar una fecha futura' : undefined}
            />
          </View>
        )}

        {/* Indicador de Validación RN-02 */}
        <View style={styles.dateValidationRow}>
          {isCurrentDateValid ? (
            <View style={styles.validationBadgeOk}>
              <Icon name="check" size={14} color={colors.primary} />
              <Text style={[styles.validationTextOk, { color: colors.primary }]}>
                Fecha correcta: {date}
              </Text>
            </View>
          ) : (
            <View style={styles.validationBadgeErr}>
              <Icon name="alert" size={14} color={colors.danger} />
              <Text style={[styles.validationTextErr, { color: colors.danger }]}>
                No puedes usar una fecha futura
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Datos operativos opcionales bajo demanda: responsable, programación y correcciones */}
      {!showStep1Advanced ? (
        <TouchableOpacity
          style={[
            styles.advancedToggle,
            {
              backgroundColor: colors.surfaceSubtle,
              borderColor: colors.border,
            },
          ]}
          onPress={() => {
            triggerLightHaptic();
            setShowStep1Advanced(true);
          }}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Mostrar más datos opcionales de la labor"
        >
          <Icon name="settings" size={17} color={colors.primaryText} />
          <Text style={[styles.advancedToggleText, { color: colors.primaryText }]}>
            Más datos opcionales
          </Text>
          <Icon name="chevron_down" size={16} color={colors.textMuted} />
        </TouchableOpacity>
      ) : (
        <TouchableOpacity
          style={[
            styles.advancedToggle,
            {
              backgroundColor: colors.primarySoft,
              borderColor: colors.primaryBorder,
            },
          ]}
          onPress={() => {
            triggerLightHaptic();
            setShowStep1Advanced(false);
          }}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Ocultar datos opcionales de la labor"
        >
          <Icon name="settings" size={17} color={colors.primaryText} />
          <Text style={[styles.advancedToggleText, { color: colors.primaryText }]}>
            Ocultar datos opcionales
          </Text>
          <Icon name="chevron_up" size={16} color={colors.textMuted} />
        </TouchableOpacity>
      )}

      {showStep1Advanced ? (
      <>
      {/* Control de labores: responsable de campo */}
      <View style={styles.controlSection}>
        <Text style={[styles.fieldSubTitle, { color: colors.textSecondary }]}>
          Responsable que ejecutó la labor:
        </Text>
        <TextInput
          style={[
            styles.textInput,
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
                    styles.textInput,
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
      </>
      ) : null}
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
  const renderStep2 = () => {
    const renderLaborCard = (item: SimpleLaborOption) => {
      const isSelected = laborWasChosen && activityType === item.key;
      return (
        <TouchableOpacity
          key={item.key}
          style={[
            styles.laborBtn,
            isDesktop && styles.laborBtnDesktop,
            {
              backgroundColor: isSelected ? colors.primarySoft : colors.surface,
              borderColor: isSelected ? colors.primary : colors.border,
            },
          ]}
          onPress={() => handleSelectLabor(item.key)}
          activeOpacity={0.8}
          accessibilityRole="radio"
          accessibilityState={{ selected: isSelected }}
          accessibilityLabel={`${item.title}, ${item.sub}`}
        >
          <LaborPictogram type={item.key} size="lg" bordered={false} />

          <View style={styles.laborTextCol}>
            <Text
              style={[
                styles.laborTitle,
                { color: isSelected ? colors.primaryText : colors.text },
              ]}
              numberOfLines={2}
              adjustsFontSizeToFit
              minimumFontScale={0.78}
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
            <View style={[styles.laborSelectedBadge, { backgroundColor: colors.primary }]}>
              <Icon name="check" size={14} color={colors.onPrimary} />
            </View>
          ) : null}
        </TouchableOpacity>
      );
    };

    return (
      <Card style={styles.sectionCard} variant="flat">
        <View style={styles.sectionHeaderRow}>
          <View style={[styles.stepBadge, { backgroundColor: colors.primary }]}>
            <Text style={[styles.stepBadgeText, { color: colors.onPrimary }]}>2</Text>
          </View>
          <View style={styles.sectionHeaderCol}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              ¿Qué hiciste hoy?
            </Text>
          </View>
        </View>
        <Text style={[styles.fieldSubTitle, { color: colors.textSecondary }]}>
          Toca un trabajo y continuarás automáticamente.
        </Text>

        <TourTarget id="prod-step2-labor-grid" padding={4} radius={12}>
          <View style={styles.laborsGrid}>
            {PRIMARY_LABOR_OPTIONS.map(renderLaborCard)}
          </View>
        </TourTarget>

        <TouchableOpacity
          style={[
            styles.moreLaborTypesBtn,
            {
              backgroundColor: colors.surfaceSubtle,
              borderColor: colors.border,
            },
          ]}
          onPress={() => {
            triggerLightHaptic();
            setShowMoreLaborTypes((current) => !current);
          }}
          activeOpacity={0.82}
          accessibilityRole="button"
          accessibilityState={{ expanded: showMoreLaborTypes }}
          accessibilityLabel={showMoreLaborTypes ? 'Ocultar otros trabajos' : 'Ver otros trabajos'}
        >
          <IconPlate iconName="grid_view" tone="neutral" size="sm" bordered={false} />
          <View style={styles.moreLaborTypesTextCol}>
            <Text style={[styles.moreLaborTypesTitle, { color: colors.text }]}>
              {showMoreLaborTypes ? 'Ocultar otros trabajos' : 'Ver otros trabajos'}
            </Text>
            <Text style={[styles.moreLaborTypesSub, { color: colors.textMuted }]} numberOfLines={1}>
              Preparar, sembrar, clasificar o empacar
            </Text>
          </View>
          <Icon
            name={showMoreLaborTypes ? 'chevron_up' : 'chevron_down'}
            size={20}
            color={colors.textSecondary}
          />
        </TouchableOpacity>

        {showMoreLaborTypes ? (
          <View style={[styles.laborsGrid, styles.secondaryLaborsGrid]}>
            {SECONDARY_LABOR_OPTIONS.map(renderLaborCard)}
          </View>
        ) : null}

        {/* Regreso discreto: no hay botón Continuar porque la elección misma avanza. */}
        <View style={[styles.wizardFooter, styles.wizardFooterCenter, { borderTopColor: colors.border }]}>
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
        </View>
      </Card>
    );
  };

  // PASO 3: CUÁNTO Y CÓMO LO HICISTE
  const renderStep3 = () => (
    <Card style={styles.sectionCard} variant="flat">
      <View style={styles.sectionHeaderRow}>
        <View style={[styles.stepBadge, { backgroundColor: colors.primary }]}>
          <Text style={[styles.stepBadgeText, { color: colors.onPrimary }]}>3</Text>
        </View>
        <View style={styles.sectionHeaderCol}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            ¿Cuánto hiciste?
          </Text>
        </View>
      </View>
      <Text style={[styles.fieldSubTitle, { color: colors.textSecondary }]}>
        Usa los botones grandes o toca una cantidad rápida
      </Text>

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
              quickIncrements={[5, 10, 20]}
              visualUnitIcon="package"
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
              helperText={isDryMatterExportPass ? 'Llega al mínimo para exportar' : 'Todavía no llega al mínimo 21.5%'}
            />
          )}

          <FieldChipGroup
            label="Calibre predominante estimado"
            options={[
              { key: 'Calibre 12', label: 'Calibre 12' },
              { key: 'Calibre 14-16', label: 'Calibre 14-16' },
              { key: 'Calibre 18-20', label: 'Calibre 18-20' },
              { key: 'Calibre 22+', label: 'Calibre 22+' },
            ]}
            selectedKey={caliber}
            onSelect={setCaliber}
          />

          <FieldChipGroup
            label="Método de cosecha"
            options={[
              { key: 'MANUAL', label: 'Manual' },
              { key: 'COMBINADA', label: 'Manual con herramientas' },
              { key: 'OTRO', label: 'Otro método' },
            ]}
            selectedKey={harvestMethod}
            onSelect={(k) => setHarvestMethod(k as any)}
          />

          <Input
            label="Personas que participaron"
            value={harvestCrewCount}
            onChangeText={setHarvestCrewCount}
            keyboardType="numeric"
            placeholder="Ejemplo: 6"
            helperText="Opcional. Registre el número de personas de la cuadrilla."
          />

          <FieldChipGroup
            label="¿Seleccionó fruta en campo?"
            options={[
              { key: 'SI', label: 'Sí, seleccioné' },
              { key: 'NO', label: 'No' },
            ]}
            selectedKey={selectionInFieldKey}
            onSelect={setSelectionInFieldKey}
          />

          <Input
            label="Transporte de la fruta"
            value={harvestTransportMethod}
            onChangeText={setHarvestTransportMethod}
            placeholder="Ejemplo: carretilla, camión, acarreo manual"
            maxLength={120}
            helperText="Opcional. Indique cómo se trasladó la cosecha."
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
          />

          <FieldChipGroup
            label="¿Cómo regaste?"
            options={[
              { key: 'GOTEO', label: 'Por Goteo' },
              { key: 'GRAVEDAD', label: 'Por Gravedad' },
              { key: 'ASPERSION', label: 'Por Aspersión' },
              { key: 'MICROASPERSION', label: 'Microaspersión' },
              { key: 'SURCOS', label: 'Por Surcos' },
              { key: 'OTRO', label: 'Otro método' },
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
              { key: 'Pozo', label: 'Pozo' },
              { key: 'Manante', label: 'Manante' },
            ]}
            selectedKey={waterSource}
            onSelect={setWaterSource}
          />

          <Input
            label="Volumen aplicado"
            value={irrigationVolumeM3}
            onChangeText={setIrrigationVolumeM3}
            keyboardType="decimal-pad"
            unit="m³"
            placeholder="Ejemplo: 35"
            helperText="Opcional. Registre el volumen estimado de agua."
          />

          <Input
            label="Sector o turno de riego"
            value={irrigationSector}
            onChangeText={setIrrigationSector}
            placeholder="Ejemplo: Turno 2, sector alto"
            maxLength={160}
          />

          <Input
            label="Presión del sistema"
            value={irrigationPressure}
            onChangeText={setIrrigationPressure}
            placeholder="Ejemplo: 1.2 bar"
            maxLength={80}
            helperText="Opcional, útil para riego presurizado."
          />

          <Input
            label="Observaciones del método"
            value={irrigationObservations}
            onChangeText={setIrrigationObservations}
            placeholder="Ejemplo: se revisaron emisores y fugas"
            maxLength={500}
            multiline
          />
        </View>
      )}

      {/* DETALLES DE FERTILIZACIÓN */}
      {activityType === 'FERTILIZACION' && (
        <View style={styles.detailsGap}>
          <FieldChipGroup
            label="¿Qué tipo de abono usaste?"
            options={[
              { key: 'ORGANICO', label: 'Orgánico' },
              { key: 'QUIMICO', label: 'Químico' },
              { key: 'FOLIARES', label: 'Foliar' },
              { key: 'ORGANOMINERAL', label: 'Organomineral' },
              { key: 'BIOL', label: 'Biol' },
              { key: 'ABONO_VERDE', label: 'Abono verde' },
            ]}
            selectedKey={fertilizerType}
            onSelect={(k) => setFertilizerType(k as any)}
          />

          <Input
            label="Nombre del fertilizante o abono"
            value={fertilizerName}
            onChangeText={setFertilizerName}
            placeholder="Ejemplo: Biol enriquecido, guano, NPK"
            maxLength={120}
            required
          />

          <FieldStepper
            label="¿Cuánto abono echaste?"
            value={doseKg}
            onChange={setDoseKg}
            unit="kilos"
            min={1}
            max={500}
            step={5}
            quickIncrements={[10, 25, 50]}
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

          <Input
            label="Composición o nutrientes"
            value={nutrientComposition}
            onChangeText={setNutrientComposition}
            placeholder="Ejemplo: NPK 20-20-20, materia orgánica"
            maxLength={160}
          />

          <Input
            label="Etapa del cultivo"
            value={phenologicalStage}
            onChangeText={setPhenologicalStage}
            placeholder="Ejemplo: floración, cuajado, llenado"
            maxLength={120}
          />

          <Input
            label="Equipo o herramienta de aplicación"
            value={fertilizerEquipment}
            onChangeText={setFertilizerEquipment}
            placeholder="Ejemplo: inyector, mochila, manual"
            maxLength={160}
          />

          <Input
            label="Detalle de insumos utilizados"
            value={fertilizerInputsDetail}
            onChangeText={setFertilizerInputsDetail}
            placeholder="Ejemplo: 20 kg de guano y 5 L de biol"
            maxLength={500}
            multiline
          />
        </View>
      )}

      {/* DETALLES DE PODA */}
      {activityType === 'PODA' && (
        <View style={styles.detailsGap}>
          <FieldChipGroup
            label="¿Qué tipo de poda hiciste?"
            options={[
              { key: 'SANITARIA', label: 'Sanitaria' },
              { key: 'FORMACION', label: 'Formación' },
              { key: 'MANTENIMIENTO', label: 'Mantenimiento' },
              { key: 'REJUVENECIMIENTO', label: 'Rejuvenecimiento' },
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

          <FieldChipGroup
            label="¿Trataste los residuos de poda?"
            options={[
              { key: 'SI', label: 'Sí, tratados' },
              { key: 'NO', label: 'No' },
            ]}
            selectedKey={wasteTreatedKey}
            onSelect={setWasteTreatedKey}
          />

          <Input
            label="Herramientas utilizadas"
            value={pruningToolsUsed}
            onChangeText={setPruningToolsUsed}
            placeholder="Ejemplo: tijera, serrucho, motosierra"
            maxLength={160}
          />

          <Input
            label="Árboles podados"
            value={pruningAffectedTrees}
            onChangeText={setPruningAffectedTrees}
            keyboardType="numeric"
            placeholder="Ejemplo: 120"
            helperText="Opcional. Número de árboles intervenidos."
          />

          <Input
            label="Manejo de residuos"
            value={pruningResidueManagement}
            onChangeText={setPruningResidueManagement}
            placeholder="Ejemplo: triturados y retirados del lote"
            maxLength={300}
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
              { key: 'Antracnosis', label: 'Antracnosis' },
              { key: 'Phytophthora', label: 'Phytophthora' },
            ]}
            selectedKey={targetPest}
            onSelect={setTargetPest}
          />

          <Input
            label="Plaga, enfermedad o problema específico"
            value={targetPest}
            onChangeText={setTargetPest}
            placeholder="Ejemplo: Trips, arañita roja, antracnosis"
            maxLength={120}
            required
          />

          <FieldChipGroup
            label="¿Con qué producto controlaste?"
            options={[
              { key: 'Bio-Neem Andino', label: 'Extracto de Neem' },
              { key: 'Caldo Sulfocálcico', label: 'Azufre y Cal' },
              { key: 'Jabón Potásico', label: 'Jabón Agrícola' },
              { key: 'Aceite Agrícola', label: 'Aceite Agrícola' },
            ]}
            selectedKey={productName}
            onSelect={setProductName}
          />

          <Input
            label="Nombre comercial del producto"
            value={productName}
            onChangeText={setProductName}
            placeholder="Ejemplo: Bio-Neem Andino"
            maxLength={120}
            required
          />

          <Input
            label="Ingrediente activo"
            value={sanidadActiveIngredient}
            onChangeText={setSanidadActiveIngredient}
            placeholder="Ejemplo: Azadiractina 1%"
            maxLength={160}
            required
          />

          <Input
            label="Dosis por cilindro o mezcla"
            value={sanidadDosePerCylinder}
            onChangeText={setSanidadDosePerCylinder}
            placeholder="Ejemplo: 250 ml / 200L"
            maxLength={120}
            required
          />

          <FieldChipGroup
            label="Método de aplicación"
            options={[
              { key: 'MOCHILA', label: 'Mochila' },
              { key: 'TRACTOR', label: 'Tractor' },
              { key: 'DRON', label: 'Dron' },
              { key: 'MANUAL', label: 'Manual' },
              { key: 'OTRO', label: 'Otro' },
            ]}
            selectedKey={sanidadApplicationMethod}
            onSelect={(k) => setSanidadApplicationMethod(k as any)}
          />

          <FieldChipGroup
            label="Nivel de incidencia observado"
            options={[
              { key: 'BAJA', label: 'Baja' },
              { key: 'MEDIA', label: 'Media' },
              { key: 'ALTA', label: 'Alta' },
            ]}
            selectedKey={sanidadIncidenceLevel}
            onSelect={(k) => setSanidadIncidenceLevel(k as any)}
          />

          <Input
            label="Equipo utilizado"
            value={sanidadEquipment}
            onChangeText={setSanidadEquipment}
            placeholder="Ejemplo: mochila motorizada de 20 L"
            maxLength={160}
          />

          <Input
            label="Detalle de insumos o mezcla"
            value={sanidadInputsDetail}
            onChangeText={setSanidadInputsDetail}
            placeholder="Ejemplo: producto, adherente y volumen total aplicado"
            maxLength={500}
            multiline
          />

          <FieldStepper
            label="Días de espera antes de cosechar"
            value={waitingPeriodDays}
            onChange={setWaitingPeriodDays}
            unit="días"
            min={0}
            max={60}
            step={1}
            quickIncrements={[3, 7, 14]}
          />
        </View>
      )}

      {/* DETALLES DE POSTCOSECHA */}
      {activityType === 'POSTCOSECHA' && (
        <View style={styles.detailsGap}>
          <FieldStepper
            label="Días guardada en acopio"
            value={storageDays}
            onChange={setStorageDays}
            unit="días"
            min={1}
            max={30}
            step={1}
            quickIncrements={[3, 7, 14]}
          />

          <FieldChipGroup
            label="¿Lavaste o desinfectaste la fruta?"
            options={[
              { key: 'SI', label: 'Sí, tratada' },
              { key: 'NO', label: 'No' },
            ]}
            selectedKey={washDisinfectionKey}
            onSelect={setWashDisinfectionKey}
          />

          <FieldChipGroup
            label="Proceso de poscosecha"
            options={[
              { key: 'LAVADO', label: 'Lavado' },
              { key: 'DESINFECCION', label: 'Desinfección' },
              { key: 'ENCERADO', label: 'Encerado' },
              { key: 'SECADO', label: 'Secado' },
              { key: 'ALMACENAMIENTO', label: 'Almacenamiento' },
              { key: 'OTRO', label: 'Otro' },
            ]}
            selectedKey={postProcessType}
            onSelect={(k) => setPostProcessType(k as any)}
          />

          <Input
            label="Lote de empaque o procesamiento"
            value={packagingBatch}
            onChangeText={setPackagingBatch}
            placeholder="Ejemplo: BATCH-2026-HASS-001"
            maxLength={80}
            required
          />

          <Input
            label="Temperatura de almacenamiento"
            value={postTemperature}
            onChangeText={setPostTemperature}
            keyboardType="decimal-pad"
            unit="°C"
            placeholder="Ejemplo: 5.5"
            required
          />

          <Input
            label="Tipo de empaque"
            value={postPackagingType}
            onChangeText={setPostPackagingType}
            placeholder="Ejemplo: caja plástica, caja de cartón, bin"
            maxLength={120}
          />

          <Input
            label="Método de selección previo"
            value={postSelectionMethod}
            onChangeText={setPostSelectionMethod}
            placeholder="Ejemplo: manual por calibre y defectos"
            maxLength={160}
          />

          <Input
            label="Insumos o productos usados"
            value={postInputsUsed}
            onChangeText={setPostInputsUsed}
            placeholder="Ejemplo: cloro permitido, cera, detergente autorizado"
            maxLength={300}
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
              { key: 'Aminoácidos', label: 'Aminoácidos' },
              { key: 'Ácidos Húmicos', label: 'Ácidos Húmicos' },
              { key: 'Biol foliar', label: 'Biol foliar' },
            ]}
            selectedKey={insumoName}
            onSelect={setInsumoName}
          />

          <Input
            label="Nombre del insumo"
            value={insumoName}
            onChangeText={setInsumoName}
            placeholder="Ejemplo: Extracto de algas"
            maxLength={120}
            required
          />

          <Input
            label="Dosis total o concentración"
            value={insumoDose}
            onChangeText={setInsumoDose}
            placeholder="Ejemplo: 2.5 L/ha"
            maxLength={120}
            required
          />

          <Input
            label="Propósito agronómico"
            value={insumoPurpose}
            onChangeText={setInsumoPurpose}
            placeholder="Ejemplo: estimular floración y cuajado"
            maxLength={240}
            required
          />

          <FieldChipGroup
            label="Método de aplicación"
            options={[
              { key: 'DRENCH', label: 'Drench' },
              { key: 'FOLIAR', label: 'Foliar' },
              { key: 'AL_SUELO', label: 'Al suelo' },
              { key: 'OTRO', label: 'Otro' },
            ]}
            selectedKey={insumoApplicationMethod}
            onSelect={(k) => setInsumoApplicationMethod(k as any)}
          />

          <Input
            label="Equipo utilizado"
            value={insumoEquipment}
            onChangeText={setInsumoEquipment}
            placeholder="Ejemplo: mochila, inyector, sistema de riego"
            maxLength={160}
          />

          <Input
            label="Detalle de insumos y mezcla"
            value={insumoInputsDetail}
            onChangeText={setInsumoInputsDetail}
            placeholder="Ejemplo: volumen total, concentración y adjuvantes"
            maxLength={500}
            multiline
          />
        </View>
      )}

      {/* DETALLES DE PREPARACIÓN DEL TERRENO */}
      {activityType === 'PREPARACION_TERRENO' && (
        <View style={styles.detailsGap}>
          <FieldChipGroup
            label="Trabajo realizado"
            options={[
              { key: 'LIMPIEZA', label: 'Limpieza' },
              { key: 'ARADO', label: 'Arado' },
              { key: 'RASTRA', label: 'Rastra' },
              { key: 'NIVELACION', label: 'Nivelación' },
              { key: 'APORQUE', label: 'Aporque' },
              { key: 'OTRO', label: 'Otro' },
            ]}
            selectedKey={preparacionWorkType}
            onSelect={(k) => setPreparacionWorkType(k as any)}
          />

          <FieldChipGroup
            label="Método aplicado"
            options={[
              { key: 'MANUAL', label: 'Manual' },
              { key: 'MECANICO', label: 'Mecánico' },
              { key: 'MIXTO', label: 'Mixto' },
            ]}
            selectedKey={preparacionMethod}
            onSelect={(k) => setPreparacionMethod(k as any)}
          />

          <Input
            label="Maquinaria o herramientas usadas"
            value={preparacionMachinery}
            onChangeText={setPreparacionMachinery}
            placeholder="Ejemplo: tractor, motocultor, azadón"
            maxLength={160}
          />

          <Input
            label="Profundidad de trabajo"
            value={preparacionDepth}
            onChangeText={setPreparacionDepth}
            keyboardType="decimal-pad"
            unit="cm"
            placeholder="Ejemplo: 25"
          />

          <Input
            label="Área trabajada"
            value={preparacionArea}
            onChangeText={setPreparacionArea}
            keyboardType="decimal-pad"
            unit="m²"
            placeholder="Ejemplo: 1200"
          />

          <Input
            label="Insumos utilizados"
            value={preparacionInputs}
            onChangeText={setPreparacionInputs}
            placeholder="Ejemplo: cal, materia orgánica, enmiendas"
            maxLength={300}
          />

          <Input
            label="Detalle del trabajo"
            value={preparacionDetail}
            onChangeText={setPreparacionDetail}
            placeholder="Describa cómo quedó el terreno y qué zonas se trabajaron"
            maxLength={500}
            multiline
          />
        </View>
      )}

      {/* DETALLES DE SIEMBRA */}
      {activityType === 'SIEMBRA' && (
        <View style={styles.detailsGap}>
          <FieldChipGroup
            label="Método de siembra"
            options={[
              { key: 'PLANTILLA_INJERTADA', label: 'Plantilla injertada' },
              { key: 'TRANSPLANTE', label: 'Transplante' },
              { key: 'SIEMBRA_DIRECTA', label: 'Siembra directa' },
              { key: 'REPLANTE', label: 'Replante' },
            ]}
            selectedKey={siembraMethod}
            onSelect={(k) => setSiembraMethod(k as any)}
            columns={1}
          />

          <FieldChipGroup
            label="Variedad sembrada"
            options={[
              { key: 'HASS', label: 'Hass' },
              { key: 'FUERTE', label: 'Fuerte' },
              { key: 'OTRO', label: 'Otra' },
            ]}
            selectedKey={siembraVariety}
            onSelect={(k) => setSiembraVariety(k as any)}
          />

          <Input
            label="Número de plantas o plantillas"
            value={siembraPlantsCount}
            onChangeText={setSiembraPlantsCount}
            keyboardType="numeric"
            placeholder="Ejemplo: 80"
            required
          />

          <Input
            label="Portainjerto"
            value={siembraRootstock}
            onChangeText={setSiembraRootstock}
            placeholder="Ejemplo: Topa Topa, criollo"
            maxLength={120}
          />

          <Input
            label="Hoyos preparados"
            value={siembraHolesCount}
            onChangeText={setSiembraHolesCount}
            keyboardType="numeric"
            placeholder="Ejemplo: 80"
          />

          <Input
            label="Densidad o distanciamiento"
            value={siembraDensity}
            onChangeText={setSiembraDensity}
            placeholder="Ejemplo: 5 m x 5 m"
            maxLength={120}
          />

          <Input
            label="Insumos utilizados"
            value={siembraInputs}
            onChangeText={setSiembraInputs}
            placeholder="Ejemplo: compost, cascarilla, micorrizas"
            maxLength={300}
          />

          <Input
            label="Detalle del trabajo"
            value={siembraDetail}
            onChangeText={setSiembraDetail}
            placeholder="Describa el estado de plantillas, riego inicial o reposición"
            maxLength={500}
            multiline
          />
        </View>
      )}

      {/* DETALLES DE DESHIERBO */}
      {activityType === 'DESHIERBO' && (
        <View style={styles.detailsGap}>
          <FieldChipGroup
            label="Método de deshierbo"
            options={[
              { key: 'MANUAL', label: 'Manual' },
              { key: 'MECANICO', label: 'Mecánico' },
              { key: 'QUIMICO', label: 'Químico' },
              { key: 'MULCH', label: 'Mulch' },
              { key: 'COBERTURA_VIVA', label: 'Cobertura viva' },
            ]}
            selectedKey={deshierboMethod}
            onSelect={(k) => setDeshierboMethod(k as any)}
          />

          <Input
            label="Herramientas utilizadas"
            value={deshierboTools}
            onChangeText={setDeshierboTools}
            placeholder="Ejemplo: azadón, guadaña, motoguadaña"
            maxLength={160}
          />

          {deshierboMethod === 'QUIMICO' && (
            <>
              <Input
                label="Herbicida utilizado"
                value={deshierboHerbicide}
                onChangeText={setDeshierboHerbicide}
                placeholder="Nombre comercial del herbicida"
                maxLength={160}
                required
              />
              <Input
                label="Dosis aplicada"
                value={deshierboDose}
                onChangeText={setDeshierboDose}
                placeholder="Ejemplo: 2 L/ha"
                maxLength={120}
                required
              />
            </>
          )}

          <Input
            label="Área trabajada"
            value={deshierboArea}
            onChangeText={setDeshierboArea}
            keyboardType="decimal-pad"
            unit="m²"
            placeholder="Ejemplo: 1500"
          />

          <Input
            label="Maleza predominante"
            value={deshierboSpecies}
            onChangeText={setDeshierboSpecies}
            placeholder="Ejemplo: kikuyo, cola de caballo"
            maxLength={160}
          />

          <Input
            label="Detalle del trabajo"
            value={deshierboDetail}
            onChangeText={setDeshierboDetail}
            placeholder="Describa cobertura, residuos, precauciones o zonas intervenidas"
            maxLength={500}
            multiline
          />
        </View>
      )}

      {/* DETALLES DE MANTENIMIENTO DEL CULTIVO */}
      {activityType === 'MANTENIMIENTO_CULTIVO' && (
        <View style={styles.detailsGap}>
          <FieldChipGroup
            label="Tipo de mantenimiento"
            options={[
              { key: 'TUTORADO', label: 'Tutorado' },
              { key: 'ACLAREO_FRUTOS', label: 'Aclareo de frutos' },
              { key: 'MANEJO_COBERTURA', label: 'Cobertura' },
              { key: 'REPARACION_INFRAESTRUCTURA', label: 'Infraestructura' },
              { key: 'MULCH', label: 'Mulch' },
              { key: 'OTRO', label: 'Otro' },
            ]}
            selectedKey={mantenimientoType}
            onSelect={(k) => setMantenimientoType(k as any)}
            columns={1}
          />

          <Input
            label="Método aplicado"
            value={mantenimientoMethodDetail}
            onChangeText={setMantenimientoMethodDetail}
            placeholder="Ejemplo: tutorado con estacas y amarre suave"
            maxLength={300}
            required
            multiline
          />

          <Input
            label="Materiales utilizados"
            value={mantenimientoMaterials}
            onChangeText={setMantenimientoMaterials}
            placeholder="Ejemplo: estacas, soga, rafia, paja"
            maxLength={300}
          />

          <Input
            label="Árboles intervenidos"
            value={mantenimientoAffectedTrees}
            onChangeText={setMantenimientoAffectedTrees}
            keyboardType="numeric"
            placeholder="Ejemplo: 140"
          />

          <Input
            label="Detalle adicional"
            value={mantenimientoDetail}
            onChangeText={setMantenimientoDetail}
            placeholder="Describa observaciones del mantenimiento realizado"
            maxLength={500}
            multiline
          />
        </View>
      )}

      {/* DETALLES DE SELECCIÓN DE FRUTA */}
      {activityType === 'SELECCION' && (
        <View style={styles.detailsGap}>
          <Input
            label="Total evaluado"
            value={seleccionTotalKg}
            onChangeText={setSeleccionTotalKg}
            keyboardType="decimal-pad"
            unit="kg"
            placeholder="Ejemplo: 850"
            required
          />

          <Input
            label="Fruta seleccionada"
            value={seleccionSelectedKg}
            onChangeText={setSeleccionSelectedKg}
            keyboardType="decimal-pad"
            unit="kg"
            placeholder="Ejemplo: 790"
            required
          />

          <Input
            label="Fruta descartada"
            value={seleccionRejectedKg}
            onChangeText={setSeleccionRejectedKg}
            keyboardType="decimal-pad"
            unit="kg"
            placeholder="Ejemplo: 60"
          />

          <Input
            label="Criterios de selección"
            value={seleccionCriteria}
            onChangeText={setSeleccionCriteria}
            placeholder="Separados por coma. Ejemplo: calibre, ausencia de daño, madurez"
            maxLength={300}
            required
            multiline
          />

          <Input
            label="Motivo principal de descarte"
            value={seleccionRejectionReason}
            onChangeText={setSeleccionRejectionReason}
            placeholder="Ejemplo: daño de trips, golpes, bajo calibre"
            maxLength={300}
          />

          <FieldChipGroup
            label="Destino de la fruta seleccionada"
            options={[
              { key: 'EXPORTACION', label: 'Exportación' },
              { key: 'NACIONAL', label: 'Mercado nacional' },
              { key: 'AGROINDUSTRIA', label: 'Agroindustria' },
            ]}
            selectedKey={seleccionDestination}
            onSelect={(k) => setSeleccionDestination(k as any)}
            columns={1}
          />

          <Input
            label="Detalle del trabajo"
            value={seleccionDetail}
            onChangeText={setSeleccionDetail}
            placeholder="Observaciones del proceso de selección"
            maxLength={500}
            multiline
          />
        </View>
      )}

      {/* DETALLES DE CLASIFICACIÓN POR CALIBRE */}
      {activityType === 'CLASIFICACION' && (
        <View style={styles.detailsGap}>
          <Input
            label="Total clasificado"
            value={clasificacionTotalKg}
            onChangeText={setClasificacionTotalKg}
            keyboardType="decimal-pad"
            unit="kg"
            placeholder="Ejemplo: 790"
            required
          />

          {clasificacionRows.map((row, rowIndex) => {
            const usedByOtherRows = new Set(
              clasificacionRows
                .filter((_, otherIndex) => otherIndex !== rowIndex)
                .map((otherRow) => otherRow.caliber)
            );
            const availableOptions = CLASSIFICATION_CALIBER_OPTIONS.filter(
              (option) => !usedByOtherRows.has(option.key)
            );
            return (
              <View
                key={`classification-row-${rowIndex}`}
                style={[
                  styles.classificationRow,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={styles.classificationRowHeader}>
                  <Text style={[styles.fieldSubTitle, { color: colors.textSecondary }]}>
                    {`Calibre o categoría ${rowIndex + 1}`}
                  </Text>
                  {clasificacionRows.length > 1 ? (
                    <TouchableOpacity
                      onPress={() => removeClassificationRow(rowIndex)}
                      style={styles.classificationRemoveButton}
                      accessibilityRole="button"
                      accessibilityLabel={`Quitar calibre o categoría ${rowIndex + 1}`}
                      hitSlop={8}
                    >
                      <Icon name="x" size={14} color={colors.danger} />
                    </TouchableOpacity>
                  ) : null}
                </View>
                <FieldChipGroup
                  label="Seleccione el calibre"
                  options={availableOptions}
                  selectedKey={row.caliber}
                  onSelect={(key) => updateClassificationRow(rowIndex, 'caliber', key)}
                />
                <Input
                  label="Kilos registrados"
                  value={row.kg}
                  onChangeText={(value) => updateClassificationRow(rowIndex, 'kg', value)}
                  keyboardType="decimal-pad"
                  unit="kg"
                  placeholder="Ejemplo: 420"
                  required={rowIndex === 0}
                />
              </View>
            );
          })}

          {clasificacionRows.length < CLASSIFICATION_CALIBER_OPTIONS.length ? (
            <TouchableOpacity
              onPress={addClassificationRow}
              style={[
                styles.classificationAddButton,
                {
                  borderColor: colors.primaryBorder,
                  backgroundColor: colors.primarySoft,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Agregar otro calibre o categoría"
            >
              <Icon name="plus" size={15} color={colors.primary} />
              <Text style={[styles.classificationAddText, { color: colors.primary }]}>
                Agregar otro calibre o descarte
              </Text>
            </TouchableOpacity>
          ) : null}

          <FieldChipGroup
            label="Método de clasificación"
            options={[
              { key: 'MANUAL', label: 'Manual' },
              { key: 'MECANICA', label: 'Mecánica' },
              { key: 'OPTICA', label: 'Óptica' },
            ]}
            selectedKey={clasificacionMethod}
            onSelect={(k) => setClasificacionMethod(k as any)}
          />

          <Input
            label="Tipo de empaque"
            value={clasificacionPackaging}
            onChangeText={setClasificacionPackaging}
            placeholder="Ejemplo: caja de 10 kg, bin, malla"
            maxLength={120}
          />

          <Input
            label="Notas de calibres"
            value={clasificacionNotes}
            onChangeText={setClasificacionNotes}
            placeholder="Ejemplo: resto distribuido en calibres 18 y 20"
            maxLength={300}
          />

          <FieldChipGroup
            label="Destino de la fruta clasificada"
            options={[
              { key: 'EXPORTACION', label: 'Exportación' },
              { key: 'NACIONAL', label: 'Mercado nacional' },
              { key: 'AGROINDUSTRIA', label: 'Agroindustria' },
            ]}
            selectedKey={clasificacionDestination}
            onSelect={(k) => setClasificacionDestination(k as any)}
            columns={1}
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
            Fotos y revisión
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
            <LaborPictogram type={activityType} size="md" bordered={false} />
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
          </View>
        </View>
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
        ref={wizardScrollRef}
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
                <View style={styles.wizardConnectorTrack} pointerEvents="none">
                  <View style={[styles.wizardConnectorBase, { backgroundColor: colors.border }]} />
                  <WizardProgressConnector
                    progress={(currentStep - 1) / (WIZARD_STEPS.length - 1)}
                    color={colors.primary}
                  />
                </View>
                {WIZARD_STEPS.map((item) => {
                  const isActive = currentStep === item.step;
                  const isCompleted = currentStep > item.step;
                  return (
                    <TouchableOpacity
                      key={item.step}
                      style={styles.wizardTab}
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
                              ? colors.primary
                              : isCompleted
                              ? colors.success
                              : colors.surface,
                            borderColor: isActive
                              ? colors.primary
                              : isCompleted
                              ? colors.success
                              : colors.borderStrong,
                          },
                        ]}
                      >
                        <Icon
                          name={isCompleted ? 'check' : item.iconName}
                          size={17}
                          color={isActive || isCompleted ? colors.onPrimary : colors.textSecondary}
                        />
                      </View>
                      <Text
                        style={[
                          styles.wizardTabLabel,
                          {
                            color: isActive
                              ? colors.primaryText
                              : isCompleted
                              ? colors.success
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
            <MotionFadeIn key={`wizard-step-${currentStep}`} duration={190} distance={9}>
              {currentStep === 1 && renderStep1()}
              {currentStep === 2 && renderStep2()}
              {currentStep === 3 && renderStep3()}
              {currentStep === 4 && renderStep4()}
            </MotionFadeIn>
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
                backgroundColor: colors.overlay,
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
            <View
              style={[
                styles.successArtFrame,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.border,
                },
              ]}
            >
              <SystemIllustration
                name="registrationSuccess"
                contentFit="cover"
                style={styles.successArtImage}
                accessibilityLabel="Ilustración de cosecha guardada correctamente"
              />
            </View>

            <Text style={[styles.successModalTitle, { color: colors.primary }]}>
              Trabajo guardado
            </Text>
            <Text style={[styles.successModalSubtitle, { color: colors.textSecondary }]}>
              Está guardado en este teléfono. Se enviará cuando tengas señal.
            </Text>

            <View style={styles.successStatusWrap}>
              <SyncStatusPill state="local" label="En el teléfono" />
            </View>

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
                  Ver mi cuaderno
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
                  Anotar otro trabajo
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
  advancedToggle: {
    minHeight: 52,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    marginTop: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  advancedToggleText: {
    flex: 1,
    fontFamily: Fonts.heading,
    fontSize: 14,
    fontWeight: '700',
  },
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
    borderRadius: Radius.xl,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  wizardTabsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 2,
    position: 'relative',
  },
  wizardConnectorTrack: {
    position: 'absolute',
    left: '12.5%',
    right: '12.5%',
    top: 22,
    height: 2,
    zIndex: 0,
  },
  wizardConnectorBase: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: Radius.full,
  },
  wizardConnectorProgress: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: '100%',
    transformOrigin: 'left center',
    borderRadius: Radius.full,
  },
  wizardTab: {
    flex: 1,
    minHeight: 60,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 4,
    paddingHorizontal: 2,
    paddingVertical: 5,
    borderRadius: Radius.md,
    zIndex: 1,
    ...(Platform.OS === 'web' ? webCursorPointerStyle : {}),
  },
  wizardTabCircle: {
    width: 34,
    height: 34,
    borderRadius: Radius.full,
    borderWidth: 1.5,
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
    fontSize: 12,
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
  textInput: {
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
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  secondaryLaborsGrid: {
    marginTop: Spacing.sm,
  },
  moreLaborTypesBtn: {
    minHeight: 64,
    borderRadius: Radius.md,
    borderWidth: 1,
    marginTop: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  moreLaborTypesTextCol: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  moreLaborTypesTitle: {
    fontFamily: Fonts.heading,
    fontSize: 15,
    fontWeight: '700',
  },
  moreLaborTypesSub: {
    fontFamily: Fonts.body,
    fontSize: 11,
  },
  laborBtn: {
    width: '48%',
    flexGrow: 1,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
    minHeight: 142,
    position: 'relative',
  },
  laborBtnDesktop: {
    width: '31%',
    minHeight: 136,
  },
  laborSelectedBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  laborIconWrap: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  laborTextCol: {
    alignItems: 'center',
    flexShrink: 1,
  },
  laborTitle: {
    fontFamily: Fonts.heading,
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 20,
    textAlign: 'center',
    flexShrink: 1,
  },
  laborSub: {
    fontFamily: Fonts.body,
    fontSize: 12,
    marginTop: 2,
    lineHeight: 15,
    textAlign: 'center',
  },

  detailsGap: {
    gap: Spacing.sm,
  },
  classificationRow: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    gap: Spacing.xs,
  },
  classificationRowHeader: {
    minHeight: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  classificationRemoveButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  classificationAddButton: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm,
  },
  classificationAddText: {
    fontFamily: Fonts.body,
    fontSize: 13,
    fontWeight: '700',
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
    minHeight: 56,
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
  wizardFooterCenter: {
    justifyContent: 'center',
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
    minHeight: 64,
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
    fontSize: 16,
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
    minHeight: 64,
    paddingHorizontal: 18,
    borderRadius: Radius.lg,
    borderWidth: 0,
    gap: 8,
  },
  saveHeroBtnText: {
    fontFamily: Fonts.heading,
    fontSize: 18,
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
  successArtFrame: {
    width: 188,
    height: 126,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    marginBottom: Spacing.sm,
  },
  successArtImage: {
    width: '100%',
    height: '100%',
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
  successStatusWrap: {
    marginTop: Spacing.sm,
    marginBottom: Spacing.xs,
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
