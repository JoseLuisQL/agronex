// expo/app/(productor)/register-activity.tsx
// Cuaderno Digital de Campo — Registro de Labores con Cero Latencia (Offline-First)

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
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Typography } from '../../src/theme/tokens';
import { Card, Badge, Button, Header } from '../../src/components';
import {
  getTodayLimaKey,
  validateNonFutureDate,
  type ActivityType,
  type ClientAction,
} from '../../../packages/contracts/src';

const ACTIVITY_TYPES: { type: ActivityType; label: string; icon: string; desc: string }[] = [
  { type: 'RIEGO', label: 'Riego', icon: '💧', desc: 'Goteo / Gravedad' },
  { type: 'FERTILIZACION', label: 'Fertilización', icon: '🌱', desc: 'Orgánico / Drench' },
  { type: 'PODA', label: 'Poda', icon: '✂️', desc: 'Mantenimiento' },
  { type: 'SANIDAD', label: 'Sanidad', icon: '🛡️', desc: 'Plagas y Enfermedades' },
  { type: 'COSECHA', label: 'Cosecha Hass', icon: '🥑', desc: 'Materia Seca >= 21.5%' },
  { type: 'POSTCOSECHA', label: 'Postcosecha', icon: '📦', desc: 'Lavado / Embalaje' },
  { type: 'APLICACION_INSUMOS', label: 'Insumos', icon: '🧪', desc: 'Enmiendas / Bio' },
];

export default function RegisterActivityScreen() {
  const router = useRouter();
  const { snapshot, dispatch } = useApp();

  const lots = snapshot?.lots || [];
  const defaultLotId = lots[0]?.id || '';

  // Estado general
  const [selectedLotId, setSelectedLotId] = useState(defaultLotId);
  const [activityType, setActivityType] = useState<ActivityType>('RIEGO');
  const [date, setDate] = useState(getTodayLimaKey());
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState<{ id: string; base64OrUri: string; caption?: string }[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // 1. Campos RIEGO
  const [riegoMethod, setRiegoMethod] = useState<'GOTEO' | 'GRAVEDAD' | 'ASPERSION'>('GOTEO');
  const [riegoDuration, setRiegoDuration] = useState('3.5');
  const [riegoVolume, setRiegoVolume] = useState('35');

  // 2. Campos FERTILIZACION
  const [fertName, setFertName] = useState('Guano de las Islas + Compost');
  const [fertType, setFertType] = useState<'ORGANICO' | 'QUIMICO' | 'FOLIARES'>('ORGANICO');
  const [fertDose, setFertDose] = useState('250');
  const [fertMethod, setFertMethod] = useState<'AL_SUELO' | 'DRENCH' | 'FOLIAR'>('AL_SUELO');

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
  const [cosechaKg, setCosechaKg] = useState('1500');
  const [cosechaBoxes, setCosechaBoxes] = useState('150');
  const [cosechaDryMatter, setCosechaDryMatter] = useState('23.0');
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
          totalKgHarvested: Number(cosechaKg) || 1000,
          cratesCount: Number(cosechaBoxes) || 50,
          dryMatterPercentage: dm,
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
        description: description.trim() || `Labor de ${activityType} en campo`,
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
      '¡Labor Registrada con Éxito!',
      'Guardada localmente en tu teléfono con 0 ms de latencia. Se sincronizará automáticamente con el servidor.',
      [{ text: 'Aceptar', onPress: () => router.replace('/(productor)') }]
    );
  };

  const isDryMatterExportPass = Number(cosechaDryMatter) >= 21.5;

  return (
    <View style={styles.screen}>
      <Header title="Cuaderno Digital" subtitle="Registro de labores con latencia cero" showBack />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.webWrapper}>
          {errorMsg ? (
            <Card variant="warning" style={styles.errorCard}>
              <Text style={styles.errorTitle}>⚠️ ATENCIÓN</Text>
              <Text style={styles.errorText}>{errorMsg}</Text>
            </Card>
          ) : null}

          {/* 1. Selección de Lote */}
          <Card style={styles.sectionCard}>
            <Text style={styles.sectionLabel}>1. LOTE DE DESTINO</Text>
            <View style={styles.lotSelectRow}>
              {lots.map((l) => (
                <TouchableOpacity
                  key={l.id}
                  activeOpacity={0.8}
                  onPress={() => setSelectedLotId(l.id)}
                  style={[
                    styles.lotPill,
                    selectedLotId === l.id && styles.lotPillActive,
                  ]}
                >
                  <Text style={[styles.lotPillText, selectedLotId === l.id && styles.lotPillTextActive]}>
                    🥑 {l.code} ({l.variety})
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </Card>

          {/* 2. Selector Visual de las 7 Labores */}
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
                    <Text style={styles.activityIcon}>{act.icon}</Text>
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

          {/* 3. Fecha y Descripción */}
          <Card style={styles.sectionCard}>
            <Text style={styles.sectionLabel}>3. FECHA Y OBSERVACIONES</Text>
            <View style={styles.inputGroup}>
              <View style={styles.labelRow}>
                <Text style={styles.inputLabel}>FECHA (AAAA-MM-DD)</Text>
                <Badge size="sm" variant="neutral" label="Zona America/Lima" />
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
              <Text style={styles.inputLabel}>OBSERVACIONES DE CAMPO</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={description}
                onChangeText={setDescription}
                placeholder="Ej. Aplicado en las primeras horas de la mañana, temperatura templada..."
                multiline
                numberOfLines={3}
              />
            </View>
          </Card>

          {/* 4. Formulario Específico según la Labor */}
          <Card variant="highlight" style={styles.sectionCard}>
            <Text style={styles.sectionLabel}>4. DETALLES ESPECÍFICOS: {activityType}</Text>

            {/* RIEGO */}
            {activityType === 'RIEGO' && (
              <View style={styles.fieldsGap}>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>MÉTODO DE RIEGO</Text>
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
                  <Text style={styles.inputLabel}>FERTILIZANTE O ABONO</Text>
                  <TextInput style={styles.input} value={fertName} onChangeText={setFertName} />
                </View>
                <View style={styles.twoCol}>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.inputLabel}>DOSIS (G/ÁRBOL)</Text>
                    <TextInput style={styles.input} value={fertDose} onChangeText={setFertDose} keyboardType="numeric" />
                  </View>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.inputLabel}>TIPO</Text>
                    <TextInput style={styles.input} value={fertType} onChangeText={(v: any) => setFertType(v)} />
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
                  <Text style={styles.switchLabel}>¿Herramientas desinfectadas con hipoclorito?</Text>
                  <Switch value={toolsDisinfected} onValueChange={setToolsDisinfected} />
                </View>
                <View style={styles.switchRow}>
                  <Text style={styles.switchLabel}>¿Cortes sellados con pasta cicatrizante?</Text>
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
                    <Text style={styles.inputLabel}>PRODUCTO</Text>
                    <TextInput style={styles.input} value={sanProduct} onChangeText={setSanProduct} />
                  </View>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.inputLabel}>PERIODO CARENCIA (DÍAS)</Text>
                    <TextInput style={styles.input} value={sanWaitingDays} onChangeText={setSanWaitingDays} keyboardType="numeric" />
                  </View>
                </View>
              </View>
            )}

            {/* COSECHA (RN-03) */}
            {activityType === 'COSECHA' && (
              <View style={styles.fieldsGap}>
                {/* Control de Materia Seca con Feedback Visual Inmediato */}
                <View style={styles.dryMatterHighlightBox}>
                  <View style={styles.labelRow}>
                    <Text style={styles.dryMatterLabel}>% MATERIA SECA (RN-03)</Text>
                    <Badge
                      size="sm"
                      variant={isDryMatterExportPass ? 'success' : 'warning'}
                      label={isDryMatterExportPass ? 'Exportación Aprobada (≥21.5%)' : 'Destino Nacional (<21.5%)'}
                    />
                  </View>
                  <TextInput
                    style={[styles.input, styles.dryMatterInput]}
                    value={cosechaDryMatter}
                    onChangeText={setCosechaDryMatter}
                    keyboardType="numeric"
                  />
                  {/* Botones de Preseteo Rápido */}
                  <View style={styles.presetButtonsRow}>
                    {['21.5', '22.5', '23.0', '24.0'].map((val) => (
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

                <View style={styles.twoCol}>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.inputLabel}>KILOS TOTALES</Text>
                    <TextInput style={styles.input} value={cosechaKg} onChangeText={setCosechaKg} keyboardType="numeric" />
                  </View>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.inputLabel}>Nº JABAS / CAJAS</Text>
                    <TextInput style={styles.input} value={cosechaBoxes} onChangeText={setCosechaBoxes} keyboardType="numeric" />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>DESTINO DEL LOTE</Text>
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

          {/* 5. Evidencias Fotográficas */}
          <Card style={styles.sectionCard}>
            <View style={styles.labelRow}>
              <Text style={styles.sectionLabel}>5. EVIDENCIAS FOTOGRÁFICAS ({photos.length})</Text>
              <Button
                title="+ Tomar Foto"
                size="sm"
                variant="outline"
                onPress={addSimulatedPhoto}
              />
            </View>

            {photos.length === 0 ? (
              <Text style={styles.photoEmptyText}>
                Toma fotos de la labor o la fruta para certificar la trazabilidad pública del lote.
              </Text>
            ) : (
              <View style={styles.photosRow}>
                {photos.map((p, idx) => (
                  <View key={p.id} style={styles.photoThumb}>
                    <Text style={styles.photoThumbText}>📷 Foto {idx + 1}</Text>
                    <Text style={styles.photoCaption} numberOfLines={1}>{p.caption}</Text>
                  </View>
                ))}
              </View>
            )}
          </Card>

          {/* Botón de Envío Instantáneo */}
          <Button
            title="Guardar Labor en Dispositivo"
            size="lg"
            fullWidth
            icon="💾"
            onPress={handleSubmit}
            style={styles.submitButton}
          />
          <Text style={styles.submitSubtext}>
            ⚡ Latencia 0 ms: Se almacena en tu dispositivo inmediatamente y se sincroniza al detectar señal.
          </Text>
        </View>
      </ScrollView>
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
    padding: Spacing.md,
    alignItems: 'center',
  },
  webWrapper: {
    width: '100%',
    maxWidth: 680,
  },
  errorCard: {
    marginBottom: Spacing.md,
    backgroundColor: Colors.dangerSoft,
    borderColor: Colors.danger,
  },
  errorTitle: {
    ...Typography.title3,
    color: '#991B1B',
    marginBottom: 4,
  },
  errorText: {
    ...Typography.bodySmall,
    color: '#991B1B',
  },
  sectionCard: {
    marginBottom: Spacing.md,
  },
  sectionLabel: {
    ...Typography.badge,
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
  },
  lotSelectRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  lotPill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
  },
  lotPillActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  lotPillText: {
    ...Typography.title3,
    color: Colors.textSecondary,
  },
  lotPillTextActive: {
    color: Colors.primaryDark,
    fontWeight: '800',
  },
  activityGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  activityTile: {
    width: '31%',
    minWidth: 95,
    padding: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: 'center',
  },
  activityTileActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  activityIcon: {
    fontSize: 26,
    marginBottom: 4,
  },
  activityLabel: {
    ...Typography.bodySmall,
    fontWeight: '700',
    color: Colors.text,
    textAlign: 'center',
  },
  activityLabelActive: {
    color: Colors.primaryDark,
  },
  activityDesc: {
    fontSize: 10,
    color: Colors.textMuted,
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
    ...Typography.badge,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  input: {
    height: 50,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    ...Typography.body,
    color: Colors.text,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
    paddingVertical: Spacing.sm,
  },
  fieldsGap: {
    gap: Spacing.xs,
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
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
  },
  optionPillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primaryDark,
  },
  optionPillText: {
    ...Typography.bodySmall,
    fontWeight: '600',
    color: Colors.text,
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
    borderBottomColor: Colors.border,
  },
  switchLabel: {
    ...Typography.bodySmall,
    color: Colors.text,
    flex: 1,
    marginRight: Spacing.sm,
  },
  dryMatterHighlightBox: {
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1.5,
    borderColor: Colors.tertiary,
    marginBottom: Spacing.sm,
  },
  dryMatterLabel: {
    ...Typography.badge,
    color: Colors.tertiaryDark,
  },
  dryMatterInput: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.tertiaryDark,
    textAlign: 'center',
    marginVertical: Spacing.xs,
  },
  presetButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  presetPill: {
    paddingHorizontal: Spacing.sm + 4,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  presetPillActive: {
    backgroundColor: Colors.tertiary,
    borderColor: Colors.tertiaryDark,
  },
  presetPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  presetPillTextActive: {
    color: '#FFFFFF',
  },
  photoEmptyText: {
    ...Typography.bodySmall,
    color: Colors.textMuted,
    fontStyle: 'italic',
  },
  photosRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  photoThumb: {
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    minWidth: 100,
  },
  photoThumbText: {
    ...Typography.bodySmall,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  photoCaption: {
    fontSize: 10,
    color: Colors.textMuted,
  },
  submitButton: {
    marginTop: Spacing.sm,
  },
  submitSubtext: {
    fontSize: 11,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: Spacing.xs,
    marginBottom: Spacing.xl,
  },
});
