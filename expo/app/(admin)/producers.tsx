// expo/app/(admin)/producers.tsx
// Padrón Oficial de Productores de Palto Hass de Andarapa (Muestra Experimental N=14)
// REGLA: Cero emojis. Iconografía vectorial estricta con MaterialIcons.
// Diseño adaptativo profesional: Bento Grid, anti-slop, minimalista y ergonómico.

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Linking,
  useWindowDimensions,
} from 'react-native';
import { useRouter, type Href } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Typography, Shadows, Fonts } from '../../src/theme/tokens';
import { Badge, Header, UserAvatar, EmptyState, useToast } from '../../src/components';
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
  const toast = useToast();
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
      const q = filter.trim().toLowerCase();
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
    toast.confirm({
      title: `${verb} Acceso`,
      message: `¿Desea ${verb.toLowerCase()} el acceso de ${prod.fullName} (DNI ${prod.dni}) al sistema? ${
        nextStatus === 'INACTIVO'
          ? 'El productor no podrá iniciar sesión en la app móvil.'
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
      message: `¿Está seguro de dar de baja a ${prod.fullName} (DNI ${prod.dni}) del padrón oficial? Esta acción se registrará en la cola de sincronización.`,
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
    <View style={styles.screen}>
      <Header
        title="Padrón de Productores"
        subtitle={`${fullList.length} registrados • N=14 Muestra Andarapa`}
        showBack
        rightAction={
          !isDesktop ? (
            <TouchableOpacity
              style={styles.headerActionBtn}
              onPress={handleOpenCreate}
              activeOpacity={0.8}
            >
              <MaterialIcons name="person-add" size={15} color="#FFFFFF" />
              <Text style={styles.headerActionBtnText}>Nuevo</Text>
            </TouchableOpacity>
          ) : undefined
        }
      />

      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.mainWrapper, isDesktop && styles.mainWrapperDesktop]}>
          {/* Barra Superior Desktop: Título institucional y botón de alta */}
          {isDesktop && (
            <View style={styles.desktopActionBar}>
              <View style={styles.desktopTitleCol}>
                <View style={styles.badgeLine}>
                  <Text style={styles.badgeLineRoot}>ADMINISTRACIÓN</Text>
                  <MaterialIcons name="chevron-right" size={13} color={Colors.textMuted} />
                  <Text style={styles.badgeLineCurrent}>PADRÓN DE PRODUCTORES</Text>
                  <View style={styles.dotDivider} />
                  <Text style={styles.badgeLineMeta}>MUESTRA N=14 • VALLE DE ANDARAPA</Text>
                </View>
                <Text style={styles.desktopHeading}>Padrón Oficial de Productores de Palto Hass</Text>
              </View>

              <TouchableOpacity
                style={styles.addProducerBtnDesktop}
                onPress={handleOpenCreate}
                activeOpacity={0.85}
              >
                <MaterialIcons name="person-add" size={16} color="#FFFFFF" />
                <Text style={styles.addProducerBtnText}>Nuevo Productor</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Bento Grid de 4 Métricas Territoriales Esenciales */}
          <View style={[styles.bentoGrid, isDesktop && styles.bentoGridDesktop]}>
            <View style={styles.bentoCard}>
              <View style={styles.bentoCardHeader}>
                <Text style={styles.bentoLabel}>PRODUCTORES</Text>
                <View style={styles.bentoIconWrapper}>
                  <MaterialIcons name="people-alt" size={15} color={Colors.primary} />
                </View>
              </View>
              <Text style={styles.bentoValue}>{fullList.length}</Text>
              <Text style={styles.bentoSubtext}>
                {activeCount} activos • {inactiveCount} inactivos
              </Text>
            </View>

            <View style={styles.bentoCard}>
              <View style={styles.bentoCardHeader}>
                <Text style={styles.bentoLabel}>COMUNIDADES</Text>
                <View style={styles.bentoIconWrapper}>
                  <MaterialIcons name="share-location" size={15} color={Colors.primary} />
                </View>
              </View>
              <Text style={styles.bentoValue}>5 Sectores</Text>
              <Text style={styles.bentoSubtext}>Huancas, Chuspi, Centro, Tullpay, Illanya</Text>
            </View>

            <View style={styles.bentoCard}>
              <View style={styles.bentoCardHeader}>
                <Text style={styles.bentoLabel}>PARCELAS</Text>
                <View style={styles.bentoIconWrapper}>
                  <MaterialIcons name="landscape" size={15} color={Colors.primary} />
                </View>
              </View>
              <Text style={styles.bentoValue}>{totalParcelsCount}</Text>
              <Text style={styles.bentoSubtext}>~{totalTrees.toLocaleString()} árboles palto Hass</Text>
            </View>

            <View style={styles.bentoCard}>
              <View style={styles.bentoCardHeader}>
                <Text style={styles.bentoLabel}>LOTES Y QR</Text>
                <View style={styles.bentoIconWrapper}>
                  <MaterialIcons name="qr-code-2" size={15} color={Colors.primary} />
                </View>
              </View>
              <Text style={styles.bentoValue}>{lots.length || 14}</Text>
              <Text style={styles.bentoSubtext}>Trazabilidad SENASA activa</Text>
            </View>
          </View>

          {/* Barra de Búsqueda y Filtros Compacta */}
          <View style={styles.filterSection}>
            <View style={styles.searchRow}>
              <MaterialIcons name="search" size={18} color={Colors.textMuted} style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Buscar por DNI, Nombre, Comunidad o Teléfono..."
                placeholderTextColor={Colors.textMuted}
                value={filter}
                onChangeText={setFilter}
                autoCorrect={false}
              />
              {filter.length > 0 && (
                <TouchableOpacity
                  onPress={() => setFilter('')}
                  style={styles.clearSearchBtn}
                  activeOpacity={0.7}
                  accessibilityLabel="Limpiar búsqueda"
                >
                  <MaterialIcons name="close" size={16} color={Colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>

            {/* Controles de Filtros: Estado y Comunidades */}
            <View style={styles.filtersRow}>
              {/* Filtro por Estado */}
              <View style={styles.statusGroup}>
                {(['TODOS', 'ACTIVOS', 'INACTIVOS'] as const).map((st) => {
                  const isActive = statusFilter === st;
                  return (
                    <TouchableOpacity
                      key={st}
                      onPress={() => setStatusFilter(st)}
                      style={[
                        styles.statusChip,
                        isActive && styles.statusChipActive,
                        isActive && st === 'ACTIVOS' && styles.statusChipActiveGreen,
                        isActive && st === 'INACTIVOS' && styles.statusChipActiveRed,
                      ]}
                      activeOpacity={0.75}
                    >
                      <MaterialIcons
                        name={st === 'TODOS' ? 'people' : st === 'ACTIVOS' ? 'check-circle' : 'block'}
                        size={12}
                        color={
                          isActive
                            ? '#FFFFFF'
                            : st === 'ACTIVOS'
                            ? '#187A41'
                            : st === 'INACTIVOS'
                            ? '#BA1A1A'
                            : Colors.textSecondary
                        }
                      />
                      <Text
                        style={[
                          styles.statusChipText,
                          isActive && styles.statusChipTextActive,
                        ]}
                      >
                        {st === 'TODOS'
                          ? `Todos (${fullList.length})`
                          : st === 'ACTIVOS'
                          ? `Activos (${activeCount})`
                          : `Inactivos (${inactiveCount})`}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Conteo de resultados */}
              <View style={styles.resultCounter}>
                <Text style={styles.resultCounterText}>
                  Mostrando <Text style={styles.resultCounterBold}>{filteredList.length}</Text> de {fullList.length}
                </Text>
              </View>
            </View>

            {/* Chips de Comunidades */}
            <View style={styles.communityScrollWrapper}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.communityChipsContainer}
              >
                {COMMUNITIES.map((c) => {
                  const isSelected = selectedCommunity === c;
                  return (
                    <TouchableOpacity
                      key={c}
                      onPress={() => setSelectedCommunity(c)}
                      style={[
                        styles.communityChip,
                        isSelected && styles.communityChipActive,
                      ]}
                      activeOpacity={0.75}
                    >
                      <Text
                        style={[
                          styles.communityChipText,
                          isSelected && styles.communityChipTextActive,
                        ]}
                      >
                        {c}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          </View>

          {/* Listado de Productores: 2 Columnas en Desktop / 1 Columna en Móvil */}
          {filteredList.length === 0 ? (
            <View style={styles.emptyContainer}>
              <EmptyState
                icon="person-search"
                title="No se encontraron productores"
                description="No existen registros que coincidan con los criterios de búsqueda o filtros seleccionados."
                actionLabel="Restablecer Filtros"
                onAction={() => {
                  setFilter('');
                  setSelectedCommunity('TODAS');
                  setStatusFilter('TODOS');
                }}
              />
            </View>
          ) : (
            <View style={isDesktop ? styles.cardsGridDesktop : styles.cardsListMobile}>
              {filteredList.map((prod) => {
                const isDonFortunato = prod.dni === '20000001';
                const isInactive = prod.status === 'INACTIVO';

                return (
                  <View
                    key={prod.dni}
                    style={[
                      styles.producerCard,
                      isDesktop && styles.producerCardDesktop,
                      isDonFortunato && styles.producerCardWitness,
                      isInactive && styles.producerCardInactive,
                    ]}
                  >
                    {/* Encabezado de la Tarjeta: Avatar, Datos Principales y Estado */}
                    <View style={styles.cardHeader}>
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
                              isInactive && styles.cardProducerNameInactive,
                            ]}
                            numberOfLines={1}
                          >
                            {prod.fullName}
                          </Text>
                          {isDonFortunato && (
                            <Badge size="sm" variant="success" iconName="star" label="TESTIGO" />
                          )}
                        </View>

                        <View style={styles.cardMetaRow}>
                          <View style={styles.metaItem}>
                            <MaterialIcons name="badge" size={12} color={Colors.textMuted} />
                            <Text style={styles.metaItemText}>DNI {prod.dni}</Text>
                          </View>
                          <Text style={styles.metaDot}>•</Text>
                          <View style={styles.metaItem}>
                            <MaterialIcons name="phone" size={12} color={Colors.textMuted} />
                            <Text style={styles.metaItemText}>{prod.phone || 'Sin teléfono'}</Text>
                          </View>
                        </View>
                      </View>

                      {/* Pill de Estado Habilitado / Inactivo */}
                      <View
                        style={[
                          styles.statusPill,
                          isInactive ? styles.statusPillInactive : styles.statusPillActive,
                        ]}
                      >
                        <MaterialIcons
                          name={isInactive ? 'block' : 'check-circle'}
                          size={11}
                          color={isInactive ? '#BA1A1A' : '#187A41'}
                        />
                        <Text
                          style={[
                            styles.statusPillText,
                            isInactive ? styles.statusPillTextInactive : styles.statusPillTextActive,
                          ]}
                        >
                          {isInactive ? 'INACTIVO' : 'HABILITADO'}
                        </Text>
                      </View>
                    </View>

                    {/* Ficha Territorial y Catastral */}
                    <View style={styles.geoStrip}>
                      <View style={styles.geoCol}>
                        <Text style={styles.geoLabel}>COMUNIDAD</Text>
                        <View style={styles.geoValRow}>
                          <MaterialIcons name="location-on" size={12} color={Colors.primary} />
                          <Text style={styles.geoValue} numberOfLines={1}>
                            {prod.community}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.geoColBordered}>
                        <Text style={styles.geoLabel}>SECTOR</Text>
                        <View style={styles.geoValRow}>
                          <MaterialIcons name="place" size={12} color={Colors.primary} />
                          <Text style={styles.geoValue} numberOfLines={1}>
                            {prod.sector}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.geoCol}>
                        <Text style={styles.geoLabel}>PARCELAS</Text>
                        <View style={styles.geoValRow}>
                          <MaterialIcons name="landscape" size={12} color={Colors.primary} />
                          <Text style={styles.geoValue}>
                            {prod.totalParcels} {prod.totalParcels === 1 ? 'predio' : 'predios'}
                          </Text>
                        </View>
                      </View>
                    </View>

                    {/* Barra de Acciones: Ergonómica, Compacta y Completa */}
                    <View style={styles.cardActionsBar}>
                      <View style={styles.actionsLeft}>
                        {/* Botón Evaluar Tesis SPSS */}
                        <TouchableOpacity
                          style={styles.actionBtnPrimary}
                          onPress={() => handleOpenAssessment(prod.id)}
                          activeOpacity={0.8}
                          accessibilityLabel={`Evaluar a ${prod.fullName} en SPSS`}
                        >
                          <MaterialIcons name="science" size={14} color="#FFFFFF" />
                          <Text style={styles.actionBtnPrimaryText}>Evaluar SPSS</Text>
                        </TouchableOpacity>

                        {/* Botón Ver Parcelas */}
                        <TouchableOpacity
                          style={styles.actionBtnSecondary}
                          onPress={() => router.push({ pathname: '/(admin)/parcels', params: { producerId: prod.id } } as any)}
                          activeOpacity={0.8}
                          accessibilityLabel={`Ver Parcelas de ${prod.fullName}`}
                        >
                          <MaterialIcons name="map" size={14} color={Colors.textSecondary} />
                          <Text style={styles.actionBtnSecondaryText}>Parcelas</Text>
                        </TouchableOpacity>
                      </View>

                      <View style={styles.actionsRight}>
                        {/* Botón Llamar */}
                        <TouchableOpacity
                          style={[
                            styles.actionIconBtn,
                            !prod.phone && styles.actionIconBtnDisabled,
                          ]}
                          onPress={() => handleCallProducer(prod)}
                          activeOpacity={0.8}
                          accessibilityLabel={`Llamar a ${prod.fullName}`}
                        >
                          <MaterialIcons
                            name="call"
                            size={15}
                            color={prod.phone ? Colors.primary : Colors.textMuted}
                          />
                        </TouchableOpacity>

                        {/* Botón Editar */}
                        <TouchableOpacity
                          style={styles.actionIconBtn}
                          onPress={() => handleOpenEdit(prod)}
                          activeOpacity={0.8}
                          accessibilityLabel={`Editar a ${prod.fullName}`}
                        >
                          <MaterialIcons name="edit" size={15} color={Colors.primary} />
                        </TouchableOpacity>

                        {/* Botón Alternar Estado */}
                        <TouchableOpacity
                          style={[
                            styles.actionIconBtn,
                            isInactive ? styles.actionIconBtnActivate : styles.actionIconBtnDeactivate,
                          ]}
                          onPress={() => handleToggleStatus(prod)}
                          activeOpacity={0.8}
                          accessibilityLabel={isInactive ? 'Habilitar acceso' : 'Deshabilitar acceso'}
                        >
                          <MaterialIcons
                            name={isInactive ? 'how-to-reg' : 'person-off'}
                            size={15}
                            color={isInactive ? '#187A41' : '#BA1A1A'}
                          />
                        </TouchableOpacity>

                        {/* Botón Dar de Baja */}
                        <TouchableOpacity
                          style={styles.actionIconBtnDanger}
                          onPress={() => handleDeleteProducer(prod)}
                          activeOpacity={0.8}
                          accessibilityLabel={`Dar de baja a ${prod.fullName}`}
                        >
                          <MaterialIcons name="delete-outline" size={15} color="#BA1A1A" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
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
  contentDesktop: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: 60,
  },
  mainWrapper: {
    width: '100%',
    maxWidth: 1100,
    gap: Spacing.sm + 4,
  },
  mainWrapperDesktop: {
    maxWidth: 1240,
  },

  // Desktop Action Bar
  desktopActionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    ...Shadows.tactile1,
  },
  desktopTitleCol: {
    gap: 3,
  },
  badgeLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  badgeLineRoot: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 0.5,
  },
  badgeLineCurrent: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    color: Colors.primary,
    letterSpacing: 0.5,
  },
  dotDivider: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: Colors.textMuted,
    marginHorizontal: 4,
  },
  badgeLineMeta: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '700',
    color: Colors.textSecondary,
    letterSpacing: 0.4,
  },
  desktopHeading: {
    fontSize: 18,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    color: Colors.ink,
  },
  headerActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    ...Shadows.tactile1,
  },
  headerActionBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontFamily: Fonts.body,
    fontWeight: '700',
  },
  addProducerBtnDesktop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.sm,
    ...Shadows.tactile1,
  },
  addProducerBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontFamily: Fonts.body,
    fontWeight: '700',
  },

  // Bento Grid de 4 KPIs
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
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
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
    color: Colors.textSecondary,
    letterSpacing: 0.5,
  },
  bentoIconWrapper: {
    width: 24,
    height: 24,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bentoValue: {
    fontSize: 20,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    color: Colors.ink,
    lineHeight: 24,
  },
  bentoSubtext: {
    fontSize: 10,
    fontFamily: Fonts.body,
    color: Colors.textMuted,
    fontWeight: '500',
    marginTop: 2,
  },

  // Sección de Búsqueda y Filtros
  filterSection: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.sm + 2,
    gap: Spacing.sm,
    ...Shadows.tactile1,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 42,
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
  },
  searchIcon: {
    marginRight: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontFamily: Fonts.body,
    color: Colors.ink,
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
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statusChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  statusChipActiveGreen: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  statusChipActiveRed: {
    backgroundColor: Colors.danger,
    borderColor: Colors.danger,
  },
  statusChipText: {
    fontSize: 11,
    fontFamily: Fonts.body,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  statusChipTextActive: {
    color: '#FFFFFF',
  },
  resultCounter: {
    paddingHorizontal: 4,
  },
  resultCounterText: {
    fontSize: 11,
    fontFamily: Fonts.body,
    color: Colors.textMuted,
  },
  resultCounterBold: {
    fontWeight: '700',
    fontFamily: Fonts.body,
    color: Colors.ink,
  },
  communityScrollWrapper: {
    width: '100%',
  },
  communityChipsContainer: {
    flexDirection: 'row',
    gap: 6,
  },
  communityChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  communityChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  communityChipText: {
    fontSize: 11,
    fontFamily: Fonts.body,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  communityChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  // Listados y Grids de Productores
  cardsGridDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm + 4,
    width: '100%',
  },
  cardsListMobile: {
    gap: Spacing.sm,
    width: '100%',
  },
  producerCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.sm + 4,
    gap: Spacing.sm,
    ...Shadows.tactile1,
  },
  producerCardDesktop: {
    width: '49.1%',
  },
  producerCardWitness: {
    borderLeftWidth: 3,
    borderLeftColor: Colors.primary,
  },
  producerCardInactive: {
    opacity: 0.88,
    backgroundColor: Colors.surfaceContainerLow,
    borderLeftWidth: 3,
    borderLeftColor: Colors.danger,
  },

  // Card Header: Avatar, Identidad y Estado
  cardHeader: {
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
    color: Colors.ink,
  },
  cardProducerNameInactive: {
    color: Colors.textMuted,
  },
  cardMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  metaItemText: {
    fontSize: 11,
    fontFamily: Fonts.body,
    color: Colors.textMuted,
  },
  metaDot: {
    fontSize: 10,
    color: Colors.textMuted,
    marginHorizontal: 2,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: Radius.xs,
    borderWidth: 1,
  },
  statusPillActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  statusPillInactive: {
    backgroundColor: Colors.dangerSoft,
    borderColor: Colors.danger,
  },
  statusPillText: {
    fontSize: 9,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  statusPillTextActive: {
    color: Colors.primaryDark,
  },
  statusPillTextInactive: {
    color: Colors.danger,
  },

  // Ficha Geográfica y Parcelaria
  geoStrip: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.border,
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
    borderColor: Colors.border,
    paddingHorizontal: 6,
  },
  geoLabel: {
    fontSize: 8,
    fontFamily: Fonts.mono,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 0.4,
  },
  geoValRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  geoValue: {
    fontSize: 11,
    fontFamily: Fonts.body,
    fontWeight: '700',
    color: Colors.ink,
  },

  // Barra de Acciones de la Tarjeta
  cardActionsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  actionsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionBtnPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    ...Shadows.tactile1,
  },
  actionBtnPrimaryText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontFamily: Fonts.body,
    fontWeight: '700',
  },
  actionBtnSecondary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: Radius.sm,
  },
  actionBtnSecondaryText: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontFamily: Fonts.body,
    fontWeight: '600',
  },
  actionsRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  actionIconBtn: {
    width: 30,
    height: 30,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionIconBtnDisabled: {
    opacity: 0.45,
  },
  actionIconBtnActivate: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  actionIconBtnDeactivate: {
    backgroundColor: Colors.dangerSoft,
    borderColor: Colors.danger,
  },
  actionIconBtnDanger: {
    width: 30,
    height: 30,
    borderRadius: Radius.sm,
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1,
    borderColor: Colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Estado Vacío
  emptyContainer: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginVertical: Spacing.md,
    ...Shadows.tactile1,
  },
  emptyTitle: {
    fontSize: 15,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    color: Colors.ink,
  },
  emptySubtitle: {
    fontSize: 12,
    fontFamily: Fonts.body,
    color: Colors.textMuted,
    textAlign: 'center',
    maxWidth: 420,
    lineHeight: 18,
  },
  clearFiltersBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.sm,
    marginTop: 4,
  },
  clearFiltersBtnText: {
    fontSize: 12,
    fontFamily: Fonts.body,
    fontWeight: '700',
    color: Colors.primary,
  },
});
