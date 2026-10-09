// expo/app/(admin)/producers.tsx
// Padrón Oficial de Productores de Palto Hass de Andarapa (Muestra Experimental N=14)
// Andean Botanical Precision • Cero Emojis • Cero Em-Dashes • Lucide Icons
// Búsqueda con Debounce • Filas Tabulares en Desktop • Modales de Gestión Accesibles

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TextInput,
  Pressable,
  Linking,
  useWindowDimensions,
  Platform,
} from 'react-native';
import { useRouter, type Href } from 'expo-router';
import {
  Users,
  UserCheck,
  UserX,
  UserPlus,
  MapPin,
  Trees,
  QrCode,
  Search,
  X,
  CheckCircle2,
  Ban,
  Phone,
  Pencil,
  Trash2,
  FlaskConical,
  Map as MapIcon,
  BadgeCheck,
  Sparkles,
  ChevronRight,
  ShieldCheck,
  LandPlot,
} from 'lucide-react-native';
import { useApp } from '../../src/context/AppProvider';
import { useTheme } from '../../src/theme/ThemeProvider';
import { useResponsive } from '../../src/theme/useResponsive';
import { Radius, Spacing, Typography, Shadows, Fonts } from '../../src/theme/tokens';
import {
  Badge,
  Card,
  Button,
  Header,
  EmptyState,
} from '../../src/components/ui';
import { UserAvatar } from '../../src/components/UserAvatar';
import { useToast } from '../../src/context/ToastContext';
import { AssessmentModal } from '../../src/components/modals/AssessmentModal';
import { ProducerFormModal } from '../../src/components/modals/ProducerFormModal';
import { useDebounce } from '../../src/hooks/useDebounce';
import type { Producer, ClientAction } from '../../../packages/contracts/src';

const DON_FORTUNATO_AVATAR =
  'https://lh3.googleusercontent.com/aida/AEtjO1WxLk_6jBkzbPkAqjaqo6revmqbLzTMyNwewpWw6BsDRobMr-LDcX0Agd_RZ-ltaAsVYv1wbKH6yWhjW2rbz1jYrQdVgPki_GC_Yu9K__Lkni24VOxwyvNH-o6AiBINXhY3BqX85LfeJgv0CPFZuEdQw2pq6ux1eBYY5ED0xgg4SvcuKwEKWwmKMt3T76kDO0MPTNu50VuVSWtmZnMW9369Sf754YMUuOC1cOWbYycqPQkQI-xcfElxLLo';

// Lista canónica de los 14 productores de muestra experimental en Andarapa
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
  const { snapshot, dispatch } = useApp();
  const { colors, isDark } = useTheme();
  const { isDesktop } = useResponsive();
  const toast = useToast();

  const [filter, setFilter] = useState('');
  const debouncedFilter = useDebounce(filter, 250);
  const [selectedCommunity, setSelectedCommunity] = useState<string>('TODAS');
  const [statusFilter, setStatusFilter] = useState<'TODOS' | 'ACTIVOS' | 'INACTIVOS'>('TODOS');

  // Modales
  const [isAssessmentModalVisible, setIsAssessmentModalVisible] = useState(false);
  const [selectedProducerForAssessment, setSelectedProducerForAssessment] = useState<string | undefined>(undefined);
  const [isFormModalVisible, setIsFormModalVisible] = useState(false);
  const [selectedProducerForEdit, setSelectedProducerForEdit] = useState<Producer | undefined>(undefined);

  const producers = snapshot?.producers || [];
  const parcels = snapshot?.parcels || [];
  const lots = snapshot?.lots || [];

  // Padrón completo combinado con prioridad al snapshot
  const fullList: Producer[] = useMemo(() => {
    const map = new Map<string, Producer>();
    for (const p of CANONICAL_14) {
      map.set(p.dni, p);
    }
    for (const p of producers) {
      map.set(p.dni, p);
    }
    return Array.from(map.values());
  }, [producers]);

  const activeCount = useMemo(
    () => fullList.filter((p) => p.status === 'ACTIVO').length,
    [fullList]
  );
  const inactiveCount = useMemo(
    () => fullList.filter((p) => p.status === 'INACTIVO').length,
    [fullList]
  );

  // Filtrado reactivo con debounce y soporte sector / comunidad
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
      message: `Desea ${verb.toLowerCase()} el acceso de ${prod.fullName} (DNI ${prod.dni}) al sistema? ${
        nextStatus === 'INACTIVO'
          ? 'El productor no podrá iniciar sesión en la aplicación móvil.'
          : 'El productor podrá acceder nuevamente al sistema.'
      }`,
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
      message: `Está seguro de dar de baja a ${prod.fullName} (DNI ${prod.dni}) del padrón oficial? Esta acción se registrará en la cola de sincronización.`,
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
        toast.success(
          'Baja Registrada',
          `${prod.fullName} fue retirado del padrón activo.`
        );
      },
    });
  };

  const handleCallProducer = (prod: Producer) => {
    if (!prod.phone) {
      toast.info('Contacto Agrícola', `El productor ${prod.fullName} no cuenta con teléfono registrado.`);
      return;
    }
    const telUrl = `tel:${prod.phone}`;
    Linking.canOpenURL(telUrl)
      .then((supported) => {
        if (supported) {
          Linking.openURL(telUrl);
        } else {
          toast.info('Teléfono de Contacto', `${prod.fullName}: ${prod.phone}`);
        }
      })
      .catch(() => {
        toast.info('Teléfono de Contacto', `${prod.fullName}: ${prod.phone}`);
      });
  };

  const handleOpenAssessment = (producerId: string) => {
    setSelectedProducerForAssessment(producerId);
    setIsAssessmentModalVisible(true);
  };

  const totalTrees = lots.reduce((acc, l) => acc + (l.treeCount || 0), 0) || fullList.length * 320;
  const totalParcelsCount = parcels.length || fullList.reduce((acc, p) => acc + p.totalParcels, 0);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Header
        title="Padrón de Productores"
        subtitle={`${fullList.length} productores registrados (Andarapa)`}
        showBack
        rightAction={
          <Button
            title={isDesktop ? 'Nuevo Productor' : 'Nuevo'}
            variant="primary"
            size="sm"
            leftIcon={<UserPlus size={15} color="#FFFFFF" strokeWidth={1.5} />}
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
          {/* Bento Grid de Telemetría Agronómica */}
          <View style={[styles.bentoGrid, isDesktop && styles.bentoGridDesktop]}>
            <View
              style={[
                styles.bentoCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={styles.bentoCardHeader}>
                <Text style={[styles.bentoLabel, { color: colors.textSecondary }]}>
                  PRODUCTORES
                </Text>
                <View
                  style={[
                    styles.bentoIconWrapper,
                    { backgroundColor: colors.primarySoft },
                  ]}
                >
                  <Users size={16} color={colors.primary} strokeWidth={1.5} />
                </View>
              </View>
              <Text style={[styles.bentoValue, { color: colors.text }]}>{fullList.length}</Text>
              <Text style={[styles.bentoSubtext, { color: colors.textMuted }]}>
                {activeCount} activos • {inactiveCount} inactivos
              </Text>
            </View>

            <View
              style={[
                styles.bentoCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={styles.bentoCardHeader}>
                <Text style={[styles.bentoLabel, { color: colors.textSecondary }]}>
                  COMUNIDADES
                </Text>
                <View
                  style={[
                    styles.bentoIconWrapper,
                    { backgroundColor: colors.surfaceSubtle },
                  ]}
                >
                  <MapPin size={16} color={colors.primary} strokeWidth={1.5} />
                </View>
              </View>
              <Text style={[styles.bentoValue, { color: colors.text }]}>5 Sectores</Text>
              <Text style={[styles.bentoSubtext, { color: colors.textMuted }]}>
                Huancas, Chuspi, Centro, Tullpay, Illanya
              </Text>
            </View>

            <View
              style={[
                styles.bentoCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={styles.bentoCardHeader}>
                <Text style={[styles.bentoLabel, { color: colors.textSecondary }]}>
                  PREDIOS Y PARCELAS
                </Text>
                <View
                  style={[
                    styles.bentoIconWrapper,
                    { backgroundColor: colors.surfaceSubtle },
                  ]}
                >
                  <LandPlot size={16} color={colors.primary} strokeWidth={1.5} />
                </View>
              </View>
              <Text style={[styles.bentoValue, { color: colors.text }]}>{totalParcelsCount}</Text>
              <Text style={[styles.bentoSubtext, { color: colors.textMuted }]}>
                {totalTrees.toLocaleString()} árboles registrados
              </Text>
            </View>

            <View
              style={[
                styles.bentoCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={styles.bentoCardHeader}>
                <Text style={[styles.bentoLabel, { color: colors.textSecondary }]}>
                  LOTES Y QR
                </Text>
                <View
                  style={[
                    styles.bentoIconWrapper,
                    { backgroundColor: colors.surfaceSubtle },
                  ]}
                >
                  <QrCode size={16} color={colors.primary} strokeWidth={1.5} />
                </View>
              </View>
              <Text style={[styles.bentoValue, { color: colors.text }]}>{lots.length}</Text>
              <Text style={[styles.bentoSubtext, { color: colors.textMuted }]}>
                Pasaportes de trazabilidad emitidos
              </Text>
            </View>
          </View>

          {/* Barra de Búsqueda con Debounce y Filtros */}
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
              <Search size={18} color={colors.textMuted} strokeWidth={1.5} />
              <TextInput
                style={[styles.searchInput, { color: colors.text }]}
                placeholder="Buscar por DNI, Nombre, Sector o Teléfono..."
                placeholderTextColor={colors.textMuted}
                value={filter}
                onChangeText={setFilter}
                autoCorrect={false}
              />
              {filter.length > 0 && (
                <Pressable
                  onPress={() => setFilter('')}
                  style={styles.clearSearchBtn}
                  accessibilityRole="button"
                  accessibilityLabel="Limpiar texto de búsqueda"
                >
                  <X size={16} color={colors.textMuted} strokeWidth={1.5} />
                </Pressable>
              )}
            </View>

            {/* Fila de Filtros de Estado y Comunidades */}
            <View style={styles.filtersRow}>
              {/* Filtro por Estado */}
              <View style={styles.statusGroup}>
                {(['TODOS', 'ACTIVOS', 'INACTIVOS'] as const).map((st) => {
                  const isActive = statusFilter === st;
                  const isGreen = st === 'ACTIVOS';
                  const isRed = st === 'INACTIVOS';

                  return (
                    <Pressable
                      key={st}
                      onPress={() => setStatusFilter(st)}
                      style={({ pressed }) => [
                        styles.statusChip,
                        {
                          backgroundColor: isActive
                            ? isRed
                              ? colors.danger
                              : colors.primary
                            : pressed
                            ? colors.border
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
                      {st === 'TODOS' ? (
                        <Users
                          size={13}
                          color={isActive ? '#FFFFFF' : colors.textSecondary}
                          strokeWidth={1.5}
                        />
                      ) : st === 'ACTIVOS' ? (
                        <CheckCircle2
                          size={13}
                          color={isActive ? '#FFFFFF' : colors.primary}
                          strokeWidth={1.5}
                        />
                      ) : (
                        <Ban
                          size={13}
                          color={isActive ? '#FFFFFF' : colors.danger}
                          strokeWidth={1.5}
                        />
                      )}
                      <Text
                        style={[
                          styles.statusChipText,
                          {
                            color: isActive ? '#FFFFFF' : colors.textSecondary,
                            fontWeight: isActive ? '700' : '600',
                          },
                        ]}
                      >
                        {st === 'TODOS'
                          ? `Todos (${fullList.length})`
                          : st === 'ACTIVOS'
                          ? `Activos (${activeCount})`
                          : `Inactivos (${inactiveCount})`}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Contador de Resultados */}
              <View style={styles.resultCounter}>
                <Text style={[styles.resultCounterText, { color: colors.textMuted }]}>
                  Mostrando <Text style={[styles.resultCounterBold, { color: colors.text }]}>{filteredList.length}</Text> de {fullList.length}
                </Text>
              </View>
            </View>

            {/* Chips de Comunidades / Sectores */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.communityChipsContainer}
            >
              {COMMUNITIES.map((c) => {
                const isSelected = selectedCommunity === c;
                return (
                  <Pressable
                    key={c}
                    onPress={() => setSelectedCommunity(c)}
                    style={({ pressed }) => [
                      styles.communityChip,
                      {
                        backgroundColor: isSelected
                          ? colors.primary
                          : pressed
                          ? colors.border
                          : colors.surfaceSubtle,
                        borderColor: isSelected ? colors.primary : colors.border,
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`Filtrar por comunidad ${c}`}
                  >
                    <Text
                      style={[
                        styles.communityChipText,
                        {
                          color: isSelected ? '#FFFFFF' : colors.text,
                          fontWeight: isSelected ? '700' : '600',
                        },
                      ]}
                    >
                      {c}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Listado de Productores: Filas Tabulares en Desktop / Tarjetas en Móvil */}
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
                title="No se encontraron productores"
                description="No existen registros en el padrón que coincidan con los criterios de búsqueda o filtros seleccionados."
                actionLabel="Restablecer Filtros"
                onAction={() => {
                  setFilter('');
                  setSelectedCommunity('TODAS');
                  setStatusFilter('TODOS');
                }}
              />
            </Card>
          ) : isDesktop ? (
            /* TABLA PROFESIONAL DE ESCRITORIO */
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
                  {/* Encabezado de la Tabla */}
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
                      <Text style={[styles.th, { color: colors.textSecondary }]}>DNI / TITULAR</Text>
                    </View>
                    <View style={styles.colName}>
                      <Text style={[styles.th, { color: colors.textSecondary }]}>NOMBRE COMPLETO</Text>
                    </View>
                    <View style={styles.colGeo}>
                      <Text style={[styles.th, { color: colors.textSecondary }]}>COMUNIDAD Y SECTOR</Text>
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

                  {/* Filas Tabulares */}
                  {filteredList.map((prod, idx) => {
                    const isDonFortunato = prod.dni === '20000001' || prod.dni === '20000002';
                    const isInactive = prod.status === 'INACTIVO';

                    return (
                      <View
                        key={prod.dni}
                        style={[
                          styles.tableRow,
                          {
                            backgroundColor: idx % 2 === 1 ? colors.surfaceSubtle : colors.surface,
                            borderBottomColor: colors.border,
                          },
                          isInactive && { opacity: 0.82 },
                        ]}
                      >
                        {/* DNI */}
                        <View style={styles.colDni}>
                          <BadgeCheck size={14} color={colors.primary} strokeWidth={1.5} />
                          <Text style={[styles.dniText, { color: colors.primary }]}>{prod.dni}</Text>
                        </View>

                        {/* Titular */}
                        <View style={styles.colName}>
                          <View style={styles.nameCellRow}>
                            <UserAvatar
                              uri={isDonFortunato ? DON_FORTUNATO_AVATAR : null}
                              size={32}
                              role="productor"
                              name={prod.fullName}
                              showOnlinePip={false}
                            />
                            <View style={styles.nameMetaCol}>
                              <View style={styles.nameBadgeRow}>
                                <Text
                                  style={[
                                    styles.producerNameTable,
                                    { color: colors.text },
                                    isInactive && { color: colors.textMuted },
                                  ]}
                                  numberOfLines={1}
                                >
                                  {prod.fullName}
                                </Text>
                                {isDonFortunato && (
                                  <Badge size="sm" variant="success" label="MUESTRA N=14" />
                                )}
                              </View>
                              <Text style={[styles.registeredText, { color: colors.textMuted }]}>
                                Alta: {prod.createdAt ? prod.createdAt.substring(0, 10) : '2024-01-10'}
                              </Text>
                            </View>
                          </View>
                        </View>

                        {/* Comunidad y Sector */}
                        <View style={styles.colGeo}>
                          <View style={styles.geoTextRow}>
                            <MapPin size={12} color={colors.primary} strokeWidth={1.5} />
                            <Text style={[styles.geoTextPrimary, { color: colors.text }]} numberOfLines={1}>
                              {prod.community}
                            </Text>
                          </View>
                          <Text style={[styles.geoTextSector, { color: colors.textSecondary }]} numberOfLines={1}>
                            Sector: {prod.sector}
                          </Text>
                        </View>

                        {/* Parcelas */}
                        <View style={styles.colParcels}>
                          <View
                            style={[
                              styles.parcelsBadge,
                              {
                                backgroundColor: colors.surfaceSubtle,
                                borderColor: colors.border,
                              },
                            ]}
                          >
                            <LandPlot size={12} color={colors.primary} strokeWidth={1.5} />
                            <Text style={[styles.parcelsBadgeText, { color: colors.text }]}>
                              {prod.totalParcels} {prod.totalParcels === 1 ? 'predio' : 'predios'}
                            </Text>
                          </View>
                        </View>

                        {/* Teléfono */}
                        <View style={styles.colPhone}>
                          <Text style={[styles.phoneTableText, { color: colors.textSecondary }]}>
                            {prod.phone || 'Sin teléfono'}
                          </Text>
                        </View>

                        {/* Estado */}
                        <View style={styles.colStatus}>
                          <View
                            style={[
                              styles.statusBadgeBox,
                              {
                                backgroundColor: isInactive
                                  ? isDark
                                    ? 'rgba(239, 68, 68, 0.15)'
                                    : '#FEE2E2'
                                  : colors.primarySoft,
                                borderColor: isInactive ? colors.danger : colors.primary,
                              },
                            ]}
                          >
                            {isInactive ? (
                              <Ban size={11} color={colors.danger} strokeWidth={1.5} />
                            ) : (
                              <CheckCircle2 size={11} color={colors.primary} strokeWidth={1.5} />
                            )}
                            <Text
                              style={[
                                styles.statusBadgeLabel,
                                {
                                  color: isInactive ? colors.danger : colors.primary,
                                },
                              ]}
                            >
                              {isInactive ? 'INACTIVO' : 'HABILITADO'}
                            </Text>
                          </View>
                        </View>

                        {/* Acciones */}
                        <View style={styles.colActions}>
                          {/* Evaluar SPSS */}
                          <Pressable
                            style={({ pressed }) => [
                              styles.tableActionBtnSpss,
                              {
                                backgroundColor: pressed ? colors.primaryDark : colors.primary,
                              },
                            ]}
                            onPress={() => handleOpenAssessment(prod.id)}
                            accessibilityRole="button"
                            accessibilityLabel={`Evaluar a ${prod.fullName} en SPSS`}
                          >
                            <FlaskConical size={12} color="#FFFFFF" strokeWidth={1.5} />
                            <Text style={styles.tableActionBtnSpssText}>SPSS</Text>
                          </Pressable>

                          {/* Ver Parcelas */}
                          <Pressable
                            style={({ pressed }) => [
                              styles.tableActionBtnParcels,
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
                            <MapIcon size={12} color={colors.textSecondary} strokeWidth={1.5} />
                          </Pressable>

                          {/* Llamar */}
                          <Pressable
                            style={({ pressed }) => [
                              styles.tableActionBtnIcon,
                              {
                                backgroundColor: pressed ? colors.border : colors.surfaceSubtle,
                                borderColor: colors.border,
                                opacity: prod.phone ? 1 : 0.45,
                              },
                            ]}
                            onPress={() => handleCallProducer(prod)}
                            accessibilityRole="button"
                            accessibilityLabel={`Llamar a ${prod.fullName}`}
                          >
                            <Phone size={13} color={colors.primary} strokeWidth={1.5} />
                          </Pressable>

                          {/* Editar */}
                          <Pressable
                            style={({ pressed }) => [
                              styles.tableActionBtnIcon,
                              {
                                backgroundColor: pressed ? colors.border : colors.surfaceSubtle,
                                borderColor: colors.border,
                              },
                            ]}
                            onPress={() => handleOpenEdit(prod)}
                            accessibilityRole="button"
                            accessibilityLabel={`Editar datos de ${prod.fullName}`}
                          >
                            <Pencil size={13} color={colors.primary} strokeWidth={1.5} />
                          </Pressable>

                          {/* Habilitar / Deshabilitar */}
                          <Pressable
                            style={({ pressed }) => [
                              styles.tableActionBtnIcon,
                              {
                                backgroundColor: isInactive
                                  ? colors.primarySoft
                                  : isDark
                                  ? 'rgba(239, 68, 68, 0.15)'
                                  : '#FEE2E2',
                                borderColor: isInactive ? colors.primary : colors.danger,
                              },
                            ]}
                            onPress={() => handleToggleStatus(prod)}
                            accessibilityRole="button"
                            accessibilityLabel={isInactive ? 'Habilitar acceso' : 'Deshabilitar acceso'}
                          >
                            {isInactive ? (
                              <UserCheck size={13} color={colors.primary} strokeWidth={1.5} />
                            ) : (
                              <UserX size={13} color={colors.danger} strokeWidth={1.5} />
                            )}
                          </Pressable>

                          {/* Dar de baja */}
                          <Pressable
                            style={({ pressed }) => [
                              styles.tableActionBtnDanger,
                              {
                                backgroundColor: isDark
                                  ? 'rgba(239, 68, 68, 0.15)'
                                  : '#FEE2E2',
                                borderColor: colors.danger,
                              },
                            ]}
                            onPress={() => handleDeleteProducer(prod)}
                            accessibilityRole="button"
                            accessibilityLabel={`Dar de baja a ${prod.fullName}`}
                          >
                            <Trash2 size={13} color={colors.danger} strokeWidth={1.5} />
                          </Pressable>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </ScrollView>
            </Card>
          ) : (
            /* VISTA DE TARJETAS MÓVILES */
            <View style={styles.cardsListMobile}>
              {filteredList.map((prod) => {
                const isDonFortunato = prod.dni === '20000001' || prod.dni === '20000002';
                const isInactive = prod.status === 'INACTIVO';

                return (
                  <Card
                    key={prod.dni}
                    style={[
                      styles.producerCardMobile,
                      {
                        backgroundColor: colors.surface,
                        borderColor: isDonFortunato ? colors.primaryBorder : colors.border,
                      },
                      isInactive && { opacity: 0.85 },
                    ]}
                  >
                    {/* Header de Tarjeta */}
                    <View style={styles.cardHeaderMobile}>
                      <UserAvatar
                        uri={isDonFortunato ? DON_FORTUNATO_AVATAR : null}
                        size={40}
                        role="productor"
                        name={prod.fullName}
                        showOnlinePip={false}
                      />

                      <View style={styles.cardIdentityCol}>
                        <View style={styles.cardNameRow}>
                          <Text
                            style={[
                              styles.cardProducerName,
                              { color: colors.text },
                              isInactive && { color: colors.textMuted },
                            ]}
                            numberOfLines={1}
                          >
                            {prod.fullName}
                          </Text>
                          {isDonFortunato && (
                            <Badge size="sm" variant="success" label="N=14" />
                          )}
                        </View>

                        <View style={styles.cardMetaRow}>
                          <View style={styles.metaItem}>
                            <BadgeCheck size={12} color={colors.textMuted} strokeWidth={1.5} />
                            <Text style={[styles.metaItemText, { color: colors.textMuted }]}>
                              DNI {prod.dni}
                            </Text>
                          </View>
                          <Text style={[styles.metaDot, { color: colors.textMuted }]}>•</Text>
                          <View style={styles.metaItem}>
                            <Phone size={12} color={colors.textMuted} strokeWidth={1.5} />
                            <Text style={[styles.metaItemText, { color: colors.textMuted }]}>
                              {prod.phone || 'Sin fono'}
                            </Text>
                          </View>
                        </View>
                      </View>

                      {/* Pill de Estado */}
                      <View
                        style={[
                          styles.statusBadgeBox,
                          {
                            backgroundColor: isInactive
                              ? isDark
                                ? 'rgba(239, 68, 68, 0.15)'
                                : '#FEE2E2'
                              : colors.primarySoft,
                            borderColor: isInactive ? colors.danger : colors.primary,
                          },
                        ]}
                      >
                        {isInactive ? (
                          <Ban size={10} color={colors.danger} strokeWidth={1.5} />
                        ) : (
                          <CheckCircle2 size={10} color={colors.primary} strokeWidth={1.5} />
                        )}
                        <Text
                          style={[
                            styles.statusBadgeLabel,
                            {
                              color: isInactive ? colors.danger : colors.primary,
                            },
                          ]}
                        >
                          {isInactive ? 'INACTIVO' : 'ACTIVO'}
                        </Text>
                      </View>
                    </View>

                    {/* Franja Territorial */}
                    <View
                      style={[
                        styles.geoStrip,
                        {
                          backgroundColor: colors.surfaceSubtle,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <View style={styles.geoCol}>
                        <Text style={[styles.geoLabel, { color: colors.textMuted }]}>
                          COMUNIDAD
                        </Text>
                        <Text style={[styles.geoValue, { color: colors.text }]} numberOfLines={1}>
                          {prod.community}
                        </Text>
                      </View>

                      <View
                        style={[
                          styles.geoColBordered,
                          {
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        <Text style={[styles.geoLabel, { color: colors.textMuted }]}>
                          SECTOR
                        </Text>
                        <Text style={[styles.geoValue, { color: colors.text }]} numberOfLines={1}>
                          {prod.sector}
                        </Text>
                      </View>

                      <View style={styles.geoCol}>
                        <Text style={[styles.geoLabel, { color: colors.textMuted }]}>
                          PREDIOS
                        </Text>
                        <Text style={[styles.geoValue, { color: colors.text }]}>
                          {prod.totalParcels} {prod.totalParcels === 1 ? 'parcela' : 'parcelas'}
                        </Text>
                      </View>
                    </View>

                    {/* Acciones de la Tarjeta Móvil */}
                    <View
                      style={[
                        styles.cardActionsBarMobile,
                        {
                          borderTopColor: colors.border,
                        },
                      ]}
                    >
                      <View style={styles.actionsLeftMobile}>
                        <Button
                          title="SPSS"
                          variant="primary"
                          size="sm"
                          leftIcon={<FlaskConical size={12} color="#FFFFFF" strokeWidth={1.5} />}
                          onPress={() => handleOpenAssessment(prod.id)}
                        />
                        <Button
                          title="Parcelas"
                          variant="outline"
                          size="sm"
                          leftIcon={<MapIcon size={12} color={colors.textSecondary} strokeWidth={1.5} />}
                          onPress={() =>
                            router.push({
                              pathname: '/(admin)/parcels',
                              params: { producerId: prod.id },
                            } as any)
                          }
                        />
                      </View>

                      <View style={styles.actionsRightMobile}>
                        <Pressable
                          style={({ pressed }) => [
                            styles.tableActionBtnIcon,
                            {
                              backgroundColor: pressed ? colors.border : colors.surfaceSubtle,
                              borderColor: colors.border,
                              opacity: prod.phone ? 1 : 0.45,
                            },
                          ]}
                          onPress={() => handleCallProducer(prod)}
                        >
                          <Phone size={14} color={colors.primary} strokeWidth={1.5} />
                        </Pressable>

                        <Pressable
                          style={({ pressed }) => [
                            styles.tableActionBtnIcon,
                            {
                              backgroundColor: pressed ? colors.border : colors.surfaceSubtle,
                              borderColor: colors.border,
                            },
                          ]}
                          onPress={() => handleOpenEdit(prod)}
                        >
                          <Pencil size={14} color={colors.primary} strokeWidth={1.5} />
                        </Pressable>

                        <Pressable
                          style={({ pressed }) => [
                            styles.tableActionBtnIcon,
                            {
                              backgroundColor: isInactive
                                ? colors.primarySoft
                                : isDark
                                ? 'rgba(239, 68, 68, 0.15)'
                                : '#FEE2E2',
                              borderColor: isInactive ? colors.primary : colors.danger,
                            },
                          ]}
                          onPress={() => handleToggleStatus(prod)}
                        >
                          {isInactive ? (
                            <UserCheck size={14} color={colors.primary} strokeWidth={1.5} />
                          ) : (
                            <UserX size={14} color={colors.danger} strokeWidth={1.5} />
                          )}
                        </Pressable>

                        <Pressable
                          style={({ pressed }) => [
                            styles.tableActionBtnDanger,
                            {
                              backgroundColor: isDark
                                ? 'rgba(239, 68, 68, 0.15)'
                                : '#FEE2E2',
                              borderColor: colors.danger,
                            },
                          ]}
                          onPress={() => handleDeleteProducer(prod)}
                        >
                          <Trash2 size={14} color={colors.danger} strokeWidth={1.5} />
                        </Pressable>
                      </View>
                    </View>
                  </Card>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Modal de Alta y Edición de Productor */}
      <ProducerFormModal
        visible={isFormModalVisible}
        onClose={() => setIsFormModalVisible(false)}
        producerToEdit={selectedProducerForEdit}
      />

      {/* Modal de Evaluación Científica SPSS */}
      <AssessmentModal
        visible={isAssessmentModalVisible}
        onClose={() => setIsAssessmentModalVisible(false)}
        defaultProducerId={selectedProducerForAssessment}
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
    padding: Spacing.sm + 4,
    alignItems: 'center',
    paddingBottom: 40,
  },
  contentDesktop: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: 60,
  },
  mainWrapper: {
    width: '100%',
    maxWidth: 1120,
    gap: Spacing.sm + 4,
  },
  mainWrapperDesktop: {
    maxWidth: 1260,
  },

  // Bento Grid
  bentoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    width: '100%',
  },
  bentoGridDesktop: {
    flexWrap: 'nowrap',
  },
  bentoCard: {
    flex: 1,
    minWidth: 150,
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.sm + 4,
    ...Shadows.tactile1,
  },
  bentoCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  bentoLabel: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  bentoIconWrapper: {
    width: 28,
    height: 28,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bentoValue: {
    fontSize: 20,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    lineHeight: 24,
  },
  bentoSubtext: {
    fontSize: 10,
    fontFamily: Fonts.body,
    fontWeight: '500',
    marginTop: 2,
  },

  // Barra de Búsqueda y Filtros
  filterSection: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.sm + 2,
    gap: Spacing.sm,
    ...Shadows.tactile1,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 42,
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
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
  filtersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    paddingTop: 2,
  },
  statusGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.sm,
    borderWidth: 1,
    minHeight: 32,
  },
  statusChipText: {
    fontSize: 11,
    fontFamily: Fonts.body,
  },
  resultCounter: {
    paddingHorizontal: 4,
  },
  resultCounterText: {
    fontSize: 11,
    fontFamily: Fonts.body,
  },
  resultCounterBold: {
    fontWeight: '700',
    fontFamily: Fonts.body,
  },
  communityChipsContainer: {
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 2,
  },
  communityChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.sm,
    borderWidth: 1,
    minHeight: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  communityChipText: {
    fontSize: 11,
    fontFamily: Fonts.body,
  },

  // Tabla de Escritorio
  tableCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
    padding: 0,
    ...Shadows.tactile1,
  },
  tableScrollContainer: {
    minWidth: '100%',
  },
  tableInner: {
    minWidth: 1040,
    width: '100%',
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 1.5,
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
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  colDni: {
    width: 120,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dniText: {
    fontSize: 12,
    fontFamily: Fonts.mono,
    fontWeight: '700',
  },
  colName: {
    flex: 1,
    minWidth: 260,
    justifyContent: 'center',
    paddingRight: Spacing.sm,
  },
  nameCellRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  nameMetaCol: {
    flex: 1,
    gap: 2,
  },
  nameBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  producerNameTable: {
    fontSize: 13,
    fontFamily: Fonts.heading,
    fontWeight: '800',
  },
  registeredText: {
    fontSize: 10,
    fontFamily: Fonts.body,
  },
  colGeo: {
    width: 180,
    justifyContent: 'center',
    gap: 2,
  },
  geoTextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  geoTextPrimary: {
    fontSize: 12,
    fontFamily: Fonts.body,
    fontWeight: '700',
  },
  geoTextSector: {
    fontSize: 10,
    fontFamily: Fonts.body,
  },
  colParcels: {
    width: 120,
    justifyContent: 'center',
  },
  parcelsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.xs,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  parcelsBadgeText: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    fontWeight: '700',
  },
  colPhone: {
    width: 120,
    justifyContent: 'center',
  },
  phoneTableText: {
    fontSize: 12,
    fontFamily: Fonts.body,
  },
  colStatus: {
    width: 110,
    justifyContent: 'center',
  },
  statusBadgeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: Radius.xs,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  statusBadgeLabel: {
    fontSize: 9,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  colActions: {
    width: 220,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 5,
  },
  tableActionBtnSpss: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: Radius.xs,
    minHeight: 30,
  },
  tableActionBtnSpssText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '800',
  },
  tableActionBtnParcels: {
    width: 30,
    height: 30,
    borderRadius: Radius.xs,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tableActionBtnIcon: {
    width: 30,
    height: 30,
    borderRadius: Radius.xs,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tableActionBtnDanger: {
    width: 30,
    height: 30,
    borderRadius: Radius.xs,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Tarjetas Móviles
  cardsListMobile: {
    gap: Spacing.sm,
    width: '100%',
  },
  producerCardMobile: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.sm + 4,
    gap: Spacing.sm,
    ...Shadows.tactile1,
  },
  cardHeaderMobile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  cardIdentityCol: {
    flex: 1,
    gap: 2,
  },
  cardNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardProducerName: {
    fontSize: 14,
    fontFamily: Fonts.heading,
    fontWeight: '800',
  },
  cardMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  metaItemText: {
    fontSize: 11,
    fontFamily: Fonts.body,
  },
  metaDot: {
    fontSize: 10,
    marginHorizontal: 1,
  },
  geoStrip: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  geoCol: {
    flex: 1,
    gap: 1,
  },
  geoColBordered: {
    flex: 1,
    gap: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    paddingHorizontal: 6,
  },
  geoLabel: {
    fontSize: 8,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  geoValue: {
    fontSize: 11,
    fontFamily: Fonts.body,
    fontWeight: '700',
  },
  cardActionsBarMobile: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
    borderTopWidth: 1,
  },
  actionsLeftMobile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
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
    padding: Spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: Spacing.md,
    ...Shadows.tactile1,
  },
});
