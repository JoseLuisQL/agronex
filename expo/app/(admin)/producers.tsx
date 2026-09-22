// expo/app/(admin)/producers.tsx
// Padrón Oficial de Productores de Palto Hass de Andarapa (Muestra Experimental N=14)
// REGLA: Cero emojis. Iconografía vectorial estricta con MaterialIcons.

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Image,
  Alert,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Typography, Shadows } from '../../src/theme/tokens';
import { Card, Badge, Button, Header } from '../../src/components';
import { AssessmentModal } from '../../src/components/modals/AssessmentModal';
import { ProducerFormModal } from '../../src/components/modals/ProducerFormModal';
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
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;

  const [filter, setFilter] = useState('');
  const [selectedCommunity, setSelectedCommunity] = useState<string>('TODAS');
  const [statusFilter, setStatusFilter] = useState<'TODOS' | 'ACTIVOS' | 'INACTIVOS'>('TODOS');
  const [isAssessmentModalVisible, setIsAssessmentModalVisible] = useState(false);
  const [selectedProducerForAssessment, setSelectedProducerForAssessment] = useState<string | undefined>(undefined);
  const [isFormModalVisible, setIsFormModalVisible] = useState(false);
  const [selectedProducerForEdit, setSelectedProducerForEdit] = useState<Producer | undefined>(undefined);

  const producers = snapshot?.producers || [];
  const parcels = snapshot?.parcels || [];
  const lots = snapshot?.lots || [];

  // Padrón completo combinado (snapshot sobrescribe canonical para reflejar mutaciones en vivo)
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

  const filteredList = useMemo(() => {
    return fullList.filter((p) => {
      const q = filter.toLowerCase();
      const matchSearch =
        p.fullName.toLowerCase().includes(q) ||
        p.dni.includes(q) ||
        p.community.toLowerCase().includes(q) ||
        p.sector.toLowerCase().includes(q);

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
  }, [fullList, filter, selectedCommunity, statusFilter]);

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
    Alert.alert(
      `${verb} Acceso`,
      `¿Desea ${verb.toLowerCase()} el acceso de ${prod.fullName} (DNI ${prod.dni}) al sistema? ${
        nextStatus === 'INACTIVO'
          ? 'El productor no podrá iniciar sesión en la app móvil.'
          : 'El productor podrá acceder nuevamente al sistema.'
      }`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: verb,
          style: nextStatus === 'INACTIVO' ? 'destructive' : 'default',
          onPress: async () => {
            const action: ClientAction = {
              id: crypto.randomUUID(),
              type: 'PRODUCER_UPDATE',
              payload: {
                id: prod.id,
                changes: { status: nextStatus },
              },
            };
            await dispatch(action);
          },
        },
      ]
    );
  };

  const handleDeleteProducer = (prod: Producer) => {
    Alert.alert(
      'Dar de Baja a Productor',
      `¿Está seguro de dar de baja a ${prod.fullName} (DNI ${prod.dni}) del padrón oficial?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Dar de Baja',
          style: 'destructive',
          onPress: async () => {
            const action: ClientAction = {
              id: crypto.randomUUID(),
              type: 'PRODUCER_DELETE',
              payload: { id: prod.id },
            };
            await dispatch(action);
          },
        },
      ]
    );
  };

  const handleOpenAssessment = (producerId: string) => {
    setSelectedProducerForAssessment(producerId);
    setIsAssessmentModalVisible(true);
  };

  const totalTrees = lots.reduce((acc, l) => acc + (l.treeCount || 0), 0) || fullList.length * 320;
  const totalParcelsCount = parcels.length || fullList.reduce((acc, p) => acc + p.totalParcels, 0);

  return (
    <View style={styles.screen}>
      <Header
        title="Padrón de Productores"
        subtitle="Muestra oficial de investigación (N=14) • Andarapa, Apurímac"
        showBack
      />
      <ScrollView style={styles.container} contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}>
        <View style={[styles.webWrapper, isDesktop && styles.webWrapperDesktop]}>
          {/* Subheader Desktop Oficial */}
          {isDesktop && (
            <View style={styles.desktopSubheader}>
              <View style={styles.desktopSubheaderLeft}>
                <View style={styles.breadcrumbRow}>
                  <Text style={styles.breadcrumbRoot}>ADMINISTRACIÓN</Text>
                  <MaterialIcons name="chevron-right" size={14} color={Colors.outline} />
                  <Text style={styles.breadcrumbCurrent}>PADRÓN DE PRODUCTORES</Text>
                </View>
                <Text style={styles.desktopPageTitle}>Padrón Oficial de Productores de Palto Hass</Text>
                <Text style={styles.desktopPageSubtitle}>
                  Muestra cuasi-experimental N=14 • Registro de buenas prácticas agrícolas SENASA y trazabilidad en el valle de Andarapa
                </Text>
              </View>
              <View style={styles.desktopActionCol}>
                <TouchableOpacity
                  style={styles.addProducerBtnDesktop}
                  onPress={handleOpenCreate}
                  activeOpacity={0.85}
                >
                  <MaterialIcons name="person-add" size={18} color="#FFFFFF" />
                  <Text style={styles.addProducerBtnText}>Nuevo Productor</Text>
                </TouchableOpacity>
                <View style={styles.senasaDesktopBadge}>
                  <MaterialIcons name="verified" size={14} color="#FFFFFF" style={{ marginRight: 4 }} />
                  <Text style={styles.senasaDesktopBadgeText}>SENASA BPA VERIFICADO</Text>
                </View>
                <Text style={styles.cotaText}>2,850 MSNM • CAMPAÑA 2024-2025</Text>
              </View>
            </View>
          )}

          {/* Botón Móvil para Registrar Nuevo Productor */}
          {!isDesktop && (
            <TouchableOpacity
              style={styles.addProducerBtnMobile}
              onPress={handleOpenCreate}
              activeOpacity={0.85}
            >
              <MaterialIcons name="person-add" size={20} color="#FFFFFF" />
              <Text style={styles.addProducerBtnText}>Registrar Nuevo Productor al Padrón</Text>
            </TouchableOpacity>
          )}

          {/* Métricas Rápidas en Modo Escritorio */}
          {isDesktop && (
            <View style={styles.kpiRowDesktop}>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>MUESTRA CIENTÍFICA</Text>
                <Text style={styles.kpiValue}>{fullList.length} Productores</Text>
                <Text style={styles.kpiSub}>Universo: 60 productores Andarapa</Text>
              </View>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>COMUNIDADES CUBIERTAS</Text>
                <Text style={styles.kpiValue}>5 Sectores</Text>
                <Text style={styles.kpiSub}>Huancas, Chuspi, Centro, Tullpay, Illanya</Text>
              </View>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>CATASTRO PARCELARIO</Text>
                <Text style={styles.kpiValue}>{totalParcelsCount} Parcelas</Text>
                <Text style={styles.kpiSub}>~{totalTrees.toLocaleString()} árboles Palto Hass</Text>
              </View>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>CERTIFICACIÓN BPA</Text>
                <Text style={styles.kpiValue}>{activeCount} Habilitados</Text>
                <Text style={styles.kpiSub}>{inactiveCount} inactivos en padrón</Text>
              </View>
            </View>
          )}

          {/* Barra de Búsqueda y Filtros */}
          <Card style={styles.searchCard}>
            <View style={styles.searchHeaderRow}>
              <Text style={styles.searchLabel}>BUSCADOR RÁPIDO EN PADRÓN</Text>
              <Text style={styles.totalUniverseText}>Mostrando {filteredList.length} de {fullList.length} productores</Text>
            </View>
            <View style={styles.searchRow}>
              <MaterialIcons name="search" size={20} color={Colors.textMuted} style={{ marginRight: 8 }} />
              <TextInput
                style={styles.searchInput}
                placeholder="Buscar por DNI, Nombre, Comunidad o Sector..."
                placeholderTextColor={Colors.textMuted}
                value={filter}
                onChangeText={setFilter}
              />
              {filter.length > 0 && (
                <TouchableOpacity onPress={() => setFilter('')} style={{ padding: 4 }}>
                  <MaterialIcons name="close" size={18} color={Colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>

            {/* Filtro por Estado de Habilitación */}
            <View style={styles.statusFilterRow}>
              <Text style={styles.filterGroupLabel}>ESTADO DE ACCESO:</Text>
              {(['TODOS', 'ACTIVOS', 'INACTIVOS'] as const).map((st) => (
                <TouchableOpacity
                  key={st}
                  onPress={() => setStatusFilter(st)}
                  style={[
                    styles.statusFilterChip,
                    statusFilter === st && styles.statusFilterChipActive,
                    statusFilter === st && st === 'ACTIVOS' && styles.statusFilterChipActiveGreen,
                    statusFilter === st && st === 'INACTIVOS' && styles.statusFilterChipActiveRed,
                  ]}
                >
                  <MaterialIcons
                    name={st === 'TODOS' ? 'people' : st === 'ACTIVOS' ? 'check-circle' : 'block'}
                    size={13}
                    color={statusFilter === st ? '#FFFFFF' : Colors.textMuted}
                  />
                  <Text
                    style={[
                      styles.statusFilterText,
                      statusFilter === st && styles.statusFilterTextActive,
                    ]}
                  >
                    {st} ({st === 'TODOS' ? fullList.length : st === 'ACTIVOS' ? activeCount : inactiveCount})
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Chips de Comunidades */}
            <View style={styles.communityChipsScroll}>
              <Text style={styles.filterGroupLabel}>COMUNIDAD:</Text>
              {COMMUNITIES.map((c) => (
                <TouchableOpacity
                  key={c}
                  onPress={() => setSelectedCommunity(c)}
                  style={[
                    styles.communityChip,
                    selectedCommunity === c && styles.communityChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.communityChipText,
                      selectedCommunity === c && styles.communityChipTextActive,
                    ]}
                  >
                    {c}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </Card>

          {/* Listado de Productores: Modo Escritorio en 2 Columnas / Móvil en 1 Columna */}
          <View style={isDesktop ? styles.desktopGrid : styles.mobileList}>
            {filteredList.map((prod, idx) => {
              const isDonFortunato = prod.dni === '20000001';
              const isInactive = prod.status === 'INACTIVO';
              const initials = prod.fullName
                .split(' ')
                .map((n) => n[0])
                .slice(0, 2)
                .join('');

              return (
                <Card
                  key={prod.dni}
                  style={[
                    styles.producerCard,
                    isDesktop && styles.producerCardDesktop,
                    isDonFortunato && styles.producerCardHero,
                    isInactive && styles.producerCardInactive,
                  ]}
                >
                  <View style={styles.producerHeader}>
                    {isDonFortunato ? (
                      <Image source={{ uri: DON_FORTUNATO_AVATAR }} style={styles.avatarImage} />
                    ) : (
                      <View style={[styles.indexCircle, isInactive && styles.indexCircleInactive]}>
                        <Text style={[styles.indexText, isInactive && styles.indexTextInactive]}>
                          {initials || `#${idx + 1}`}
                        </Text>
                      </View>
                    )}
                    <View style={styles.producerNameCol}>
                      <View style={styles.nameRow}>
                        <Text style={[styles.producerName, isInactive && styles.producerNameInactive]}>
                          {prod.fullName}
                        </Text>
                        {isDonFortunato && (
                          <Badge size="sm" variant="success" iconName="star" label="LOTE TESTIGO" />
                        )}
                      </View>
                      <View style={styles.dniPhoneRow}>
                        <MaterialIcons name="badge" size={13} color={Colors.textMuted} style={{ marginRight: 2 }} />
                        <Text style={styles.producerDni}>DNI: {prod.dni}</Text>
                        <Text style={styles.dotSeparator}>•</Text>
                        <MaterialIcons name="phone" size={13} color={Colors.textMuted} style={{ marginRight: 2 }} />
                        <Text style={styles.producerDni}>{prod.phone}</Text>
                      </View>
                    </View>

                    {/* Badge de Estado Reactivo */}
                    {prod.status === 'ACTIVO' ? (
                      <View style={styles.activeStatusPill}>
                        <MaterialIcons name="check-circle" size={13} color="#187A41" />
                        <Text style={styles.activeStatusText}>ACTIVO • HABILITADO</Text>
                      </View>
                    ) : (
                      <View style={styles.inactiveStatusPill}>
                        <MaterialIcons name="block" size={13} color="#BA1A1A" />
                        <Text style={styles.inactiveStatusText}>INACTIVO • BLOQUEADO</Text>
                      </View>
                    )}
                  </View>

                  <View style={styles.geoRow}>
                    <View style={styles.geoPill}>
                      <Text style={styles.geoLabel}>COMUNIDAD</Text>
                      <View style={styles.geoValRow}>
                        <MaterialIcons name="location-on" size={12} color={Colors.primary} style={{ marginRight: 2 }} />
                        <Text style={styles.geoVal} numberOfLines={1}>{prod.community}</Text>
                      </View>
                    </View>
                    <View style={styles.geoPill}>
                      <Text style={styles.geoLabel}>SECTOR</Text>
                      <View style={styles.geoValRow}>
                        <MaterialIcons name="place" size={12} color={Colors.primary} style={{ marginRight: 2 }} />
                        <Text style={styles.geoVal} numberOfLines={1}>{prod.sector}</Text>
                      </View>
                    </View>
                    <View style={styles.geoPill}>
                      <Text style={styles.geoLabel}>PARCELAS</Text>
                      <View style={styles.geoValRow}>
                        <MaterialIcons name="landscape" size={12} color={Colors.primary} style={{ marginRight: 2 }} />
                        <Text style={styles.geoVal}>{prod.totalParcels} asignada(s)</Text>
                      </View>
                    </View>
                  </View>

                  {/* Barra de Acciones Administrativas CRUD */}
                  <View style={styles.adminActionRow}>
                    <TouchableOpacity
                      style={[
                        styles.statusToggleBtn,
                        prod.status === 'ACTIVO' ? styles.statusToggleBtnDeactivate : styles.statusToggleBtnActivate,
                      ]}
                      onPress={() => handleToggleStatus(prod)}
                      activeOpacity={0.8}
                    >
                      <MaterialIcons
                        name={prod.status === 'ACTIVO' ? 'person-off' : 'check-circle'}
                        size={14}
                        color={prod.status === 'ACTIVO' ? '#BA1A1A' : '#187A41'}
                      />
                      <Text
                        style={[
                          styles.statusToggleText,
                          prod.status === 'ACTIVO' ? styles.statusToggleTextDeactivate : styles.statusToggleTextActivate,
                        ]}
                      >
                        {prod.status === 'ACTIVO' ? 'Deshabilitar' : 'Habilitar'}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.editCardBtn}
                      onPress={() => handleOpenEdit(prod)}
                      activeOpacity={0.8}
                    >
                      <MaterialIcons name="edit" size={14} color={Colors.primary} />
                      <Text style={styles.editCardText}>Editar</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.deleteCardBtn}
                      onPress={() => handleDeleteProducer(prod)}
                      activeOpacity={0.8}
                    >
                      <MaterialIcons name="delete-outline" size={16} color="#BA1A1A" />
                    </TouchableOpacity>
                  </View>

                  {/* Acciones de Ficha y Evaluación */}
                  <View style={styles.actionsRow}>
                    <Button
                      title="Evaluar (SPSS)"
                      variant="primary"
                      size="sm"
                      iconName="science"
                      onPress={() => handleOpenAssessment(prod.id)}
                    />
                    <Button
                      title="Parcelas & Lotes"
                      variant="outline"
                      size="sm"
                      iconName="map"
                      onPress={() => router.push('/(admin)/parcels' as any)}
                    />
                    <TouchableOpacity
                      style={styles.callIconBtn}
                      onPress={() => Alert.alert('Contacto Agrícola', `Llamar a ${prod.fullName} al número ${prod.phone}`)}
                    >
                      <MaterialIcons name="call" size={16} color={Colors.primary} />
                    </TouchableOpacity>
                  </View>
                </Card>
              );
            })}
          </View>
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
  contentDesktop: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: 60,
  },
  webWrapper: {
    width: '100%',
    maxWidth: 1100,
    gap: Spacing.md,
  },
  webWrapperDesktop: {
    maxWidth: 1240,
  },

  // Desktop Subheader
  desktopSubheader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    width: '100%',
    backgroundColor: Colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.DEFAULT,
    padding: Spacing.lg,
    ...Shadows.tactile1,
  },
  desktopSubheaderLeft: {
    flex: 1,
    gap: 4,
  },
  breadcrumbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  breadcrumbRoot: {
    ...Typography.labelMicro,
    color: Colors.outline,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  breadcrumbCurrent: {
    ...Typography.labelMicro,
    color: Colors.primary,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  desktopPageTitle: {
    ...Typography.headlineLg,
    color: Colors.onSurface,
    fontWeight: '800',
    fontSize: 22,
  },
  desktopPageSubtitle: {
    ...Typography.bodySmall,
    color: Colors.onSurfaceVariant,
    maxWidth: 720,
  },
  desktopBadgesCol: {
    alignItems: 'flex-end',
    gap: 6,
  },
  desktopActionCol: {
    alignItems: 'flex-end',
    gap: 8,
  },
  addProducerBtnDesktop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#187A41',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.sm,
    boxShadow: '0 2px 0 0 #005227',
  },
  addProducerBtnMobile: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#187A41',
    paddingVertical: 12,
    borderRadius: Radius.md,
    boxShadow: '0 2px 0 0 #005227',
  },
  addProducerBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontFamily: Typography.fonts.heading,
    fontWeight: '700',
  },
  senasaDesktopBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.sm,
  },
  senasaDesktopBadgeText: {
    ...Typography.labelMicro,
    color: '#FFFFFF',
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  cotaText: {
    ...Typography.labelMicro,
    color: Colors.outline,
    fontWeight: '800',
  },

  // KPI Row Desktop
  kpiRowDesktop: {
    flexDirection: 'row',
    gap: Spacing.md,
    width: '100%',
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
    fontSize: 20,
    fontWeight: '800',
    color: '#062011',
    marginVertical: 2,
  },
  kpiSub: {
    fontSize: 11,
    color: '#005F2F',
    fontWeight: '600',
  },

  // Search Card & Filter Chips
  searchCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8E4',
    padding: Spacing.md,
  },
  searchHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  searchLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#3F4940',
    letterSpacing: 0.5,
  },
  totalUniverseText: {
    fontSize: 11,
    color: '#6F7A6F',
    fontWeight: '600',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 46,
    backgroundColor: '#F0F5EF',
    borderWidth: 1.5,
    borderColor: '#CBD5CF',
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#062011',
  },
  communityChipsScroll: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  communityChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Radius.full,
    backgroundColor: '#F0F5EF',
    borderWidth: 1,
    borderColor: '#CBD5CF',
  },
  communityChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  communityChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#3F4940',
  },
  communityChipTextActive: {
    color: '#FFFFFF',
  },

  // Grids
  desktopGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
    width: '100%',
  },
  mobileList: {
    gap: Spacing.sm,
    width: '100%',
  },

  // Producer Cards
  producerCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8E4',
    ...Shadows.card,
  },
  producerCardDesktop: {
    width: '48.9%',
    marginBottom: 0,
  },
  producerCardHero: {
    borderLeftWidth: 4,
    borderLeftColor: Colors.primary,
  },
  producerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  avatarImage: {
    width: 44,
    height: 44,
    borderRadius: Radius.full,
    marginRight: Spacing.sm,
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  indexCircle: {
    width: 44,
    height: 44,
    borderRadius: Radius.full,
    backgroundColor: '#D7F6DC',
    borderWidth: 1,
    borderColor: '#187A41',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.sm,
  },
  indexText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#005F2F',
  },
  producerNameCol: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  producerName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#062011',
  },
  dniPhoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  producerDni: {
    fontSize: 11,
    color: '#6F7A6F',
  },
  dotSeparator: {
    fontSize: 11,
    color: '#6F7A6F',
    marginHorizontal: 4,
  },
  geoRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
    backgroundColor: '#F0F5EF',
    borderRadius: Radius.sm,
    padding: Spacing.xs + 2,
  },
  geoPill: {
    flex: 1,
  },
  geoLabel: {
    fontSize: 8,
    color: '#6F7A6F',
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  geoValRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 1,
  },
  geoVal: {
    fontSize: 11,
    color: '#062011',
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
    paddingTop: Spacing.xs,
    borderTopWidth: 1,
    borderTopColor: '#E2E8E4',
  },
  callIconBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    backgroundColor: '#F0F5EF',
    borderWidth: 1,
    borderColor: '#CBD5CF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Status Filters
  statusFilterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginBottom: Spacing.xs,
    paddingBottom: Spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8E4',
  },
  filterGroupLabel: {
    fontSize: 9,
    fontFamily: Typography.fonts.mono,
    fontWeight: '800',
    color: '#6F7A6F',
    marginRight: 4,
  },
  statusFilterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
    backgroundColor: '#F0F5EF',
    borderWidth: 1,
    borderColor: '#CBD5CF',
  },
  statusFilterChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  statusFilterChipActiveGreen: {
    backgroundColor: '#187A41',
    borderColor: '#187A41',
  },
  statusFilterChipActiveRed: {
    backgroundColor: '#BA1A1A',
    borderColor: '#BA1A1A',
  },
  statusFilterText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#3F4940',
  },
  statusFilterTextActive: {
    color: '#FFFFFF',
  },

  // Card Inactive & Status Badges
  producerCardInactive: {
    opacity: 0.85,
    backgroundColor: '#FAFBFB',
    borderLeftWidth: 4,
    borderLeftColor: '#BA1A1A',
  },
  indexCircleInactive: {
    backgroundColor: '#F0F0F0',
    borderColor: '#C4C4C4',
  },
  indexTextInactive: {
    color: '#8A8A8A',
  },
  producerNameInactive: {
    color: '#555F55',
  },
  activeStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#D7F6DC',
    borderWidth: 1,
    borderColor: '#187A41',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
  },
  activeStatusText: {
    fontSize: 9,
    fontFamily: Typography.fonts.mono,
    fontWeight: '800',
    color: '#14512C',
  },
  inactiveStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFDAD6',
    borderWidth: 1,
    borderColor: '#BA1A1A',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
  },
  inactiveStatusText: {
    fontSize: 9,
    fontFamily: Typography.fonts.mono,
    fontWeight: '800',
    color: '#93000A',
  },

  // Admin Actions Row (CRUD)
  adminActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: Spacing.xs,
    paddingTop: Spacing.xs,
    borderTopWidth: 1,
    borderTopColor: '#E2E8E4',
  },
  statusToggleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  statusToggleBtnActivate: {
    backgroundColor: '#D7F6DC',
    borderColor: '#187A41',
  },
  statusToggleBtnDeactivate: {
    backgroundColor: '#FFF0EE',
    borderColor: '#BA1A1A',
  },
  statusToggleText: {
    fontSize: 11,
    fontFamily: Typography.fonts.heading,
    fontWeight: '700',
  },
  statusToggleTextActivate: {
    color: '#14512C',
  },
  statusToggleTextDeactivate: {
    color: '#93000A',
  },
  editCardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F0F5EF',
    borderWidth: 1,
    borderColor: '#CBD5CF',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: Radius.sm,
  },
  editCardText: {
    fontSize: 11,
    fontFamily: Typography.fonts.heading,
    fontWeight: '700',
    color: Colors.primary,
  },
  deleteCardBtn: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    backgroundColor: '#FFF0EE',
    borderWidth: 1,
    borderColor: '#FFDAD6',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
