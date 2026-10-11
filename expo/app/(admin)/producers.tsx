// expo/app/(admin)/producers.tsx
// Padrón Oficial de Productores de Palto Hass de Andarapa
// Andean Botanical Precision - Cero Emojis - Cero Em-Dashes - Lucide Icons

import React, { useState, useMemo } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TextInput,
  Pressable,
  Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '../../src/context/AppProvider';
import { useTheme } from '../../src/theme/ThemeProvider';
import { Icon } from '../../src/theme/icons';
import { useResponsive } from '../../src/theme/useResponsive';
import { Radius, Spacing, Fonts } from '../../src/theme/tokens';
import {
  Badge,
  Card,
  Button,
  Header,
  EmptyState,
  TourTarget,
  CalligraphRNText as Text,
} from '../../src/components/ui';
import { UserAvatar } from '../../src/components/UserAvatar';
import { useToast } from '../../src/context/ToastContext';
import { ProducerFormModal } from '../../src/components/modals/ProducerFormModal';
import { useBranches } from '../../src/services/branchService';
import { useDebounce } from '../../src/hooks/useDebounce';
import type { Producer, ClientAction } from '../../../packages/contracts/src';

const CANONICAL_14: Producer[] = [
  { id: 'c0000000-0000-4000-8000-000000000001', userId: '20000001', dni: '20000001', fullName: 'Don Fortunato Quispe Huamán', phone: '984112233', community: 'Huancas', sector: 'Chuspi', totalParcels: 2, status: 'ACTIVO', createdAt: '2024-01-10T08:00:00Z' },
  { id: 'c0000000-0000-4000-8000-000000000002', userId: '20000002', dni: '20000002', fullName: 'Benancio Alcarraz Rojas', phone: '983224455', community: 'Huancas', sector: 'Centro', totalParcels: 1, status: 'ACTIVO', createdAt: '2024-01-11T08:00:00Z' },
  { id: 'c0000000-0000-4000-8000-000000000003', userId: '20000003', dni: '20000003', fullName: 'Saturnino Cárdenas Vega', phone: '982335566', community: 'Chuspi', sector: 'Valle Alto', totalParcels: 1, status: 'ACTIVO', createdAt: '2024-01-12T08:00:00Z' },
  { id: 'c0000000-0000-4000-8000-000000000004', userId: '20000004', dni: '20000004', fullName: 'Teófila Mendoza Palomino', phone: '981446677', community: 'Chuspi', sector: 'El Mirador', totalParcels: 2, status: 'ACTIVO', createdAt: '2024-01-13T08:00:00Z' },
  { id: 'c0000000-0000-4000-8000-000000000005', userId: '20000005', dni: '20000005', fullName: 'Celedonio Huamán Bendezú', phone: '980557788', community: 'Andarapa Centro', sector: 'San Martín', totalParcels: 1, status: 'ACTIVO', createdAt: '2024-01-14T08:00:00Z' },
  { id: 'c0000000-0000-4000-8000-000000000006', userId: '20000006', dni: '20000006', fullName: 'Justina Vivanco Barrientos', phone: '979668899', community: 'Andarapa Centro', sector: 'Santa Rosa', totalParcels: 3, status: 'ACTIVO', createdAt: '2024-01-15T08:00:00Z' },
  { id: 'c0000000-0000-4000-8000-000000000007', userId: '20000007', dni: '20000007', fullName: 'Flabio Gómez Altamirano', phone: '978779900', community: 'Tullpay', sector: 'Bajo', totalParcels: 1, status: 'ACTIVO', createdAt: '2024-01-16T08:00:00Z' },
  { id: 'c0000000-0000-4000-8000-000000000008', userId: '20000008', dni: '20000008', fullName: 'Primitiva Carrasco Lima', phone: '977880011', community: 'Tullpay', sector: 'Alto', totalParcels: 2, status: 'ACTIVO', createdAt: '2024-01-17T08:00:00Z' },
  { id: 'c0000000-0000-4000-8000-000000000009', userId: '20000009', dni: '20000009', fullName: 'Bonifacio Pillaca Pérez', phone: '976991122', community: 'Illanya', sector: 'Sector 1', totalParcels: 1, status: 'ACTIVO', createdAt: '2024-01-18T08:00:00Z' },
  { id: 'c0000000-0000-4000-8000-000000000010', userId: '20000010', dni: '20000010', fullName: 'Herminia Gutiérrez Ramos', phone: '975002233', community: 'Illanya', sector: 'Sector 2', totalParcels: 1, status: 'ACTIVO', createdAt: '2024-01-19T08:00:00Z' },
  { id: 'c0000000-0000-4000-8000-000000000011', userId: '20000011', dni: '20000011', fullName: 'Nemesio Sauñe Ccahuana', phone: '974113344', community: 'Huancas', sector: 'Cuchicancha', totalParcels: 2, status: 'ACTIVO', createdAt: '2024-01-20T08:00:00Z' },
  { id: 'c0000000-0000-4000-8000-000000000012', userId: '20000012', dni: '20000012', fullName: 'Rosalía Yupanqui Allcca', phone: '973224455', community: 'Chuspi', sector: 'La Florida', totalParcels: 1, status: 'ACTIVO', createdAt: '2024-01-21T08:00:00Z' },
  { id: 'c0000000-0000-4000-8000-000000000013', userId: '20000013', dni: '20000013', fullName: 'Wenceslao Cuadros Meza', phone: '972335566', community: 'Andarapa Centro', sector: 'Progreso', totalParcels: 2, status: 'ACTIVO', createdAt: '2024-01-22T08:00:00Z' },
  { id: 'c0000000-0000-4000-8000-000000000014', userId: '20000014', dni: '20000014', fullName: 'Epifania Miranda Valenzuela', phone: '971446677', community: 'Tullpay', sector: 'Pampa', totalParcels: 1, status: 'ACTIVO', createdAt: '2024-01-23T08:00:00Z' },
];

const COMMUNITIES = ['TODAS', 'Huancas', 'Chuspi', 'Andarapa Centro', 'Tullpay', 'Illanya'] as const;

export default function ProducersScreen() {
  const router = useRouter();
  const { snapshot, dispatch, systemMode } = useApp();
  const { activeBranch, activeBranchBadge } = useBranches();
  const { colors } = useTheme();
  const { isDesktop } = useResponsive();
  const toast = useToast();

  const [filter, setFilter] = useState('');
  const debouncedFilter = useDebounce(filter, 250);
  const [selectedCommunity, setSelectedCommunity] = useState<string>('TODAS');
  const [statusFilter, setStatusFilter] = useState<'TODOS' | 'ACTIVOS' | 'INACTIVOS'>('TODOS');

  const [isFormModalVisible, setIsFormModalVisible] = useState(false);
  const [selectedProducerForEdit, setSelectedProducerForEdit] = useState<Producer | undefined>(undefined);

  const producers = snapshot?.producers || [];
  const parcels = snapshot?.parcels || [];
  const lots = snapshot?.lots || [];

  const fullList: Producer[] = useMemo(() => {
    if (systemMode === 'PRODUCCION') {
      return producers;
    }
    if (producers.length > 0) {
      return producers;
    }
    if (!snapshot) {
      return CANONICAL_14;
    }
    return producers;
  }, [producers, snapshot, systemMode]);

  const communitiesList = useMemo(() => {
    const set = new Set<string>(activeBranch.communities);
    for (const p of fullList) {
      if (p.community) set.add(p.community);
    }
    return ['TODAS', ...Array.from(set)];
  }, [activeBranch.communities, fullList]);

  const activeCount = useMemo(
    () => fullList.filter((p) => p.status === 'ACTIVO').length,
    [fullList]
  );
  const inactiveCount = useMemo(
    () => fullList.filter((p) => p.status === 'INACTIVO').length,
    [fullList]
  );

  const filteredList = useMemo(() => {
    return fullList.filter((p) => {
      const q = debouncedFilter.trim().toLowerCase();
      const matchSearch =
        q === '' ||
        p.fullName.toLowerCase().includes(q) ||
        p.dni.includes(q) ||
        p.community.toLowerCase().includes(q) ||
        p.sector.toLowerCase().includes(q) ||
        (p.phone && p.phone.includes(q));

      if (!matchSearch) return false;
      if (selectedCommunity !== 'TODAS' && p.community.toLowerCase() !== selectedCommunity.toLowerCase()) {
        return false;
      }
      if (statusFilter === 'ACTIVOS' && p.status !== 'ACTIVO') {
        return false;
      }
      if (statusFilter === 'INACTIVOS' && p.status !== 'INACTIVO') {
        return false;
      }
      return true;
    });
  }, [fullList, debouncedFilter, selectedCommunity, statusFilter]);

  const handleOpenCreate = () => {
    setSelectedProducerForEdit(undefined);
    setIsFormModalVisible(true);
  };

  const handleOpenEdit = (prod: Producer) => {
    setSelectedProducerForEdit(prod);
    setIsFormModalVisible(true);
  };

  const handleToggleStatus = (prod: Producer) => {
    const nextStatus = prod.status === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';
    const verb = nextStatus === 'ACTIVO' ? 'Habilitar' : 'Deshabilitar';
    toast.confirm({
      title: `${verb} Acceso`,
      message: `Desea ${verb.toLowerCase()} el acceso de ${prod.fullName} (DNI ${prod.dni})?`,
      variant: nextStatus === 'INACTIVO' ? 'danger' : 'primary',
      confirmText: verb,
      iconName: nextStatus === 'INACTIVO' ? 'person-off' : 'person-outline',
      onConfirm: async () => {
        const action: ClientAction = {
          id: crypto.randomUUID(),
          type: 'PRODUCER_UPDATE',
          payload: {
            id: prod.id,
            changes: { status: nextStatus },
          },
        };
        await dispatch(action);
        toast.success(
          `Productor ${nextStatus === 'ACTIVO' ? 'Habilitado' : 'Deshabilitado'}`,
          `Se actualizó el estado de ${prod.fullName}.`
        );
      },
    });
  };

  const handleDeleteProducer = (prod: Producer) => {
    toast.confirm({
      title: 'Dar de Baja a Productor',
      message: `Está seguro de dar de baja a ${prod.fullName} (DNI ${prod.dni}) del padrón oficial?`,
      variant: 'danger',
      confirmText: 'Dar de Baja',
      iconName: 'delete-outline',
      onConfirm: async () => {
        const action: ClientAction = {
          id: crypto.randomUUID(),
          type: 'PRODUCER_DELETE',
          payload: { id: prod.id },
        };
        await dispatch(action);
        toast.success('Baja Registrada', `${prod.fullName} fue retirado del padrón activo.`);
      },
    });
  };

  const handleCallProducer = (prod: Producer) => {
    if (!prod.phone) {
      toast.info('Sin Teléfono', `${prod.fullName} no registra número telefónico.`);
      return;
    }
    const telUrl = `tel:${prod.phone}`;
    Linking.canOpenURL(telUrl)
      .then((supported) => {
        if (supported) {
          Linking.openURL(telUrl);
        } else {
          toast.info('Teléfono', `${prod.fullName}: ${prod.phone}`);
        }
      })
      .catch(() => {
        toast.info('Teléfono', `${prod.fullName}: ${prod.phone}`);
      });
  };

  const totalParcelsCount = parcels.length || fullList.reduce((acc, p) => acc + p.totalParcels, 0);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Header
        title="Productores"
        subtitle={`${fullList.length} empadronados · ${activeBranchBadge}`}
        showBack
        rightAction={
          <Button
            title="Nuevo"
            variant="primary"
            size="sm"
            leftIcon={<Icon name="user-plus" size={14} color={colors.onPrimary} />}
            onPress={handleOpenCreate}
          />
        }
      />

      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.mainWrapper, isDesktop && styles.mainWrapperDesktop]}>
          {/* KPIs Ultra-Compactos */}
          <TourTarget id="admin-producers-summary" padding={4} radius={12}>
            <View style={styles.kpiRow}>
              <View style={[styles.kpiItem, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Icon name="users" size={14} color={colors.primary} />
                <Text style={[styles.kpiValue, { color: colors.text }]}>{fullList.length}</Text>
                <Text style={[styles.kpiLabel, { color: colors.textMuted }]} numberOfLines={1}>
                  Total ({activeCount} act.)
                </Text>
              </View>

              <View style={[styles.kpiItem, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Icon name="map-pin" size={14} color={colors.primary} />
                <Text style={[styles.kpiValue, { color: colors.text }]}>{activeBranch.communities.length}</Text>
                <Text style={[styles.kpiLabel, { color: colors.textMuted }]} numberOfLines={1}>
                  Comunidades
                </Text>
              </View>

              <View style={[styles.kpiItem, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Icon name="land-plot" size={14} color={colors.primary} />
                <Text style={[styles.kpiValue, { color: colors.text }]}>{totalParcelsCount}</Text>
                <Text style={[styles.kpiLabel, { color: colors.textMuted }]} numberOfLines={1}>
                  Parcelas
                </Text>
              </View>

              <View style={[styles.kpiItem, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Icon name="qr-code" size={14} color={colors.primary} />
                <Text style={[styles.kpiValue, { color: colors.text }]}>{lots.length}</Text>
                <Text style={[styles.kpiLabel, { color: colors.textMuted }]} numberOfLines={1}>
                  Lotes QR
                </Text>
              </View>
            </View>
          </TourTarget>

          {/* Buscador y Filtros Compactos */}
          <TourTarget id="admin-producers-list" padding={4} radius={12}>
            <View
              style={[
                styles.filterSection,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <View
                style={[
                  styles.searchRow,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Icon name="search" size={16} color={colors.textMuted} />
                <TextInput
                  style={[styles.searchInput, { color: colors.text }]}
                  placeholder="Buscar por DNI, nombre o comunidad..."
                  placeholderTextColor={colors.textMuted}
                  value={filter}
                  onChangeText={setFilter}
                  autoCorrect={false}
                />
                {filter.length > 0 && (
                  <Pressable
                    onPress={() => setFilter('')}
                    style={styles.clearSearchBtn}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel="Limpiar texto de búsqueda"
                  >
                    <Icon name="x" size={15} color={colors.textMuted} />
                  </Pressable>
                )}
                <Text style={[styles.resultCounterText, { color: colors.textMuted }]}>
                  {filteredList.length}/{fullList.length}
                </Text>
              </View>

              {/* Filtros en una fila deslizable */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipsScrollRow}
              >
                {(['TODOS', 'ACTIVOS', 'INACTIVOS'] as const).map((st) => {
                  const isActive = statusFilter === st;
                  const isRed = st === 'INACTIVOS';
                  return (
                    <Pressable
                      key={st}
                      onPress={() => setStatusFilter(st)}
                      hitSlop={4}
                      style={[
                        styles.filterPill,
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
                      accessibilityLabel={`Filtrar por ${st}`}
                    >
                      <Text
                        style={[
                          styles.filterPillText,
                          {
                            color: isActive ? colors.onPrimary : colors.textSecondary,
                            fontWeight: isActive ? '700' : '600',
                          },
                        ]}
                      >
                        {st === 'TODOS'
                          ? 'Todos'
                          : st === 'ACTIVOS'
                          ? `Activos (${activeCount})`
                          : `Inactivos (${inactiveCount})`}
                      </Text>
                    </Pressable>
                  );
                })}

                <View style={[styles.filterDivider, { backgroundColor: colors.border }]} />

                {communitiesList.map((c) => {
                  const isSelected = selectedCommunity === c;
                  return (
                    <Pressable
                      key={c}
                      onPress={() => setSelectedCommunity(c)}
                      hitSlop={4}
                      style={[
                        styles.filterPill,
                        {
                          backgroundColor: isSelected ? colors.primarySoft : colors.surfaceSubtle,
                          borderColor: isSelected ? colors.primary : colors.border,
                        },
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={`Filtrar por comunidad ${c}`}
                    >
                      <Text
                        style={[
                          styles.filterPillText,
                          {
                            color: isSelected ? colors.primaryDark : colors.textSecondary,
                            fontWeight: isSelected ? '700' : '500',
                          },
                        ]}
                      >
                        {c === 'TODAS' ? 'Comunidades' : c}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          </TourTarget>

          {/* Listado de Productores */}
          {filteredList.length === 0 ? (
            <Card
              style={[
                styles.emptyContainer,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <EmptyState
                icon="search"
                title="Sin resultados"
                description="Ningún productor coincide con los filtros actuales."
                actionLabel="Limpiar Filtros"
                onAction={() => {
                  setFilter('');
                  setSelectedCommunity('TODAS');
                  setStatusFilter('TODOS');
                }}
              />
            </Card>
          ) : isDesktop ? (
            /* TABLA DE ESCRITORIO */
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
                    <View style={styles.colDni}>
                      <Text style={[styles.th, { color: colors.textSecondary }]}>DNI</Text>
                    </View>
                    <View style={styles.colName}>
                      <Text style={[styles.th, { color: colors.textSecondary }]}>PRODUCTOR</Text>
                    </View>
                    <View style={styles.colGeo}>
                      <Text style={[styles.th, { color: colors.textSecondary }]}>COMUNIDAD · SECTOR</Text>
                    </View>
                    <View style={styles.colParcels}>
                      <Text style={[styles.th, { color: colors.textSecondary }]}>PREDIOS</Text>
                    </View>
                    <View style={styles.colPhone}>
                      <Text style={[styles.th, { color: colors.textSecondary }]}>TELÉFONO</Text>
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

                  {filteredList.map((prod) => {
                    const isInactive = prod.status === 'INACTIVO';

                    return (
                      <View
                        key={prod.dni}
                        style={[
                          styles.tableRow,
                          {
                            backgroundColor: colors.surface,
                            borderBottomColor: colors.border,
                          },
                          isInactive && { opacity: 0.78 },
                        ]}
                      >
                        <View style={styles.colDni}>
                          <Text style={[styles.dniText, { color: colors.primary }]}>{prod.dni}</Text>
                        </View>

                        <View style={styles.colName}>
                          <View style={styles.nameCellRow}>
                            <UserAvatar
                              uri={null}
                              size={30}
                              role="productor"
                              name={prod.fullName}
                              showOnlinePip={false}
                            />
                            <Text
                              style={[
                                styles.producerNameTable,
                                { color: isInactive ? colors.textMuted : colors.text },
                              ]}
                              numberOfLines={1}
                            >
                              {prod.fullName}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.colGeo}>
                          <Text style={[styles.geoTextPrimary, { color: colors.text }]} numberOfLines={1}>
                            {prod.community} · {prod.sector}
                          </Text>
                        </View>

                        <View style={styles.colParcels}>
                          <Badge
                            size="sm"
                            variant="neutral"
                            label={`${prod.totalParcels} ${prod.totalParcels === 1 ? 'predio' : 'predios'}`}
                          />
                        </View>

                        <View style={styles.colPhone}>
                          <Text style={[styles.phoneTableText, { color: colors.textSecondary }]}>
                            {prod.phone || '-'}
                          </Text>
                        </View>

                        <View style={styles.colStatus}>
                          <Badge
                            size="sm"
                            variant={isInactive ? 'danger' : 'success'}
                            label={isInactive ? 'INACTIVO' : 'ACTIVO'}
                          />
                        </View>

                        <View style={styles.colActions}>
                          <Pressable
                            hitSlop={6}
                            style={({ pressed }) => [
                              styles.iconBtn,
                              { backgroundColor: pressed ? colors.border : colors.surfaceSubtle },
                            ]}
                            onPress={() =>
                              router.push({
                                pathname: '/(admin)/parcels',
                                params: { producerId: prod.id },
                              } as any)
                            }
                            accessibilityRole="button"
                            accessibilityLabel={`Ver predios de ${prod.fullName}`}
                          >
                            <Icon name="map" size={13} color={colors.textSecondary} />
                          </Pressable>

                          <Pressable
                            hitSlop={6}
                            style={({ pressed }) => [
                              styles.iconBtn,
                              {
                                backgroundColor: pressed ? colors.border : colors.surfaceSubtle,
                                opacity: prod.phone ? 1 : 0.4,
                              },
                            ]}
                            onPress={() => handleCallProducer(prod)}
                            accessibilityRole="button"
                            accessibilityLabel={`Llamar a ${prod.fullName}`}
                          >
                            <Icon name="phone" size={13} color={colors.primary} />
                          </Pressable>

                          <Pressable
                            hitSlop={6}
                            style={({ pressed }) => [
                              styles.iconBtn,
                              { backgroundColor: pressed ? colors.border : colors.surfaceSubtle },
                            ]}
                            onPress={() => handleOpenEdit(prod)}
                            accessibilityRole="button"
                            accessibilityLabel={`Editar datos de ${prod.fullName}`}
                          >
                            <Icon name="pencil" size={13} color={colors.primary} />
                          </Pressable>

                          <Pressable
                            hitSlop={6}
                            style={[
                              styles.iconBtn,
                              {
                                backgroundColor: isInactive ? colors.primarySoft : colors.dangerSoft,
                              },
                            ]}
                            onPress={() => handleToggleStatus(prod)}
                            accessibilityRole="button"
                            accessibilityLabel={isInactive ? 'Habilitar acceso' : 'Deshabilitar acceso'}
                          >
                            <Icon
                              name={isInactive ? 'user-check' : 'user-x'}
                              size={13}
                              color={isInactive ? colors.primary : colors.danger}
                            />
                          </Pressable>

                          <Pressable
                            hitSlop={6}
                            style={[
                              styles.iconBtn,
                              { backgroundColor: colors.dangerSoft },
                            ]}
                            onPress={() => handleDeleteProducer(prod)}
                            accessibilityRole="button"
                            accessibilityLabel={`Dar de baja a ${prod.fullName}`}
                          >
                            <Icon name="trash-2" size={13} color={colors.danger} />
                          </Pressable>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </ScrollView>
            </Card>
          ) : (
            /* TARJETAS MÓVILES COMPACTAS Y SIMÉTRICAS */
            <View style={styles.cardsListMobile}>
              {filteredList.map((prod) => {
                const isInactive = prod.status === 'INACTIVO';

                return (
                  <View
                    key={prod.dni}
                    style={[
                      styles.producerCardMobile,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                      isInactive && { opacity: 0.82 },
                    ]}
                  >
                    {/* Fila Principal: Avatar + Nombre + Subtítulo Compacto + Estado */}
                    <View style={styles.cardHeaderMobile}>
                      <UserAvatar
                        uri={null}
                        size={36}
                        role="productor"
                        name={prod.fullName}
                        showOnlinePip={false}
                      />

                      <View style={styles.cardIdentityCol}>
                        <Text
                          style={[
                            styles.cardProducerName,
                            { color: isInactive ? colors.textMuted : colors.text },
                          ]}
                          numberOfLines={1}
                        >
                          {prod.fullName}
                        </Text>
                        <Text style={[styles.cardSubMeta, { color: colors.textSecondary }]} numberOfLines={1}>
                          DNI {prod.dni} · {prod.community} ({prod.sector}) · {prod.totalParcels}{' '}
                          {prod.totalParcels === 1 ? 'predio' : 'predios'}
                        </Text>
                      </View>

                      <Badge
                        size="sm"
                        variant={isInactive ? 'danger' : 'success'}
                        label={isInactive ? 'INACTIVO' : 'ACTIVO'}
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
                          onPress={() =>
                            router.push({
                              pathname: '/(admin)/parcels',
                              params: { producerId: prod.id },
                            } as any)
                          }
                          accessibilityRole="button"
                          accessibilityLabel={`Ver predios de ${prod.fullName}`}
                        >
                          <Icon name="map" size={12} color={colors.textSecondary} />
                          <Text style={[styles.mobilePillBtnText, { color: colors.textSecondary }]}>
                            Predios
                          </Text>
                        </Pressable>
                      </View>

                      <View style={styles.actionsRightMobile}>
                        <Pressable
                          hitSlop={6}
                          style={({ pressed }) => [
                            styles.iconBtn,
                            {
                              backgroundColor: pressed ? colors.border : colors.surfaceSubtle,
                              opacity: prod.phone ? 1 : 0.4,
                            },
                          ]}
                          onPress={() => handleCallProducer(prod)}
                          accessibilityRole="button"
                          accessibilityLabel={`Llamar a ${prod.fullName}`}
                        >
                          <Icon name="phone" size={13} color={colors.primary} />
                        </Pressable>

                        <Pressable
                          hitSlop={6}
                          style={({ pressed }) => [
                            styles.iconBtn,
                            { backgroundColor: pressed ? colors.border : colors.surfaceSubtle },
                          ]}
                          onPress={() => handleOpenEdit(prod)}
                          accessibilityRole="button"
                          accessibilityLabel={`Editar a ${prod.fullName}`}
                        >
                          <Icon name="pencil" size={13} color={colors.primary} />
                        </Pressable>

                        <Pressable
                          hitSlop={6}
                          style={[
                            styles.iconBtn,
                            {
                              backgroundColor: isInactive ? colors.primarySoft : colors.dangerSoft,
                            },
                          ]}
                          onPress={() => handleToggleStatus(prod)}
                          accessibilityRole="button"
                          accessibilityLabel={isInactive ? 'Habilitar productor' : 'Deshabilitar productor'}
                        >
                          <Icon
                            name={isInactive ? 'user-check' : 'user-x'}
                            size={13}
                            color={isInactive ? colors.primary : colors.danger}
                          />
                        </Pressable>

                        <Pressable
                          hitSlop={6}
                          style={[styles.iconBtn, { backgroundColor: colors.dangerSoft }]}
                          onPress={() => handleDeleteProducer(prod)}
                          accessibilityRole="button"
                          accessibilityLabel={`Dar de baja a ${prod.fullName}`}
                        >
                          <Icon name="trash-2" size={13} color={colors.danger} />
                        </Pressable>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      <ProducerFormModal
        visible={isFormModalVisible}
        onClose={() => setIsFormModalVisible(false)}
        producerToEdit={selectedProducerForEdit}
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
    alignItems: 'center',
    paddingBottom: 36,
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
    maxWidth: 1260,
  },

  // KPIs Compactos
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

  // Buscador y Filtros
  filterSection: {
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
  },
  clearSearchBtn: {
    padding: 4,
  },
  resultCounterText: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    fontWeight: '700',
  },
  chipsScrollRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  filterPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  filterPillText: {
    fontSize: 11,
    fontFamily: Fonts.body,
  },
  filterDivider: {
    width: 1,
    height: 18,
    marginHorizontal: 2,
  },

  // Tabla Desktop
  tableCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
    padding: 0,
  },
  tableScrollContainer: {
    minWidth: '100%',
  },
  tableInner: {
    minWidth: 1020,
    width: '100%',
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  th: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  colDni: {
    width: 100,
  },
  dniText: {
    fontSize: 12,
    fontFamily: Fonts.mono,
    fontWeight: '700',
  },
  colName: {
    flex: 1,
    minWidth: 230,
    paddingRight: 8,
  },
  nameCellRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  producerNameTable: {
    fontSize: 13,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    flex: 1,
  },
  colGeo: {
    width: 180,
  },
  geoTextPrimary: {
    fontSize: 12,
    fontFamily: Fonts.body,
  },
  colParcels: {
    width: 110,
  },
  colPhone: {
    width: 110,
  },
  phoneTableText: {
    fontSize: 12,
    fontFamily: Fonts.mono,
  },
  colStatus: {
    width: 100,
  },
  colActions: {
    width: 185,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: Radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Tarjetas Móviles
  cardsListMobile: {
    gap: 8,
    width: '100%',
  },
  producerCardMobile: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: 12,
    gap: 10,
  },
  cardHeaderMobile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  cardIdentityCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  cardProducerName: {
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
  },
  actionsLeftMobile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  mobilePillBtnPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    height: 32,
    borderRadius: Radius.xs,
  },
  mobilePillBtnOutline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    height: 32,
    borderRadius: Radius.xs,
    borderWidth: 1,
  },
  mobilePillBtnText: {
    fontSize: 11,
    fontFamily: Fonts.body,
    fontWeight: '700',
  },
  actionsRightMobile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  // Estado Vacío
  emptyContainer: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
