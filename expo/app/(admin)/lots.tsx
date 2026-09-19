// expo/app/(admin)/lots.tsx
// Gestión de Lotes de Palto Hass y Emisión de Códigos QR (RN-01, RN-05)

import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';
import type { ClientAction } from '../../../packages/contracts/src';

export default function LotsScreen() {
  const router = useRouter();
  const { snapshot, dispatch } = useApp();

  const lots = snapshot?.lots || [];
  const parcels = snapshot?.parcels || [];
  const producers = snapshot?.producers || [];

  const [showForm, setShowForm] = useState(false);
  const [code, setCode] = useState('LOTE-AND-002');
  const [variety, setVariety] = useState<'HASS' | 'FUERTE'>('HASS');
  const [rootstock, setRootstock] = useState('Topa Topa');
  const [treeCount, setTreeCount] = useState('180');
  const [yearPlanted, setYearPlanted] = useState('2021');
  const [areaM2, setAreaM2] = useState('4500');
  const [selectedParcelId, setSelectedParcelId] = useState(parcels[0]?.id || '');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleCreate = async () => {
    setErrorMsg(null);

    // Validación RN-01: Formato correlativo LOTE-AND-XXX
    if (!/^LOTE-[A-Z]{3,4}-\d{3,4}$/.test(code)) {
      setErrorMsg('El código de lote debe tener formato correlativo ej: LOTE-AND-001 (RN-01)');
      return;
    }

    const parcel = parcels.find((p) => p.id === selectedParcelId) || parcels[0];
    const producerId = parcel?.producerId || producers[0]?.id || crypto.randomUUID();

    const action: ClientAction = {
      id: crypto.randomUUID(),
      type: 'LOT_CREATE',
      payload: {
        parcelId: parcel?.id || crypto.randomUUID(),
        producerId,
        code,
        variety,
        rootstock,
        treeCount: Number(treeCount) || 50,
        yearPlanted: Number(yearPlanted) || 2020,
        areaM2: Number(areaM2) || 2000,
        isPublicTraceActive: true,
        status: 'ACTIVO',
      },
    };

    await dispatch(action);
    setShowForm(false);
  };

  const handleLogicalDelete = async (lotId: string) => {
    // RN-05: Eliminación lógica obligatoria
    const action: ClientAction = {
      id: crypto.randomUUID(),
      type: 'LOT_UPDATE',
      payload: {
        id: lotId,
        changes: { status: 'ELIMINADO_LOGICO' },
      },
    };
    await dispatch(action);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Lotes de Palto Hass</Text>
          <Text style={styles.subtitle}>Trazabilidad QR Inmutable (RN-01)</Text>
        </View>
        <TouchableOpacity style={styles.toggleBtn} onPress={() => setShowForm(!showForm)}>
          <Text style={styles.toggleBtnText}>{showForm ? 'Cancelar' : '+ Lote'}</Text>
        </TouchableOpacity>
      </View>

      {/* Formulario de Alta */}
      {showForm && (
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>Registrar Nuevo Lote Agronómico</Text>

          {errorMsg && <Text style={styles.errorText}>⚠️ {errorMsg}</Text>}

          <Text style={styles.label}>Código Inmutable (ej: LOTE-AND-002) (RN-01) *</Text>
          <TextInput style={styles.input} value={code} onChangeText={setCode} />

          <Text style={styles.label}>Variedad:</Text>
          <View style={styles.chipsRow}>
            {(['HASS', 'FUERTE'] as const).map((v) => (
              <TouchableOpacity
                key={v}
                style={[styles.chip, variety === v && styles.chipActive]}
                onPress={() => setVariety(v)}
              >
                <Text style={[styles.chipText, variety === v && styles.chipTextActive]}>
                  {v}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Portainjerto (Patrón):</Text>
          <TextInput style={styles.input} value={rootstock} onChangeText={setRootstock} />

          <Text style={styles.label}>Número de Árboles:</Text>
          <TextInput
            style={styles.input}
            value={treeCount}
            onChangeText={setTreeCount}
            keyboardType="numeric"
          />

          <Text style={styles.label}>Año de Plantación:</Text>
          <TextInput
            style={styles.input}
            value={yearPlanted}
            onChangeText={setYearPlanted}
            keyboardType="numeric"
          />

          <Text style={styles.label}>Área Cultivada (m²):</Text>
          <TextInput
            style={styles.input}
            value={areaM2}
            onChangeText={setAreaM2}
            keyboardType="numeric"
          />

          <TouchableOpacity style={styles.saveBtn} onPress={handleCreate}>
            <Text style={styles.saveBtnText}>Emitir Lote con QR Inmutable (0 ms)</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Listado de Lotes */}
      {lots.map((lot) => (
        <View key={lot.id} style={styles.lotCard}>
          <View style={styles.lotHeader}>
            <Text style={styles.lotCode}>{lot.code}</Text>
            <View
              style={[
                styles.statusBadge,
                lot.status === 'ELIMINADO_LOGICO' && styles.statusBadgeDeleted,
              ]}
            >
              <Text style={styles.statusBadgeText}>{lot.status}</Text>
            </View>
          </View>

          <Text style={styles.detail}>
            🌱 Variedad: {lot.variety} | Portainjerto: {lot.rootstock}
          </Text>
          <Text style={styles.detail}>
            🌳 {lot.treeCount} árboles | {lot.areaM2} m² (Plantado: {lot.yearPlanted})
          </Text>
          <Text style={styles.qrTokenText}>
            🔑 Token QR: {lot.qrToken}
          </Text>

          <View style={styles.cardActions}>
            <TouchableOpacity
              style={styles.viewTraceBtn}
              onPress={() => router.push(`/trace/${lot.qrToken}` as any)}
            >
              <Text style={styles.viewTraceText}>📱 Ver Trazabilidad Pública</Text>
            </TouchableOpacity>

            {lot.status !== 'ELIMINADO_LOGICO' && (
              <TouchableOpacity
                style={styles.deleteBtn}
                onPress={() => handleLogicalDelete(lot.id)}
              >
                <Text style={styles.deleteBtnText}>Baja Lógica (RN-05)</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      ))}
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
    marginBottom: 14,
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
    marginBottom: 6,
  },
  chipsRow: {
    flexDirection: 'row',
    gap: 8,
    marginVertical: 4,
  },
  chip: {
    paddingHorizontal: 12,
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
    fontSize: 12,
    fontWeight: '700',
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
  lotCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  lotHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  lotCode: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.primary,
  },
  statusBadge: {
    backgroundColor: Colors.primaryMuted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusBadgeDeleted: {
    backgroundColor: Colors.dangerLight,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.primary,
  },
  detail: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 2,
  },
  qrTokenText: {
    fontSize: 10,
    color: Colors.earth,
    fontFamily: 'monospace',
    marginTop: 4,
    marginBottom: 10,
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 10,
  },
  viewTraceBtn: {
    backgroundColor: Colors.earthMuted,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  viewTraceText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.earth,
  },
  deleteBtn: {
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  deleteBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.danger,
  },
});
