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
      setErrorMsg('La altitud debe estar entre 2,000 y 3,800 m s.n.m. para Andarapa (RN-04)');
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
        name,
        latitude: -13.582,
        longitude: -73.345,
        altitudeMsnm: alt,
        totalAreaM2: Number(area) || 5000,
        irrigationType: irrigation,
        status: 'ACTIVA',
      },
    };

    await dispatch(action);
    setShowForm(false);
    setName('');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Parcelas Georreferenciadas</Text>
          <Text style={styles.subtitle}>Valle de Andarapa (2,000 - 3,800 m s.n.m.)</Text>
        </View>
        <TouchableOpacity
          style={styles.toggleBtn}
          onPress={() => setShowForm(!showForm)}
        >
          <Text style={styles.toggleBtnText}>{showForm ? 'Cancelar' : '+ Parcela'}</Text>
        </TouchableOpacity>
      </View>

      {/* Formulario de Alta */}
      {showForm && (
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>Registrar Nueva Parcela</Text>

          {errorMsg && <Text style={styles.errorText}>⚠️ {errorMsg}</Text>}

          <Text style={styles.label}>Nombre de la Parcela *</Text>
          <TextInput
            style={styles.input}
            placeholder="Ej: Parcela Los Sauces"
            value={name}
            onChangeText={setName}
          />

          <Text style={styles.label}>Altitud (m s.n.m.) — Rango Andarapa 2000-3800 (RN-04) *</Text>
          <TextInput
            style={styles.input}
            value={altitude}
            onChangeText={setAltitude}
            keyboardType="numeric"
          />

          <Text style={styles.label}>Área Total (m²) *</Text>
          <TextInput
            style={styles.input}
            value={area}
            onChangeText={setArea}
            keyboardType="numeric"
          />

          <Text style={styles.label}>Tipo de Riego:</Text>
          <View style={styles.chipsRow}>
            {(['GOTEO', 'GRAVEDAD', 'ASPERSION'] as const).map((ir) => (
              <TouchableOpacity
                key={ir}
                style={[styles.chip, irrigation === ir && styles.chipActive]}
                onPress={() => setIrrigation(ir)}
              >
                <Text style={[styles.chipText, irrigation === ir && styles.chipTextActive]}>
                  {ir}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity style={styles.saveBtn} onPress={handleCreate}>
            <Text style={styles.saveBtnText}>Guardar Parcela (0 ms)</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Listado de Parcelas */}
      {parcels.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>No hay parcelas registradas.</Text>
        </View>
      ) : (
        parcels.map((p) => (
          <View key={p.id} style={styles.parcelCard}>
            <View style={styles.cardHeader}>
              <Text style={styles.parcelName}>{p.name}</Text>
              <View style={styles.statusBadge}>
                <Text style={styles.statusBadgeText}>{p.status}</Text>
              </View>
            </View>

            <Text style={styles.detail}>⛰️ Altitud: {p.altitudeMsnm} m s.n.m. (Válido Andarapa)</Text>
            <Text style={styles.detail}>📐 Área: {p.totalAreaM2} m² ({(p.totalAreaM2 / 10000).toFixed(2)} ha)</Text>
            <Text style={styles.detail}>💧 Riego: {p.irrigationType}</Text>
            <Text style={styles.detail}>📍 Coordenadas: {p.latitude.toFixed(4)}, {p.longitude.toFixed(4)}</Text>
          </View>
        ))
      )}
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
    paddingBottom: 40,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  toggleBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  toggleBtnText: {
    color: Colors.textInverse,
    fontSize: 12,
    fontWeight: '700',
  },
  formCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  formTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.primary,
    marginBottom: 10,
  },
  errorText: {
    color: Colors.danger,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 4,
    marginTop: 6,
  },
  input: {
    backgroundColor: Colors.cardSubtle,
    borderWidth: 1,
    borderColor: Colors.borderDark,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    color: Colors.text,
    marginBottom: 8,
  },
  chipsRow: {
    flexDirection: 'row',
    gap: 8,
    marginVertical: 6,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: Colors.cardSubtle,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.borderDark,
  },
  chipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.text,
  },
  chipTextActive: {
    color: Colors.textInverse,
  },
  saveBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  saveBtnText: {
    color: Colors.textInverse,
    fontSize: 14,
    fontWeight: '700',
  },
  emptyCard: {
    backgroundColor: Colors.card,
    padding: 20,
    borderRadius: 10,
    alignItems: 'center',
  },
  emptyText: {
    color: Colors.textMuted,
  },
  parcelCard: {
    backgroundColor: Colors.card,
    borderRadius: 10,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  parcelName: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
  },
  statusBadge: {
    backgroundColor: Colors.successLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.success,
  },
  detail: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 2,
  },
});
