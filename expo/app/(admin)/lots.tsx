// expo/app/(admin)/lots.tsx
// Gestión de Lotes de Palto Hass y Emisión de Códigos QR (RN-01, RN-05)
// REGLA: Cero emojis. Iconografía vectorial estricta con MaterialIcons.

import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Alert,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Typography, Shadows } from '../../src/theme/tokens';
import { Card, Badge, Button, Header } from '../../src/components';
import type { ClientAction } from '../../../packages/contracts/src';

export default function LotsScreen() {
  const router = useRouter();
  const { snapshot, dispatch } = useApp();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;

  const lots = snapshot?.lots || [];
  const parcels = snapshot?.parcels || [];
  const producers = snapshot?.producers || [];

  const totalTrees = lots.reduce((acc, l) => acc + (l.treeCount || 0), 0);
  const totalAreaHa = (lots.reduce((acc, l) => acc + (l.areaM2 || 0), 0) / 10000).toFixed(2);
  const activeLotsCount = lots.filter((l) => l.status !== 'ELIMINADO_LOGICO').length;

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
              <Text style={styles.barSubtitle}>Identificadores inmutables de trazabilidad exportadora</Text>
            </View>
            <Button
              title={showForm ? 'Cerrar' : '+ Nuevo Lote'}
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
                <MaterialIcons name="add-circle" size={20} color={Colors.primary} style={{ marginRight: 6 }} />
                <Text style={styles.formTitle}>Registrar Nuevo Lote de Palto Hass</Text>
              </View>

              {errorMsg && (
                <View style={styles.errorBox}>
                  <MaterialIcons name="error-outline" size={16} color="#BA1A1A" style={{ marginRight: 6 }} />
                  <Text style={styles.errorText}>{errorMsg}</Text>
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
                title="Emitir Lote con Token QR"
                size="md"
                fullWidth
                iconName="qr-code"
                onPress={handleCreate}
                style={{ marginTop: Spacing.sm }}
              />
            </Card>
          )}

          {/* Métricas Rápidas en Modo Escritorio */}
          {isDesktop && (
            <View style={styles.kpiRowDesktop}>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>TOTAL LOTES</Text>
                <Text style={styles.kpiValue}>{lots.length}</Text>
                <Text style={styles.kpiSub}>{activeLotsCount} activos en campaña</Text>
              </View>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>SUPERFICIE CULTIVADA</Text>
                <Text style={styles.kpiValue}>{totalAreaHa} Ha</Text>
                <Text style={styles.kpiSub}>Valle Andarapa (2,850 msnm)</Text>
              </View>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>POBLACIÓN BOTÁNICA</Text>
                <Text style={styles.kpiValue}>{totalTrees} Árboles</Text>
                <Text style={styles.kpiSub}>Palto Hass s/ Topa Topa</Text>
              </View>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>TRAZABILIDAD QR</Text>
                <Text style={styles.kpiValue}>100%</Text>
                <Text style={styles.kpiSub}>RN-01 Tokens Inmutables</Text>
              </View>
            </View>
          )}

          {/* Listado de Lotes */}
          {lots.length === 0 ? (
            <Card style={styles.emptyCard}>
              <MaterialIcons name="qr-code" size={32} color={Colors.textMuted} style={{ marginBottom: 6 }} />
              <Text style={styles.emptyText}>No hay lotes registrados.</Text>
            </Card>
          ) : (
            <View style={isDesktop ? styles.desktopLotGrid : styles.mobileLotList}>
              {lots.map((lot) => (
                <Card
                  key={lot.id}
                  variant={lot.status === 'ELIMINADO_LOGICO' ? 'flat' : 'default'}
                  style={[styles.lotCard, isDesktop && styles.lotCardDesktop]}
                >
                  <View style={styles.lotHeader}>
                    <View style={styles.lotCodeRow}>
                      <MaterialIcons name="eco" size={20} color={Colors.primary} />
                      <Text style={styles.lotCode}>{lot.code}</Text>
                      <Badge size="sm" variant="success" label={`Variedad ${lot.variety}`} />
                    </View>
                    <Badge
                      size="sm"
                      variant={lot.status === 'ELIMINADO_LOGICO' ? 'danger' : 'harvest'}
                      iconName={lot.status === 'ELIMINADO_LOGICO' ? 'block' : 'qr-code-scanner'}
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
                    <MaterialIcons name="vpn-key" size={13} color={Colors.textMuted} style={{ marginRight: 4 }} />
                    <Text style={styles.qrText} numberOfLines={1}>
                      QR Token: {lot.qrToken}
                    </Text>
                  </View>

                  <View style={styles.actionsRow}>
                    <Button
                      title="Pasaporte & Ficha"
                      variant="primary"
                      size="sm"
                      iconName="verified"
                      onPress={() => router.push(`/(productor)/lot/${lot.id}` as any)}
                    />
                    <Button
                      title="Trace Web"
                      variant="outline"
                      size="sm"
                      iconName="open-in-new"
                      onPress={() => router.push(`/trace/${lot.qrToken}` as any)}
                    />
                    {lot.status !== 'ELIMINADO_LOGICO' && (
                      <Button
                        title="Baja"
                        variant="danger"
                        size="sm"
                        iconName="delete-outline"
                        onPress={() => handleLogicalDelete(lot.id, lot.code)}
                      />
                    )}
                  </View>
                </Card>
              ))}
            </View>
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
    maxWidth: 1100,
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
  twoCol: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  lotCard: {
    marginBottom: Spacing.sm,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8E4',
    ...Shadows.card,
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
    gap: Spacing.xs + 2,
  },
  lotCode: {
    fontSize: 16,
    fontWeight: '800',
    color: '#005F2F',
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#F0F5EF',
    borderRadius: Radius.sm,
    padding: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  metricItem: {
    alignItems: 'center',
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
  qrRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.xs,
  },
  qrText: {
    fontSize: 11,
    color: '#6F7A6F',
    fontFamily: 'monospace',
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
    paddingTop: Spacing.xs,
    borderTopWidth: 1,
    borderTopColor: '#E2E8E4',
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
  kpiRowDesktop: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.sm,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8E4',
    borderRadius: Radius.md,
    padding: Spacing.md,
    ...Shadows.card,
  },
  kpiLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#6F7A6F',
    letterSpacing: 0.5,
  },
  kpiValue: {
    fontSize: 22,
    fontWeight: '800',
    color: '#062011',
    marginVertical: 2,
  },
  kpiSub: {
    fontSize: 11,
    color: '#005F2F',
    fontWeight: '600',
  },
  desktopLotGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  mobileLotList: {
    gap: Spacing.sm,
  },
  lotCardDesktop: {
    width: '48.9%',
    marginBottom: 0,
  },
});
