// expo/app/(admin)/users.tsx
// Gestión Integral de Usuarios, Roles RBAC y Credenciales de Acceso
// REGLA: Cero emojis. Iconografía vectorial estricta con MaterialIcons.
// Patrón: Offline-First Radical • 0 ms de latencia visual • applyOutbox

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  useWindowDimensions,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Typography, Shadows } from '../../src/theme/tokens';
import { Card, Badge, Button, Header } from '../../src/components';
import { UserFormModal, PasswordResetModal } from '../../src/components/modals';
import type { User, ClientAction } from '../../../packages/contracts/src';

export default function UsersManagementScreen() {
  const { snapshot, dispatch } = useApp();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;

  const [filter, setFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState<'TODOS' | 'admin' | 'productor'>('TODOS');
  const [statusFilter, setStatusFilter] = useState<'TODOS' | 'ACTIVOS' | 'INACTIVOS'>('TODOS');

  // Modals state
  const [isFormModalVisible, setIsFormModalVisible] = useState(false);
  const [selectedUserForEdit, setSelectedUserForEdit] = useState<User | undefined>(undefined);
  const [isPasswordModalVisible, setIsPasswordModalVisible] = useState(false);
  const [selectedUserForPassword, setSelectedUserForPassword] = useState<User | null>(null);

  // Lista de usuarios consolidada
  const rawUsers: User[] = useMemo(() => {
    if (snapshot?.users && snapshot.users.length > 0) {
      return snapshot.users;
    }
    // Fallback si snapshot aún no tiene la clave users poblada (generar a partir de me + producers)
    const list: User[] = [];
    if (snapshot?.me) {
      list.push(snapshot.me);
    }
    if (snapshot?.producers) {
      for (const p of snapshot.producers) {
        if (!list.some((u) => u.dni === p.dni)) {
          list.push({
            id: p.userId,
            dni: p.dni,
            name: p.fullName,
            phone: p.phone,
            role: 'productor',
            isActive: p.status === 'ACTIVO',
            createdAt: p.createdAt,
          });
        }
      }
    }
    return list;
  }, [snapshot?.users, snapshot?.me, snapshot?.producers]);

  // Contadores métricos
  const totalCount = rawUsers.length;
  const adminCount = useMemo(() => rawUsers.filter((u) => u.role === 'admin').length, [rawUsers]);
  const prodCount = useMemo(() => rawUsers.filter((u) => u.role === 'productor').length, [rawUsers]);
  const activeCount = useMemo(() => rawUsers.filter((u) => u.isActive).length, [rawUsers]);
  const inactiveCount = useMemo(() => rawUsers.filter((u) => !u.isActive).length, [rawUsers]);

  // Filtrado de usuarios
  const filteredUsers = useMemo(() => {
    return rawUsers.filter((u) => {
      const q = filter.toLowerCase();
      const matchSearch =
        u.name.toLowerCase().includes(q) ||
        u.dni.includes(q) ||
        (u.phone && u.phone.includes(q));

      if (!matchSearch) return false;
      if (roleFilter !== 'TODOS' && u.role !== roleFilter) return false;
      if (statusFilter === 'ACTIVOS' && !u.isActive) return false;
      if (statusFilter === 'INACTIVOS' && u.isActive) return false;
      return true;
    });
  }, [rawUsers, filter, roleFilter, statusFilter]);

  const handleOpenCreate = () => {
    setSelectedUserForEdit(undefined);
    setIsFormModalVisible(true);
  };

  const handleOpenEdit = (u: User) => {
    setSelectedUserForEdit(u);
    setIsFormModalVisible(true);
  };

  const handleOpenPasswordReset = (u: User) => {
    setSelectedUserForPassword(u);
    setIsPasswordModalVisible(true);
  };

  const handleToggleActive = (u: User) => {
    const nextState = !u.isActive;
    const verb = nextState ? 'Habilitar' : 'Deshabilitar';

    Alert.alert(
      `${verb} Cuenta`,
      `¿Desea ${verb.toLowerCase()} el acceso al sistema de ${u.name} (DNI ${u.dni})? ${
        !nextState
          ? 'El usuario no podrá iniciar sesión en ninguna plataforma.'
          : 'El usuario recuperará el acceso inmediato al sistema.'
      }`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: verb,
          style: !nextState ? 'destructive' : 'default',
          onPress: async () => {
            const action: ClientAction = {
              id: crypto.randomUUID(),
              type: 'USER_UPDATE',
              payload: {
                id: u.id,
                changes: { isActive: nextState },
              },
            };
            await dispatch(action);

            // Sincronizar padrón si es productor
            if (u.role === 'productor') {
              const prod = snapshot?.producers.find((p) => p.userId === u.id || p.dni === u.dni);
              if (prod) {
                const prodAction: ClientAction = {
                  id: crypto.randomUUID(),
                  type: 'PRODUCER_UPDATE',
                  payload: {
                    id: prod.id,
                    changes: { status: nextState ? 'ACTIVO' : 'INACTIVO' },
                  },
                };
                await dispatch(prodAction);
              }
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <Header
        title="Usuarios y Credenciales"
        subtitle="Control de roles RBAC, credenciales de acceso y habilitación operativa"
      />

      <ScrollView
        contentContainerStyle={[styles.scrollContent, isDesktop && styles.scrollContentDesktop]}
        showsVerticalScrollIndicator={false}
      >
        {/* Banner de Control Técnico */}
        <View style={styles.banner}>
          <View style={styles.bannerLeft}>
            <View style={styles.bannerIconBox}>
              <MaterialIcons name="security" size={24} color="#7FDA96" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.bannerTitle}>
                SISTEMA DE CONTROL DE ACCESO BASADO EN ROLES (RBAC)
              </Text>
              <Text style={styles.bannerSubtitle}>
                Gestión centralizada de credenciales y roles para la cadena productiva de Andarapa. Todas las mutaciones operan con 0 ms de latencia offline-first.
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.newUserBtn}
            onPress={handleOpenCreate}
            activeOpacity={0.85}
          >
            <MaterialIcons name="person-add" size={18} color="#FFFFFF" />
            <Text style={styles.newUserBtnText}>Nuevo Usuario</Text>
          </TouchableOpacity>
        </View>

        {/* Tarjetas Métricas */}
        <View style={styles.metricsGrid}>
          <Card style={styles.metricCard}>
            <View style={styles.metricHeader}>
              <Text style={styles.metricLabel}>TOTAL USUARIOS</Text>
              <MaterialIcons name="people" size={18} color={Colors.primary} />
            </View>
            <Text style={styles.metricValue}>{totalCount}</Text>
            <Text style={styles.metricSub}>Registrados en el sistema</Text>
          </Card>

          <Card style={styles.metricCard}>
            <View style={styles.metricHeader}>
              <Text style={styles.metricLabel}>ADMINISTRADORES</Text>
              <MaterialIcons name="admin-panel-settings" size={18} color="#0D47A1" />
            </View>
            <Text style={[styles.metricValue, { color: '#0D47A1' }]}>{adminCount}</Text>
            <Text style={styles.metricSub}>Gestión global y SPSS</Text>
          </Card>

          <Card style={styles.metricCard}>
            <View style={styles.metricHeader}>
              <Text style={styles.metricLabel}>PRODUCTORES HASS</Text>
              <MaterialIcons name="agriculture" size={18} color={Colors.primary} />
            </View>
            <Text style={[styles.metricValue, { color: Colors.primary }]}>{prodCount}</Text>
            <Text style={styles.metricSub}>Padrón técnico Andarapa</Text>
          </Card>

          <Card style={styles.metricCard}>
            <View style={styles.metricHeader}>
              <Text style={styles.metricLabel}>ESTADO DE ACCESO</Text>
              <MaterialIcons name="verified-user" size={18} color="#187A41" />
            </View>
            <View style={styles.statusSplit}>
              <Text style={styles.statusSplitActive}>{activeCount} Activos</Text>
              <Text style={styles.statusSplitInactive}>{inactiveCount} Inactivos</Text>
            </View>
            <Text style={styles.metricSub}>Disponibilidad de login</Text>
          </Card>
        </View>

        {/* Barra de Búsqueda y Filtros */}
        <Card style={styles.filterCard}>
          <View style={[styles.filterBar, isDesktop && styles.filterBarDesktop]}>
            {/* Input de Búsqueda */}
            <View style={styles.searchBox}>
              <MaterialIcons name="search" size={18} color={Colors.textMuted} />
              <TextInput
                style={styles.searchInput}
                placeholder="Buscar por DNI, nombre o teléfono..."
                placeholderTextColor={Colors.textMuted}
                value={filter}
                onChangeText={setFilter}
              />
              {filter.length > 0 && (
                <TouchableOpacity onPress={() => setFilter('')}>
                  <MaterialIcons name="close" size={16} color={Colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>

            {/* Filtro de Rol */}
            <View style={styles.chipsGroup}>
              {(['TODOS', 'admin', 'productor'] as const).map((r) => (
                <TouchableOpacity
                  key={r}
                  style={[
                    styles.filterChip,
                    roleFilter === r && styles.filterChipActive,
                  ]}
                  onPress={() => setRoleFilter(r)}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      roleFilter === r && styles.filterChipTextActive,
                    ]}
                  >
                    {r === 'TODOS'
                      ? 'Todos los Roles'
                      : r === 'admin'
                      ? 'Admins'
                      : 'Productores'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Filtro de Estado */}
            <View style={styles.chipsGroup}>
              {(['TODOS', 'ACTIVOS', 'INACTIVOS'] as const).map((st) => (
                <TouchableOpacity
                  key={st}
                  style={[
                    styles.filterChip,
                    statusFilter === st && styles.filterChipActive,
                  ]}
                  onPress={() => setStatusFilter(st)}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      statusFilter === st && styles.filterChipTextActive,
                    ]}
                  >
                    {st === 'TODOS' ? 'Todos los Estados' : st}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </Card>

        {/* Contenido: Tabla de Escritorio o Tarjetas Móviles */}
        {isDesktop ? (
          /* TABLA DE ESCRITORIO PROFESIONAL */
          <Card style={styles.tableCard}>
            <View style={styles.tableHeader}>
              <Text style={[styles.th, { width: 110 }]}>DNI / LOGIN</Text>
              <Text style={[styles.th, { flex: 2 }]}>USUARIO / TITULAR</Text>
              <Text style={[styles.th, { width: 150 }]}>ROL ASIGNADO</Text>
              <Text style={[styles.th, { width: 130 }]}>TELÉFONO</Text>
              <Text style={[styles.th, { width: 120 }]}>ESTADO</Text>
              <Text style={[styles.th, { width: 220, textAlign: 'right' }]}>ACCIONES</Text>
            </View>

            {filteredUsers.length === 0 ? (
              <View style={styles.emptyBox}>
                <MaterialIcons name="person-off" size={40} color={Colors.textMuted} />
                <Text style={styles.emptyTitle}>No se encontraron usuarios</Text>
                <Text style={styles.emptySub}>Ajuste los criterios de búsqueda o cree un nuevo usuario.</Text>
              </View>
            ) : (
              filteredUsers.map((u, idx) => {
                const isAdmin = u.role === 'admin';
                return (
                  <View
                    key={u.id || u.dni}
                    style={[
                      styles.tableRow,
                      idx % 2 === 1 && styles.tableRowAlt,
                      !u.isActive && styles.tableRowInactive,
                    ]}
                  >
                    {/* DNI */}
                    <View style={[{ width: 110 }, styles.dniCell]}>
                      <MaterialIcons name="badge" size={14} color={Colors.primary} />
                      <Text style={styles.dniText}>{u.dni}</Text>
                    </View>

                    {/* Nombre */}
                    <View style={{ flex: 2, justifyContent: 'center' }}>
                      <Text style={styles.userNameText}>{u.name}</Text>
                      <Text style={styles.userDateText}>
                        Alta: {u.createdAt ? u.createdAt.substring(0, 10) : '2024-01-01'}
                      </Text>
                    </View>

                    {/* Rol */}
                    <View style={{ width: 150, justifyContent: 'center' }}>
                      <View style={[styles.roleBadgeBox, isAdmin ? styles.roleBadgeAdmin : styles.roleBadgeProd]}>
                        <MaterialIcons
                          name={isAdmin ? 'admin-panel-settings' : 'agriculture'}
                          size={13}
                          color={isAdmin ? '#0D47A1' : Colors.primary}
                        />
                        <Text style={[styles.roleBadgeLabel, isAdmin ? styles.roleBadgeAdminLabel : styles.roleBadgeProdLabel]}>
                          {isAdmin ? 'ADMINISTRADOR' : 'PRODUCTOR'}
                        </Text>
                      </View>
                    </View>

                    {/* Teléfono */}
                    <View style={{ width: 130, justifyContent: 'center' }}>
                      <Text style={styles.phoneText}>
                        {u.phone ? u.phone : 'No registrado'}
                      </Text>
                    </View>

                    {/* Estado */}
                    <View style={{ width: 120, justifyContent: 'center' }}>
                      <View style={[styles.statusBadgeBox, u.isActive ? styles.statusBadgeActive : styles.statusBadgeInactive]}>
                        <MaterialIcons
                          name={u.isActive ? 'check-circle' : 'cancel'}
                          size={12}
                          color={u.isActive ? '#187A41' : '#BA1A1A'}
                        />
                        <Text style={[styles.statusBadgeLabel, u.isActive ? styles.statusBadgeActiveLabel : styles.statusBadgeInactiveLabel]}>
                          {u.isActive ? 'ACTIVO' : 'INACTIVO'}
                        </Text>
                      </View>
                    </View>

                    {/* Acciones */}
                    <View style={[{ width: 220 }, styles.actionsCell]}>
                      {/* Restablecer Contraseña */}
                      <TouchableOpacity
                        style={styles.actionBtnKey}
                        onPress={() => handleOpenPasswordReset(u)}
                        accessibilityLabel="Restablecer Contraseña"
                      >
                        <MaterialIcons name="vpn-key" size={14} color="#0D47A1" />
                        <Text style={styles.actionBtnKeyText}>Clave</Text>
                      </TouchableOpacity>

                      {/* Editar */}
                      <TouchableOpacity
                        style={styles.actionBtnEdit}
                        onPress={() => handleOpenEdit(u)}
                        accessibilityLabel="Editar Datos"
                      >
                        <MaterialIcons name="edit" size={14} color={Colors.primary} />
                        <Text style={styles.actionBtnEditText}>Editar</Text>
                      </TouchableOpacity>

                      {/* Habilitar / Deshabilitar */}
                      <TouchableOpacity
                        style={[
                          styles.actionBtnToggle,
                          u.isActive ? styles.actionBtnToggleDeactivate : styles.actionBtnToggleActivate,
                        ]}
                        onPress={() => handleToggleActive(u)}
                      >
                        <MaterialIcons
                          name={u.isActive ? 'block' : 'check'}
                          size={14}
                          color={u.isActive ? '#BA1A1A' : '#187A41'}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })
            )}
          </Card>
        ) : (
          /* MODO TARJETAS MÓVILES */
          <View style={styles.cardsGrid}>
            {filteredUsers.length === 0 ? (
              <View style={styles.emptyBox}>
                <MaterialIcons name="person-off" size={40} color={Colors.textMuted} />
                <Text style={styles.emptyTitle}>No se encontraron usuarios</Text>
                <Text style={styles.emptySub}>Ajuste los criterios de búsqueda o cree un nuevo usuario.</Text>
              </View>
            ) : (
              filteredUsers.map((u) => {
                const isAdmin = u.role === 'admin';
                return (
                  <Card key={u.id || u.dni} style={[styles.userCard, !u.isActive && styles.tableRowInactive]}>
                    <View style={styles.userCardHeader}>
                      <View style={styles.userCardHeaderLeft}>
                        <View style={[styles.avatarBox, isAdmin ? styles.avatarAdmin : styles.avatarProd]}>
                          <MaterialIcons
                            name={isAdmin ? 'admin-panel-settings' : 'person'}
                            size={20}
                            color={isAdmin ? '#0D47A1' : Colors.primary}
                          />
                        </View>
                        <View>
                          <Text style={styles.userNameCard}>{u.name}</Text>
                          <View style={styles.dniRowCard}>
                            <MaterialIcons name="badge" size={12} color={Colors.primary} />
                            <Text style={styles.dniTextCard}>DNI: {u.dni}</Text>
                          </View>
                        </View>
                      </View>
                      <View style={[styles.statusBadgeBox, u.isActive ? styles.statusBadgeActive : styles.statusBadgeInactive]}>
                        <MaterialIcons
                          name={u.isActive ? 'check-circle' : 'cancel'}
                          size={12}
                          color={u.isActive ? '#187A41' : '#BA1A1A'}
                        />
                        <Text style={[styles.statusBadgeLabel, u.isActive ? styles.statusBadgeActiveLabel : styles.statusBadgeInactiveLabel]}>
                          {u.isActive ? 'ACTIVO' : 'INACTIVO'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.userCardDetails}>
                      <View style={styles.detailItem}>
                        <Text style={styles.detailItemLabel}>ROL DE SISTEMA:</Text>
                        <View style={[styles.roleBadgeBox, isAdmin ? styles.roleBadgeAdmin : styles.roleBadgeProd]}>
                          <Text style={[styles.roleBadgeLabel, isAdmin ? styles.roleBadgeAdminLabel : styles.roleBadgeProdLabel]}>
                            {isAdmin ? 'ADMINISTRADOR' : 'PRODUCTOR HASS'}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.detailItem}>
                        <Text style={styles.detailItemLabel}>TELÉFONO:</Text>
                        <Text style={styles.detailItemValue}>{u.phone || 'No registrado'}</Text>
                      </View>
                    </View>

                    {/* Acciones Móviles */}
                    <View style={styles.userCardActions}>
                      <TouchableOpacity
                        style={styles.cardActionKey}
                        onPress={() => handleOpenPasswordReset(u)}
                      >
                        <MaterialIcons name="vpn-key" size={14} color="#0D47A1" />
                        <Text style={styles.cardActionKeyText}>Clave</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.cardActionEdit}
                        onPress={() => handleOpenEdit(u)}
                      >
                        <MaterialIcons name="edit" size={14} color={Colors.primary} />
                        <Text style={styles.cardActionEditText}>Editar</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.cardActionToggle,
                          u.isActive ? styles.cardActionToggleDeact : styles.cardActionToggleAct,
                        ]}
                        onPress={() => handleToggleActive(u)}
                      >
                        <MaterialIcons
                          name={u.isActive ? 'block' : 'check'}
                          size={14}
                          color={u.isActive ? '#BA1A1A' : '#187A41'}
                        />
                        <Text style={[styles.cardActionToggleText, u.isActive ? { color: '#BA1A1A' } : { color: '#187A41' }]}>
                          {u.isActive ? 'Deshabilitar' : 'Habilitar'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </Card>
                );
              })
            )}
          </View>
        )}
      </ScrollView>

      {/* Modales */}
      <UserFormModal
        visible={isFormModalVisible}
        onClose={() => setIsFormModalVisible(false)}
        userToEdit={selectedUserForEdit}
      />

      <PasswordResetModal
        visible={isPasswordModalVisible}
        onClose={() => {
          setIsPasswordModalVisible(false);
          setSelectedUserForPassword(null);
        }}
        user={selectedUserForPassword}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F9F8',
  },
  scrollContent: {
    padding: Spacing.md,
    gap: Spacing.md,
    paddingBottom: 80,
  },
  scrollContentDesktop: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.lg,
    maxWidth: 1280,
    width: '100%',
    alignSelf: 'center',
  },
  banner: {
    backgroundColor: '#1C3624',
    borderRadius: Radius.lg,
    padding: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
  },
  bannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    minWidth: 260,
  },
  bannerIconBox: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: '#005227',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTitle: {
    color: '#9AF7B0',
    fontSize: 10,
    fontFamily: Typography.fonts.mono,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  bannerSubtitle: {
    color: '#E2E8E4',
    fontSize: 12,
    fontFamily: Typography.fonts.body,
    marginTop: 2,
    lineHeight: 16,
  },
  newUserBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radius.md,
    boxShadow: '0 2px 0 0 #005227',
  },
  newUserBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontFamily: Typography.fonts.heading,
    fontWeight: '700',
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metricCard: {
    flex: 1,
    minWidth: 140,
    padding: Spacing.md,
    gap: 4,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8E4',
  },
  metricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metricLabel: {
    fontSize: 9,
    fontFamily: Typography.fonts.mono,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 0.5,
  },
  metricValue: {
    fontSize: 24,
    fontFamily: Typography.fonts.heading,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 4,
  },
  metricSub: {
    fontSize: 10,
    fontFamily: Typography.fonts.body,
    color: Colors.textMuted,
  },
  statusSplit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  statusSplitActive: {
    fontSize: 13,
    fontFamily: Typography.fonts.heading,
    fontWeight: '700',
    color: '#187A41',
  },
  statusSplitInactive: {
    fontSize: 13,
    fontFamily: Typography.fonts.heading,
    fontWeight: '700',
    color: '#BA1A1A',
  },
  filterCard: {
    padding: Spacing.sm + 2,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8E4',
  },
  filterBar: {
    flexDirection: 'column',
    gap: 10,
  },
  filterBarDesktop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F7F9F8',
    borderWidth: 1,
    borderColor: '#BECABD',
    borderRadius: Radius.md,
    paddingHorizontal: 10,
    height: 38,
    gap: 8,
    minWidth: 240,
  },
  searchInput: {
    flex: 1,
    fontSize: 12,
    fontFamily: Typography.fonts.body,
    color: Colors.text,
  },
  chipsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: '#BECABD',
    backgroundColor: '#F7F9F8',
  },
  filterChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterChipText: {
    fontSize: 11,
    fontFamily: Typography.fonts.heading,
    fontWeight: '600',
    color: Colors.text,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  tableCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: '#E2E8E4',
    overflow: 'hidden',
    padding: 0,
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    backgroundColor: '#EDF3EE',
    borderBottomWidth: 1.5,
    borderBottomColor: '#CCD5CD',
  },
  th: {
    fontSize: 10,
    fontFamily: Typography.fonts.mono,
    fontWeight: '700',
    color: '#264A2F',
    letterSpacing: 0.5,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F3F1',
    backgroundColor: '#FFFFFF',
  },
  tableRowAlt: {
    backgroundColor: '#FBFDFB',
  },
  tableRowInactive: {
    opacity: 0.65,
    backgroundColor: '#FFF9F8',
  },
  dniCell: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dniText: {
    fontSize: 12,
    fontFamily: Typography.fonts.mono,
    fontWeight: '700',
    color: Colors.primary,
  },
  userNameText: {
    fontSize: 13,
    fontFamily: Typography.fonts.heading,
    fontWeight: '600',
    color: Colors.text,
  },
  userDateText: {
    fontSize: 10,
    fontFamily: Typography.fonts.body,
    color: Colors.textMuted,
    marginTop: 2,
  },
  roleBadgeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.xs,
    alignSelf: 'flex-start',
  },
  roleBadgeProd: {
    backgroundColor: '#D7F6DC',
  },
  roleBadgeAdmin: {
    backgroundColor: '#BBDEFB',
  },
  roleBadgeLabel: {
    fontSize: 9,
    fontFamily: Typography.fonts.mono,
    fontWeight: '700',
  },
  roleBadgeProdLabel: {
    color: Colors.primary,
  },
  roleBadgeAdminLabel: {
    color: '#0D47A1',
  },
  phoneText: {
    fontSize: 12,
    fontFamily: Typography.fonts.body,
    color: Colors.text,
  },
  statusBadgeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
    alignSelf: 'flex-start',
  },
  statusBadgeActive: {
    backgroundColor: '#EFFBF2',
    borderWidth: 1,
    borderColor: '#BBE6C5',
  },
  statusBadgeInactive: {
    backgroundColor: '#FFF0EE',
    borderWidth: 1,
    borderColor: '#FFDAD6',
  },
  statusBadgeLabel: {
    fontSize: 9,
    fontFamily: Typography.fonts.mono,
    fontWeight: '700',
  },
  statusBadgeActiveLabel: {
    color: '#187A41',
  },
  statusBadgeInactiveLabel: {
    color: '#BA1A1A',
  },
  actionsCell: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
  },
  actionBtnKey: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: Radius.sm,
    backgroundColor: '#E3F2FD',
    borderWidth: 1,
    borderColor: '#BBDEFB',
  },
  actionBtnKeyText: {
    fontSize: 11,
    fontFamily: Typography.fonts.heading,
    fontWeight: '700',
    color: '#0D47A1',
  },
  actionBtnEdit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: Radius.sm,
    backgroundColor: '#F0F9F2',
    borderWidth: 1,
    borderColor: '#C3E8CC',
  },
  actionBtnEditText: {
    fontSize: 11,
    fontFamily: Typography.fonts.heading,
    fontWeight: '700',
    color: Colors.primary,
  },
  actionBtnToggle: {
    width: 28,
    height: 28,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  actionBtnToggleDeactivate: {
    backgroundColor: '#FFF0EE',
    borderColor: '#FFCDD2',
  },
  actionBtnToggleActivate: {
    backgroundColor: '#EFFBF2',
    borderColor: '#C8E6C9',
  },
  cardsGrid: {
    gap: 10,
  },
  userCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8E4',
    padding: Spacing.md,
    gap: 10,
  },
  userCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  userCardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatarBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarProd: {
    backgroundColor: '#D7F6DC',
  },
  avatarAdmin: {
    backgroundColor: '#BBDEFB',
  },
  userNameCard: {
    fontSize: 14,
    fontFamily: Typography.fonts.heading,
    fontWeight: '700',
    color: Colors.text,
  },
  dniRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  dniTextCard: {
    fontSize: 11,
    fontFamily: Typography.fonts.mono,
    color: Colors.primary,
    fontWeight: '600',
  },
  userCardDetails: {
    backgroundColor: '#F7F9F8',
    borderRadius: Radius.sm,
    padding: 10,
    gap: 6,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  detailItemLabel: {
    fontSize: 10,
    fontFamily: Typography.fonts.mono,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  detailItemValue: {
    fontSize: 11,
    fontFamily: Typography.fonts.body,
    color: Colors.text,
    fontWeight: '600',
  },
  userCardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  cardActionKey: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    borderRadius: Radius.sm,
    backgroundColor: '#E3F2FD',
    borderWidth: 1,
    borderColor: '#BBDEFB',
  },
  cardActionKeyText: {
    fontSize: 11,
    fontFamily: Typography.fonts.heading,
    fontWeight: '700',
    color: '#0D47A1',
  },
  cardActionEdit: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    borderRadius: Radius.sm,
    backgroundColor: '#F0F9F2',
    borderWidth: 1,
    borderColor: '#C3E8CC',
  },
  cardActionEditText: {
    fontSize: 11,
    fontFamily: Typography.fonts.heading,
    fontWeight: '700',
    color: Colors.primary,
  },
  cardActionToggle: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  cardActionToggleDeact: {
    backgroundColor: '#FFF0EE',
    borderColor: '#FFCDD2',
  },
  cardActionToggleAct: {
    backgroundColor: '#EFFBF2',
    borderColor: '#C8E6C9',
  },
  cardActionToggleText: {
    fontSize: 11,
    fontFamily: Typography.fonts.heading,
    fontWeight: '700',
  },
  emptyBox: {
    padding: Spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 14,
    fontFamily: Typography.fonts.heading,
    fontWeight: '700',
    color: Colors.text,
  },
  emptySub: {
    fontSize: 11,
    fontFamily: Typography.fonts.body,
    color: Colors.textMuted,
    textAlign: 'center',
  },
});
