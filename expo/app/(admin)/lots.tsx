// expo/app/(admin)/lots.tsx
// Gestión de Lotes de Palto Hass y Emisión de Pasaportes QR - AGRONEX OS
// Andean Botanical Precision • Cero Emojis • Cero Em-Dashes
// Reglas Agronómicas: RN-01 (Códigos y Tokens Inmutables), RN-05 (Baja Lógica Preservando Auditoría)

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  StyleSheet,
  Modal,
  useWindowDimensions,
} from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { useApp } from '../../src/context/AppProvider';
import { useToast } from '../../src/context/ToastContext';
import { useTheme } from '../../src/theme/ThemeProvider';
import { useResponsive } from '../../src/theme/useResponsive';
import { Radius, Spacing, Typography, Shadows, Fonts } from '../../src/theme/tokens';
import { Icon } from '../../src/theme/icons';
import { Card, Badge, Button, Header, EmptyState } from '../../src/components/ui';
import { UserAvatar } from '../../src/components/UserAvatar';
import { QrCodeRenderer } from '../../src/components/QrCodeRenderer';
import { ParcelLotModal } from '../../src/components/modals/ParcelLotModal';
import type { ClientAction, Lot, Parcel, Producer } from '../../../packages/contracts/src';

const VARIETY_FILTERS = ['TODAS', 'HASS', 'FUERTE'] as const;
const STATUS_FILTERS = ['TODAS', 'ACTIVO', 'ELIMINADO_LOGICO'] as const;

export default function LotsScreen() {
  const router = useRouter();
  const { snapshot, dispatch } = useApp();
  const toast = useToast();
  const { colors, isDark } = useTheme();
  const { isDesktop } = useResponsive();

  const lots: Lot[] = snapshot?.lots || [];
  const parcels: Parcel[] = snapshot?.parcels || [];
  const producers: Producer[] = snapshot?.producers || [];

  // Modal completo de creación tabulada (ParcelLotModal)
  const [parcelLotModalVisible, setParcelLotModalVisible] = useState(false);

  // Filtros y Búsqueda
  const [searchQuery, setSearchQuery] = useState('');
  const [varietyFilter, setVarietyFilter] = useState<string>('TODAS');
  const [statusFilter, setStatusFilter] = useState<string>('TODAS');

  // Estado del Modal de Pasaporte QR
  const [selectedLotForQr, setSelectedLotForQr] = useState<Lot | null>(null);

  // Estadísticas agregadas
  const stats = useMemo(() => {
    const totalCount = lots.length;
    const activeCount = lots.filter((l) => l.status !== 'ELIMINADO_LOGICO').length;
    const totalTrees = lots.reduce((acc, l) => acc + (l.treeCount || 0), 0);
    const totalAreaM2 = lots.reduce((acc, l) => acc + (l.areaM2 || 0), 0);
    const totalAreaHa = (totalAreaM2 / 10000).toFixed(2);
    const hassCount = lots.filter((l) => l.variety === 'HASS').length;
    const fuerteCount = lots.filter((l) => l.variety === 'FUERTE').length;

    return {
      totalCount,
      activeCount,
      totalTrees,
      totalAreaM2,
      totalAreaHa,
      hassCount,
      fuerteCount,
    };
  }, [lots]);

  // Filtrado de lotes
  const filteredLots = useMemo(() => {
    return lots.filter((lot) => {
      // Filtro de variedad
      if (varietyFilter !== 'TODAS' && lot.variety !== varietyFilter) {
        return false;
      }
      // Filtro de estado
      if (statusFilter !== 'TODAS' && lot.status !== statusFilter) {
        return false;
      }
      // Filtro de texto de búsqueda
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      const parcel = parcels.find((p) => p.id === lot.parcelId);
      const producer = producers.find((pr) => pr.id === lot.producerId);
      const lotCode = lot.code.toLowerCase();
      const varietyStr = lot.variety.toLowerCase();
      const rootstockStr = (lot.rootstock || '').toLowerCase();
      const parcelName = (parcel?.name || '').toLowerCase();
      const producerName = (producer?.fullName || '').toLowerCase();
      const qrToken = lot.qrToken.toLowerCase();

      return (
        lotCode.includes(q) ||
        varietyStr.includes(q) ||
        rootstockStr.includes(q) ||
        parcelName.includes(q) ||
        producerName.includes(q) ||
        qrToken.includes(q)
      );
    });
  }, [lots, parcels, producers, searchQuery, varietyFilter, statusFilter]);

  // Manejar baja lógica (RN-05)
  const handleLogicalDelete = (lotId: string, lotCode: string) => {
    toast.confirm({
      title: 'Confirmar Baja Lógica (RN-05)',
      message: `¿Desea dar de baja lógica al lote ${lotCode}? Se preservará todo el historial agronómico y auditorías.`,
      variant: 'danger',
      confirmText: 'Confirmar Baja',
      iconName: 'trash',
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
        toast.success(
          'Baja Lógica Registrada',
          `Lote ${lotCode} marcado con status ELIMINADO_LOGICO (RN-05).`
        );
      },
    });
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Header
        title="Lotes de Palto Hass"
        subtitle={`${lots.length} lotes registrados • Pasaportes QR RN-01`}
        showBack
        rightAction={
          <Button
            title="+ Nuevo Lote"
            variant="primary"
            size="sm"
            iconName="plus"
            onPress={() => setParcelLotModalVisible(true)}
          />
        }
      />

      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.mainWrapper, isDesktop && styles.mainWrapperDesktop]}>
          {/* Métricas Rápidas KPI */}
          <View style={styles.kpiRow}>
            <View
              style={[
                styles.kpiCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.kpiTopRow}>
                <Text style={[styles.kpiLabel, { color: colors.textMuted }]}>TOTAL LOTES</Text>
                <View style={{ marginLeft: 4 }}>
                  <Icon name="lote_qr" size={16} color={colors.primary} />
                </View>
              </View>
              <Text style={[styles.kpiValue, { color: colors.text }]}>{stats.totalCount}</Text>
              <Text style={[styles.kpiSub, { color: colors.primary }]}>
                {stats.activeCount} activos • {stats.totalCount - stats.activeCount} bajas
              </Text>
            </View>

            <View
              style={[
                styles.kpiCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.kpiTopRow}>
                <Text style={[styles.kpiLabel, { color: colors.textMuted }]}>SUPERFICIE CULTIVADA</Text>
                <View style={{ marginLeft: 4 }}>
                  <Icon name="parcela" size={16} color={colors.primary} />
                </View>
              </View>
              <Text style={[styles.kpiValue, { color: colors.text }]}>{stats.totalAreaHa} Ha</Text>
              <Text style={[styles.kpiSub, { color: colors.textSecondary }]}>
                {stats.totalAreaM2.toLocaleString()} m² en lotes
              </Text>
            </View>

            <View
              style={[
                styles.kpiCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.kpiTopRow}>
                <Text style={[styles.kpiLabel, { color: colors.textMuted }]}>POBLACIÓN BOTÁNICA</Text>
                <View style={{ marginLeft: 4 }}>
                  <Icon name="arbol_palto" size={16} color={colors.primary} />
                </View>
              </View>
              <Text style={[styles.kpiValue, { color: colors.text }]}>
                {stats.totalTrees.toLocaleString()}
              </Text>
              <Text style={[styles.kpiSub, { color: colors.harvest || colors.primary }]}>
                Árboles monitoreados
              </Text>
            </View>

            <View
              style={[
                styles.kpiCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.kpiTopRow}>
                <Text style={[styles.kpiLabel, { color: colors.textMuted }]}>TRAZABILIDAD QR</Text>
                <View style={{ marginLeft: 4 }}>
                  <Icon name="verified" size={16} color={colors.primary} />
                </View>
              </View>
              <Text style={[styles.kpiValue, { color: colors.text }]}>100%</Text>
              <Text style={[styles.kpiSub, { color: colors.primary }]}>
                Norma RN-01 ISO/IEC 18004
              </Text>
            </View>
          </View>

          {/* Barra de Búsqueda y Filtros */}
          <View
            style={[
              styles.toolbarCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View
              style={[
                styles.searchRow,
                { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
              ]}
            >
              <View style={{ marginRight: 8 }}>
                <Icon name="search" size={16} color={colors.textMuted} />
              </View>
              <TextInput
                style={[styles.searchInput, { color: colors.text }]}
                placeholder="Buscar por código de lote, variedad, portainjerto, parcela..."
                placeholderTextColor={colors.textMuted}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              {searchQuery.length > 0 && (
                <Pressable onPress={() => setSearchQuery('')} style={{ padding: 4 }}>
                  <Icon name="close" size={14} color={colors.textMuted} />
                </Pressable>
              )}
            </View>

            <View style={styles.filtersRow}>
              {/* Filtro de Variedad */}
              <View style={styles.chipGroup}>
                <Text style={[styles.filterGroupLabel, { color: colors.textSecondary }]}>
                  Variedad:
                </Text>
                {VARIETY_FILTERS.map((opt) => {
                  const isActive = varietyFilter === opt;
                  return (
                    <Pressable
                      key={opt}
                      onPress={() => setVarietyFilter(opt)}
                      style={[
                        styles.filterChip,
                        {
                          backgroundColor: isActive ? colors.primary : colors.surfaceSubtle,
                          borderColor: isActive ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          {
                            color: isActive ? '#FFFFFF' : colors.textSecondary,
                            fontWeight: isActive ? '700' : '500',
                          },
                        ]}
                      >
                        {opt}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Filtro de Estado */}
              <View style={styles.chipGroup}>
                <Text style={[styles.filterGroupLabel, { color: colors.textSecondary }]}>
                  Estado:
                </Text>
                {STATUS_FILTERS.map((opt) => {
                  const isActive = statusFilter === opt;
                  return (
                    <Pressable
                      key={opt}
                      onPress={() => setStatusFilter(opt)}
                      style={[
                        styles.filterChip,
                        {
                          backgroundColor: isActive ? colors.primary : colors.surfaceSubtle,
                          borderColor: isActive ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          {
                            color: isActive ? '#FFFFFF' : colors.textSecondary,
                            fontWeight: isActive ? '700' : '500',
                          },
                        ]}
                      >
                        {opt}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>

          {/* Listado de Lotes Catastrados */}
          {filteredLots.length === 0 ? (
            <Card
              style={[
                styles.emptyCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <EmptyState
                icon="lote_qr"
                title="Sin Lotes Encontrados"
                description={
                  searchQuery || varietyFilter !== 'TODAS' || statusFilter !== 'TODAS'
                    ? 'Intente modificar los filtros o el término de búsqueda.'
                    : 'Aún no se han configurado lotes ni emitido códigos QR en la cooperativa.'
                }
                actionLabel="+ Emitir Lote & Pasaporte QR"
                onAction={() => setParcelLotModalVisible(true)}
              />
            </Card>
          ) : (
            <View style={isDesktop ? styles.desktopLotGrid : styles.mobileLotList}>
              {filteredLots.map((lot) => {
                const parcel = parcels.find((p) => p.id === lot.parcelId);
                const producer = producers.find((pr) => pr.id === lot.producerId);
                const isDeleted = lot.status === 'ELIMINADO_LOGICO';

                return (
                  <View
                    key={lot.id}
                    style={[
                      styles.lotCard,
                      {
                        backgroundColor: colors.surface,
                        borderColor: isDeleted ? colors.borderStrong : colors.border,
                        opacity: isDeleted ? 0.8 : 1,
                      },
                      isDesktop && styles.lotCardDesktop,
                    ]}
                  >
                    {/* Cabecera del Lote */}
                    <View style={styles.lotHeader}>
                      <View style={styles.lotCodeRow}>
                        <View style={{ marginRight: 6 }}>
                          <Icon name="arbol_palto" size={18} color={colors.primary} />
                        </View>
                        <Text style={[styles.lotCode, { color: colors.primaryDark }]}>
                          {lot.code}
                        </Text>
                        <Badge
                          size="sm"
                          variant="success"
                          label={`Palto ${lot.variety}`}
                        />
                      </View>
                      <Badge
                        size="sm"
                        variant={isDeleted ? 'danger' : 'harvest'}
                        iconName={isDeleted ? 'close' : 'verified'}
                        label={isDeleted ? 'BAJA LÓGICA (RN-05)' : lot.status}
                      />
                    </View>

                    {/* Fila de Parcela y Productor */}
                    <View
                      style={[
                        styles.parcelProducerInfoRow,
                        {
                          backgroundColor: colors.surfaceSubtle,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <UserAvatar
                        name={producer?.fullName || 'Productor'}
                        role="productor"
                        size={26}
                        showOnlinePip={false}
                        style={{ marginRight: 8 }}
                      />
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[styles.producerNameText, { color: colors.text }]}
                          numberOfLines={1}
                        >
                          {producer?.fullName || 'Productor Andarapa'}
                        </Text>
                        <Text
                          style={[styles.parcelNameText, { color: colors.textSecondary }]}
                          numberOfLines={1}
                        >
                          Parcela: {parcel?.name || 'Sin parcela asignada'}
                          {parcel?.altitudeMsnm ? ` (${parcel.altitudeMsnm} msnm)` : ''}
                        </Text>
                      </View>
                      {parcel?.altitudeMsnm && (
                        <Badge
                          size="sm"
                          variant="altitude"
                          iconName="mountain"
                          label={`${parcel.altitudeMsnm} msnm`}
                        />
                      )}
                    </View>

                    {/* Métricas Agronómicas */}
                    <View
                      style={[
                        styles.metricsRow,
                        {
                          backgroundColor: colors.surfaceSubtle,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <View style={styles.metricItem}>
                        <Text style={[styles.metricLabel, { color: colors.textMuted }]}>
                          ÁRBOLES HASS
                        </Text>
                        <Text style={[styles.metricVal, { color: colors.text }]}>
                          {lot.treeCount}
                        </Text>
                      </View>
                      <View style={styles.metricItem}>
                        <Text style={[styles.metricLabel, { color: colors.textMuted }]}>
                          PORTAINJERTO
                        </Text>
                        <Text style={[styles.metricVal, { color: colors.text }]}>
                          {lot.rootstock || 'Zutano'}
                        </Text>
                      </View>
                      <View style={styles.metricItem}>
                        <Text style={[styles.metricLabel, { color: colors.textMuted }]}>
                          AÑO SIEMBRA
                        </Text>
                        <Text style={[styles.metricVal, { color: colors.text }]}>
                          {lot.yearPlanted}
                        </Text>
                      </View>
                      <View style={styles.metricItem}>
                        <Text style={[styles.metricLabel, { color: colors.textMuted }]}>
                          SUPERFICIE
                        </Text>
                        <Text style={[styles.metricVal, { color: colors.text }]}>
                          {lot.areaM2} m²
                        </Text>
                      </View>
                    </View>

                    {/* Previsualización del Token QR */}
                    <View style={styles.qrRow}>
                      <View style={{ marginRight: 5 }}>
                        <Icon name="lock" size={12} color={colors.textMuted} />
                      </View>
                      <Text
                        style={[styles.qrText, { color: colors.textSecondary }]}
                        numberOfLines={1}
                      >
                        Token QR (RN-01): {lot.qrToken}
                      </Text>
                    </View>

                    {/* Acciones de Tarjeta */}
                    <View style={[styles.actionsRow, { borderTopColor: colors.border }]}>
                      <Button
                        title="Pasaporte QR"
                        variant="primary"
                        size="sm"
                        iconName="lote_qr"
                        onPress={() => setSelectedLotForQr(lot)}
                      />
                      <Button
                        title="Ver Trazabilidad"
                        variant="outline"
                        size="sm"
                        iconName="external_link"
                        onPress={() => router.push(`/trace/${lot.qrToken}` as Href)}
                      />
                      {!isDeleted && (
                        <Button
                          title="Baja"
                          variant="danger"
                          size="sm"
                          iconName="trash"
                          onPress={() => handleLogicalDelete(lot.id, lot.code)}
                        />
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Modal de Pasaporte QR Vectorial Oficial con SVG */}
      {selectedLotForQr && (
        <Modal
          visible={Boolean(selectedLotForQr)}
          transparent
          animationType="fade"
          onRequestClose={() => setSelectedLotForQr(null)}
        >
          <View style={styles.modalBackdrop}>
            <View
              style={[
                styles.modalCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
                isDesktop && styles.modalCardDesktop,
              ]}
            >
              <View
                style={[
                  styles.modalHeader,
                  {
                    borderBottomColor: colors.border,
                    backgroundColor: colors.surfaceSubtle,
                  },
                ]}
              >
                <View style={styles.modalHeaderLeft}>
                  <View
                    style={[
                      styles.modalIconBox,
                      {
                        backgroundColor: colors.primarySoft,
                        borderColor: colors.primaryBorder,
                      },
                    ]}
                  >
                    <Icon name="lote_qr" size={20} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.modalTitle, { color: colors.text }]}>
                      Pasaporte QR de Trazabilidad
                    </Text>
                    <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
                      {selectedLotForQr.code} • Variedad {selectedLotForQr.variety}
                    </Text>
                  </View>
                </View>
                <Pressable
                  onPress={() => setSelectedLotForQr(null)}
                  style={({ pressed }) => [
                    styles.modalCloseBtn,
                    {
                      backgroundColor: pressed ? colors.border : colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Cerrar modal de pasaporte QR"
                >
                  <Icon name="close" size={16} color={colors.textSecondary} />
                </Pressable>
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

      {/* Modal Tabulado Completo de Creación de Parcelas y Lotes */}
      <ParcelLotModal
        visible={parcelLotModalVisible}
        onClose={() => setParcelLotModalVisible(false)}
        defaultTab="lot"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  content: {
    padding: Spacing.sm,
    paddingBottom: 40,
    alignItems: 'center',
  },
  contentDesktop: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: 60,
  },
  mainWrapper: {
    width: '100%',
    maxWidth: 1120,
    gap: Spacing.sm,
  },
  mainWrapperDesktop: {
    maxWidth: 1240,
    gap: Spacing.md,
  },

  // KPI Row
  kpiRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
    width: '100%',
  },
  kpiCard: {
    flex: 1,
    minWidth: 140,
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.sm,
    ...Shadows.tactile1,
  },
  kpiTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  kpiLabel: {
    fontSize: 9,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  kpiValue: {
    fontSize: 18,
    fontFamily: Fonts.heading,
    fontWeight: '800',
  },
  kpiSub: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '600',
    marginTop: 1,
  },

  // Barra de Búsqueda y Filtros
  toolbarCard: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.sm,
    gap: Spacing.xs,
    ...Shadows.tactile1,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 40,
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontFamily: Fonts.body,
  },
  filtersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  chipGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
  },
  filterGroupLabel: {
    fontSize: 11,
    fontFamily: Fonts.body,
    fontWeight: '700',
    marginRight: 2,
  },
  filterChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 11,
    fontFamily: Fonts.body,
  },

  // Grid / Lista de Lotes
  desktopLotGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    width: '100%',
  },
  mobileLotList: {
    gap: Spacing.sm,
    width: '100%',
  },
  lotCard: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.sm,
    gap: Spacing.xs,
    ...Shadows.tactile1,
  },
  lotCardDesktop: {
    width: '49.1%',
  },
  lotHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lotCodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  lotCode: {
    fontSize: 15,
    fontFamily: Fonts.mono,
    fontWeight: '800',
  },
  parcelProducerInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 6,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  producerNameText: {
    fontSize: 12,
    fontFamily: Fonts.body,
    fontWeight: '700',
  },
  parcelNameText: {
    fontSize: 10,
    fontFamily: Fonts.body,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderRadius: Radius.sm,
    padding: Spacing.xs,
    borderWidth: 1,
  },
  metricItem: {
    flex: 1,
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 8,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  metricVal: {
    fontSize: 12,
    fontFamily: Fonts.mono,
    fontWeight: '700',
    marginTop: 1,
  },
  qrRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
  },
  qrText: {
    fontSize: 10,
    fontFamily: Fonts.mono,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: Spacing.xs,
    borderTopWidth: 1,
    paddingTop: 6,
  },

  // Estado Vacío
  emptyCard: {
    padding: Spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.lg,
  },

  // Modal QR
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 36, 20, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.sm,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '90%',
    borderRadius: Radius.lg,
    borderWidth: 1,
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
  },
  modalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 8,
  },
  modalIconBox: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 14,
    fontFamily: Fonts.heading,
    fontWeight: '800',
  },
  modalSubtitle: {
    fontSize: 11,
    fontFamily: Fonts.mono,
  },
  modalCloseBtn: {
    width: 30,
    height: 30,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: {
    padding: Spacing.md,
  },
});
