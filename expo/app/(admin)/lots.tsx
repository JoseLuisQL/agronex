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
  Modal,
  useWindowDimensions,
} from 'react-native';
import { useRouter, type Href } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../../src/context/AppProvider';
import { useToast } from '../../src/context/ToastContext';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Typography, Shadows, Fonts } from '../../src/theme/tokens';
import { Card, Badge, Button, Header, QrCodeRenderer, EmptyState, AgroIcon } from '../../src/components';
import type { ClientAction, Lot } from '../../../packages/contracts/src';

export default function LotsScreen() {
  const router = useRouter();
  const { snapshot, dispatch } = useApp();
  const toast = useToast();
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
  const [selectedLotForQr, setSelectedLotForQr] = useState<Lot | null>(null);

  const handleCreate = async () => {
    setErrorMsg(null);

    // Validación RN-01: Formato correlativo LOTE-AND-XXX
    if (!/^LOTE-[A-Z]{3,4}-\d{3,4}$/.test(code)) {
      const msg = 'El código de lote debe tener formato correlativo ej: LOTE-AND-001 (RN-01)';
      setErrorMsg(msg);
      toast.error('Formato Inválido (RN-01)', msg);
      return;
    }

    const parcel = parcels.find((p) => p.id === selectedParcelId) || parcels[0];
    if (!parcel) {
      const msg = 'Debe seleccionar una parcela válida para emitir el lote';
      setErrorMsg(msg);
      toast.error('Parcela Requerida', msg);
      return;
    }

    const qrToken = crypto.randomUUID();
    const action: ClientAction = {
      id: crypto.randomUUID(),
      type: 'LOT_CREATE',
      payload: {
        parcelId: parcel.id,
        producerId: parcel.producerId,
        code,
        variety,
        rootstock,
        treeCount: Number(treeCount) || 50,
        yearPlanted: Number(yearPlanted) || 2020,
        areaM2: Number(areaM2) || 2000,
        qrToken,
        isPublicTraceActive: true,
        status: 'ACTIVO',
      },
    };

    dispatch(action);
    setShowForm(false);
    toast.success('Lote y Pasaporte QR Emitido', `Código ${code} registrado y listo para trazabilidad pública.`);
  };

  const handleLogicalDelete = (lotId: string, lotCode: string) => {
    toast.confirm({
      title: 'Confirmar Baja Lógica (RN-05)',
      message: `¿Desea dar de baja lógica al lote ${lotCode}? Se preservará todo el historial agronómico y auditorías.`,
      variant: 'danger',
      confirmText: 'Confirmar Baja',
      iconName: 'delete-outline',
      onConfirm: () => {
        const action: ClientAction = {
          id: crypto.randomUUID(),
          type: 'LOT_UPDATE',
          payload: {
            id: lotId,
            changes: { status: 'ELIMINADO_LOGICO' },
          },
        };
        dispatch(action);
        toast.success('Baja Lógica Registrada', `Lote ${lotCode} marcado con status ELIMINADO_LOGICO (RN-05).`);
      },
    });
  };

  return (
    <View style={styles.screen}>
      <Header
        title="Lotes de Palto Hass"
        subtitle={`${lots.length} lotes registrados • Códigos QR RN-01`}
        showBack
        rightAction={
          <TouchableOpacity
            style={[
              styles.headerActionBtn,
              showForm && styles.headerActionBtnActive,
            ]}
            onPress={() => setShowForm(!showForm)}
            activeOpacity={0.8}
          >
            <MaterialIcons
              name={showForm ? 'close' : 'add'}
              size={18}
              color={showForm ? Colors.primary : '#FFFFFF'}
            />
            <Text
              style={[
                styles.headerActionBtnText,
                showForm && styles.headerActionBtnTextActive,
              ]}
            >
              {showForm ? 'Cerrar' : 'Nuevo Lote'}
            </Text>
          </TouchableOpacity>
        }
      />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.webWrapper}>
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

              {parcels.length > 0 && (
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>PARCELA ASOCIADA *</Text>
                  <View style={styles.parcelSelector}>
                    {parcels.map((p) => {
                      const isSelected = (selectedParcelId === p.id) || (!selectedParcelId && parcels[0]?.id === p.id);
                      return (
                        <TouchableOpacity
                          key={p.id}
                          style={[styles.parcelChip, isSelected && styles.parcelChipSelected]}
                          onPress={() => setSelectedParcelId(p.id)}
                          activeOpacity={0.8}
                        >
                          <MaterialIcons
                            name="terrain"
                            size={16}
                            color={isSelected ? '#FFFFFF' : Colors.primary}
                            style={{ marginRight: 4 }}
                          />
                          <Text style={[styles.parcelChipText, isSelected && styles.parcelChipTextSelected]}>
                            {p.name} ({p.altitudeMsnm} msnm)
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              )}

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
                <View style={styles.kpiTopRow}>
                  <Text style={styles.kpiLabel}>TOTAL LOTES</Text>
                  <AgroIcon name="lote_qr" size={20} />
                </View>
                <Text style={styles.kpiValue}>{lots.length}</Text>
                <Text style={styles.kpiSub}>{activeLotsCount} activos</Text>
              </View>
              <View style={styles.kpiCard}>
                <View style={styles.kpiTopRow}>
                  <Text style={styles.kpiLabel}>SUPERFICIE CULTIVADA</Text>
                  <AgroIcon name="parcela" size={20} />
                </View>
                <Text style={styles.kpiValue}>{totalAreaHa} Ha</Text>
                <Text style={styles.kpiSub}>Área total en lotes</Text>
              </View>
              <View style={styles.kpiCard}>
                <View style={styles.kpiTopRow}>
                  <Text style={styles.kpiLabel}>POBLACIÓN BOTÁNICA</Text>
                  <AgroIcon name="arbol_palto" size={20} />
                </View>
                <Text style={styles.kpiValue}>{totalTrees} Árboles</Text>
                <Text style={styles.kpiSub}>Total en producción</Text>
              </View>
              <View style={styles.kpiCard}>
                <View style={styles.kpiTopRow}>
                  <Text style={styles.kpiLabel}>TRAZABILIDAD QR</Text>
                  <AgroIcon name="lote_qr" size={20} />
                </View>
                <Text style={styles.kpiValue}>100%</Text>
                <Text style={styles.kpiSub}>Tokens QR emitidos</Text>
              </View>
            </View>
          )}

          {/* Listado de Lotes */}
          {lots.length === 0 ? (
            <Card style={styles.emptyCard}>
              <EmptyState
                icon="qr-code"
                title="Sin Lotes Registrados"
                description="Aún no se han configurado lotes ni emitido códigos QR en la cooperativa."
              />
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
                      <AgroIcon name="arbol_palto" size={20} style={{ marginRight: 6 }} />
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
                      title="Pasaporte QR"
                      variant="primary"
                      size="sm"
                      iconName="qr-code-2"
                      onPress={() => setSelectedLotForQr(lot)}
                    />
                    <Button
                      title="Ver Trazabilidad"
                      variant="outline"
                      size="sm"
                      iconName="travel-explore"
                      onPress={() => router.push(`/trace/${lot.qrToken}` as Href)}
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

      {/* Modal de Pasaporte QR Vectorial Oficial */}
      {selectedLotForQr && (
        <Modal
          visible={Boolean(selectedLotForQr)}
          transparent
          animationType="fade"
          onRequestClose={() => setSelectedLotForQr(null)}
        >
          <View style={styles.modalBackdrop}>
            <View style={[styles.modalCard, isDesktop && styles.modalCardDesktop]}>
              <View style={styles.modalHeader}>
                <View style={styles.modalHeaderLeft}>
                  <AgroIcon name="lote_qr" size={24} style={{ marginRight: 8 }} />
                  <View>
                    <Text style={styles.modalTitle}>Pasaporte QR de Trazabilidad</Text>
                    <Text style={styles.modalSubtitle}>
                      {selectedLotForQr.code} • Variedad {selectedLotForQr.variety}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={() => setSelectedLotForQr(null)}
                  style={styles.modalCloseBtn}
                  activeOpacity={0.7}
                >
                  <MaterialIcons name="close" size={20} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                {(() => {
                  const parcel = parcels.find((p) => p.id === selectedLotForQr.parcelId);
                  const producer = producers.find((p) => p.id === selectedLotForQr.producerId);
                  return (
                    <QrCodeRenderer
                      token={selectedLotForQr.qrToken}
                      size={isDesktop ? 210 : 180}
                      ecl="H"
                      meta={{
                        lotCode: selectedLotForQr.code,
                        parcelName: parcel?.name || 'Parcela Andarapa',
                        producerName: producer?.fullName || 'Productor Titular',
                        variety: selectedLotForQr.variety,
                        altitudeMsnm: parcel?.altitudeMsnm,
                      }}
                      showActions={true}
                      showMetaCard={true}
                      onOpenTrace={() => {
                        setSelectedLotForQr(null);
                        router.push(`/trace/${selectedLotForQr.qrToken}` as Href);
                      }}
                    />
                  );
                })()}
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}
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
    paddingBottom: 40,
  },
  webWrapper: {
    width: '100%',
    maxWidth: 1100,
    gap: Spacing.md,
  },
  headerActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.sm,
    ...Shadows.tactile1,
  },
  headerActionBtnActive: {
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  headerActionBtnText: {
    fontSize: 12,
    fontFamily: Fonts.body,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  headerActionBtnTextActive: {
    color: Colors.primary,
  },
  topActionBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  barTitle: {
    fontSize: 18,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    color: Colors.ink,
  },
  barSubtitle: {
    fontSize: 12,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
  },
  formCard: {
    marginBottom: Spacing.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    borderRadius: Radius.lg,
    ...Shadows.tactile1,
  },
  formTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  formTitle: {
    fontSize: 15,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    color: Colors.ink,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.dangerSoft,
    padding: Spacing.sm,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.danger,
    marginBottom: Spacing.sm,
  },
  errorText: {
    fontSize: 12,
    fontFamily: Fonts.body,
    color: Colors.danger,
    flex: 1,
  },
  inputGroup: {
    marginBottom: Spacing.sm,
  },
  label: {
    fontSize: 11,
    fontFamily: Fonts.body,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  input: {
    height: 48,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    fontSize: 14,
    fontFamily: Fonts.body,
    color: Colors.ink,
  },
  twoCol: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  parcelSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  parcelChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  parcelChipSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  parcelChipText: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    color: Colors.ink,
    fontWeight: '700',
  },
  parcelChipTextSelected: {
    color: '#FFFFFF',
  },
  lotCard: {
    marginBottom: Spacing.sm,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    ...Shadows.tactile1,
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
    fontFamily: Fonts.mono,
    fontWeight: '800',
    color: Colors.primary,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: Radius.sm,
    padding: Spacing.sm,
    marginBottom: Spacing.xs,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  metricItem: {
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 8,
    fontFamily: Fonts.mono,
    color: Colors.textMuted,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  metricVal: {
    fontSize: 12,
    fontFamily: Fonts.mono,
    fontWeight: '700',
    color: Colors.ink,
    marginTop: 2,
  },
  qrRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.xs,
  },
  qrText: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    color: Colors.textSecondary,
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
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
  },
  emptyText: {
    fontSize: 13,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
  },
  kpiRowDesktop: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.sm,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    ...Shadows.tactile1,
  },
  kpiTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  kpiLabel: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 0.5,
  },
  kpiValue: {
    fontSize: 22,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    color: Colors.ink,
    marginVertical: 2,
  },
  kpiSub: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    color: Colors.primary,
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(12, 59, 36, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.sm,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '90%',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.tactile2,
    overflow: 'hidden',
  },
  modalCardDesktop: {
    maxWidth: 460,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.surfaceContainerLow,
  },
  modalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  modalTitle: {
    fontSize: 15,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    color: Colors.ink,
  },
  modalSubtitle: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    color: Colors.textSecondary,
  },
  modalCloseBtn: {
    padding: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceContainerHigh,
  },
  modalBody: {
    padding: Spacing.md,
  },
});
