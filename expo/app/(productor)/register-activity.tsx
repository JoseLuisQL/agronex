// expo/app/(productor)/register-activity.tsx
// Cuaderno Digital de Campo - Registro de Labores con Cero Latencia (Offline-First)
// Réplica de Stitch MCP (Screen f623443680c848b0ad417b162242ff63 & 03f7fd937007479fa79ed84f0867f2f2)
// Soporte Completo de las 7 Labores Agronómicas de Palto Hass en Andarapa
// Soporte Responsivo Escritorio / Tablet / Móvil
// REGLA: Cero emojis. Iconografía vectorial estricta con MaterialIcons. Ergonomía andina (52-54px).

import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Image,
  Alert,
  Switch,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Typography, Shadows } from '../../src/theme/tokens';
import { Header } from '../../src/components/Header';
import { SelectLotModal } from '../../src/components/modals/SelectLotModal';
import { EvidenceInspectModal } from '../../src/components/modals/EvidenceInspectModal';
import {
  getTodayLimaKey,
  validateNonFutureDate,
  type ActivityType,
  type ActivitySpecificData,
  type ClientAction,
  type Evidence,
} from '../../../packages/contracts/src';

const SAMPLE_AVOCADO_HARVEST_PHOTO =
  'https://lh3.googleusercontent.com/aida/AEtjO1WZ1H0wNyvGoI8K3ZOkAc4r583aM-dXgrIOla-ZS3PM0yaZxzL7KMfdgkgdHEFSBlx-OqPkWborkMses-6kJYf48DCWQEMFfdRF3MAI8zLgo1zlpuvfDswlqaqrci3KnBBvgqV51ZljmnlteVnAmhSjeR8irIo2ctktNoWFCOsixIj1hTNJe-kav256i1CdIFZAUjcMs6WmCIQR-G3R04GOFQgXNHb6wj2b3UKAd3435chmQ7bifFPo02g';

interface LaborOption {
  key: ActivityType;
  label: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  sub: string;
}

const LABOR_ITEMS: LaborOption[] = [
  { key: 'COSECHA', label: 'Cosecha', icon: 'shopping-basket', sub: 'Materia seca y jabas' },
  { key: 'RIEGO', label: 'Riego', icon: 'water-drop', sub: 'Goteo / volumen' },
  { key: 'FERTILIZACION', label: 'Fertilización', icon: 'eco', sub: 'Biol / Guano' },
  { key: 'PODA', label: 'Poda', icon: 'content-cut', sub: 'Sanitaria / Deschuponado' },
  { key: 'SANIDAD', label: 'Fitosanitario', icon: 'pest-control', sub: 'Plagas y LMR' },
  { key: 'POSTCOSECHA', label: 'Postcosecha', icon: 'inventory-2', sub: 'Empaque y frío' },
  { key: 'APLICACION_INSUMOS', label: 'Insumos', icon: 'science', sub: 'Bioestimulantes' },
];

export default function RegisterActivityScreen() {
  const router = useRouter();
  const { snapshot, dispatch } = useApp();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;

  const lots = snapshot?.lots || [];
  const defaultLotId = lots[0]?.id || '1';

  // Modal states
  const [selectedLotId, setSelectedLotId] = useState(defaultLotId);
  const [isLotModalVisible, setIsLotModalVisible] = useState(false);
  const [inspectModalVisible, setInspectModalVisible] = useState(false);

  // General Activity State
  const [activityType, setActivityType] = useState<ActivityType>('COSECHA');
  const [date, setDate] = useState(getTodayLimaKey());
  const [photoUri, setPhotoUri] = useState<string | null>(SAMPLE_AVOCADO_HARVEST_PHOTO);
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
  const [waterSource, setWaterSource] = useState('Canal Huaycco Alto / Reservorio');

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
  const [insumoName, setInsumoName] = useState('Extracto de Algas Ascophyllum');
  const [doseTotal, setDoseTotal] = useState('2.5 L/ha');
  const [agronomicPurpose, setAgronomicPurpose] = useState('Estimular cuajado y tolerancia a estrés hídrico');

  const activeLot = lots.find((l) => l.id === selectedLotId) || lots[0];

  const adjustCrates = (amount: number) => {
    setCratesCount((prev) => Math.max(1, prev + amount));
  };

  const isDryMatterExportPass = Number(dryMatter) >= 21.5;
  const estimatedKg = cratesCount * 20;

  const currentInspectEvidence: Evidence | null = photoUri
    ? {
        id: 'inspect-temp',
        activityId: 'current-act',
        lotId: selectedLotId,
        remoteUrl: photoUri,
        caption: `Evidencia fotográfica de ${activityType} - Lote ${activeLot?.code || '01'}`,
        capturedAt: new Date().toISOString(),
      }
    : null;

  const handleSubmit = (registerAnother = false) => {
    setErrorMsg(null);

    // RN-02: Prohibición de fechas futuras
    if (!validateNonFutureDate(date)) {
      setErrorMsg('RN-02: No se permiten labores con fechas futuras en la zona horaria de Andarapa.');
      return;
    }

    // RN-03: Control de materia seca en cosecha para exportación
    if (activityType === 'COSECHA' && harvestDestiny === 'EXPORTACION' && Number(dryMatter) < 21.5) {
      setErrorMsg('RN-03: Para exportación de palto Hass la materia seca debe ser ≥ 21.5%. Cambie el destino o verifique la muestra.');
      return;
    }

    // Construcción de datos específicos según labor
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
        producerId: snapshot?.me?.id || '20000002',
        type: activityType,
        date,
        description: `Labor de ${activityType} registrada en ${activeLot?.code || 'LOTE-AND-001'} • Andarapa OS`,
        specificData,
      },
      localEvidence: photoUri
        ? [
            {
              id: crypto.randomUUID(),
              base64OrUri: photoUri,
              caption: `Evidencia fotográfica ${activityType} - ${activeLot?.code || 'LOTE-AND-001'}`,
            },
          ]
        : undefined,
    };

    dispatch(action);

    if (registerAnother) {
      Alert.alert('Labor Guardada (0ms)', 'Persistido en almacenamiento local. Puedes ingresar otra labor.');
      setCratesCount(28);
    } else {
      Alert.alert(
        'Labor Guardada en Dispositivo',
        '0 ms de latencia: Persistido en el almacenamiento seguro local con firma SHA-256 inmutable. Se sincronizará automáticamente al detectar red.',
        [{ text: 'Ver Cuaderno', onPress: () => router.replace('/(productor)') }]
      );
    }
  };

  return (
    <View style={styles.screen}>
      {/* 1. Cabecera Oficial Andarapa OS */}
      <Header showBack />

      {/* 2. Field Offline Mode Telemetry Banner (Stitch Banner) */}
      <View style={styles.offlineFieldBanner}>
        <View style={styles.offlineBannerLeft}>
          <MaterialIcons name="cloud-off" size={20} color={Colors.tertiaryFixedDim} style={{ marginRight: 8 }} />
          <View>
            <Text style={styles.offlineBannerTitle}>MODO CAMPO OFFLINE</Text>
            <Text style={styles.offlineBannerSub}>Almacenamiento en dispositivo • Sincronización diferida</Text>
          </View>
        </View>
        <View style={styles.zeroSignalBadge}>
          <Text style={styles.zeroSignalText}>CERO SEÑAL</Text>
        </View>
      </View>

      <ScrollView style={styles.container} contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]} showsVerticalScrollIndicator={false}>
        <View style={[styles.canvas, isDesktop && styles.canvasDesktop]}>
          {/* ======================================================= */}
          {/* COLUMNA 1 (En Móvil: Apilado | En Escritorio: Izquierda) */}
          {/* ======================================================= */}
          <View style={[styles.columnWrapper, isDesktop && styles.columnLeftDesktop]}>
            {/* Título de Pantalla y Ancla de Altitud */}
            <View style={styles.screenHeaderRow}>
              <View>
                <Text style={styles.pageTitle}>Registro de Labor</Text>
                <Text style={styles.pageSubtitle}>Cuaderno de Campo Digital • Valle Andarapa</Text>
              </View>
              <View style={styles.altitudeAnchorBox}>
                <Text style={styles.altitudeAnchorLabel}>ALTITUD PARCELA</Text>
                <Text style={styles.altitudeAnchorValue}>2,850 msnm</Text>
              </View>
            </View>

            {errorMsg ? (
              <View style={styles.errorAlertCard} accessibilityRole="alert" accessibilityLiveRegion="assertive">
                <View style={styles.errorAlertHeader}>
                  <MaterialIcons name="error-outline" size={18} color="#BA1A1A" style={{ marginRight: 6 }} />
                  <Text style={styles.errorAlertTitle}>ATENCIÓN AGRONÓMICA</Text>
                </View>
                <Text style={styles.errorAlertBody}>{errorMsg}</Text>
              </View>
            ) : null}

            {/* 1. Selector de Parcela & Lote con Modal */}
            <View style={styles.sectionCard}>
              <View style={styles.sectionTitleRow}>
                <View style={styles.flexRow}>
                  <MaterialIcons name="location-on" size={20} color={Colors.primary} style={{ marginRight: 4 }} />
                  <Text style={styles.sectionLabelPrimary}>PARCELA Y LOTE SELECCIONADO</Text>
                </View>
                <TouchableOpacity
                  style={styles.changeLotBtn}
                  activeOpacity={0.7}
                  onPress={() => setIsLotModalVisible(true)}
                  accessibilityRole="button"
                  accessibilityLabel="Cambiar de Lote Seleccionado"
                >
                  <Text style={styles.changeLotBtnText}>Cambiar Lote</Text>
                  <MaterialIcons name="swap-horiz" size={18} color={Colors.primary} />
                </TouchableOpacity>
              </View>

              <View style={styles.lotInfoBox}>
                <View style={styles.lotInfoHeader}>
                  <Text style={styles.lotTitle}>{activeLot?.code || 'LOTE-AND-001'} - Hass</Text>
                  <View style={styles.activeProductionBadge}>
                    <Text style={styles.activeProductionText}>PRODUCCIÓN ACTIVA</Text>
                  </View>
                </View>
                <Text style={styles.lotSpecsText}>
                  {((activeLot?.areaM2 || 18000) / 10000).toFixed(1)} Ha • {activeLot?.treeCount || 320} árboles • Portainjerto: {activeLot?.rootstock || 'Topa Topa'}
                </Text>
                <View style={styles.lotFooterRow}>
                  <View style={styles.flexRow}>
                    <MaterialIcons name="verified" size={16} color={Colors.secondary} style={{ marginRight: 4 }} />
                    <Text style={styles.senasaCodeText}>SENASA: PER-APU-2024-8842</Text>
                  </View>
                  <Text style={styles.certValidText}>BPA Certificado</Text>
                </View>
              </View>
            </View>

            {/* 2. Selector Táctil de las 7 Labores (Ergonomía Guante) */}
            <View style={styles.sectionCardClean}>
              <View style={styles.sectionTitleRow}>
                <View style={styles.flexRow}>
                  <MaterialIcons name="engineering" size={18} color={Colors.primary} style={{ marginRight: 6 }} />
                  <Text style={styles.sectionLabel}>TIPO DE LABOR AGRONÓMICA (7 LABORES)</Text>
                </View>
                <Text style={styles.gloveNoteText}>Toque con guante</Text>
              </View>

              {isDesktop ? (
                <View style={styles.laborsGridDesktop}>
                  {LABOR_ITEMS.map((item) => {
                    const isSelected = activityType === item.key;
                    return (
                      <TouchableOpacity
                        key={item.key}
                        style={[
                          styles.laborScrollCard,
                          styles.laborCardDesktop,
                          isSelected && styles.laborCardSelected,
                        ]}
                        onPress={() => setActivityType(item.key)}
                        activeOpacity={0.85}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isSelected }}
                        accessibilityLabel={`Labor ${item.label}. ${item.sub}`}
                      >
                        <View style={styles.laborCardTop}>
                          <MaterialIcons
                            name={item.icon}
                            size={22}
                            color={isSelected ? Colors.primary : Colors.onSurfaceVariant}
                          />
                          {isSelected && <MaterialIcons name="check-circle" size={16} color={Colors.primary} />}
                        </View>
                        <Text style={[styles.laborCardName, isSelected && styles.laborCardNameSelected]}>
                          {item.label}
                        </Text>
                        <Text style={styles.laborCardSub}>{item.sub}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ) : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.laborsScrollRow}>
                  {LABOR_ITEMS.map((item) => {
                    const isSelected = activityType === item.key;
                    return (
                      <TouchableOpacity
                        key={item.key}
                        style={[styles.laborScrollCard, isSelected && styles.laborCardSelected]}
                        onPress={() => setActivityType(item.key)}
                        activeOpacity={0.85}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isSelected }}
                        accessibilityLabel={`Labor ${item.label}. ${item.sub}`}
                      >
                        <View style={styles.laborCardTop}>
                          <MaterialIcons
                            name={item.icon}
                            size={22}
                            color={isSelected ? Colors.primary : Colors.onSurfaceVariant}
                          />
                          {isSelected && <MaterialIcons name="check-circle" size={16} color={Colors.primary} />}
                        </View>
                        <Text style={[styles.laborCardName, isSelected && styles.laborCardNameSelected]}>
                          {item.label}
                        </Text>
                        <Text style={styles.laborCardSub}>{item.sub}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              )}
            </View>

            {/* 3. FORMULARIOS DINÁMICOS POR TIPO DE LABOR */}

            {/* CASO A: COSECHA */}
            {activityType === 'COSECHA' && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionTitleRowBorder}>
                  <View style={styles.flexRow}>
                    <MaterialIcons name="science" size={22} color={Colors.primary} style={{ marginRight: 6 }} />
                    <Text style={styles.subheadingTitle}>Control de Calidad & Cosecha</Text>
                  </View>
                  <View style={styles.globalGapBadge}>
                    <Text style={styles.globalGapText}>NORMA GLOBALG.A.P.</Text>
                  </View>
                </View>

                {/* Materia Seca % */}
                <View style={styles.dryMatterContainer}>
                  <View style={styles.dryMatterHeader}>
                    <Text style={styles.dryMatterLabel}>MATERIA SECA (DRY MATTER %)</Text>
                    <View
                      style={[
                        styles.exportAptBadge,
                        { backgroundColor: isDryMatterExportPass ? Colors.primaryContainer : Colors.tertiaryContainer },
                      ]}
                    >
                      <Text style={styles.exportAptText}>
                        {isDryMatterExportPass ? 'Apto Exportación (≥ 21.5%)' : 'Destino Nacional (< 21.5%)'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.dryMatterDisplayRow}>
                    <View style={styles.flexBaseline}>
                      <Text style={styles.dryMatterBigNumber}>{dryMatter}%</Text>
                      <Text style={styles.dryMatterLabText}>Laboratorio de campo</Text>
                    </View>
                    <View style={styles.optimalBadge}>
                      <Text style={styles.optimalBadgeText}>ÓPTIMO HASS</Text>
                    </View>
                  </View>

                  {/* Agro Metric Gauge Bar */}
                  <View style={styles.gaugeContainer}>
                    <View style={styles.gaugeTrack}>
                      <View style={styles.gaugeMinThresholdMarker} />
                      <View style={[styles.gaugeFill, { width: `${Math.min(100, (Number(dryMatter) / 26) * 100)}%` }]} />
                    </View>
                    <View style={styles.gaugeLabelsRow}>
                      <Text style={styles.gaugeLabelText}>18.0% (Inmaduro)</Text>
                      <Text style={styles.gaugeLabelMin}>21.5% Mínimo</Text>
                      <Text style={styles.gaugeLabelIdeal}>24.0% Ideal</Text>
                    </View>
                  </View>

                  {/* Presets Rápidos */}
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

                {/* Conteo de Jabas */}
                <View style={styles.cratesSection}>
                  <View style={styles.cratesHeader}>
                    <Text style={styles.inputSectionLabel}>CONTEO DE JABAS COSECHADAS</Text>
                    <Text style={styles.crateWeightFormula}>1 Jaba ≈ 20 kg</Text>
                  </View>

                  <View style={styles.cratesDisplayBox}>
                    <View style={styles.flexBaseline}>
                      <Text style={styles.cratesCountLarge}>{cratesCount}</Text>
                      <Text style={styles.cratesUnitText}>jabas</Text>
                    </View>
                    <View style={styles.alignRight}>
                      <Text style={styles.estimatedKgText}>~{estimatedKg} kg</Text>
                      <Text style={styles.estimatedYieldLabel}>Rendimiento estimado</Text>
                    </View>
                  </View>

                  <View style={styles.stepperButtonsRow}>
                    <TouchableOpacity style={styles.stepperMinusBtn} onPress={() => adjustCrates(-1)}>
                      <Text style={styles.stepperMinusText}>-1</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.stepperPlusBtn} onPress={() => adjustCrates(1)}>
                      <Text style={styles.stepperPlusText}>+1 Jaba</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.stepperPlus5Btn} onPress={() => adjustCrates(5)}>
                      <Text style={styles.stepperPlus5Text}>+5 Jabas</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.stepperPlus10Btn} onPress={() => adjustCrates(10)}>
                      <Text style={styles.stepperPlus10Text}>+10 Jabas</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Calibre y Destino */}
                <View style={styles.caliberSection}>
                  <Text style={styles.inputSectionLabel}>CALIBRE PREDOMINANTE</Text>
                  <View style={styles.caliberGrid}>
                    {[
                      { name: 'Calibre 12-14', desc: 'Súper (266 - 325g)' },
                      { name: 'Calibre 14-16', desc: 'Selecto Exportación' },
                      { name: 'Calibre 18-20', desc: 'Estándar (184 - 211g)' },
                      { name: 'Descarte Local', desc: 'Mercado Nacional' },
                    ].map((c) => {
                      const isSelected = caliber === c.name;
                      return (
                        <TouchableOpacity
                          key={c.name}
                          style={[styles.caliberCard, isSelected && styles.caliberCardActive]}
                          onPress={() => setCaliber(c.name)}
                        >
                          <Text style={[styles.caliberName, isSelected && styles.caliberNameActive]}>{c.name}</Text>
                          <Text style={[styles.caliberDesc, isSelected && styles.caliberDescActive]}>{c.desc}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <Text style={[styles.inputSectionLabel, { marginTop: 12 }]}>DESTINO DE COSECHA</Text>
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

            {/* CASO B: RIEGO TECNIFICADO */}
            {activityType === 'RIEGO' && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionTitleRowBorder}>
                  <View style={styles.flexRow}>
                    <MaterialIcons name="water-drop" size={22} color={Colors.primary} style={{ marginRight: 6 }} />
                    <Text style={styles.subheadingTitle}>Parámetros de Riego</Text>
                  </View>
                </View>

                <View style={styles.formFieldsGap}>
                  <View>
                    <Text style={styles.microFieldLabel}>MÉTODO DE RIEGO</Text>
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
                      <Text style={styles.microFieldLabel}>DURACIÓN (HORAS)</Text>
                      <TextInput
                        style={styles.textInputBox}
                        keyboardType="numeric"
                        value={durationHours}
                        onChangeText={setDurationHours}
                      />
                    </View>
                    <View style={styles.flex1}>
                      <Text style={styles.microFieldLabel}>VOLUMEN (M³ ESTIMADO)</Text>
                      <TextInput
                        style={styles.textInputBox}
                        keyboardType="numeric"
                        value={volumeM3}
                        onChangeText={setVolumeM3}
                      />
                    </View>
                  </View>

                  <View>
                    <Text style={styles.microFieldLabel}>FUENTE DE AGUA</Text>
                    <TextInput
                      style={styles.textInputBox}
                      value={waterSource}
                      onChangeText={setWaterSource}
                    />
                  </View>
                </View>
              </View>
            )}

            {/* CASO C: FERTILIZACIÓN */}
            {activityType === 'FERTILIZACION' && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionTitleRowBorder}>
                  <View style={styles.flexRow}>
                    <MaterialIcons name="eco" size={22} color={Colors.primary} style={{ marginRight: 6 }} />
                    <Text style={styles.subheadingTitle}>Aplicación de Fertilizante / Nutrición</Text>
                  </View>
                </View>

                <View style={styles.formFieldsGap}>
                  <View>
                    <Text style={styles.microFieldLabel}>NOMBRE DEL PRODUCTO</Text>
                    <TextInput
                      style={styles.textInputBox}
                      value={fertilizerName}
                      onChangeText={setFertilizerName}
                    />
                  </View>

                  <View>
                    <Text style={styles.microFieldLabel}>TIPO DE FERTILIZANTE</Text>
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

                  <View style={styles.twoColInputs}>
                    <View style={styles.flex1}>
                      <Text style={styles.microFieldLabel}>DOSIS TOTAL (KG)</Text>
                      <TextInput
                        style={styles.textInputBox}
                        keyboardType="numeric"
                        value={doseKg}
                        onChangeText={setDoseKg}
                      />
                    </View>
                    <View style={styles.flex1}>
                      <Text style={styles.microFieldLabel}>MÉTODO APLICACIÓN</Text>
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
              <View style={styles.sectionCard}>
                <View style={styles.sectionTitleRowBorder}>
                  <View style={styles.flexRow}>
                    <MaterialIcons name="content-cut" size={22} color={Colors.primary} style={{ marginRight: 6 }} />
                    <Text style={styles.subheadingTitle}>Manejo de Poda Sanitaria</Text>
                  </View>
                </View>

                <View style={styles.formFieldsGap}>
                  <View>
                    <Text style={styles.microFieldLabel}>TIPO DE PODA</Text>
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
                    <View>
                      <Text style={styles.switchLabel}>Herramientas Desinfectadas</Text>
                      <Text style={styles.switchSub}>Alcohol al 70% o hipoclorito entre árboles</Text>
                    </View>
                    <Switch
                      value={toolsDisinfected}
                      onValueChange={setToolsDisinfected}
                      trackColor={{ true: Colors.primary, false: Colors.surfaceVariant }}
                    />
                  </View>

                  <View style={styles.switchRow}>
                    <View>
                      <Text style={styles.switchLabel}>Restos y Cortes Sellados</Text>
                      <Text style={styles.switchSub}>Sellador fúngico o pasta bordelesa aplicada</Text>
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

            {/* CASO E: SANIDAD FITOSANITARIA */}
            {activityType === 'SANIDAD' && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionTitleRowBorder}>
                  <View style={styles.flexRow}>
                    <MaterialIcons name="pest-control" size={22} color={Colors.primary} style={{ marginRight: 6 }} />
                    <Text style={styles.subheadingTitle}>Control Fitosanitario y LMR</Text>
                  </View>
                </View>

                <View style={styles.formFieldsGap}>
                  <View>
                    <Text style={styles.microFieldLabel}>PLAGA O ENFERMEDAD OBJETIVO</Text>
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
                      <Text style={styles.microFieldLabel}>PRODUCTO COMERCIAL</Text>
                      <TextInput
                        style={styles.textInputBox}
                        value={productName}
                        onChangeText={setProductName}
                      />
                    </View>
                    <View style={styles.flex1}>
                      <Text style={styles.microFieldLabel}>INGREDIENTE ACTIVO</Text>
                      <TextInput
                        style={styles.textInputBox}
                        value={activeIngredient}
                        onChangeText={setActiveIngredient}
                      />
                    </View>
                  </View>

                  <View style={styles.twoColInputs}>
                    <View style={styles.flex1}>
                      <Text style={styles.microFieldLabel}>DOSIS POR CILINDRO</Text>
                      <TextInput
                        style={styles.textInputBox}
                        value={dosePerCylinder}
                        onChangeText={setDosePerCylinder}
                      />
                    </View>
                    <View style={styles.flex1}>
                      <Text style={styles.microFieldLabel}>PERIODO CARENCIA (DÍAS LMR)</Text>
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
              <View style={styles.sectionCard}>
                <View style={styles.sectionTitleRowBorder}>
                  <View style={styles.flexRow}>
                    <MaterialIcons name="inventory-2" size={22} color={Colors.primary} style={{ marginRight: 6 }} />
                    <Text style={styles.subheadingTitle}>Manejo y Empaque Postcosecha</Text>
                  </View>
                </View>

                <View style={styles.formFieldsGap}>
                  <View>
                    <Text style={styles.microFieldLabel}>CÓDIGO DE LOTE DE EMPAQUE</Text>
                    <TextInput
                      style={styles.textInputBox}
                      value={packagingBatch}
                      onChangeText={setPackagingBatch}
                    />
                  </View>

                  <View style={styles.twoColInputs}>
                    <View style={styles.flex1}>
                      <Text style={styles.microFieldLabel}>TEMPERATURA CÁMARA (°C)</Text>
                      <TextInput
                        style={styles.textInputBox}
                        keyboardType="numeric"
                        value={temperatureCelsius}
                        onChangeText={setTemperatureCelsius}
                      />
                    </View>
                    <View style={styles.flex1}>
                      <Text style={styles.microFieldLabel}>DÍAS ESTIMADOS DE ACOPIO</Text>
                      <TextInput
                        style={styles.textInputBox}
                        keyboardType="numeric"
                        value={storageDays}
                        onChangeText={setStorageDays}
                      />
                    </View>
                  </View>

                  <View style={styles.switchRow}>
                    <View>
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

            {/* CASO G: APLICACIÓN DE INSUMOS */}
            {activityType === 'APLICACION_INSUMOS' && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionTitleRowBorder}>
                  <View style={styles.flexRow}>
                    <MaterialIcons name="science" size={22} color={Colors.primary} style={{ marginRight: 6 }} />
                    <Text style={styles.subheadingTitle}>Aplicación de Enmiendas y Bioestimulantes</Text>
                  </View>
                </View>

                <View style={styles.formFieldsGap}>
                  <View>
                    <Text style={styles.microFieldLabel}>TIPO DE INSUMO</Text>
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
                      <Text style={styles.microFieldLabel}>PRODUCTO</Text>
                      <TextInput
                        style={styles.textInputBox}
                        value={insumoName}
                        onChangeText={setInsumoName}
                      />
                    </View>
                    <View style={styles.flex1}>
                      <Text style={styles.microFieldLabel}>DOSIS TOTAL</Text>
                      <TextInput
                        style={styles.textInputBox}
                        value={doseTotal}
                        onChangeText={setDoseTotal}
                      />
                    </View>
                  </View>

                  <View>
                    <Text style={styles.microFieldLabel}>PROPÓSITO AGRONÓMICO</Text>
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
          {/* COLUMNA 2 (En Móvil: Apilado | En Escritorio: Derecha)   */}
          {/* ======================================================= */}
          <View style={[styles.columnWrapper, isDesktop && styles.columnRightDesktop]}>
            {/* 4. Temporalidad & Responsable */}
            <View style={styles.sectionCard}>
              <View style={styles.sectionTitleRowBorder}>
                <View style={styles.flexRow}>
                  <MaterialIcons name="calendar-month" size={22} color={Colors.primary} style={{ marginRight: 6 }} />
                  <Text style={styles.subheadingTitle}>Temporalidad & Responsable</Text>
                </View>
              </View>

              <View style={styles.tempFieldsGap}>
                <View>
                  <Text style={styles.microFieldLabel}>FECHA DE REGISTRO (AMERICA/LIMA)</Text>
                  <View style={styles.timestampBox}>
                    <View style={styles.flexRow}>
                      <MaterialIcons name="schedule" size={20} color={Colors.secondary} style={{ marginRight: 6 }} />
                      <Text style={styles.timestampText}>Fecha: {date}</Text>
                    </View>
                    <View style={styles.validDateBadge}>
                      <Text style={styles.validDateBadgeText}>FECHA VÁLIDA</Text>
                    </View>
                  </View>
                  <Text style={styles.validationNotice}>RN-02: Se validan únicamente fechas vigentes o pasadas (no futuras).</Text>
                </View>

                <View>
                  <Text style={styles.microFieldLabel}>PRODUCTOR TITULAR</Text>
                  <View style={styles.operatorBox}>
                    <MaterialIcons name="badge" size={22} color={Colors.primary} style={{ marginTop: 2, marginRight: 8 }} />
                    <View style={styles.flex1}>
                      <Text style={styles.operatorName}>Don Fortunato Quispe Condori</Text>
                      <Text style={styles.operatorSub}>DNI: 20000002 • Huaycco Andarapa</Text>
                      <Text style={styles.technicalAssistText}>Asistencia Técnica: Ing. R. Mendoza #44102</Text>
                    </View>
                  </View>
                </View>
              </View>
            </View>

            {/* 5. Evidencia Fotográfica & Telemetría GNSS */}
            <View style={styles.sectionCard}>
              <View style={styles.sectionTitleRowBorder}>
                <View style={styles.flexRow}>
                  <MaterialIcons name="photo-camera" size={22} color={Colors.primary} style={{ marginRight: 6 }} />
                  <Text style={styles.subheadingTitle}>Evidencia & Telemetría GPS</Text>
                </View>
                <View style={styles.gnssBadge}>
                  <Text style={styles.gnssBadgeText}>OFFLINE GNSS</Text>
                </View>
              </View>

              {/* Foto Testigo */}
              <View style={styles.photoContainer}>
                {photoUri ? (
                  <View style={styles.photoWrapper}>
                    <Image source={{ uri: photoUri }} style={styles.photoImg} resizeMode="cover" />
                    <View style={styles.photoTagOverlay}>
                      <View style={styles.greenPip} />
                      <MaterialIcons name="my-location" size={14} color="#FFFFFF" style={{ marginRight: 4 }} />
                      <Text style={styles.photoTagText}>-13.621408, -73.342119 • 2,850 msnm • SHA-256</Text>
                    </View>
                    <View style={styles.photoActionsOverlay}>
                      <TouchableOpacity
                        style={styles.inspectBtn}
                        activeOpacity={0.8}
                        onPress={() => setInspectModalVisible(true)}
                        accessibilityRole="button"
                        accessibilityLabel="Inspeccionar evidencia fotográfica con hash SHA-256"
                      >
                        <MaterialIcons name="zoom-in" size={18} color="#FFFFFF" style={{ marginRight: 4 }} />
                        <Text style={styles.inspectBtnText}>Inspeccionar</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.retakeBtn}
                        activeOpacity={0.8}
                        onPress={() => setPhotoUri(null)}
                        accessibilityRole="button"
                        accessibilityLabel="Eliminar foto testigo capturada"
                      >
                        <MaterialIcons name="delete" size={18} color={Colors.error} style={{ marginRight: 4 }} />
                        <Text style={[styles.retakeBtnText, { color: Colors.error }]}>Eliminar</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.takePhotoBtn}
                    activeOpacity={0.85}
                    onPress={() => setPhotoUri(SAMPLE_AVOCADO_HARVEST_PHOTO)}
                    accessibilityRole="button"
                    accessibilityLabel="Capturar Foto Testigo de Campo"
                  >
                    <MaterialIcons name="add-a-photo" size={24} color={Colors.primary} style={{ marginRight: 8 }} />
                    <Text style={styles.takePhotoText}>Capturar Foto Testigo de Campo</Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Coordenadas */}
              <View style={styles.telemetrySatBox}>
                <View style={styles.flexRowBetween}>
                  <View style={styles.flexRow}>
                    <MaterialIcons name="gps-fixed" size={16} color={Colors.primary} style={{ marginRight: 4 }} />
                    <Text style={styles.satHeading}>COORDENADAS WGS84 ANDARAPA</Text>
                  </View>
                  <View style={styles.exactAccuracyBadge}>
                    <Text style={styles.exactAccuracyText}>± 2.4m EXACTO</Text>
                  </View>
                </View>
                <Text style={styles.coordinatesText}>-13.621408, -73.342119</Text>
                <View style={styles.satFooterRow}>
                  <Text style={styles.satFooterText}>Altitud: 2,850 msnm</Text>
                  <Text style={styles.satFooterText}>Satélites: 9 en vista</Text>
                  <Text style={styles.satFooterText}>Datum: WGS84</Text>
                </View>
              </View>
            </View>

            {/* 6. Confirmación y Guardado Inmediato (0ms) */}
            <View style={styles.actionsSection}>
              <View style={styles.persistenceCard}>
                <MaterialIcons name="security" size={22} color={Colors.primary} style={{ marginRight: 8, marginTop: 2 }} />
                <View style={styles.flex1}>
                  <Text style={styles.persistenceHeading}>PERSISTENCIA LOCAL GARANTIZADA (0ms LATENCIA)</Text>
                  <Text style={styles.persistenceSub}>
                    Registro inmutable firmado con hash criptográfico SHA-256 en almacenamiento seguro local. La cola se liberará automáticamente al detectar señal celular.
                  </Text>
                </View>
              </View>

              {/* Botón Principal Guardar */}
              <TouchableOpacity
                style={styles.saveMainBtn}
                activeOpacity={0.9}
                onPress={() => handleSubmit(false)}
                accessibilityRole="button"
                accessibilityLabel="Guardar Labor en Cuaderno de Campo"
              >
                <MaterialIcons name="save" size={24} color="#FFFFFF" style={{ marginRight: 8 }} />
                <Text style={styles.saveMainBtnText}>Guardar en Cuaderno de Campo</Text>
              </TouchableOpacity>

              {/* Botón Guardar y Registrar Otra */}
              <TouchableOpacity
                style={styles.saveAnotherBtn}
                activeOpacity={0.85}
                onPress={() => handleSubmit(true)}
                accessibilityRole="button"
                accessibilityLabel="Guardar y Registrar Otra Labor"
              >
                <MaterialIcons name="post-add" size={22} color={Colors.primary} style={{ marginRight: 8 }} />
                <Text style={styles.saveAnotherBtnText}>Guardar y Registrar Otra Labor</Text>
              </TouchableOpacity>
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
        onSelectLot={(lotId) => {
          setSelectedLotId(lotId);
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
    backgroundColor: '#F7F9F8',
  },
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: 50,
    alignItems: 'center',
  },
  contentDesktop: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
  },
  canvas: {
    width: '100%',
    maxWidth: 448,
    gap: Spacing.md,
  },
  canvasDesktop: {
    maxWidth: 1240,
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

  // Telemetry offline banner
  offlineFieldBanner: {
    backgroundColor: Colors.inverseSurface,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: Colors.outline,
  },
  offlineBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  offlineBannerTitle: {
    ...Typography.labelBadge,
    color: '#FFFFFF',
    fontWeight: '800',
  },
  offlineBannerSub: {
    ...Typography.labelMicro,
    color: Colors.surfaceVariant,
  },
  zeroSignalBadge: {
    backgroundColor: Colors.primaryContainer,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.primaryFixedDim,
  },
  zeroSignalText: {
    ...Typography.labelMicro,
    color: Colors.onPrimaryContainer,
    fontWeight: '800',
  },

  // Screen header
  screenHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pageTitle: {
    ...Typography.headlineLg,
    color: Colors.onSurface,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  pageSubtitle: {
    ...Typography.bodySmall,
    color: Colors.onSurfaceVariant,
  },
  altitudeAnchorBox: {
    backgroundColor: Colors.surfaceContainerHigh,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.DEFAULT,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    alignItems: 'flex-end',
  },
  altitudeAnchorLabel: {
    ...Typography.labelMicro,
    color: Colors.onSecondaryContainer,
    fontWeight: '700',
  },
  altitudeAnchorValue: {
    ...Typography.labelNumeric,
    color: Colors.primary,
    fontWeight: '800',
  },

  // Errors
  errorAlertCard: {
    backgroundColor: '#FFDAD6',
    borderWidth: 1,
    borderColor: '#BA1A1A',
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
    color: '#410002',
    fontWeight: '800',
  },
  errorAlertBody: {
    ...Typography.bodySmall,
    color: '#410002',
    fontWeight: '600',
  },

  // Section card
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    ...Shadows.tactile1,
    gap: Spacing.sm,
  },
  sectionCardClean: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    ...Shadows.tactile1,
    gap: Spacing.xs,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitleRowBorder: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: Colors.outlineVariant,
    paddingBottom: Spacing.xs,
  },
  flexRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  flex1: {
    flex: 1,
  },
  flexRowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionLabelPrimary: {
    ...Typography.labelMicro,
    color: Colors.primary,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  sectionLabel: {
    ...Typography.labelMicro,
    color: Colors.onSurfaceVariant,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  changeLotBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.secondaryContainer,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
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
    borderColor: Colors.outlineVariant,
    gap: 4,
  },
  lotInfoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lotTitle: {
    ...Typography.titleSmall,
    color: Colors.onSurface,
    fontWeight: '800',
  },
  activeProductionBadge: {
    backgroundColor: Colors.primaryContainer,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
  },
  activeProductionText: {
    ...Typography.labelMicro,
    color: Colors.onPrimaryContainer,
    fontWeight: '800',
  },
  lotSpecsText: {
    ...Typography.bodySmall,
    color: Colors.onSurfaceVariant,
  },
  lotFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: Colors.outlineVariant,
  },
  senasaCodeText: {
    ...Typography.labelMicro,
    color: Colors.secondary,
    fontWeight: '700',
  },
  certValidText: {
    ...Typography.labelMicro,
    color: Colors.outline,
    fontWeight: '600',
  },
  gloveNoteText: {
    ...Typography.labelMicro,
    color: Colors.outline,
  },

  // Labors scroll row & grid
  laborsScrollRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingVertical: 4,
  },
  laborsGridDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    paddingVertical: 4,
  },
  laborScrollCard: {
    width: 140,
    backgroundColor: Colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.DEFAULT,
    padding: 10,
    justifyContent: 'space-between',
    gap: 6,
  },
  laborCardDesktop: {
    width: '31.5%',
    minWidth: 140,
    flexGrow: 1,
  },
  laborCardSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.secondaryContainer,
    borderWidth: 2,
  },
  laborCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  laborCardName: {
    ...Typography.labelMedium,
    color: Colors.onSurface,
    fontWeight: '700',
  },
  laborCardNameSelected: {
    color: Colors.primary,
    fontWeight: '800',
  },
  laborCardSub: {
    ...Typography.labelMicro,
    color: Colors.onSurfaceVariant,
  },

  // Subheadings and labels
  subheadingTitle: {
    ...Typography.titleSmall,
    color: Colors.onSurface,
    fontWeight: '800',
  },
  globalGapBadge: {
    backgroundColor: Colors.surfaceContainerHigh,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
  },
  globalGapText: {
    ...Typography.labelMicro,
    color: Colors.onSurfaceVariant,
    fontWeight: '700',
  },
  inputSectionLabel: {
    ...Typography.labelMicro,
    color: Colors.onSurfaceVariant,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  microFieldLabel: {
    ...Typography.labelMicro,
    color: Colors.onSurfaceVariant,
    fontWeight: '700',
    marginBottom: 4,
  },

  // Dry Matter Controls
  dryMatterContainer: {
    gap: 6,
  },
  dryMatterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dryMatterLabel: {
    ...Typography.labelMicro,
    color: Colors.onSurfaceVariant,
    fontWeight: '800',
  },
  exportAptBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  exportAptText: {
    ...Typography.labelMicro,
    color: Colors.onPrimaryContainer,
    fontWeight: '800',
  },
  dryMatterDisplayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  flexBaseline: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  dryMatterBigNumber: {
    ...Typography.headlineLg,
    color: Colors.primary,
    fontWeight: '800',
  },
  dryMatterLabText: {
    ...Typography.bodySmall,
    color: Colors.outline,
  },
  optimalBadge: {
    backgroundColor: Colors.primaryFixedDim,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  optimalBadgeText: {
    ...Typography.labelMicro,
    color: Colors.primary,
    fontWeight: '800',
  },
  gaugeContainer: {
    gap: 4,
  },
  gaugeTrack: {
    height: 12,
    backgroundColor: Colors.surfaceContainerHighest,
    borderRadius: 6,
    overflow: 'hidden',
    position: 'relative',
  },
  gaugeFill: {
    height: '100%',
    backgroundColor: Colors.primary,
  },
  gaugeMinThresholdMarker: {
    position: 'absolute',
    left: '82.6%',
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
    color: Colors.outline,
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
  presetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
    marginTop: 4,
  },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceContainerHigh,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  presetChipSmall: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceContainerHigh,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  presetChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  presetChipText: {
    ...Typography.labelMicro,
    color: Colors.onSurface,
    fontWeight: '700',
  },
  presetChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },

  // Crates Section
  cratesSection: {
    gap: 6,
    marginTop: 8,
  },
  cratesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  crateWeightFormula: {
    ...Typography.labelMicro,
    color: Colors.outline,
  },
  cratesDisplayBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainerLow,
    padding: Spacing.sm,
    borderRadius: Radius.DEFAULT,
  },
  cratesCountLarge: {
    ...Typography.headlineLg,
    color: Colors.onSurface,
    fontWeight: '800',
  },
  cratesUnitText: {
    ...Typography.bodySmall,
    color: Colors.onSurfaceVariant,
  },
  alignRight: {
    alignItems: 'flex-end',
  },
  estimatedKgText: {
    ...Typography.titleMedium,
    color: Colors.primary,
    fontWeight: '800',
  },
  estimatedYieldLabel: {
    ...Typography.labelMicro,
    color: Colors.outline,
  },
  stepperButtonsRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  stepperMinusBtn: {
    width: 48,
    minHeight: 48,
    backgroundColor: Colors.surfaceContainerHigh,
    borderRadius: Radius.sm,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  stepperMinusText: {
    ...Typography.titleSmall,
    color: Colors.onSurface,
    fontWeight: '800',
  },
  stepperPlusBtn: {
    flex: 1,
    minHeight: 48,
    backgroundColor: Colors.surfaceContainerHigh,
    borderRadius: Radius.sm,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  stepperPlusText: {
    ...Typography.labelMedium,
    color: Colors.onSurface,
    fontWeight: '800',
  },
  stepperPlus5Btn: {
    flex: 1,
    minHeight: 48,
    backgroundColor: Colors.surfaceContainerHigh,
    borderRadius: Radius.sm,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  stepperPlus5Text: {
    ...Typography.labelMedium,
    color: Colors.onSurface,
    fontWeight: '800',
  },
  stepperPlus10Btn: {
    flex: 1,
    minHeight: 48,
    backgroundColor: Colors.secondary,
    borderRadius: Radius.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepperPlus10Text: {
    ...Typography.labelMedium,
    color: '#FFFFFF',
    fontWeight: '800',
  },

  // Caliber section
  caliberSection: {
    gap: 6,
    marginTop: 8,
  },
  caliberGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  caliberCard: {
    flex: 1,
    minWidth: '47%',
    backgroundColor: Colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.DEFAULT,
    padding: 8,
  },
  caliberCardActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.secondaryContainer,
  },
  caliberName: {
    ...Typography.labelMedium,
    color: Colors.onSurface,
    fontWeight: '700',
  },
  caliberNameActive: {
    color: Colors.primary,
    fontWeight: '800',
  },
  caliberDesc: {
    ...Typography.labelMicro,
    color: Colors.onSurfaceVariant,
  },
  caliberDescActive: {
    color: Colors.onSecondaryContainer,
  },

  // Generic Form inputs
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
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: Colors.onSurface,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainerLow,
    padding: Spacing.sm,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  switchLabel: {
    ...Typography.labelMedium,
    color: Colors.onSurface,
    fontWeight: '700',
  },
  switchSub: {
    ...Typography.labelMicro,
    color: Colors.onSurfaceVariant,
  },

  // Temp and Operator
  tempFieldsGap: {
    gap: Spacing.sm,
  },
  timestampBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainerLow,
    padding: 10,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  timestampText: {
    ...Typography.labelMedium,
    color: Colors.onSurface,
    fontWeight: '700',
  },
  validDateBadge: {
    backgroundColor: Colors.primaryContainer,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
  },
  validDateBadgeText: {
    ...Typography.labelMicro,
    color: Colors.onPrimaryContainer,
    fontWeight: '800',
  },
  validationNotice: {
    ...Typography.labelMicro,
    color: Colors.outline,
    marginTop: 2,
  },
  operatorBox: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceContainerLow,
    padding: 10,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  operatorName: {
    ...Typography.titleSmall,
    color: Colors.onSurface,
    fontWeight: '800',
  },
  operatorSub: {
    ...Typography.labelMicro,
    color: Colors.onSurfaceVariant,
  },
  technicalAssistText: {
    ...Typography.labelMicro,
    color: Colors.primary,
    marginTop: 2,
  },

  // Photo container
  gnssBadge: {
    backgroundColor: Colors.surfaceContainerHigh,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
  },
  gnssBadgeText: {
    ...Typography.labelMicro,
    color: Colors.onSurfaceVariant,
    fontWeight: '700',
  },
  photoContainer: {
    borderRadius: Radius.DEFAULT,
    overflow: 'hidden',
  },
  photoWrapper: {
    width: '100%',
    height: 200,
    position: 'relative',
    borderRadius: Radius.DEFAULT,
    overflow: 'hidden',
  },
  photoImg: {
    width: '100%',
    height: '100%',
  },
  photoTagOverlay: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.xs,
    flexDirection: 'row',
    alignItems: 'center',
  },
  greenPip: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#7FDA96',
    marginRight: 6,
  },
  photoTagText: {
    ...Typography.labelMicro,
    color: '#FFFFFF',
    fontFamily: Typography.fonts.mono,
  },
  photoActionsOverlay: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    flexDirection: 'row',
    gap: 8,
  },
  inspectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.sm,
  },
  inspectBtnText: {
    ...Typography.labelMicro,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  retakeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.9)',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: Radius.sm,
  },
  retakeBtnText: {
    ...Typography.labelMicro,
    fontWeight: '700',
  },
  takePhotoBtn: {
    minHeight: 120,
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 2,
    borderColor: Colors.outlineVariant,
    borderStyle: 'dashed',
    borderRadius: Radius.DEFAULT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  takePhotoText: {
    ...Typography.labelMedium,
    color: Colors.primary,
    fontWeight: '700',
  },

  // Telemetry Sat Box
  telemetrySatBox: {
    backgroundColor: Colors.surfaceContainerLow,
    padding: Spacing.sm,
    borderRadius: Radius.DEFAULT,
    gap: 4,
  },
  satHeading: {
    ...Typography.labelMicro,
    color: Colors.onSurfaceVariant,
    fontWeight: '800',
  },
  exactAccuracyBadge: {
    backgroundColor: Colors.primaryContainer,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
  },
  exactAccuracyText: {
    ...Typography.labelMicro,
    color: Colors.onPrimaryContainer,
    fontWeight: '800',
  },
  coordinatesText: {
    fontSize: 14,
    fontFamily: Typography.fonts.mono,
    color: Colors.onSurface,
    fontWeight: '700',
  },
  satFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  satFooterText: {
    ...Typography.labelMicro,
    color: Colors.outline,
  },

  // Actions
  actionsSection: {
    gap: Spacing.sm,
  },
  persistenceCard: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceContainerLowest,
    padding: Spacing.sm,
    borderRadius: Radius.DEFAULT,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  persistenceHeading: {
    ...Typography.labelMicro,
    color: Colors.primary,
    fontWeight: '800',
  },
  persistenceSub: {
    ...Typography.labelMicro,
    color: Colors.onSurfaceVariant,
    marginTop: 2,
  },
  saveMainBtn: {
    minHeight: 54,
    backgroundColor: Colors.primary,
    borderRadius: Radius.DEFAULT,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.tactile2,
  },
  saveMainBtnText: {
    ...Typography.titleSmall,
    color: '#FFFFFF',
    fontWeight: '800',
  },
  saveAnotherBtn: {
    minHeight: 52,
    backgroundColor: Colors.secondaryContainer,
    borderRadius: Radius.DEFAULT,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  saveAnotherBtnText: {
    ...Typography.labelMedium,
    color: Colors.primary,
    fontWeight: '800',
  },
});
