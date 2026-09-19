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
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Typography } from '../../src/theme/tokens';
import { Card, Badge, Button, Header } from '../../src/components';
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

    dispatch(action);
    setShowForm(false);
  };

  const handleLogicalDelete = (lotId: string, lotCode: string) => {
    Alert.alert(
      'Confirmar Baja Lógica (RN-05)',
      `¿Desea dar de baja lógica al lote ${lotCode}? Se preservará todo el historial agronómico y auditorías.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Confirmar Baja',
          style: 'destructive',
          onPress: () => {
            const action: ClientAction = {
              id: crypto.randomUUID(),
              type: 'LOT_UPDATE',
              payload: {
                id: lotId,
                changes: { status: 'ELIMINADO_LOGICO' },
              },
            };
            dispatch(action);
          },
        },
      ]
    );
  };

  return (
    <View style={styles.screen}>
      <Header
        title="Lotes de Palto Hass"
        subtitle="Emisión de códigos correlativos y QR inmutables (RN-01)"
        showBack
      />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.webWrapper}>
          {/* Barra Superior */}
          <View style={styles.topActionBar}>
            <View>
              <Text style={styles.barTitle}>Lotes Registrados ({lots.length})</Text>
              <Text style={styles.barSubtitle}>Identificadores inmutables de trazabilidad</Text>
            </View>
            <Button
              title={showForm ? 'Cerrar' : '+ Nuevo Lote'}
              variant={showForm ? 'secondary' : 'primary'}
              size="sm"
              onPress={() => setShowForm(!showForm)}
            />
          </View>

          {/* Formulario de Alta */}
          {showForm && (
            <Card variant="highlight" style={styles.formCard}>
              <Text style={styles.formTitle}>Registrar Nuevo Lote de Palto Hass</Text>

              {errorMsg && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>⚠️ {errorMsg}</Text>
                </View>
              )}

              <View style={styles.inputGroup}>
                <Text style={styles.label}>CÓDIGO DE LOTE (RN-01: LOTE-AND-XXX) *</Text>
                <TextInput
                  style={styles.input}
                  value={code}
                  onChangeText={setCode}
                  placeholder="LOTE-AND-002"
                />
              </View>

              <View style={styles.twoCol}>
                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={styles.label}>VARIEDAD</Text>
                  <TextInput style={styles.input} value={variety} onChangeText={(v: any) => setVariety(v)} />
                </View>
                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={styles.label}>PORTAINJERTO</Text>
                  <TextInput style={styles.input} value={rootstock} onChangeText={setRootstock} />
                </View>
              </View>

              <View style={styles.twoCol}>
                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={styles.label}>N° ÁRBOLES</Text>
                  <TextInput style={styles.input} value={treeCount} onChangeText={setTreeCount} keyboardType="numeric" />
                </View>
                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={styles.label}>AÑO SIEMBRA</Text>
                  <TextInput style={styles.input} value={yearPlanted} onChangeText={setYearPlanted} keyboardType="numeric" />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>ÁREA EN M²</Text>
                <TextInput style={styles.input} value={areaM2} onChangeText={setAreaM2} keyboardType="numeric" />
              </View>

              <Button
                title="Emitir Lote con QR"
                size="md"
                fullWidth
                onPress={handleCreate}
                style={{ marginTop: Spacing.sm }}
              />
            </Card>
          )}

          {/* Listado de Lotes */}
          {lots.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Text style={styles.emptyText}>No hay lotes registrados.</Text>
            </Card>
          ) : (
            lots.map((lot) => (
              <Card
                key={lot.id}
                variant={lot.status === 'ELIMINADO_LOGICO' ? 'flat' : 'default'}
                style={styles.lotCard}
              >
                <View style={styles.lotHeader}>
                  <View style={styles.lotCodeRow}>
                    <Text style={styles.lotCode}>{lot.code}</Text>
                    <Badge size="sm" variant="success" label={`Variedad ${lot.variety}`} />
                  </View>
                  <Badge
                    size="sm"
                    variant={lot.status === 'ELIMINADO_LOGICO' ? 'danger' : 'harvest'}
                    label={lot.status}
                  />
                </View>

                <View style={styles.metricsRow}>
                  <View style={styles.metricItem}>
                    <Text style={styles.metricLabel}>ÁRBOLES</Text>
                    <Text style={styles.metricVal}>{lot.treeCount}</Text>
                  </View>
                  <View style={styles.metricItem}>
                    <Text style={styles.metricLabel}>PORTAINJERTO</Text>
                    <Text style={styles.metricVal}>{lot.rootstock}</Text>
                  </View>
                  <View style={styles.metricItem}>
                    <Text style={styles.metricLabel}>SIEMBRA</Text>
                    <Text style={styles.metricVal}>{lot.yearPlanted}</Text>
                  </View>
                  <View style={styles.metricItem}>
                    <Text style={styles.metricLabel}>ÁREA</Text>
                    <Text style={styles.metricVal}>{lot.areaM2} m²</Text>
                  </View>
                </View>

                <View style={styles.qrRow}>
                  <Text style={styles.qrText} numberOfLines={1}>
                    🔑 QR Token: {lot.qrToken}
                  </Text>
                </View>

                <View style={styles.actionsRow}>
                  <Button
                    title="Ver Ficha QR Pública"
                    variant="outline"
                    size="sm"
                    onPress={() => router.push(`/trace/${lot.qrToken}` as any)}
                  />
                  {lot.status !== 'ELIMINADO_LOGICO' && (
                    <Button
                      title="Baja Lógica (RN-05)"
                      variant="danger"
                      size="sm"
                      onPress={() => handleLogicalDelete(lot.id, lot.code)}
                    />
                  )}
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
  twoCol: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  lotCard: {
    marginBottom: Spacing.sm,
  },
  lotHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  lotCodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  lotCode: {
    ...Typography.title3,
    fontWeight: '800',
    color: Colors.primaryDark,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radius.sm,
    padding: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  metricItem: {
    alignItems: 'center',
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
  qrRow: {
    paddingVertical: Spacing.xs,
  },
  qrText: {
    fontSize: 10,
    color: Colors.textMuted,
    fontFamily: 'monospace',
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
    paddingTop: Spacing.xs,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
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
