// expo/app/(admin)/parcels.tsx
// Gestión de Parcelas Georreferenciadas y Validación Altitudinal (RN-04)
// REGLA: Cero emojis. Iconografía vectorial estricta con MaterialIcons.

import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Typography, Shadows } from '../../src/theme/tokens';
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
              iconName={showForm ? 'close' : 'add'}
              variant={showForm ? 'secondary' : 'primary'}
              size="sm"
              onPress={() => setShowForm(!showForm)}
            />
          </View>

          {/* Formulario de Alta */}
          {showForm && (
            <Card variant="highlight" style={styles.formCard}>
              <View style={styles.formTitleRow}>
                <MaterialIcons name="add-location-alt" size={20} color={Colors.primary} style={{ marginRight: 6 }} />
                <Text style={styles.formTitle}>Registrar Nueva Parcela en Andarapa</Text>
              </View>

              {errorMsg && (
                <View style={styles.errorBox}>
                  <MaterialIcons name="error-outline" size={16} color="#BA1A1A" style={{ marginRight: 6 }} />
                  <Text style={styles.errorText}>{errorMsg}</Text>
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
                    iconName={isAltitudeValid ? 'check-circle' : 'warning'}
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
                iconName="save"
                onPress={handleCreate}
                style={{ marginTop: Spacing.sm }}
              />
            </Card>
          )}

          {/* Listado de Parcelas */}
          {parcels.length === 0 ? (
            <Card style={styles.emptyCard}>
              <MaterialIcons name="map" size={32} color={Colors.textMuted} style={{ marginBottom: 6 }} />
              <Text style={styles.emptyText}>No hay parcelas registradas en el sistema.</Text>
            </Card>
          ) : (
            parcels.map((p) => (
              <Card key={p.id} style={styles.parcelCard}>
                <View style={styles.parcelHeader}>
                  <View>
                    <View style={styles.parcelNameRow}>
                      <MaterialIcons name="landscape" size={18} color={Colors.primary} style={{ marginRight: 6 }} />
                      <Text style={styles.parcelName}>{p.name}</Text>
                    </View>
                    <Text style={styles.parcelGeo}>
                      GNSS: {Number(p.latitude).toFixed(4)}, {Number(p.longitude).toFixed(4)}
                    </Text>
                  </View>
                  <Badge size="sm" variant="altitude" iconName="terrain" label={`${p.altitudeMsnm} msnm`} />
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
                    <Badge size="sm" variant="success" iconName="check-circle" label={p.status || 'ACTIVA'} />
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
    backgroundColor: '#F7F9F8',
  },
  container: {
    flex: 1,
  },
  content: {
    padding: Spacing.md,
    alignItems: 'center',
    paddingBottom: 40,
  },
  webWrapper: {
    width: '100%',
    maxWidth: 720,
    gap: Spacing.md,
  },
  topActionBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  barTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#062011',
  },
  barSubtitle: {
    fontSize: 12,
    color: '#6F7A6F',
  },
  formCard: {
    marginBottom: Spacing.md,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#187A41',
  },
  formTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  formTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#062011',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFDAD6',
    padding: Spacing.sm,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: '#BA1A1A',
    marginBottom: Spacing.sm,
  },
  errorText: {
    fontSize: 12,
    color: '#93000A',
    flex: 1,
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
    fontSize: 11,
    fontWeight: '700',
    color: '#3F4940',
    marginBottom: 4,
  },
  input: {
    height: 48,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#CBD5CF',
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    fontSize: 14,
    color: '#062011',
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
    borderColor: '#BECABD',
    backgroundColor: '#F0F5EF',
    alignItems: 'center',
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
  parcelCard: {
    marginBottom: Spacing.sm,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8E4',
    ...Shadows.card,
  },
  parcelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.sm,
  },
  parcelNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  parcelName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#062011',
  },
  parcelGeo: {
    fontSize: 11,
    color: '#6F7A6F',
    marginTop: 2,
    fontFamily: 'monospace',
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#F0F5EF',
    borderRadius: Radius.sm,
    padding: Spacing.sm,
  },
  metricItem: {
    flex: 1,
  },
  metricLabel: {
    fontSize: 8,
    color: '#6F7A6F',
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  metricVal: {
    fontSize: 12,
    fontWeight: '700',
    color: '#062011',
    marginTop: 2,
  },
  emptyCard: {
    padding: Spacing.xl,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  emptyText: {
    fontSize: 13,
    color: '#6F7A6F',
  },
});
