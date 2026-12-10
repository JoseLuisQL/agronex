// expo/app/(admin)/lots.tsx
// Gestión de Lotes de Palto Hass y Emisión de Pasaportes QR - AGRONEX OS
// Andean Botanical Precision • Cero Emojis • Cero Em-Dashes
// Reglas Agronómicas: RN-01 (Códigos y Tokens Inmutables), RN-05 (Baja Lógica Preservando Auditoría)

import React, { useState, useMemo } from 'react';
import {
  View,
  ScrollView,
  Pressable,
  TextInput,
  StyleSheet,
  Platform,
} from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { useApp } from '../../src/context/AppProvider';
import { useToast } from '../../src/context/ToastContext';
import { useTheme } from '../../src/theme/ThemeProvider';
import { useResponsive } from '../../src/theme/useResponsive';
import { Radius, Spacing, Fonts } from '../../src/theme/tokens';
import { Icon } from '../../src/theme/icons';
import {
  Card,
  Badge,
  Button,
  Header,
  EmptyState,
  TourTarget,
  Modal,
  ModalHeader,
  ModalBody,
  CalligraphRNText as Text,
} from '../../src/components/ui';
import { QrCodeRenderer } from '../../src/components/QrCodeRenderer';
import { ParcelLotModal } from '../../src/components/modals/ParcelLotModal';
import { useBranches } from '../../src/services/branchService';
import type { ClientAction, Lot, Parcel, Producer } from '../../../packages/contracts/src';

const VARIETY_FILTERS = ['TODAS', 'HASS', 'FUERTE'] as const;
const STATUS_FILTERS = ['TODAS', 'ACTIVO', 'ELIMINADO_LOGICO'] as const;

export default function LotsScreen() {
  const router = useRouter();
  const { snapshot, dispatch } = useApp();
  const { activeBranchBadge } = useBranches();
  const toast = useToast();
  const theme = useTheme();
  const colors = theme.colors as typeof theme.colors & { overlay?: string };
  const { isDesktop } = useResponsive();

  const lots: Lot[] = snapshot?.lots || [];
  const parcels: Parcel[] = snapshot?.parcels || [];
  const producers: Producer[] = snapshot?.producers || [];

  const [parcelLotModalVisible, setParcelLotModalVisible] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [varietyFilter, setVarietyFilter] = useState<string>('TODAS');
  const [statusFilter, setStatusFilter] = useState<string>('TODAS');

  const [selectedLotForQr, setSelectedLotForQr] = useState<Lot | null>(null);

  const stats = useMemo(() => {
    const totalCount = lots.length;
    const activeCount = lots.filter((l) => l.status !== 'ELIMINADO_LOGICO').length;
    const totalTrees = lots.reduce((acc, l) => acc + (l.treeCount || 0), 0);
    const totalAreaM2 = lots.reduce((acc, l) => acc + (l.areaM2 || 0), 0);
    const totalAreaHa = (totalAreaM2 / 10000).toFixed(2);

    return {
      totalCount,
      activeCount,
      totalTrees,
      totalAreaM2,
      totalAreaHa,
    };
  }, [lots]);

  const filteredLots = useMemo(() => {
    return lots.filter((lot) => {
      if (varietyFilter !== 'TODAS' && lot.variety !== varietyFilter) {
        return false;
      }
      if (statusFilter !== 'TODAS' && lot.status !== statusFilter) {
        return false;
      }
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

  const handleTogglePublication = (lot: Lot) => {
    const nextValue = !lot.isPublicTraceActive;
    toast.confirm({
      title: nextValue ? 'Confirmar Publicación del Pasaporte' : 'Confirmar Retiro de Publicación',
      message: nextValue
        ? `¿Publicar la ficha de ${lot.code}? Confirme que la autorización del titular quedó registrada. El código QR no cambia.`
        : `¿Retirar la ficha pública de ${lot.code}? El enlace dejará de responder para compradores, pero el código QR no cambia.`,
      variant: nextValue ? 'warning' : 'danger',
      confirmText: nextValue ? 'Publicar Pasaporte' : 'Retirar Publicación',
      iconName: nextValue ? 'cloud_done' : 'cloud_off',
      onConfirm: async () => {
        const action: ClientAction = {
          id: crypto.randomUUID(),
          type: 'LOT_UPDATE',
          payload: {
            id: lot.id,
            changes: { isPublicTraceActive: nextValue },
          },
        };
        await dispatch(action);
        toast.success(
          nextValue ? 'Publicación Registrada' : 'Retiro Registrado',
          nextValue
            ? `${lot.code} quedará público después de sincronizar. Verifique el portal antes de compartir el enlace.`
            : `${lot.code} quedará privado después de sincronizar sin alterar su QR inmutable.`
        );
      },
    });
  };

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
        title="Lotes QR"
        subtitle={`${activeBranchBadge} · ${lots.length} lotes · Norma RN-01`}
        showBack
        rightAction={
          <Button
            title="Nuevo"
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
          {/* 4 KPIs Ultra-Compactos (Consistente con Productores y Parcelas) */}
          <TourTarget id="admin-lots-kpis" padding={4} radius={12}>
            <View style={styles.kpiRow}>
              <View style={[styles.kpiItem, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Icon name="lote_qr" size={14} color={colors.primary} />
                <Text style={[styles.kpiValue, { color: colors.text }]}>{stats.totalCount}</Text>
                <Text style={[styles.kpiLabel, { color: colors.textMuted }]} numberOfLines={1}>
                  Total ({stats.activeCount} act.)
                </Text>
              </View>

              <View style={[styles.kpiItem, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Icon name="parcela" size={14} color={colors.primary} />
                <Text style={[styles.kpiValue, { color: colors.text }]}>{stats.totalAreaHa} ha</Text>
                <Text style={[styles.kpiLabel, { color: colors.textMuted }]} numberOfLines={1}>
                  Superficie
                </Text>
              </View>

              <View style={[styles.kpiItem, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Icon name="arbol_palto" size={14} color={colors.primary} />
                <Text style={[styles.kpiValue, { color: colors.text }]}>
                  {stats.totalTrees.toLocaleString()}
                </Text>
                <Text style={[styles.kpiLabel, { color: colors.textMuted }]} numberOfLines={1}>
                  Árboles Hass
                </Text>
              </View>

              <View style={[styles.kpiItem, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Icon name="verified" size={14} color={colors.primary} />
                <Text style={[styles.kpiValue, { color: colors.text }]}>100%</Text>
                <Text style={[styles.kpiLabel, { color: colors.textMuted }]} numberOfLines={1}>
                  QR RN-01
                </Text>
              </View>
            </View>
          </TourTarget>

          {/* Barra de Búsqueda y Filtros Compacta */}
          <TourTarget id="admin-lots-section" padding={4} radius={12}>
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
                <Icon name="search" size={16} color={colors.textMuted} />
                <TextInput
                  style={[styles.searchInput, { color: colors.text }]}
                  placeholder="Buscar por código de lote, parcela o productor..."
                  placeholderTextColor={colors.textMuted}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  autoCorrect={false}
                />
                {searchQuery.length > 0 && (
                  <Pressable
                    onPress={() => setSearchQuery('')}
                    style={styles.clearSearchBtn}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel="Limpiar texto de búsqueda"
                  >
                    <Icon name="x" size={15} color={colors.textMuted} />
                  </Pressable>
                )}
                <Text style={[styles.resultCounterText, { color: colors.textMuted }]}>
                  {filteredLots.length}/{lots.length}
                </Text>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filtersScrollRow}
              >
                {STATUS_FILTERS.map((opt) => {
                  const isActive = statusFilter === opt;
                  const isRed = opt === 'ELIMINADO_LOGICO';
                  const deletedCount = Math.max(0, stats.totalCount - stats.activeCount);
                  const labelText =
                    opt === 'TODAS'
                      ? 'Todos'
                      : opt === 'ACTIVO'
                      ? `Activos (${stats.activeCount})`
                      : `Bajas (${deletedCount})`;
                  return (
                    <Pressable
                      key={opt}
                      onPress={() => setStatusFilter(opt)}
                      hitSlop={4}
                      style={[
                        styles.filterChip,
                        {
                          backgroundColor: isActive
                            ? isRed
                              ? colors.danger
                              : colors.primary
                            : colors.surfaceSubtle,
                          borderColor: isActive
                            ? isRed
                              ? colors.danger
                              : colors.primary
                            : colors.border,
                        },
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={`Filtrar por ${labelText}`}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          {
                            color: isActive ? colors.onPrimary : colors.textSecondary,
                            fontWeight: isActive ? '700' : '600',
                          },
                        ]}
                      >
                        {labelText}
                      </Text>
                    </Pressable>
                  );
                })}

                <View style={[styles.filterDivider, { backgroundColor: colors.border }]} />

                {VARIETY_FILTERS.map((opt) => {
                  const isSelected = varietyFilter === opt;
                  return (
                    <Pressable
                      key={opt}
                      onPress={() => setVarietyFilter(opt)}
                      hitSlop={4}
                      style={[
                        styles.filterChip,
                        {
                          backgroundColor: isSelected ? colors.primarySoft : colors.surfaceSubtle,
                          borderColor: isSelected ? colors.primary : colors.border,
                        },
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={`Filtrar por variedad ${opt}`}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          {
                            color: isSelected ? colors.primaryDark : colors.textSecondary,
                            fontWeight: isSelected ? '700' : '500',
                          },
                        ]}
                      >
                        {opt === 'TODAS' ? 'Variedad' : opt}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          </TourTarget>

          {/* Listado de Lotes Catastrados */}
          <TourTarget id="admin-lots-qr-actions" padding={4} radius={12}>
            {filteredLots.length === 0 ? (
              <Card
                style={[
                  styles.emptyContainer,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <EmptyState
                  icon="lote_qr"
                  title="No se encontraron lotes"
                  description={
                    searchQuery || varietyFilter !== 'TODAS' || statusFilter !== 'TODAS'
                      ? 'Intente modificar los filtros o el término de búsqueda.'
                      : 'Aún no se han emitido lotes QR en la cooperativa.'
                  }
                  actionLabel="Nuevo Lote QR"
                  onAction={() => setParcelLotModalVisible(true)}
                />
              </Card>
            ) : isDesktop ? (
              /* TABLA DE ESCRITORIO (Consistente con Productores y Parcelas) */
              <Card
                style={[
                  styles.tableCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.tableScrollContainer}
                >
                  <View style={styles.tableInner}>
                    <View
                      style={[
                        styles.tableHeader,
                        {
                          backgroundColor: colors.surfaceSubtle,
                          borderBottomColor: colors.border,
                        },
                      ]}
                    >
                      <View style={styles.colCode}>
                        <Text style={[styles.th, { color: colors.textSecondary }]}>LOTE QR</Text>
                      </View>
                      <View style={styles.colProducer}>
                        <Text style={[styles.th, { color: colors.textSecondary }]}>PRODUCTOR · PARCELA</Text>
                      </View>
                      <View style={styles.colVariety}>
                        <Text style={[styles.th, { color: colors.textSecondary }]}>VARIEDAD · PATRÓN</Text>
                      </View>
                      <View style={styles.colTrees}>
                        <Text style={[styles.th, { color: colors.textSecondary }]}>ÁRBOLES · SIEMBRA</Text>
                      </View>
                      <View style={styles.colArea}>
                        <Text style={[styles.th, { color: colors.textSecondary }]}>SUPERFICIE</Text>
                      </View>
                      <View style={styles.colStatus}>
                        <Text style={[styles.th, { color: colors.textSecondary }]}>ESTADO</Text>
                      </View>
                      <View style={styles.colActions}>
                        <Text style={[styles.th, { color: colors.textSecondary, textAlign: 'right' }]}>
                          ACCIONES
                        </Text>
                      </View>
                    </View>

                    {filteredLots.map((lot) => {
                      const parcel = parcels.find((p) => p.id === lot.parcelId);
                      const producer = producers.find((pr) => pr.id === lot.producerId);
                      const isDeleted = lot.status === 'ELIMINADO_LOGICO';
                      const areaHa = (lot.areaM2 / 10000).toFixed(2);

                      return (
                        <View
                          key={lot.id}
                          style={[
                            styles.tableRow,
                            {
                              backgroundColor: colors.surface,
                              borderBottomColor: colors.border,
                            },
                            isDeleted && { opacity: 0.78 },
                          ]}
                        >
                          <View style={styles.colCode}>
                            <View style={styles.nameCellRow}>
                              <View
                                style={[
                                  styles.entityAvatarTable,
                                  {
                                    backgroundColor: colors.primarySoft,
                                    borderColor: colors.border,
                                  },
                                ]}
                              >
                                <Icon name="sprout" size={14} color={colors.primary} />
                              </View>
                              <Text
                                style={[
                                  styles.lotCodeTable,
                                  { color: isDeleted ? colors.textMuted : colors.text },
                                ]}
                                numberOfLines={1}
                              >
                                {lot.code}
                              </Text>
                            </View>
                          </View>

                          <View style={styles.colProducer}>
                            <Text style={[styles.geoTextPrimary, { color: colors.text }]} numberOfLines={1}>
                              {producer?.fullName || 'Productor'} · {parcel?.name || 'Parcela'}
                            </Text>
                          </View>

                          <View style={styles.colVariety}>
                            <Badge
                              size="sm"
                              variant="neutral"
                              label={`${lot.variety} · ${lot.rootstock || 'Zutano'}`}
                            />
                          </View>

                          <View style={styles.colTrees}>
                            <Text style={[styles.monoTableText, { color: colors.textSecondary }]}>
                              {lot.treeCount} árb. · {lot.yearPlanted}
                            </Text>
                          </View>

                          <View style={styles.colArea}>
                            <Text style={[styles.monoTableText, { color: colors.textSecondary }]}>
                              {areaHa} ha ({lot.areaM2} m²)
                            </Text>
                          </View>

                          <View style={[styles.colStatus, { gap: Spacing.xs }]}>
                            <Badge
                              size="sm"
                              variant={isDeleted ? 'danger' : 'success'}
                              label={isDeleted ? 'BAJA RN-05' : 'ACTIVO'}
                            />
                            <Badge
                              size="sm"
                              variant={lot.isPublicTraceActive ? 'success' : 'neutral'}
                              label={lot.isPublicTraceActive ? 'PÚBLICO' : 'PRIVADO'}
                            />
                          </View>

                          <View style={styles.colActions}>
                            <Pressable
                              hitSlop={6}
                              style={({ pressed }) => [
                                styles.iconBtn,
                                { backgroundColor: pressed ? colors.border : colors.primarySoft },
                              ]}
                              onPress={() => setSelectedLotForQr(lot)}
                              accessibilityRole="button"
                              accessibilityLabel={`Ver código QR de ${lot.code}`}
                            >
                              <Icon name="qr-code" size={13} color={colors.primary} />
                            </Pressable>

                            {(!isDeleted || lot.isPublicTraceActive) && (
                              <Pressable
                                hitSlop={6}
                                style={({ pressed }) => [
                                  styles.iconBtn,
                                  { backgroundColor: pressed ? colors.border : colors.primarySoft },
                                ]}
                                onPress={() => handleTogglePublication(lot)}
                                accessibilityRole="button"
                                accessibilityLabel={`${lot.isPublicTraceActive ? 'Retirar' : 'Publicar'} trazabilidad de ${lot.code}`}
                              >
                                <Icon
                                  name={lot.isPublicTraceActive ? 'cloud_off' : 'cloud_done'}
                                  size={13}
                                  color={lot.isPublicTraceActive ? colors.warning : colors.primary}
                                />
                              </Pressable>
                            )}

                            <Pressable
                              hitSlop={6}
                              style={({ pressed }) => [
                                styles.iconBtn,
                                { backgroundColor: pressed ? colors.border : colors.surfaceSubtle },
                              ]}
                              onPress={() => router.push(`/trace/${lot.qrToken}` as Href)}
                              accessibilityRole="button"
                              accessibilityLabel={`Ver trazabilidad pública de ${lot.code}`}
                            >
                              <Icon name="external_link" size={13} color={colors.textSecondary} />
                            </Pressable>

                            {!isDeleted && (
                              <Pressable
                                hitSlop={6}
                                style={({ pressed }) => [
                                  styles.iconBtn,
                                  { backgroundColor: pressed ? colors.border : colors.dangerSoft },
                                ]}
                                onPress={() => handleLogicalDelete(lot.id, lot.code)}
                                accessibilityRole="button"
                                accessibilityLabel={`Dar de baja lógica a ${lot.code}`}
                              >
                                <Icon name="trash" size={13} color={colors.danger} />
                              </Pressable>
                            )}
                          </View>
                        </View>
                      );
                    })}
                  </View>
                </ScrollView>
              </Card>
            ) : (
              /* TARJETAS MÓVILES COMPACTAS Y SIMÉTRICAS (Idénticas a Productores y Parcelas) */
              <View style={styles.cardsListMobile}>
                {filteredLots.map((lot) => {
                  const parcel = parcels.find((p) => p.id === lot.parcelId);
                  const producer = producers.find((pr) => pr.id === lot.producerId);
                  const isDeleted = lot.status === 'ELIMINADO_LOGICO';
                  const areaHa = (lot.areaM2 / 10000).toFixed(2);

                  return (
                    <View
                      key={lot.id}
                      style={[
                        styles.lotCardMobile,
                        {
                          backgroundColor: colors.surface,
                          borderColor: colors.border,
                        },
                        isDeleted && { opacity: 0.82 },
                      ]}
                    >
                      {/* Fila Principal: Icono + Código + Subtítulo Compacto + Estado */}
                      <View style={styles.cardHeaderMobile}>
                        <View
                          style={[
                            styles.entityAvatarMobile,
                            {
                              backgroundColor: colors.primarySoft,
                              borderColor: colors.border,
                            },
                          ]}
                        >
                          <Icon name="sprout" size={17} color={colors.primary} />
                        </View>

                        <View style={styles.cardIdentityCol}>
                          <Text
                            style={[
                              styles.cardLotCode,
                              { color: isDeleted ? colors.textMuted : colors.text },
                            ]}
                            numberOfLines={1}
                          >
                            {lot.code} · {lot.variety}
                          </Text>
                          <Text
                            style={[styles.cardSubMeta, { color: colors.textSecondary }]}
                            numberOfLines={1}
                          >
                            {producer?.fullName || 'Productor'} · {parcel?.name || 'Parcela'} · {lot.treeCount} árb. · {areaHa} ha · {lot.isPublicTraceActive ? 'Público' : 'Privado'}
                          </Text>
                        </View>

                        <Badge
                          size="sm"
                          variant={isDeleted ? 'danger' : 'success'}
                          label={isDeleted ? 'BAJA' : 'ACTIVO'}
                        />
                      </View>

                      {/* Barra Inferior de Acciones Simétrica */}
                      <View style={[styles.cardActionsBarMobile, { borderTopColor: colors.border }]}>
                        <View style={styles.actionsLeftMobile}>
                          <Pressable
                            hitSlop={6}
                            style={({ pressed }) => [
                              styles.mobilePillBtnOutline,
                              {
                                backgroundColor: pressed ? colors.border : colors.surfaceSubtle,
                                borderColor: colors.border,
                              },
                            ]}
                            onPress={() => setSelectedLotForQr(lot)}
                            accessibilityRole="button"
                            accessibilityLabel={`Pasaporte QR de ${lot.code}`}
                          >
                            <Icon name="qr-code" size={12} color={colors.textSecondary} />
                            <Text style={[styles.mobilePillBtnText, { color: colors.textSecondary }]}>
                              Pasaporte QR
                            </Text>
                          </Pressable>
                        </View>

                        <View style={styles.actionsRightMobile}>
                          {(!isDeleted || lot.isPublicTraceActive) && (
                            <Pressable
                              hitSlop={6}
                              style={({ pressed }) => [
                                styles.iconBtn,
                                { backgroundColor: pressed ? colors.border : colors.primarySoft },
                              ]}
                              onPress={() => handleTogglePublication(lot)}
                              accessibilityRole="button"
                              accessibilityLabel={`${lot.isPublicTraceActive ? 'Retirar' : 'Publicar'} trazabilidad de ${lot.code}`}
                            >
                              <Icon
                                name={lot.isPublicTraceActive ? 'cloud_off' : 'cloud_done'}
                                size={13}
                                color={lot.isPublicTraceActive ? colors.warning : colors.primary}
                              />
                            </Pressable>
                          )}

                          <Pressable
                            hitSlop={6}
                            style={({ pressed }) => [
                              styles.iconBtn,
                              { backgroundColor: pressed ? colors.border : colors.surfaceSubtle },
                            ]}
                            onPress={() => router.push(`/trace/${lot.qrToken}` as Href)}
                            accessibilityRole="button"
                            accessibilityLabel={`Ver trazabilidad de ${lot.code}`}
                          >
                            <Icon name="external_link" size={13} color={colors.primary} />
                          </Pressable>

                          {!isDeleted && (
                            <Pressable
                              hitSlop={6}
                              style={[
                                styles.iconBtn,
                                { backgroundColor: colors.dangerSoft },
                              ]}
                              onPress={() => handleLogicalDelete(lot.id, lot.code)}
                              accessibilityRole="button"
                              accessibilityLabel={`Dar de baja a ${lot.code}`}
                            >
                              <Icon name="trash-2" size={13} color={colors.danger} />
                            </Pressable>
                          )}
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </TourTarget>
        </View>
      </ScrollView>

      {/* Modal de Pasaporte QR Vectorial Oficial con SVG */}
      {selectedLotForQr && (
        <Modal
          visible={Boolean(selectedLotForQr)}
          onClose={() => setSelectedLotForQr(null)}
          size="sm"
        >
          <ModalHeader
            title="Pasaporte QR"
            subtitle={`${selectedLotForQr.code} · ${selectedLotForQr.variety}`}
            iconName="lote_qr"
            onClose={() => setSelectedLotForQr(null)}
          />
          <ModalBody>
            {(() => {
              const parcel = parcels.find((p) => p.id === selectedLotForQr.parcelId);
              const producer = producers.find((p) => p.id === selectedLotForQr.producerId);
              return (
                <QrCodeRenderer
                  token={selectedLotForQr.qrToken}
                  size={isDesktop ? 200 : 176}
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
          </ModalBody>
        </Modal>
      )}

      {/* Modal Enfocado de Creación de Lotes QR */}
      <ParcelLotModal
        visible={parcelLotModalVisible}
        onClose={() => setParcelLotModalVisible(false)}
        defaultTab="lot"
        mode="lot"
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
    paddingBottom: 36,
    alignItems: 'center',
  },
  contentDesktop: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: 56,
  },
  mainWrapper: {
    width: '100%',
    maxWidth: 1120,
    gap: 10,
  },
  mainWrapperDesktop: {
    maxWidth: 1240,
    gap: 12,
  },

  // KPIs Compactos (Idénticos a Productores y Parcelas)
  kpiRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    width: '100%',
  },
  kpiItem: {
    flex: 1,
    minWidth: '47%',
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  kpiValue: {
    fontSize: 15,
    fontFamily: Fonts.heading,
    fontWeight: '800',
  },
  kpiLabel: {
    fontSize: 11,
    fontFamily: Fonts.body,
    flex: 1,
  },

  // Barra de Búsqueda y Filtros (Idéntica a Productores y Parcelas)
  toolbarCard: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: 10,
    gap: 8,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 38,
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: 10,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontFamily: Fonts.body,
    paddingVertical: 0,
    ...(Platform.OS === 'web' && ({ outlineStyle: 'none' } as any)),
  },
  clearSearchBtn: {
    padding: 4,
  },
  resultCounterText: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    fontWeight: '700',
  },
  filtersScrollRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 11,
    fontFamily: Fonts.body,
  },
  filterDivider: {
    width: 1,
    height: 18,
    marginHorizontal: 2,
  },

  emptyContainer: {
    padding: Spacing.lg,
    borderRadius: Radius.md,
    borderWidth: 1,
  },

  // Tabla de Escritorio (Idéntica a Productores y Parcelas)
  tableCard: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: 0,
    overflow: 'hidden',
  },
  tableScrollContainer: {
    minWidth: '100%',
  },
  tableInner: {
    minWidth: 920,
    width: '100%',
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 1,
  },
  th: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 1,
  },
  colCode: { flex: 1.5, paddingRight: Spacing.sm },
  colProducer: { flex: 2.1, paddingRight: Spacing.sm },
  colVariety: { flex: 1.3, paddingRight: Spacing.sm },
  colTrees: { flex: 1.2, paddingRight: Spacing.sm },
  colArea: { flex: 1.2, paddingRight: Spacing.sm },
  colStatus: { flex: 0.9, paddingRight: Spacing.sm },
  colActions: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
  },
  nameCellRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  entityAvatarTable: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lotCodeTable: {
    fontSize: 13,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    flex: 1,
  },
  monoTableText: {
    fontSize: 12,
    fontFamily: Fonts.mono,
    fontWeight: '600',
  },
  geoTextPrimary: {
    fontSize: 12,
    fontFamily: Fonts.body,
    fontWeight: '600',
  },

  // Tarjetas Móviles Compactas (Idénticas a Productores y Parcelas)
  cardsListMobile: {
    gap: 8,
  },
  lotCardMobile: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  cardHeaderMobile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  entityAvatarMobile: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardIdentityCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  cardLotCode: {
    fontSize: 14,
    fontFamily: Fonts.heading,
    fontWeight: '700',
  },
  cardSubMeta: {
    fontSize: 11,
    fontFamily: Fonts.body,
  },
  cardActionsBarMobile: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    gap: 8,
  },
  actionsLeftMobile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  actionsRightMobile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  mobilePillBtnOutline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.sm,
    borderWidth: 1,
    minHeight: 32,
  },
  mobilePillBtnText: {
    fontSize: 11,
    fontFamily: Fonts.body,
    fontWeight: '700',
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
