// expo/app/(admin)/parcels.tsx
// Gestión de Parcelas Georreferenciadas y Validación Altitudinal (RN-04)

import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
} from 'react-native';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Typography } from '../../src/theme/tokens';
import { Card, Badge, Button, Header } from '../../src/components';
import type { ClientAction } from '../../../packages/contracts/src';

export default function ParcelsScreen() {
  const { snapshot, dispatch } = useApp();
  const parcels = snapshot?.parcels || [];
  const producers = snapshot?.producers || [];

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [altitude, setAltitude] = useState('2850');
  const [area, setArea] = useState('5000');
  const [irrigation, setIrrigation] = useState<'GOTEO' | 'GRAVEDAD' | 'ASPERSION'>('GOTEO');
  const [producerId, setProducerId] = useState(producers[0]?.id || '');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleCreate = async () => {
    setErrorMsg(null);
    const alt = Number(altitude);
    // Validación RN-04
    if (alt < 2000 || alt > 3800) {
      setErrorMsg('La altitud debe estar entre 2,000 y 3,800 m s.n.m. para el piso agroecológico de Andarapa (RN-04)');
      return;
    }
    if (!name.trim()) {
      setErrorMsg('El nombre de la parcela es obligatorio');
      return;
    }

    const action: ClientAction = {
      id: crypto.randomUUID(),
      type: 'PARCEL_CREATE',
      payload: {
        producerId: producerId || producers[0]?.id || crypto.randomUUID(),
        name: name.trim(),
        latitude: -13.5823,
        longitude: -73.3541,
        altitudeMsnm: alt,
        totalAreaM2: Number(area) || 5000,
        irrigationType: irrigation,
        status: 'ACTIVA',
      },
    };

    dispatch(action);
    setShowForm(false);
    setName('');
  };

  const isAltitudeValid = Number(altitude) >= 2000 && Number(altitude) <= 3800;

  return (
    <View style={styles.screen}>
      <Header
        title="Parcelas Georreferenciadas"
        subtitle="Mapeo y verificación altitudinal RN-04 (2,000 - 3,800 msnm)"
        showBack
      />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.webWrapper}>
          {/* Barra de Acciones */}
          <View style={styles.topActionBar}>
            <View>
              <Text style={styles.barTitle}>Padrón de Parcelas ({parcels.length})</Text>
              <Text style={styles.barSubtitle}>Distrito de Andarapa, Apurímac</Text>
            </View>
            <Button
              title={showForm ? 'Cerrar' : '+ Nueva Parcela'}
              variant={showForm ? 'secondary' : 'primary'}
              size="sm"
              onPress={() => setShowForm(!showForm)}
            />
          </View>

          {/* Formulario de Alta */}
          {showForm && (
            <Card variant="highlight" style={styles.formCard}>
              <Text style={styles.formTitle}>Registrar Nueva Parcela en Andarapa</Text>

              {errorMsg && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>⚠️ {errorMsg}</Text>
                </View>
              )}

              <View style={styles.inputGroup}>
                <Text style={styles.label}>NOMBRE DE LA PARCELA *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ej: Parcela Los Sauces"
                  placeholderTextColor={Colors.textMuted}
                  value={name}
                  onChangeText={setName}
                />
              </View>

              <View style={styles.inputGroup}>
                <View style={styles.labelRow}>
                  <Text style={styles.label}>ALTITUD (RN-04: 2000 - 3800 msnm) *</Text>
                  <Badge
                    size="sm"
                    variant={isAltitudeValid ? 'success' : 'danger'}
                    label={isAltitudeValid ? 'Rango Válido' : 'Fuera de Rango'}
                  />
                </View>
                <TextInput
                  style={styles.input}
                  value={altitude}
                  onChangeText={setAltitude}
                  keyboardType="numeric"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>ÁREA TOTAL (M²)</Text>
                <TextInput
                  style={styles.input}
                  value={area}
                  onChangeText={setArea}
                  keyboardType="numeric"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>SISTEMA DE RIEGO</Text>
                <View style={styles.pillsRow}>
                  {(['GOTEO', 'GRAVEDAD', 'ASPERSION'] as const).map((t) => (
                    <TouchableOpacity
                      key={t}
                      onPress={() => setIrrigation(t)}
                      style={[styles.optionPill, irrigation === t && styles.optionPillActive]}
                    >
                      <Text style={[styles.optionPillText, irrigation === t && styles.optionPillTextActive]}>
                        {t}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <Button
                title="Guardar Parcela"
                size="md"
                fullWidth
                onPress={handleCreate}
                style={{ marginTop: Spacing.sm }}
              />
            </Card>
          )}

          {/* Listado de Parcelas */}
          {parcels.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Text style={styles.emptyText}>No hay parcelas registradas en el sistema.</Text>
            </Card>
          ) : (
            parcels.map((p) => (
              <Card key={p.id} style={styles.parcelCard}>
                <View style={styles.parcelHeader}>
                  <View>
                    <Text style={styles.parcelName}>{p.name}</Text>
                    <Text style={styles.parcelGeo}>
                      GPS: {Number(p.latitude).toFixed(4)}, {Number(p.longitude).toFixed(4)}
                    </Text>
                  </View>
                  <Badge size="sm" variant="altitude" label={`${p.altitudeMsnm} msnm`} />
                </View>

                <View style={styles.metricsRow}>
                  <View style={styles.metricItem}>
                    <Text style={styles.metricLabel}>ÁREA TOTAL</Text>
                    <Text style={styles.metricVal}>{p.totalAreaM2} m²</Text>
                  </View>
                  <View style={styles.metricItem}>
                    <Text style={styles.metricLabel}>SISTEMA RIEGO</Text>
                    <Text style={styles.metricVal}>{p.irrigationType}</Text>
                  </View>
                  <View style={styles.metricItem}>
                    <Text style={styles.metricLabel}>ESTADO</Text>
                    <Badge size="sm" variant="success" label={p.status || 'ACTIVA'} />
                  </View>
                </View>
              </Card>
            ))
          )}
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
    maxWidth: 720,
  },
  topActionBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  barTitle: {
    ...Typography.title2,
    color: Colors.text,
  },
  barSubtitle: {
    ...Typography.bodySmall,
    color: Colors.textMuted,
  },
  formCard: {
    marginBottom: Spacing.md,
  },
  formTitle: {
    ...Typography.title3,
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  errorBox: {
    backgroundColor: Colors.dangerSoft,
    padding: Spacing.sm,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.danger,
    marginBottom: Spacing.sm,
  },
  errorText: {
    fontSize: 12,
    color: '#991B1B',
  },
  inputGroup: {
    marginBottom: Spacing.sm,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  label: {
    ...Typography.badge,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  input: {
    height: 48,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    ...Typography.body,
    color: Colors.text,
  },
  pillsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  optionPill: {
    flex: 1,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
  },
  optionPillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primaryDark,
  },
  optionPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  optionPillTextActive: {
    color: '#FFFFFF',
  },
  parcelCard: {
    marginBottom: Spacing.sm,
  },
  parcelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.sm,
  },
  parcelName: {
    ...Typography.title3,
    color: Colors.text,
  },
  parcelGeo: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
    fontFamily: 'monospace',
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radius.sm,
    padding: Spacing.sm,
  },
  metricItem: {
    flex: 1,
  },
  metricLabel: {
    fontSize: 8,
    color: Colors.textMuted,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  metricVal: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 2,
  },
  emptyCard: {
    padding: Spacing.xl,
    alignItems: 'center',
  },
  emptyText: {
    ...Typography.bodySmall,
    color: Colors.textMuted,
  },
});
