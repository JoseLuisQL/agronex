// expo/app/(productor)/register-activity.tsx
// Formulario Dinámico de las 7 Labores Agrícolas del Palto Hass (Cero Bloqueo, 0 ms Latencia)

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
import {
  getTodayLimaKey,
  validateNonFutureDate,
  type ActivityType,
  type ClientAction,
} from '../../../packages/contracts/src';

const ACTIVITY_TYPES: { type: ActivityType; label: string; icon: string }[] = [
  { type: 'RIEGO', label: 'Riego', icon: '💧' },
  { type: 'FERTILIZACION', label: 'Fertilización', icon: '🌱' },
  { type: 'PODA', label: 'Poda', icon: '✂️' },
  { type: 'SANIDAD', label: 'Sanidad Vegetal', icon: '🛡️' },
  { type: 'COSECHA', label: 'Cosecha Hass', icon: '🥑' },
  { type: 'POSTCOSECHA', label: 'Postcosecha', icon: '📦' },
  { type: 'APLICACION_INSUMOS', label: 'Insumos / Enmiendas', icon: '🧪' },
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

  // 1. Campos específicos RIEGO
  const [riegoMethod, setRiegoMethod] = useState<'GOTEO' | 'GRAVEDAD' | 'ASPERSION'>('GOTEO');
  const [riegoDuration, setRiegoDuration] = useState('3.5');
  const [riegoVolume, setRiegoVolume] = useState('35');

  // 2. Campos específicos FERTILIZACION
  const [fertName, setFertName] = useState('Guano de las Islas + Compost');
  const [fertType, setFertType] = useState<'ORGANICO' | 'QUIMICO' | 'FOLIARES'>('ORGANICO');
  const [fertDose, setFertDose] = useState('250');
  const [fertMethod, setFertMethod] = useState<'AL_SUELO' | 'DRENCH' | 'FOLIAR'>('AL_SUELO');

  // 3. Campos específicos PODA
  const [podaType, setPodaType] = useState<'FORMACION' | 'MANTENIMIENTO' | 'SANITARIA' | 'REJUVENECIMIENTO'>('MANTENIMIENTO');
  const [toolsDisinfected, setToolsDisinfected] = useState(true);
  const [wasteTreated, setWasteTreated] = useState(true);

  // 4. Campos específicos SANIDAD
  const [sanPest, setSanPest] = useState('Arañita Roja (Oligonychus yothersi)');
  const [sanProduct, setSanProduct] = useState('Azufre Micronizado');
  const [sanActive, setSanActive] = useState('Azufre 80%');
  const [sanDose, setSanDose] = useState('1 kg / 200 L');
  const [sanWaitingDays, setSanWaitingDays] = useState('7');

  // 5. Campos específicos COSECHA (RN-03)
  const [cosechaKg, setCosechaKg] = useState('1500');
  const [cosechaBoxes, setCosechaBoxes] = useState('150');
  const [cosechaDryMatter, setCosechaDryMatter] = useState('22.5');
  const [cosechaDestiny, setCosechaDestiny] = useState<'EXPORTACION' | 'NACIONAL' | 'AGROINDUSTRIA'>('EXPORTACION');

  // 6. Campos específicos POSTCOSECHA
  const [postBatch, setPostBatch] = useState('LOTE-EMP-2026-001');
  const [postWash, setPostWash] = useState(true);
  const [postTemp, setPostTemp] = useState('6.0');
  const [postStorageDays, setPostStorageDays] = useState('10');

  // 7. Campos específicos APLICACION_INSUMOS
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
        base64OrUri: `file:///storage/emulated/0/DCIM/agronex_${Date.now()}.jpg`,
        caption: `Evidencia de ${activityType} en campo`,
      },
    ]);
  };

  const handleSubmit = async () => {
    setErrorMsg(null);

    // Validación RN-02: No fechas futuras
    if (!validateNonFutureDate(date)) {
      setErrorMsg('No se permiten labores con fechas futuras en Andarapa (RN-02)');
      return;
    }

    if (!selectedLotId) {
      setErrorMsg('Debe seleccionar un lote de palto Hass');
      return;
    }

    const selectedLot = lots.find((l) => l.id === selectedLotId);
    const producerId = selectedLot?.producerId || snapshot?.producers[0]?.id || '';

    let specificData: any = {};

    switch (activityType) {
      case 'RIEGO':
        specificData = {
          method: riegoMethod,
          durationHours: Number(riegoDuration) || 1,
          volumeM3: Number(riegoVolume) || undefined,
        };
        break;
      case 'FERTILIZACION':
        specificData = {
          fertilizerName: fertName,
          fertilizerType: fertType,
          doseKg: Number(fertDose) || 10,
          applicationMethod: fertMethod,
        };
        break;
      case 'PODA':
        specificData = {
          pruningType: podaType,
          toolsDisinfected,
          wasteTreated,
        };
        break;
      case 'SANIDAD':
        specificData = {
          targetPest: sanPest,
          productName: sanProduct,
          activeIngredient: sanActive,
          dosePerCylinder: sanDose,
          waitingPeriodDays: Number(sanWaitingDays) || 0,
        };
        break;
      case 'COSECHA': {
        const dm = Number(cosechaDryMatter);
        // Validación RN-03: Exportación >= 21.5%
        if (cosechaDestiny === 'EXPORTACION' && dm < 21.5) {
          setErrorMsg(
            'El porcentaje de materia seca para exportación de Hass debe ser mínimo 21.5% (RN-03). Valor ingresado: ' + dm + '%'
          );
          return;
        }
        specificData = {
          totalKg: Number(cosechaKg) || 100,
          boxCount: Number(cosechaBoxes) || 10,
          dryMatterPercentage: dm,
          destiny: cosechaDestiny,
        };
        break;
      }
      case 'POSTCOSECHA':
        specificData = {
          packagingBatch: postBatch,
          washDisinfection: postWash,
          temperatureCelsius: Number(postTemp) || 5,
          storageDays: Number(postStorageDays) || 1,
        };
        break;
      case 'APLICACION_INSUMOS':
        specificData = {
          productType: insumoType,
          productName: insumoName,
          doseTotal: insumoDose,
          purpose: insumoPurpose,
        };
        break;
    }

    const actionId = crypto.randomUUID();
    const action: ClientAction = {
      id: actionId,
      type: 'ACTIVITY_CREATE',
      payload: {
        lotId: selectedLotId,
        producerId,
        type: activityType,
        date,
        description: description || undefined,
        specificData,
      },
      localEvidence: photos.length > 0 ? photos : undefined,
    };

    // Despacho optimista en 0 ms
    await dispatch(action);

    // Redirección inmediata sin esperar respuesta del servidor
    router.replace('/(productor)');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.screenTitle}>Registrar Labor Agrícola</Text>
      <Text style={styles.screenSubtitle}>Cuaderno de Campo Palto Hass — Andarapa</Text>

      {errorMsg && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>⚠️ {errorMsg}</Text>
        </View>
      )}

      {/* Selector de Lote */}
      <Text style={styles.label}>Lote de Palto Hass *</Text>
      <View style={styles.chipsRow}>
        {lots.map((l) => (
          <TouchableOpacity
            key={l.id}
            style={[
              styles.chip,
              selectedLotId === l.id && styles.chipActive,
            ]}
            onPress={() => setSelectedLotId(l.id)}
          >
            <Text
              style={[
                styles.chipText,
                selectedLotId === l.id && styles.chipTextActive,
              ]}
            >
              {l.code} ({l.variety})
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Selector de Tipo de Labor (7 Labores) */}
      <Text style={styles.label}>Tipo de Labor del Palto *</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeScroll}>
        {ACTIVITY_TYPES.map((t) => (
          <TouchableOpacity
            key={t.type}
            style={[
              styles.typeBtn,
              activityType === t.type && styles.typeBtnActive,
            ]}
            onPress={() => setActivityType(t.type)}
          >
            <Text style={styles.typeIcon}>{t.icon}</Text>
            <Text
              style={[
                styles.typeLabel,
                activityType === t.type && styles.typeLabelActive,
              ]}
            >
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Fecha (RN-02) */}
      <Text style={styles.label}>Fecha de Ejecución (YYYY-MM-DD) *</Text>
      <TextInput
        style={styles.input}
        value={date}
        onChangeText={setDate}
        placeholder="YYYY-MM-DD"
      />
      <Text style={styles.helperText}>Zona horaria de Andarapa: No se permiten fechas futuras (RN-02)</Text>

      {/* Formulario Dinámico según Tipo */}
      <View style={styles.dynamicBox}>
        <Text style={styles.dynamicBoxTitle}>Parámetros Agronómicos: {activityType}</Text>

        {activityType === 'RIEGO' && (
          <View>
            <Text style={styles.fieldLabel}>Método de Riego:</Text>
            <View style={styles.chipsRow}>
              {(['GOTEO', 'GRAVEDAD', 'ASPERSION'] as const).map((m) => (
                <TouchableOpacity
                  key={m}
                  style={[styles.smallChip, riegoMethod === m && styles.smallChipActive]}
                  onPress={() => setRiegoMethod(m)}
                >
                  <Text style={[styles.smallChipText, riegoMethod === m && styles.smallChipTextActive]}>
                    {m}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.fieldLabel}>Duración (horas):</Text>
            <TextInput
              style={styles.input}
              value={riegoDuration}
              onChangeText={setRiegoDuration}
              keyboardType="numeric"
            />
            <Text style={styles.fieldLabel}>Volumen Estimado (m³):</Text>
            <TextInput
              style={styles.input}
              value={riegoVolume}
              onChangeText={setRiegoVolume}
              keyboardType="numeric"
            />
          </View>
        )}

        {activityType === 'FERTILIZACION' && (
          <View>
            <Text style={styles.fieldLabel}>Nombre del Fertilizante / Abono:</Text>
            <TextInput style={styles.input} value={fertName} onChangeText={setFertName} />
            <Text style={styles.fieldLabel}>Tipo de Insumo:</Text>
            <View style={styles.chipsRow}>
              {(['ORGANICO', 'QUIMICO', 'FOLIARES'] as const).map((ft) => (
                <TouchableOpacity
                  key={ft}
                  style={[styles.smallChip, fertType === ft && styles.smallChipActive]}
                  onPress={() => setFertType(ft)}
                >
                  <Text style={[styles.smallChipText, fertType === ft && styles.smallChipTextActive]}>{ft}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.fieldLabel}>Dosis Total (kg):</Text>
            <TextInput style={styles.input} value={fertDose} onChangeText={setFertDose} keyboardType="numeric" />
          </View>
        )}

        {activityType === 'PODA' && (
          <View>
            <Text style={styles.fieldLabel}>Tipo de Poda:</Text>
            <View style={styles.chipsRow}>
              {(['FORMACION', 'MANTENIMIENTO', 'SANITARIA', 'REJUVENECIMIENTO'] as const).map((pt) => (
                <TouchableOpacity
                  key={pt}
                  style={[styles.smallChip, podaType === pt && styles.smallChipActive]}
                  onPress={() => setPodaType(pt)}
                >
                  <Text style={[styles.smallChipText, podaType === pt && styles.smallChipTextActive]}>{pt}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>¿Herramientas Tijeras/Serruchos Desinfectadas?</Text>
              <Switch value={toolsDisinfected} onValueChange={setToolsDisinfected} />
            </View>
            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>¿Restos Vegetales Tratados / Retirados?</Text>
              <Switch value={wasteTreated} onValueChange={setWasteTreated} />
            </View>
          </View>
        )}

        {activityType === 'SANIDAD' && (
          <View>
            <Text style={styles.fieldLabel}>Plaga o Enfermedad Identificada:</Text>
            <TextInput style={styles.input} value={sanPest} onChangeText={setSanPest} />
            <Text style={styles.fieldLabel}>Producto Aplicado:</Text>
            <TextInput style={styles.input} value={sanProduct} onChangeText={setSanProduct} />
            <Text style={styles.fieldLabel}>Dosis por Cilindro (200 L):</Text>
            <TextInput style={styles.input} value={sanDose} onChangeText={setSanDose} />
            <Text style={styles.fieldLabel}>Periodo de Carencia (Días LMR):</Text>
            <TextInput style={styles.input} value={sanWaitingDays} onChangeText={setSanWaitingDays} keyboardType="numeric" />
          </View>
        )}

        {activityType === 'COSECHA' && (
          <View>
            <Text style={styles.fieldLabel}>Kilos Cosechados:</Text>
            <TextInput style={styles.input} value={cosechaKg} onChangeText={setCosechaKg} keyboardType="numeric" />
            <Text style={styles.fieldLabel}>Número de Jabas / Cajas:</Text>
            <TextInput style={styles.input} value={cosechaBoxes} onChangeText={setCosechaBoxes} keyboardType="numeric" />

            {/* Materia Seca con Alerta RN-03 */}
            <Text style={styles.fieldLabel}>% Materia Seca (Hass mínimo 21.5% exportación):</Text>
            <TextInput
              style={[
                styles.input,
                Number(cosechaDryMatter) < 21.5 && cosechaDestiny === 'EXPORTACION' && styles.inputWarning,
              ]}
              value={cosechaDryMatter}
              onChangeText={setCosechaDryMatter}
              keyboardType="numeric"
            />
            {Number(cosechaDryMatter) >= 21.5 ? (
              <Text style={styles.exportSuccessBadge}>✓ Cumple Estándar de Madurez de Exportación (≥ 21.5%)</Text>
            ) : (
              <Text style={styles.exportWarningBadge}>⚠️ Materia seca &lt; 21.5%: Inadecuado para Exportación Hass (RN-03)</Text>
            )}

            <Text style={styles.fieldLabel}>Destino:</Text>
            <View style={styles.chipsRow}>
              {(['EXPORTACION', 'NACIONAL', 'AGROINDUSTRIA'] as const).map((dest) => (
                <TouchableOpacity
                  key={dest}
                  style={[styles.smallChip, cosechaDestiny === dest && styles.smallChipActive]}
                  onPress={() => setCosechaDestiny(dest)}
                >
                  <Text style={[styles.smallChipText, cosechaDestiny === dest && styles.smallChipTextActive]}>{dest}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {activityType === 'POSTCOSECHA' && (
          <View>
            <Text style={styles.fieldLabel}>Lote de Empaque:</Text>
            <TextInput style={styles.input} value={postBatch} onChangeText={setPostBatch} />
            <Text style={styles.fieldLabel}>Temperatura de Almacén (°C):</Text>
            <TextInput style={styles.input} value={postTemp} onChangeText={setPostTemp} keyboardType="numeric" />
            <Text style={styles.fieldLabel}>Días en Almacenamiento:</Text>
            <TextInput style={styles.input} value={postStorageDays} onChangeText={setPostStorageDays} keyboardType="numeric" />
          </View>
        )}

        {activityType === 'APLICACION_INSUMOS' && (
          <View>
            <Text style={styles.fieldLabel}>Tipo de Insumo:</Text>
            <View style={styles.chipsRow}>
              {(['ENMIENDA_SUELO', 'BIOESTIMULANTE', 'REGULADOR_CRECIMIENTO'] as const).map((it) => (
                <TouchableOpacity
                  key={it}
                  style={[styles.smallChip, insumoType === it && styles.smallChipActive]}
                  onPress={() => setInsumoType(it)}
                >
                  <Text style={[styles.smallChipText, insumoType === it && styles.smallChipTextActive]}>{it}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.fieldLabel}>Nombre Comercial:</Text>
            <TextInput style={styles.input} value={insumoName} onChangeText={setInsumoName} />
            <Text style={styles.fieldLabel}>Propósito Agronómico:</Text>
            <TextInput style={styles.input} value={insumoPurpose} onChangeText={setInsumoPurpose} />
          </View>
        )}
      </View>

      {/* Descripción adicional */}
      <Text style={styles.label}>Observaciones de Campo (Opcional)</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        value={description}
        onChangeText={setDescription}
        placeholder="Detalles adicionales sobre condiciones de clima o suelo..."
        multiline
        numberOfLines={3}
      />

      {/* Evidencia Fotográfica Offline */}
      <View style={styles.photoSection}>
        <View style={styles.photoSectionHeader}>
          <Text style={styles.label}>Fotografías de Evidencia ({photos.length})</Text>
          <TouchableOpacity style={styles.addPhotoBtn} onPress={addSimulatedPhoto}>
            <Text style={styles.addPhotoBtnText}>📷 Tomar / Adjuntar Foto</Text>
          </TouchableOpacity>
        </View>

        {photos.map((p, idx) => (
          <View key={p.id} style={styles.photoItem}>
            <Text style={styles.photoIcon}>🖼️</Text>
            <Text style={styles.photoPath} numberOfLines={1}>
              Foto #{idx + 1}: {p.caption}
            </Text>
          </View>
        ))}
      </View>

      {/* Botón de Guardado con 0 ms de latencia */}
      <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit}>
        <Text style={styles.submitBtnText}>💾 Guardar en Cuaderno de Campo (0 ms)</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: 16,
    paddingBottom: 50,
  },
  screenTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
  },
  screenSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 16,
  },
  errorBox: {
    backgroundColor: Colors.dangerLight,
    padding: 12,
    borderRadius: 8,
    marginBottom: 14,
  },
  errorText: {
    color: Colors.danger,
    fontWeight: '700',
    fontSize: 13,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 6,
    marginTop: 10,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: Colors.card,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.borderDark,
  },
  chipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
  },
  chipTextActive: {
    color: Colors.textInverse,
  },
  typeScroll: {
    marginBottom: 14,
  },
  typeBtn: {
    backgroundColor: Colors.card,
    borderRadius: 10,
    padding: 12,
    marginRight: 8,
    alignItems: 'center',
    width: 90,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  typeBtnActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryMuted,
  },
  typeIcon: {
    fontSize: 22,
  },
  typeLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
  typeLabelActive: {
    color: Colors.primary,
  },
  input: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.borderDark,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: Colors.text,
    marginBottom: 8,
  },
  inputWarning: {
    borderColor: Colors.danger,
    backgroundColor: Colors.dangerLight,
  },
  textArea: {
    height: 75,
    textAlignVertical: 'top',
  },
  helperText: {
    fontSize: 11,
    color: Colors.textMuted,
    marginBottom: 12,
    marginTop: -4,
  },
  dynamicBox: {
    backgroundColor: Colors.cardSubtle,
    borderRadius: 12,
    padding: 14,
    marginVertical: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  dynamicBoxTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.primary,
    marginBottom: 12,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: 4,
    marginTop: 6,
  },
  smallChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: Colors.card,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.borderDark,
  },
  smallChipActive: {
    backgroundColor: Colors.earth,
    borderColor: Colors.earth,
  },
  smallChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.text,
  },
  smallChipTextActive: {
    color: Colors.textInverse,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 8,
  },
  switchLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text,
    flex: 1,
    marginRight: 8,
  },
  exportSuccessBadge: {
    color: Colors.success,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
  },
  exportWarningBadge: {
    color: Colors.danger,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
  },
  photoSection: {
    marginVertical: 14,
  },
  photoSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  addPhotoBtn: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  addPhotoBtnText: {
    color: Colors.textInverse,
    fontSize: 12,
    fontWeight: '700',
  },
  photoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    padding: 8,
    borderRadius: 6,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  photoIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  photoPath: {
    fontSize: 12,
    color: Colors.textSecondary,
    flex: 1,
  },
  submitBtn: {
    backgroundColor: Colors.primary,
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 4,
  },
  submitBtnText: {
    color: Colors.textInverse,
    fontSize: 16,
    fontWeight: '800',
  },
});
