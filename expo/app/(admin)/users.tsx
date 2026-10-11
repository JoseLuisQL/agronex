// expo/app/(admin)/users.tsx
// Gestión Integral de Usuarios, Roles RBAC y Credenciales de Acceso - AGRONEX OS
// Andean Botanical Precision - Cero Emojis - Cero Em-Dashes - Lucide Icons

import React, { useState, useMemo } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TextInput,
  Pressable,
} from 'react-native';
import { useApp } from '../../src/context/AppProvider';
import { useTheme } from '../../src/theme/ThemeProvider';
import { Icon } from '../../src/theme/icons';
import { useResponsive } from '../../src/theme/useResponsive';
import { useToast } from '../../src/context/ToastContext';
import { Radius, Spacing, Fonts } from '../../src/theme/tokens';
import {
  Card,
  Badge,
  Button,
  Header,
  EmptyState,
  CalligraphRNText as Text,
} from '../../src/components/ui';
import { UserFormModal, PasswordResetModal } from '../../src/components/modals';
import { useDebounce } from '../../src/hooks/useDebounce';
import type { User, ClientAction } from '../../../packages/contracts/src';

export default function UsersManagementScreen() {
  const { snapshot, dispatch } = useApp();
  const { colors } = useTheme();
  const { isDesktop } = useResponsive();
  const toast = useToast();

  const [filter, setFilter] = useState('');
  const debouncedFilter = useDebounce(filter, 250);
  const [roleFilter, setRoleFilter] = useState<'TODOS' | 'admin' | 'productor'>('TODOS');
  const [statusFilter, setStatusFilter] = useState<'TODOS' | 'ACTIVOS' | 'INACTIVOS'>('TODOS');

  const [isFormModalVisible, setIsFormModalVisible] = useState(false);
  const [selectedUserForEdit, setSelectedUserForEdit] = useState<User | undefined>(undefined);
  const [isPasswordModalVisible, setIsPasswordModalVisible] = useState(false);
  const [selectedUserForPassword, setSelectedUserForPassword] = useState<User | null>(null);

  const rawUsers: User[] = useMemo(() => {
    if (snapshot?.users && snapshot.users.length > 0) {
      return snapshot.users;
    }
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

  const totalCount = rawUsers.length;
  const adminCount = useMemo(() => rawUsers.filter((u) => u.role === 'admin').length, [rawUsers]);
  const prodCount = useMemo(() => rawUsers.filter((u) => u.role === 'productor').length, [rawUsers]);
  const activeCount = useMemo(() => rawUsers.filter((u) => u.isActive).length, [rawUsers]);
  const inactiveCount = useMemo(() => rawUsers.filter((u) => !u.isActive).length, [rawUsers]);

  const filteredUsers = useMemo(() => {
    return rawUsers.filter((u) => {
      const q = debouncedFilter.trim().toLowerCase();
      const matchSearch =
        q === '' ||
        u.name.toLowerCase().includes(q) ||
        u.dni.includes(q) ||
        (u.phone && u.phone.includes(q));

      if (!matchSearch) return false;
      if (roleFilter !== 'TODOS' && u.role !== roleFilter) return false;
      if (statusFilter === 'ACTIVOS' && !u.isActive) return false;
      if (statusFilter === 'INACTIVOS' && u.isActive) return false;
      return true;
    });
  }, [rawUsers, debouncedFilter, roleFilter, statusFilter]);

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

    toast.confirm({
      title: `${verb} Cuenta`,
      message: `Desea ${verb.toLowerCase()} el acceso al sistema de ${u.name} (DNI ${u.dni})?`,
      variant: !nextState ? 'danger' : 'primary',
      confirmText: verb,
      iconName: !nextState ? 'person-off' : 'person-outline',
      onConfirm: async () => {
        const action: ClientAction = {
          id: crypto.randomUUID(),
          type: 'USER_UPDATE',
          payload: {
            id: u.id,
            changes: { isActive: nextState },
          },
        };
        await dispatch(action);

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
        toast.success(
          `Cuenta ${nextState ? 'Habilitada' : 'Deshabilitada'}`,
          `Se actualizó el estado de acceso para ${u.name}.`
        );
      },
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header
        title="Usuarios"
        subtitle={`${totalCount} cuentas · Acceso RBAC`}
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
        contentContainerStyle={[styles.scrollContent, isDesktop && styles.scrollContentDesktop]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.mainWrapper, isDesktop && styles.mainWrapperDesktop]}>
          {/* 4 KPIs Ultra-Compactos */}
          <View style={styles.kpiRow}>
            <View style={[styles.kpiItem, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Icon name="users" size={14} color={colors.primary} />
              <Text style={[styles.kpiValue, { color: colors.text }]}>{totalCount}</Text>
              <Text style={[styles.kpiLabel, { color: colors.textMuted }]} numberOfLines={1}>
                Cuentas
              </Text>
            </View>

            <View style={[styles.kpiItem, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Icon name="shield" size={14} color={colors.info} />
              <Text style={[styles.kpiValue, { color: colors.info }]}>{adminCount}</Text>
              <Text style={[styles.kpiLabel, { color: colors.textMuted }]} numberOfLines={1}>
                Admins
              </Text>
            </View>

            <View style={[styles.kpiItem, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Icon name="sprout" size={14} color={colors.primary} />
              <Text style={[styles.kpiValue, { color: colors.primary }]}>{prodCount}</Text>
              <Text style={[styles.kpiLabel, { color: colors.textMuted }]} numberOfLines={1}>
                Productores
              </Text>
            </View>

            <View style={[styles.kpiItem, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Icon name="shield-check" size={14} color={colors.primary} />
              <Text style={[styles.kpiValue, { color: colors.text }]}>{activeCount}</Text>
              <Text style={[styles.kpiLabel, { color: colors.textMuted }]} numberOfLines={1}>
                Activos ({inactiveCount} inact.)
              </Text>
            </View>
          </View>

          {/* Barra de Búsqueda y Filtros */}
          <View
            style={[
              styles.filterCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <View
              style={[
                styles.searchBox,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.border,
                },
              ]}
            >
              <Icon name="search" size={16} color={colors.textMuted} />
              <TextInput
                style={[styles.searchInput, { color: colors.text }]}
                placeholder="Buscar por DNI, nombre o teléfono..."
                placeholderTextColor={colors.textMuted}
                value={filter}
                onChangeText={setFilter}
                autoCorrect={false}
              />
              {filter.length > 0 && (
                <Pressable
                  onPress={() => setFilter('')}
                  hitSlop={8}
                  style={styles.clearSearchBtn}
                  accessibilityRole="button"
                  accessibilityLabel="Limpiar búsqueda"
                >
                  <Icon name="x" size={15} color={colors.textMuted} />
                </Pressable>
              )}
              <Text style={[styles.resultCounterText, { color: colors.textMuted }]}>
                {filteredUsers.length}/{rawUsers.length}
              </Text>
            </View>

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
                    onPress={() => setStatusFilter(st)}
                    accessibilityRole="button"
                    accessibilityLabel={`Filtrar por estado ${st}`}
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

              {(['TODOS', 'admin', 'productor'] as const).map((r) => {
                const isActive = roleFilter === r;
                return (
                  <Pressable
                    key={r}
                    hitSlop={4}
                    style={[
                      styles.filterChip,
                      {
                        backgroundColor: isActive ? colors.primarySoft : colors.surfaceSubtle,
                        borderColor: isActive ? colors.primary : colors.border,
                      },
                    ]}
                    onPress={() => setRoleFilter(r)}
                    accessibilityRole="button"
                    accessibilityLabel={`Filtrar por rol ${r}`}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        {
                          color: isActive ? colors.primaryDark : colors.textSecondary,
                          fontWeight: isActive ? '700' : '500',
                        },
                      ]}
                    >
                      {r === 'TODOS' ? 'Roles' : r === 'admin' ? 'Admins' : 'Productores'}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Contenido: Tabla de Escritorio o Tarjetas Móviles */}
          {filteredUsers.length === 0 ? (
            <Card
              style={[
                styles.emptyCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <EmptyState
                icon="search"
                title="No se encontraron usuarios"
                description="Ajuste los criterios de búsqueda o registre un nuevo usuario."
                actionLabel="Restablecer Filtros"
                onAction={() => {
                  setFilter('');
                  setRoleFilter('TODOS');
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
                      <Text style={[styles.th, { color: colors.textSecondary }]}>DNI / LOGIN</Text>
                    </View>
                    <View style={styles.colUser}>
                      <Text style={[styles.th, { color: colors.textSecondary }]}>USUARIO</Text>
                    </View>
                    <View style={styles.colRole}>
                      <Text style={[styles.th, { color: colors.textSecondary }]}>ROL</Text>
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

                  {filteredUsers.map((u) => {
                    const isAdmin = u.role === 'admin';
                    return (
                      <View
                        key={u.id || u.dni}
                        style={[
                          styles.tableRow,
                          {
                            backgroundColor: colors.surface,
                            borderBottomColor: colors.border,
                          },
                          !u.isActive && { opacity: 0.78 },
                        ]}
                      >
                        <View style={styles.colDni}>
                          <Icon name="badge-check" size={14} color={colors.primary} />
                          <Text style={[styles.dniText, { color: colors.primary }]}>{u.dni}</Text>
                        </View>

                        <View style={styles.colUser}>
                          <Text style={[styles.userNameText, { color: colors.text }]} numberOfLines={1}>
                            {u.name}
                          </Text>
                        </View>

                        <View style={styles.colRole}>
                          <Badge
                            size="sm"
                            variant={isAdmin ? 'neutral' : 'success'}
                            label={isAdmin ? 'ADMIN' : 'PRODUCTOR'}
                          />
                        </View>

                        <View style={styles.colPhone}>
                          <Text style={[styles.phoneText, { color: colors.textSecondary }]}>
                            {u.phone || '-'}
                          </Text>
                        </View>

                        <View style={styles.colStatus}>
                          <Badge
                            size="sm"
                            variant={u.isActive ? 'success' : 'danger'}
                            label={u.isActive ? 'ACTIVO' : 'INACTIVO'}
                          />
                        </View>

                        <View style={styles.colActions}>
                          <Pressable
                            hitSlop={6}
                            style={({ pressed }) => [
                              styles.actionBtnKey,
                              {
                                backgroundColor: pressed ? colors.border : colors.infoSoft,
                              },
                            ]}
                            onPress={() => handleOpenPasswordReset(u)}
                            accessibilityRole="button"
                            accessibilityLabel={`Restablecer Contraseña de ${u.name}`}
                          >
                            <Icon name="key-round" size={12} color={colors.info} />
                            <Text style={[styles.actionBtnKeyText, { color: colors.info }]}>
                              Restablecer Contraseña
                            </Text>
                          </Pressable>

                          <Pressable
                            hitSlop={6}
                            style={({ pressed }) => [
                              styles.actionBtnEdit,
                              {
                                backgroundColor: pressed ? colors.border : colors.surfaceSubtle,
                              },
                            ]}
                            onPress={() => handleOpenEdit(u)}
                            accessibilityRole="button"
                            accessibilityLabel={`Editar datos de ${u.name}`}
                          >
                            <Icon name="pencil" size={12} color={colors.primary} />
                            <Text style={[styles.actionBtnEditText, { color: colors.primary }]}>
                              Editar
                            </Text>
                          </Pressable>

                          <Pressable
                            hitSlop={6}
                            style={({ pressed }) => [
                              styles.actionBtnToggle,
                              {
                                backgroundColor: u.isActive ? colors.dangerSoft : colors.primarySoft,
                              },
                              pressed && { opacity: 0.8 },
                            ]}
                            onPress={() => handleToggleActive(u)}
                            accessibilityRole="button"
                            accessibilityLabel={u.isActive ? 'Deshabilitar cuenta' : 'Habilitar cuenta'}
                          >
                            <Icon
                              name={u.isActive ? 'user-x' : 'user-check'}
                              size={13}
                              color={u.isActive ? colors.danger : colors.primary}
                            />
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
            <View style={styles.cardsGrid}>
              {filteredUsers.map((u) => {
                const isAdmin = u.role === 'admin';
                return (
                  <View
                    key={u.id || u.dni}
                    style={[
                      styles.userCard,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                      !u.isActive && { opacity: 0.82 },
                    ]}
                  >
                    {/* Fila Principal: Icono + Nombre + Subtítulo DNI/Rol/Tel + Estado */}
                    <View style={styles.userCardHeader}>
                      <View
                        style={[
                          styles.avatarBox,
                          {
                            backgroundColor: isAdmin ? colors.infoSoft : colors.primarySoft,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        <Icon
                          name={isAdmin ? 'shield' : 'user'}
                          size={17}
                          color={isAdmin ? colors.info : colors.primary}
                        />
                      </View>

                      <View style={styles.userIdentityCol}>
                        <View style={styles.userNameInlineRow}>
                          <Text
                            style={[styles.userNameCard, { color: !u.isActive ? colors.textMuted : colors.text }]}
                            numberOfLines={1}
                          >
                            {u.name}
                          </Text>
                        </View>
                        <Text style={[styles.userMetaSub, { color: colors.textSecondary }]} numberOfLines={1}>
                          DNI {u.dni} · {isAdmin ? 'Admin' : 'Productor'}
                          {u.phone ? ` · ${u.phone}` : ''}
                        </Text>
                      </View>

                      <Badge
                        size="sm"
                        variant={u.isActive ? 'success' : 'danger'}
                        label={u.isActive ? 'ACTIVO' : 'INACTIVO'}
                      />
                    </View>

                    {/* Barra Inferior de Acciones Simétrica */}
                    <View style={[styles.userCardActions, { borderTopColor: colors.border }]}>
                      <View style={styles.actionsLeftGroup}>
                        <Pressable
                          hitSlop={6}
                          style={({ pressed }) => [
                            styles.mobileActionPill,
                            {
                              backgroundColor: pressed ? colors.border : colors.surfaceSubtle,
                              borderColor: colors.border,
                            },
                          ]}
                          onPress={() => handleOpenPasswordReset(u)}
                          accessibilityRole="button"
                          accessibilityLabel={`Restablecer Contraseña de ${u.name}`}
                        >
                          <Icon name="key-round" size={12} color={colors.textSecondary} />
                          <Text style={[styles.mobileActionPillText, { color: colors.textSecondary }]}>
                            Clave
                          </Text>
                        </Pressable>
                      </View>

                      <View style={styles.actionsRightGroup}>
                        <Pressable
                          hitSlop={6}
                          style={({ pressed }) => [
                            styles.actionBtnToggle,
                            {
                              backgroundColor: pressed ? colors.border : colors.surfaceSubtle,
                            },
                          ]}
                          onPress={() => handleOpenEdit(u)}
                          accessibilityRole="button"
                          accessibilityLabel={`Editar a ${u.name}`}
                        >
                          <Icon name="pencil" size={13} color={colors.primary} />
                        </Pressable>

                        <Pressable
                          hitSlop={6}
                          style={({ pressed }) => [
                            styles.actionBtnToggle,
                            {
                              backgroundColor: u.isActive ? colors.dangerSoft : colors.primarySoft,
                              opacity: pressed ? 0.85 : 1,
                            },
                          ]}
                          onPress={() => handleToggleActive(u)}
                          accessibilityRole="button"
                          accessibilityLabel={u.isActive ? 'Deshabilitar' : 'Habilitar'}
                        >
                          <Icon
                            name={u.isActive ? 'user-x' : 'user-check'}
                            size={13}
                            color={u.isActive ? colors.danger : colors.primary}
                          />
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
  },
  scrollContent: {
    padding: Spacing.sm,
    alignItems: 'center',
    paddingBottom: 40,
  },
  scrollContentDesktop: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: 60,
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
  filterCard: {
    padding: 10,
    borderWidth: 1,
    borderRadius: Radius.md,
    gap: 8,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: 10,
    height: 38,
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
    width: 120,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  colUser: {
    flex: 1,
    minWidth: 230,
    justifyContent: 'center',
    paddingRight: Spacing.sm,
  },
  colRole: {
    width: 130,
    justifyContent: 'center',
  },
  colPhone: {
    width: 120,
    justifyContent: 'center',
  },
  colStatus: {
    width: 110,
    justifyContent: 'center',
  },
  colActions: {
    width: 280,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
  },
  dniText: {
    fontSize: 12,
    fontFamily: Fonts.mono,
    fontWeight: '700',
  },
  userNameText: {
    fontSize: 13,
    fontFamily: Fonts.heading,
    fontWeight: '700',
  },
  phoneText: {
    fontSize: 12,
    fontFamily: Fonts.mono,
  },
  actionBtnKey: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 10,
    borderRadius: Radius.xs,
    height: 32,
  },
  actionBtnKeyText: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    fontWeight: '800',
  },
  actionBtnEdit: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 10,
    borderRadius: Radius.xs,
    height: 32,
  },
  actionBtnEditText: {
    fontSize: 11,
    fontFamily: Fonts.body,
    fontWeight: '700',
  },
  actionBtnToggle: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Tarjetas Móviles
  cardsGrid: {
    gap: 8,
    width: '100%',
  },
  userCard: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: 12,
    gap: 10,
  },
  userCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatarBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userIdentityCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  userNameInlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  userNameCard: {
    fontSize: 14,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    flex: 1,
  },
  userMetaSub: {
    fontSize: 11,
    fontFamily: Fonts.body,
  },
  userCardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    gap: 8,
  },
  actionsLeftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  actionsRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  mobileActionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    minHeight: 32,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  mobileActionPillText: {
    fontSize: 11,
    fontFamily: Fonts.body,
    fontWeight: '700',
  },
  emptyCard: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
