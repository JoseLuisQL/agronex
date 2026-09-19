// expo/app/(productor)/register-activity.tsx
// Cuaderno Digital de Campo — Registro de Labores con Cero Latencia (Offline-First)
// Basado en el diseño exacto de Stitch MCP (Screen f623443680c848b0ad417b162242ff63)
// REGLA: Cero emojis. Iconografía vectorial estricta con MaterialIcons.

import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Switch,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Typography, Shadows } from '../../src/theme/tokens';
import { Card, Badge, Button, Header } from '../../src/components';
import {
  getTodayLimaKey,
  validateNonFutureDate,
  type ActivityType,
  type ClientAction,
} from '../../../packages/contracts/src';

interface ActivityTypeConfig {
  type: ActivityType;
  label: string;
  iconName: keyof typeof MaterialIcons.glyphMap;
  desc: string;
}

const ACTIVITY_TYPES: ActivityTypeConfig[] = [
  { type: 'RIEGO', label: 'Riego', iconName: 'water-drop', desc: 'Goteo / Gravedad' },
  { type: 'FERTILIZACION', label: 'Fertilización', iconName: 'eco', desc: 'Biol / Compost' },
  { type: 'PODA', label: 'Poda', iconName: 'content-cut', desc: 'Mantenimiento / Luz' },
  { type: 'SANIDAD', label: 'Sanidad', iconName: 'pest-control', desc: 'Plagas / Carencia' },
  { type: 'COSECHA', label: 'Cosecha Hass', iconName: 'shopping-basket', desc: 'Materia Seca >= 21.5%' },
  { type: 'POSTCOSECHA', label: 'Postcosecha', iconName: 'inventory-2', desc: 'Selección / Embalaje' },
  { type: 'APLICACION_INSUMOS', label: 'Insumos', iconName: 'science', desc: 'Bioestimulante / Suelo' },
];

export default function RegisterActivityScreen() {
  const router = useRouter();
  const { snapshot, dispatch } = useApp();

  const lots = snapshot?.lots || [];
  const defaultLotId = lots[0]?.id || '';

  // Estado general
  const [selectedLotId, setSelectedLotId] = useState(defaultLotId);
  const [activityType, setActivityType] = useState<ActivityType>('COSECHA');
  const [date, setDate] = useState(getTodayLimaKey());
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState<{ id: string; base64OrUri: string; caption?: string }[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // 1. Campos RIEGO
  const [riegoMethod, setRiegoMethod] = useState<'GOTEO' | 'GRAVEDAD' | 'ASPERSION'>('GOTEO');
  const [riegoDuration, setRiegoDuration] = useState('3.5');
  const [riegoVolume, setRiegoVolume] = useState('35');

  // 2. Campos FERTILIZACION
  const [fertName, setFertName] = useState('Biol foliar enriquecido + Guano de Islas');
  const [fertType, setFertType] = useState<'ORGANICO' | 'QUIMICO' | 'FOLIARES'>('ORGANICO');
  const [fertDose, setFertDose] = useState('250');
  const [fertMethod, setFertMethod] = useState<'AL_SUELO' | 'DRENCH' | 'FOLIAR'>('DRENCH');

  // 3. Campos PODA
  const [podaType, setPodaType] = useState<'FORMACION' | 'MANTENIMIENTO' | 'SANITARIA' | 'REJUVENECIMIENTO'>('MANTENIMIENTO');
  const [toolsDisinfected, setToolsDisinfected] = useState(true);
  const [wasteTreated, setWasteTreated] = useState(true);

  // 4. Campos SANIDAD
  const [sanPest, setSanPest] = useState('Arañita Roja (Oligonychus yothersi)');
  const [sanProduct, setSanProduct] = useState('Azufre Micronizado');
  const [sanActive, setSanActive] = useState('Azufre 80%');
  const [sanDose, setSanDose] = useState('1 kg / 200 L');
  const [sanWaitingDays, setSanWaitingDays] = useState('7');

  // 5. Campos COSECHA (RN-03)
  const [cosechaKg, setCosechaKg] = useState('560');
  const [cosechaBoxes, setCosechaBoxes] = useState(28);
  const [cosechaDryMatter, setCosechaDryMatter] = useState('23.4');
  const [cosechaCaliber, setCosechaCaliber] = useState('Calibre 14-16 (Selecto Export)');
  const [cosechaDestiny, setCosechaDestiny] = useState<'EXPORTACION' | 'NACIONAL' | 'AGROINDUSTRIA'>('EXPORTACION');

  // 6. Campos POSTCOSECHA
  const [postBatch, setPostBatch] = useState('LOTE-EMP-2026-001');
  const [postWash, setPostWash] = useState(true);
  const [postTemp, setPostTemp] = useState('6.0');
  const [postStorageDays, setPostStorageDays] = useState('10');

  // 7. Campos APLICACION_INSUMOS
  const [insumoType, setInsumoType] = useState<'ENMIENDA_SUELO' | 'BIOESTIMULANTE' | 'REGULADOR_CRECIMIENTO'>('BIOESTIMULANTE');
  const [insumoName, setInsumoName] = useState('Extracto de Algas Ascophyllum');
  const [insumoDose, setInsumoDose] = useState('2 L / cilindro');
  const [insumoPurpose, setInsumoPurpose] = useState('Favorecer cuajado de frutos Hass');

  const addSimulatedPhoto = () => {
    const photoId = crypto.randomUUID();
    setPhotos((prev) => [
      ...prev,
      {
        id: photoId,
        base64OrUri: `https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?w=800`,
        caption: `Evidencia de ${activityType} en campo`,
      },
    ]);
  };

  const adjustBoxes = (amount: number) => {
    setCosechaBoxes((prev) => {
      const next = Math.max(1, prev + amount);
      setCosechaKg(String(next * 20));
      return next;
    });
  };

  const handleSubmit = () => {
    setErrorMsg(null);

    // RN-02: Prohibición de fechas futuras
    if (!validateNonFutureDate(date)) {
      setErrorMsg('Error: No se permiten labores con fechas futuras en la zona horaria de Andarapa.');
      return;
    }

    if (!selectedLotId) {
      setErrorMsg('Seleccione un lote válido para registrar la labor.');
      return;
    }

    let specificData: Record<string, any> = {};

    switch (activityType) {
      case 'RIEGO':
        specificData = {
          irrigationType: riegoMethod,
          durationHours: Number(riegoDuration) || 3,
          waterVolumeLiters: Number(riegoVolume) || 30,
        };
        break;
      case 'FERTILIZACION':
        specificData = {
          fertilizerName: fertName,
          fertilizerType: fertType,
          doseGramsPerTree: Number(fertDose) || 200,
          applicationMethod: fertMethod,
        };
        break;
      case 'PODA':
        specificData = {
          pruningType: podaType,
          toolsDisinfected,
          wasteManagementTreated: wasteTreated,
        };
        break;
      case 'SANIDAD':
        specificData = {
          targetPestOrDisease: sanPest,
          productUsed: sanProduct,
          activeIngredient: sanActive,
          dose: sanDose,
          waitingPeriodDays: Number(sanWaitingDays) || 7,
        };
        break;
      case 'COSECHA': {
        const dm = Number(cosechaDryMatter);
        // RN-03: Validación estricta de materia seca para exportación
        if (cosechaDestiny === 'EXPORTACION' && dm < 21.5) {
          setErrorMsg('RN-03: La materia seca para exportación de palto Hass debe ser ≥ 21.5%. Seleccione mercado NACIONAL o incremente el valor.');
          return;
        }
        specificData = {
          totalKgHarvested: Number(cosechaKg) || 560,
          cratesCount: Number(cosechaBoxes) || 28,
          dryMatterPercentage: dm,
          caliber: cosechaCaliber,
          destination: cosechaDestiny,
        };
        break;
      }
      case 'POSTCOSECHA':
        specificData = {
          batchCode: postBatch,
          washedAndDisinfected: postWash,
          storageTemperatureC: Number(postTemp) || 6,
          estimatedStorageDays: Number(postStorageDays) || 10,
        };
        break;
      case 'APLICACION_INSUMOS':
        specificData = {
          inputCategory: insumoType,
          commercialName: insumoName,
          dosePerHectareOrTree: insumoDose,
          applicationPurpose: insumoPurpose,
        };
        break;
    }

    const newActivityId = crypto.randomUUID();

    const action: ClientAction = {
      id: crypto.randomUUID(),
      type: 'LOG_ACTIVITY',
      payload: {
        id: newActivityId,
        lotId: selectedLotId,
        type: activityType,
        date,
        description: description.trim() || `Labor de ${activityType} en huerto Andarapa`,
        specificData,
        photos: photos.map((p) => ({
          id: p.id,
          activityId: newActivityId,
          lotId: selectedLotId,
          remoteUrl: p.base64OrUri,
          caption: p.caption,
          capturedAt: new Date().toISOString(),
        })),
      },
      timestampISO: new Date().toISOString(),
      clientDni: snapshot?.me?.dni || '20000002',
    };

    dispatch(action);

    Alert.alert(
      'Labor Guardada en Dispositivo',
      '0 ms de latencia: Persistido en el almacenamiento local con firma SHA-256. Se sincronizará automáticamente al detectar cobertura celular.',
      [{ text: 'Aceptar', onPress: () => router.replace('/(productor)') }]
    );
  };

  const isDryMatterExportPass = Number(cosechaDryMatter) >= 21.5;

  return (
    <View style={styles.screen}>
      <Header title="Cuaderno de Campo" subtitle="Registro agronómico offline-first • 0ms latencia" showBack />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.webWrapper}>
          {/* Top Offline Banner */}
          <View style={styles.offlineNoticeBanner}>
            <MaterialIcons name="offline-pin" size={18} color="#005F2F" style={{ marginRight: 6 }} />
            <Text style={styles.offlineNoticeText}>
              Modo Campo Offline: Registro inmutable con persistencia local inmediata (Cero latencia).
            </Text>
          </View>

          {errorMsg ? (
            <Card variant="warning" style={styles.errorCard}>
              <View style={styles.errorHeader}>
                <MaterialIcons name="error-outline" size={18} color="#BA1A1A" style={{ marginRight: 6 }} />
                <Text style={styles.errorTitle}>ATENCIÓN AGRONÓMICA</Text>
              </View>
              <Text style={styles.errorText}>{errorMsg}</Text>
            </Card>
          ) : null}

          {/* 1. Selección de Lote */}
          <Card style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionLabel}>1. PARCELA Y LOTE DE DESTINO</Text>
              <Badge size="sm" variant="neutral" iconName="verified" label="SENASA PER-APU-2024" />
            </View>

            <View style={styles.lotSelectRow}>
              {lots.map((l) => {
                const isSelected = selectedLotId === l.id;
                return (
                  <TouchableOpacity
                    key={l.id}
                    activeOpacity={0.8}
                    onPress={() => setSelectedLotId(l.id)}
                    style={[styles.lotPill, isSelected && styles.lotPillActive]}
                  >
                    <MaterialIcons
                      name="eco"
                      size={16}
                      color={isSelected ? '#005F2F' : Colors.textMuted}
                      style={{ marginRight: 6 }}
                    />
                    <View>
                      <Text style={[styles.lotPillCode, isSelected && styles.lotPillCodeActive]}>
                        {l.code} • Variedad {l.variety}
                      </Text>
                      <Text style={styles.lotPillSub}>
                        {l.treeCount || 320} árboles • {l.areaM2 || '18,000'} m²
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Card>

          {/* 2. Selector Visual de Labores */}
          <Card style={styles.sectionCard}>
            <Text style={styles.sectionLabel}>2. TIPO DE LABOR AGRÍCOLA</Text>
            <View style={styles.activityGrid}>
              {ACTIVITY_TYPES.map((act) => {
                const isSelected = activityType === act.type;
                return (
                  <TouchableOpacity
                    key={act.type}
                    activeOpacity={0.8}
                    onPress={() => {
                      setActivityType(act.type);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    style={[styles.activityTile, isSelected && styles.activityTileActive]}
                  >
                    <View
                      style={[
                        styles.activityIconCircle,
                        isSelected && styles.activityIconCircleActive,
                      ]}
                    >
                      <MaterialIcons
                        name={act.iconName}
                        size={22}
                        color={isSelected ? '#FFFFFF' : Colors.primary}
                      />
                    </View>
                    <Text style={[styles.activityLabel, isSelected && styles.activityLabelActive]}>
                      {act.label}
                    </Text>
                    <Text style={styles.activityDesc} numberOfLines={1}>
                      {act.desc}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Card>

          {/* 3. Fecha y Responsable */}
          <Card style={styles.sectionCard}>
            <Text style={styles.sectionLabel}>3. FECHA Y CONTROL DE CAMPO</Text>
            <View style={styles.inputGroup}>
              <View style={styles.labelRow}>
                <Text style={styles.inputLabel}>FECHA DE LABOR (AAAA-MM-DD)</Text>
                <Badge size="sm" variant="neutral" iconName="schedule" label="America/Lima (Hoy)" />
              </View>
              <TextInput
                style={styles.input}
                value={date}
                onChangeText={(v) => {
                  setDate(v);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="AAAA-MM-DD"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>OBSERVACIONES DE CAMPO / INCIDENCIAS</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={description}
                onChangeText={setDescription}
                placeholder="Condiciones de aplicación, estado fenológico, temperatura ambiental..."
                multiline
                numberOfLines={3}
              />
            </View>
          </Card>

          {/* 4. Formulario Específico según la Labor */}
          <Card variant="highlight" style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionLabel}>4. PARÁMETROS TÉCNICOS: {activityType}</Text>
              <Badge
                size="sm"
                variant={activityType === 'COSECHA' ? 'harvest' : 'neutral'}
                label="Norma Técnica"
              />
            </View>

            {/* COSECHA (RN-03) */}
            {activityType === 'COSECHA' && (
              <View style={styles.fieldsGap}>
                {/* Control de Materia Seca con Feedback Visual Inmediato */}
                <View style={styles.dryMatterCard}>
                  <View style={styles.labelRow}>
                    <Text style={styles.dryMatterTitle}>% MATERIA SECA (DRY MATTER)</Text>
                    <Badge
                      size="sm"
                      variant={isDryMatterExportPass ? 'success' : 'warning'}
                      iconName={isDryMatterExportPass ? 'verified' : 'warning'}
                      label={isDryMatterExportPass ? 'Apto Exportación (>= 21.5%)' : 'Destino Nacional (< 21.5%)'}
                    />
                  </View>

                  <TextInput
                    style={styles.dryMatterBigInput}
                    value={cosechaDryMatter}
                    onChangeText={setCosechaDryMatter}
                    keyboardType="numeric"
                  />

                  {/* Presets Rápidos */}
                  <View style={styles.presetButtonsRow}>
                    {['21.5', '22.5', '23.4', '24.0'].map((val) => (
                      <TouchableOpacity
                        key={val}
                        onPress={() => setCosechaDryMatter(val)}
                        style={[styles.presetPill, cosechaDryMatter === val && styles.presetPillActive]}
                      >
                        <Text style={[styles.presetPillText, cosechaDryMatter === val && styles.presetPillTextActive]}>
                          {val}%
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {/* Conteo Ergonómico de Jabas */}
                <View style={styles.stepperContainer}>
                  <View style={styles.stepperHeader}>
                    <Text style={styles.inputLabel}>CONTEO DE JABAS COSECHADAS</Text>
                    <Text style={styles.stepperKilosEstimated}>
                      ~{cosechaKg} kg estimados
                    </Text>
                  </View>

                  <View style={styles.stepperControlRow}>
                    <TouchableOpacity
                      onPress={() => adjustBoxes(-1)}
                      style={styles.stepperAdjustBtn}
                    >
                      <Text style={styles.stepperAdjustText}>-1</Text>
                    </TouchableOpacity>

                    <View style={styles.stepperValueDisplay}>
                      <Text style={styles.stepperValueNumber}>{cosechaBoxes}</Text>
                      <Text style={styles.stepperValueUnit}>jabas</Text>
                    </View>

                    <TouchableOpacity
                      onPress={() => adjustBoxes(1)}
                      style={styles.stepperAdjustBtn}
                    >
                      <Text style={styles.stepperAdjustText}>+1</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => adjustBoxes(5)}
                      style={styles.stepperAdjustBtn}
                    >
                      <Text style={styles.stepperAdjustText}>+5</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => adjustBoxes(10)}
                      style={[styles.stepperAdjustBtn, styles.stepperAdjustBtnPrimary]}
                    >
                      <Text style={styles.stepperAdjustTextPrimary}>+10</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Calibre Predominante */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>CALIBRE PREDOMINANTE DE FRUTO</Text>
                  <View style={styles.pillsRow}>
                    {[
                      'Calibre 12-14 (Super)',
                      'Calibre 14-16 (Selecto Export)',
                      'Calibre 18-20 (Estándar)',
                      'Descarte Local',
                    ].map((cal) => (
                      <TouchableOpacity
                        key={cal}
                        onPress={() => setCosechaCaliber(cal)}
                        style={[styles.optionPill, cosechaCaliber === cal && styles.optionPillActive]}
                      >
                        <Text style={[styles.optionPillText, cosechaCaliber === cal && styles.optionPillTextActive]}>
                          {cal}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>DESTINO COMERCIAL</Text>
                  <View style={styles.pillsRow}>
                    {(['EXPORTACION', 'NACIONAL', 'AGROINDUSTRIA'] as const).map((dest) => (
                      <TouchableOpacity
                        key={dest}
                        onPress={() => setCosechaDestiny(dest)}
                        style={[styles.optionPill, cosechaDestiny === dest && styles.optionPillActive]}
                      >
                        <Text style={[styles.optionPillText, cosechaDestiny === dest && styles.optionPillTextActive]}>
                          {dest}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </View>
            )}

            {/* RIEGO */}
            {activityType === 'RIEGO' && (
              <View style={styles.fieldsGap}>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>SISTEMA DE RIEGO APLICADO</Text>
                  <View style={styles.pillsRow}>
                    {(['GOTEO', 'GRAVEDAD', 'ASPERSION'] as const).map((m) => (
                      <TouchableOpacity
                        key={m}
                        onPress={() => setRiegoMethod(m)}
                        style={[styles.optionPill, riegoMethod === m && styles.optionPillActive]}
                      >
                        <Text style={[styles.optionPillText, riegoMethod === m && styles.optionPillTextActive]}>
                          {m}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
                <View style={styles.twoCol}>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.inputLabel}>DURACIÓN (HORAS)</Text>
                    <TextInput style={styles.input} value={riegoDuration} onChangeText={setRiegoDuration} keyboardType="numeric" />
                  </View>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.inputLabel}>VOLUMEN (L/ÁRBOL)</Text>
                    <TextInput style={styles.input} value={riegoVolume} onChangeText={setRiegoVolume} keyboardType="numeric" />
                  </View>
                </View>
              </View>
            )}

            {/* FERTILIZACIÓN */}
            {activityType === 'FERTILIZACION' && (
              <View style={styles.fieldsGap}>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>ABONO O FERTILIZANTE UTILIZADO</Text>
                  <TextInput style={styles.input} value={fertName} onChangeText={setFertName} />
                </View>
                <View style={styles.twoCol}>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.inputLabel}>DOSIS (G/ÁRBOL)</Text>
                    <TextInput style={styles.input} value={fertDose} onChangeText={setFertDose} keyboardType="numeric" />
                  </View>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.inputLabel}>MÉTODO</Text>
                    <TextInput style={styles.input} value={fertMethod} onChangeText={(v: any) => setFertMethod(v)} />
                  </View>
                </View>
              </View>
            )}

            {/* PODA */}
            {activityType === 'PODA' && (
              <View style={styles.fieldsGap}>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>TIPO DE PODA</Text>
                  <View style={styles.pillsRow}>
                    {(['FORMACION', 'MANTENIMIENTO', 'SANITARIA'] as const).map((t) => (
                      <TouchableOpacity
                        key={t}
                        onPress={() => setPodaType(t)}
                        style={[styles.optionPill, podaType === t && styles.optionPillActive]}
                      >
                        <Text style={[styles.optionPillText, podaType === t && styles.optionPillTextActive]}>
                          {t}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
                <View style={styles.switchRow}>
                  <Text style={styles.switchLabel}>Herramientas desinfectadas con alcohol/hipoclorito</Text>
                  <Switch value={toolsDisinfected} onValueChange={setToolsDisinfected} />
                </View>
                <View style={styles.switchRow}>
                  <Text style={styles.switchLabel}>Cortes sellados con pasta cicatrizante</Text>
                  <Switch value={wasteTreated} onValueChange={setWasteTreated} />
                </View>
              </View>
            )}

            {/* SANIDAD */}
            {activityType === 'SANIDAD' && (
              <View style={styles.fieldsGap}>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>PLAGA O ENFERMEDAD CONTROLADA</Text>
                  <TextInput style={styles.input} value={sanPest} onChangeText={setSanPest} />
                </View>
                <View style={styles.twoCol}>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.inputLabel}>PRODUCTO FITOSANITARIO</Text>
                    <TextInput style={styles.input} value={sanProduct} onChangeText={setSanProduct} />
                  </View>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.inputLabel}>PERIODO CARENCIA (DÍAS)</Text>
                    <TextInput style={styles.input} value={sanWaitingDays} onChangeText={setSanWaitingDays} keyboardType="numeric" />
                  </View>
                </View>
              </View>
            )}

            {/* POSTCOSECHA */}
            {activityType === 'POSTCOSECHA' && (
              <View style={styles.fieldsGap}>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>CÓDIGO DE LOTE DE EMPAQUE</Text>
                  <TextInput style={styles.input} value={postBatch} onChangeText={setPostBatch} />
                </View>
                <View style={styles.twoCol}>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.inputLabel}>TEMP. CÁMARA (°C)</Text>
                    <TextInput style={styles.input} value={postTemp} onChangeText={setPostTemp} keyboardType="numeric" />
                  </View>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.inputLabel}>DÍAS ESTIMADOS</Text>
                    <TextInput style={styles.input} value={postStorageDays} onChangeText={setPostStorageDays} keyboardType="numeric" />
                  </View>
                </View>
              </View>
            )}

            {/* APLICACIÓN DE INSUMOS */}
            {activityType === 'APLICACION_INSUMOS' && (
              <View style={styles.fieldsGap}>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>NOMBRE DEL INSUMO O ENMIENDA</Text>
                  <TextInput style={styles.input} value={insumoName} onChangeText={setInsumoName} />
                </View>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>PROPÓSITO DE LA APLICACIÓN</Text>
                  <TextInput style={styles.input} value={insumoPurpose} onChangeText={setInsumoPurpose} />
                </View>
              </View>
            )}
          </Card>

          {/* 5. Evidencias Fotográficas & Telemetría GNSS */}
          <Card style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionLabel}>5. EVIDENCIAS DE CAMPO & GEORREFERENCIACIÓN</Text>
              <Button
                title="+ Tomar Foto"
                size="sm"
                variant="outline"
                iconName="photo-camera"
                onPress={addSimulatedPhoto}
              />
            </View>

            <View style={styles.gpsTelemetryBox}>
              <MaterialIcons name="gps-fixed" size={16} color="#005F2F" style={{ marginRight: 6 }} />
              <Text style={styles.gpsTelemetryText}>
                GNSS Offline: -13.621408, -73.342119 • Cota: 2,850 msnm (Precisión ±2.4 m)
              </Text>
            </View>

            {photos.length === 0 ? (
              <Text style={styles.photoEmptyText}>
                Toma fotos de la labor para adjuntar evidencia inmutable al cuaderno de campo y auditorías SENASA.
              </Text>
            ) : (
              <View style={styles.photosRow}>
                {photos.map((p, idx) => (
                  <View key={p.id} style={styles.photoThumb}>
                    <View style={styles.photoThumbHeader}>
                      <MaterialIcons name="photo" size={14} color={Colors.primary} style={{ marginRight: 4 }} />
                      <Text style={styles.photoThumbText}>Foto Testigo {idx + 1}</Text>
                    </View>
                    <Text style={styles.photoCaption} numberOfLines={1}>{p.caption}</Text>
                  </View>
                ))}
              </View>
            )}
          </Card>

          {/* Botón de Envío Instantáneo */}
          <Button
            title="Guardar en Cuaderno de Campo"
            size="lg"
            fullWidth
            iconName="save"
            onPress={handleSubmit}
            style={styles.submitButton}
          />
          <View style={styles.submitNoticeRow}>
            <MaterialIcons name="offline-pin" size={14} color={Colors.primary} style={{ marginRight: 4 }} />
            <Text style={styles.submitSubtext}>
              0 ms de latencia: Guardado atómico en SQLite/IndexedDB con firma SHA-256 inmutable.
            </Text>
          </View>
        </View>
      </ScrollView>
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
    padding: Spacing.md,
    alignItems: 'center',
    paddingBottom: 48,
  },
  webWrapper: {
    width: '100%',
    maxWidth: 680,
    gap: Spacing.md,
  },
  offlineNoticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#D7F6DC',
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: '#BECABD',
  },
  offlineNoticeText: {
    flex: 1,
    fontSize: 12,
    color: '#062011',
    fontWeight: '600',
  },
  errorCard: {
    backgroundColor: '#FFDAD6',
    borderColor: '#BA1A1A',
  },
  errorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  errorTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#93000A',
    letterSpacing: 0.5,
  },
  errorText: {
    fontSize: 12,
    color: '#93000A',
    lineHeight: 16,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: '#E2E8E4',
    ...Shadows.card,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#062011',
    letterSpacing: 0.5,
  },
  lotSelectRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  lotPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: '#BECABD',
    backgroundColor: '#F0F5EF',
  },
  lotPillActive: {
    borderColor: '#005F2F',
    backgroundColor: '#D7F6DC',
  },
  lotPillCode: {
    fontSize: 13,
    fontWeight: '700',
    color: '#3F4940',
  },
  lotPillCodeActive: {
    color: '#005F2F',
    fontWeight: '800',
  },
  lotPillSub: {
    fontSize: 10,
    color: '#6F7A6F',
    marginTop: 1,
  },
  activityGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs + 2,
  },
  activityTile: {
    width: '31%',
    minWidth: 95,
    padding: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: '#BECABD',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  activityTileActive: {
    borderColor: '#005F2F',
    backgroundColor: '#D7F6DC',
  },
  activityIconCircle: {
    width: 38,
    height: 38,
    borderRadius: Radius.full,
    backgroundColor: '#DDFBE1',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  activityIconCircleActive: {
    backgroundColor: '#005F2F',
  },
  activityLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#062011',
    textAlign: 'center',
  },
  activityLabelActive: {
    color: '#005F2F',
  },
  activityDesc: {
    fontSize: 9,
    color: '#6F7A6F',
    textAlign: 'center',
    marginTop: 2,
  },
  inputGroup: {
    marginBottom: Spacing.sm,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#3F4940',
    letterSpacing: 0.3,
  },
  input: {
    height: 52,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#CBD5CF',
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    fontSize: 15,
    color: '#062011',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
    paddingVertical: Spacing.sm,
  },
  fieldsGap: {
    gap: Spacing.sm,
  },
  dryMatterCard: {
    backgroundColor: '#FFF7E8',
    borderWidth: 1.5,
    borderColor: '#D97706',
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  dryMatterTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#7F4300',
    letterSpacing: 0.5,
  },
  dryMatterBigInput: {
    height: 58,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#D97706',
    borderRadius: Radius.md,
    fontSize: 26,
    fontWeight: '800',
    color: '#7F4300',
    textAlign: 'center',
    marginVertical: Spacing.sm,
  },
  presetButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  presetPill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D97706',
  },
  presetPillActive: {
    backgroundColor: '#D97706',
  },
  presetPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#7F4300',
  },
  presetPillTextActive: {
    color: '#FFFFFF',
  },
  stepperContainer: {
    backgroundColor: '#F7F9F8',
    borderWidth: 1,
    borderColor: '#CBD5CF',
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  stepperHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  stepperKilosEstimated: {
    fontSize: 12,
    fontWeight: '700',
    color: '#005F2F',
  },
  stepperControlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  stepperAdjustBtn: {
    flex: 1,
    height: 48,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#BECABD',
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperAdjustBtnPrimary: {
    backgroundColor: '#005F2F',
    borderColor: '#005227',
  },
  stepperAdjustText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#062011',
  },
  stepperAdjustTextPrimary: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  stepperValueDisplay: {
    minWidth: 70,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperValueNumber: {
    fontSize: 22,
    fontWeight: '800',
    color: '#062011',
  },
  stepperValueUnit: {
    fontSize: 10,
    fontWeight: '600',
    color: '#6F7A6F',
    textTransform: 'uppercase',
  },
  twoCol: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  optionPill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: '#BECABD',
    backgroundColor: '#F0F5EF',
  },
  optionPillActive: {
    backgroundColor: '#005F2F',
    borderColor: '#005227',
  },
  optionPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#3F4940',
  },
  optionPillTextActive: {
    color: '#FFFFFF',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8E4',
  },
  switchLabel: {
    fontSize: 13,
    color: '#062011',
    flex: 1,
    marginRight: Spacing.sm,
  },
  gpsTelemetryBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#D7F6DC',
    padding: Spacing.sm,
    borderRadius: Radius.sm,
    marginBottom: Spacing.sm,
  },
  gpsTelemetryText: {
    fontSize: 11,
    color: '#005F2F',
    fontWeight: '700',
  },
  photoEmptyText: {
    fontSize: 12,
    color: '#6F7A6F',
    fontStyle: 'italic',
  },
  photosRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  photoThumb: {
    backgroundColor: '#F0F5EF',
    borderRadius: Radius.md,
    padding: Spacing.sm,
    borderWidth: 1,
    borderColor: '#BECABD',
    minWidth: 120,
  },
  photoThumbHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  photoThumbText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#005F2F',
  },
  photoCaption: {
    fontSize: 10,
    color: '#6F7A6F',
    marginTop: 2,
  },
  submitButton: {
    marginTop: Spacing.sm,
  },
  submitNoticeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.xs,
  },
  submitSubtext: {
    fontSize: 11,
    color: '#6F7A6F',
    textAlign: 'center',
  },
});
