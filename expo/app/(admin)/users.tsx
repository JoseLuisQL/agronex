// expo/app/(admin)/users.tsx
// Gestión Integral de Usuarios, Roles RBAC y Credenciales de Acceso - AGRONEX OS
// Andean Botanical Precision • Cero Emojis • Cero Em-Dashes • Lucide Icons
// Búsqueda con Debounce • Filas Tabulares en Desktop • Modales de Gestión Accesibles
// Patrón: Offline-First Radical • 0 ms de latencia visual • Control RBAC Andarapa

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TextInput,
  Pressable,
  useWindowDimensions,
  Platform,
} from 'react-native';
import {
  Users,
  UserPlus,
  Shield,
  Sprout,
  ShieldCheck,
  CheckCircle2,
  Ban,
  Search,
  X,
  KeyRound,
  Pencil,
  UserCheck,
  UserX,
  BadgeCheck,
  Phone,
} from 'lucide-react-native';
import { useApp } from '../../src/context/AppProvider';
import { useTheme } from '../../src/theme/ThemeProvider';
import { useResponsive } from '../../src/theme/useResponsive';
import { useToast } from '../../src/context/ToastContext';
import { Radius, Spacing, Typography, Shadows, Fonts } from '../../src/theme/tokens';
import {
  Card,
  Badge,
  Button,
  Header,
  EmptyState,
} from '../../src/components/ui';
import { UserFormModal, PasswordResetModal } from '../../src/components/modals';
import { useDebounce } from '../../src/hooks/useDebounce';
import type { User, ClientAction } from '../../../packages/contracts/src';

export default function UsersManagementScreen() {
  const { snapshot, dispatch } = useApp();
  const { colors, isDark } = useTheme();
  const { isDesktop } = useResponsive();
  const toast = useToast();

  const [filter, setFilter] = useState('');
  const debouncedFilter = useDebounce(filter, 250);
  const [roleFilter, setRoleFilter] = useState<'TODOS' | 'admin' | 'productor'>('TODOS');
  const [statusFilter, setStatusFilter] = useState<'TODOS' | 'ACTIVOS' | 'INACTIVOS'>('TODOS');

  // Modales
  const [isFormModalVisible, setIsFormModalVisible] = useState(false);
  const [selectedUserForEdit, setSelectedUserForEdit] = useState<User | undefined>(undefined);
  const [isPasswordModalVisible, setIsPasswordModalVisible] = useState(false);
  const [selectedUserForPassword, setSelectedUserForPassword] = useState<User | null>(null);

  // Lista de usuarios consolidada
  const rawUsers: User[] = useMemo(() => {
    if (snapshot?.users && snapshot.users.length > 0) {
      return snapshot.users;
    }
    // Fallback si snapshot aún no tiene la clave users poblada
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

  // Filtrado de usuarios reactivo con debounce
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
      message: `Desea ${verb.toLowerCase()} el acceso al sistema de ${u.name} (DNI ${u.dni})? ${
        !nextState
          ? 'El usuario no podrá iniciar sesión en ninguna plataforma.'
          : 'El usuario recuperará el acceso inmediato al sistema.'
      }`,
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
        title="Usuarios y Credenciales"
        subtitle={`${totalCount} cuentas registradas (Control RBAC Andarapa)`}
        showBack
        rightAction={
          <Button
            title={isDesktop ? 'Nuevo Usuario' : 'Nuevo'}
            variant="primary"
            size="sm"
            leftIcon={<UserPlus size={15} color="#FFFFFF" strokeWidth={1.5} />}
            onPress={handleOpenCreate}
          />
        }
      />

      <ScrollView
        contentContainerStyle={[styles.scrollContent, isDesktop && styles.scrollContentDesktop]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.mainWrapper, isDesktop && styles.mainWrapperDesktop]}>
          {/* Tarjetas Métricas */}
          <View style={styles.metricsGrid}>
            <Card
              style={[
                styles.metricCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={styles.metricHeader}>
                <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
                  TOTAL USUARIOS
                </Text>
                <View style={[styles.metricIconBox, { backgroundColor: colors.primarySoft }]}>
                  <Users size={16} color={colors.primary} strokeWidth={1.5} />
                </View>
              </View>
              <Text style={[styles.metricValue, { color: colors.text }]}>{totalCount}</Text>
              <Text style={[styles.metricSub, { color: colors.textMuted }]}>
                Cuentas registradas en sistema
              </Text>
            </Card>

            <Card
              style={[
                styles.metricCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={styles.metricHeader}>
                <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
                  ADMINISTRADORES
                </Text>
                <View
                  style={[
                    styles.metricIconBox,
                    {
                      backgroundColor: isDark
                        ? 'rgba(56, 189, 248, 0.15)'
                        : '#E0F2FE',
                    },
                  ]}
                >
                  <Shield size={16} color="#0284C7" strokeWidth={1.5} />
                </View>
              </View>
              <Text style={[styles.metricValue, { color: '#0284C7' }]}>{adminCount}</Text>
              <Text style={[styles.metricSub, { color: colors.textMuted }]}>
                Gestión territorial y tesis SPSS
              </Text>
            </Card>

            <Card
              style={[
                styles.metricCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={styles.metricHeader}>
                <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
                  PRODUCTORES HASS
                </Text>
                <View style={[styles.metricIconBox, { backgroundColor: colors.surfaceSubtle }]}>
                  <Sprout size={16} color={colors.primary} strokeWidth={1.5} />
                </View>
              </View>
              <Text style={[styles.metricValue, { color: colors.primary }]}>{prodCount}</Text>
              <Text style={[styles.metricSub, { color: colors.textMuted }]}>
                Padrón oficial de Andarapa
              </Text>
            </Card>

            <Card
              style={[
                styles.metricCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={styles.metricHeader}>
                <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
                  ESTADO DE ACCESO
                </Text>
                <View style={[styles.metricIconBox, { backgroundColor: colors.surfaceSubtle }]}>
                  <ShieldCheck size={16} color={colors.primary} strokeWidth={1.5} />
                </View>
              </View>
              <View style={styles.statusSplit}>
                <Text style={[styles.statusSplitActive, { color: colors.primary }]}>
                  {activeCount} Activos
                </Text>
                <Text style={[styles.statusSplitInactive, { color: colors.danger }]}>
                  {inactiveCount} Inactivos
                </Text>
              </View>
              <Text style={[styles.metricSub, { color: colors.textMuted }]}>
                Disponibilidad de login
              </Text>
            </Card>
          </View>

          {/* Barra de Búsqueda con Debounce y Filtros */}
          <Card
            style={[
              styles.filterCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={[styles.filterBar, isDesktop && styles.filterBarDesktop]}>
              {/* Input de Búsqueda */}
              <View
                style={[
                  styles.searchBox,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Search size={18} color={colors.textMuted} strokeWidth={1.5} />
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
                    accessibilityRole="button"
                    accessibilityLabel="Limpiar búsqueda"
                  >
                    <X size={16} color={colors.textMuted} strokeWidth={1.5} />
                  </Pressable>
                )}
              </View>

              {/* Filtro de Rol */}
              <View style={styles.chipsGroup}>
                {(['TODOS', 'admin', 'productor'] as const).map((r) => {
                  const isActive = roleFilter === r;
                  return (
                    <Pressable
                      key={r}
                      style={({ pressed }) => [
                        styles.filterChip,
                        {
                          backgroundColor: isActive
                            ? colors.primary
                            : pressed
                            ? colors.border
                            : colors.surfaceSubtle,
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
                            color: isActive ? '#FFFFFF' : colors.textSecondary,
                            fontWeight: isActive ? '700' : '600',
                          },
                        ]}
                      >
                        {r === 'TODOS'
                          ? 'Todos los Roles'
                          : r === 'admin'
                          ? 'Admins'
                          : 'Productores'}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Filtro de Estado */}
              <View style={styles.chipsGroup}>
                {(['TODOS', 'ACTIVOS', 'INACTIVOS'] as const).map((st) => {
                  const isActive = statusFilter === st;
                  const isRed = st === 'INACTIVOS';
                  return (
                    <Pressable
                      key={st}
                      style={({ pressed }) => [
                        styles.filterChip,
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
                      onPress={() => setStatusFilter(st)}
                      accessibilityRole="button"
                      accessibilityLabel={`Filtrar por estado ${st}`}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          {
                            color: isActive ? '#FFFFFF' : colors.textSecondary,
                            fontWeight: isActive ? '700' : '600',
                          },
                        ]}
                      >
                        {st === 'TODOS' ? 'Todos los Estados' : st}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </Card>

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
                  {/* Encabezado */}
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
                      <Text style={[styles.th, { color: colors.textSecondary }]}>USUARIO / TITULAR</Text>
                    </View>
                    <View style={styles.colRole}>
                      <Text style={[styles.th, { color: colors.textSecondary }]}>ROL ASIGNADO</Text>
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

                  {/* Filas */}
                  {filteredUsers.map((u, idx) => {
                    const isAdmin = u.role === 'admin';
                    return (
                      <View
                        key={u.id || u.dni}
                        style={[
                          styles.tableRow,
                          {
                            backgroundColor: idx % 2 === 1 ? colors.surfaceSubtle : colors.surface,
                            borderBottomColor: colors.border,
                          },
                          !u.isActive && { opacity: 0.8 },
                        ]}
                      >
                        {/* DNI */}
                        <View style={styles.colDni}>
                          <BadgeCheck size={14} color={colors.primary} strokeWidth={1.5} />
                          <Text style={[styles.dniText, { color: colors.primary }]}>{u.dni}</Text>
                        </View>

                        {/* Nombre */}
                        <View style={styles.colUser}>
                          <Text style={[styles.userNameText, { color: colors.text }]} numberOfLines={1}>
                            {u.name}
                          </Text>
                          <Text style={[styles.userDateText, { color: colors.textMuted }]}>
                            Alta: {u.createdAt ? u.createdAt.substring(0, 10) : '2024-01-01'}
                          </Text>
                        </View>

                        {/* Rol */}
                        <View style={styles.colRole}>
                          <View
                            style={[
                              styles.roleBadgeBox,
                              {
                                backgroundColor: isAdmin
                                  ? isDark
                                    ? 'rgba(56, 189, 248, 0.15)'
                                    : '#E0F2FE'
                                  : colors.primarySoft,
                                borderColor: isAdmin ? '#0284C7' : colors.primaryBorder,
                              },
                            ]}
                          >
                            {isAdmin ? (
                              <Shield size={12} color="#0284C7" strokeWidth={1.5} />
                            ) : (
                              <Sprout size={12} color={colors.primary} strokeWidth={1.5} />
                            )}
                            <Text
                              style={[
                                styles.roleBadgeLabel,
                                {
                                  color: isAdmin ? '#0284C7' : colors.primary,
                                },
                              ]}
                            >
                              {isAdmin ? 'ADMINISTRADOR' : 'PRODUCTOR'}
                            </Text>
                          </View>
                        </View>

                        {/* Teléfono */}
                        <View style={styles.colPhone}>
                          <Text style={[styles.phoneText, { color: colors.textSecondary }]}>
                            {u.phone ? u.phone : 'No registrado'}
                          </Text>
                        </View>

                        {/* Estado */}
                        <View style={styles.colStatus}>
                          <View
                            style={[
                              styles.statusBadgeBox,
                              {
                                backgroundColor: u.isActive
                                  ? colors.primarySoft
                                  : isDark
                                  ? 'rgba(239, 68, 68, 0.15)'
                                  : '#FEE2E2',
                                borderColor: u.isActive ? colors.primary : colors.danger,
                              },
                            ]}
                          >
                            {u.isActive ? (
                              <CheckCircle2 size={11} color={colors.primary} strokeWidth={1.5} />
                            ) : (
                              <Ban size={11} color={colors.danger} strokeWidth={1.5} />
                            )}
                            <Text
                              style={[
                                styles.statusBadgeLabel,
                                {
                                  color: u.isActive ? colors.primary : colors.danger,
                                },
                              ]}
                            >
                              {u.isActive ? 'ACTIVO' : 'INACTIVO'}
                            </Text>
                          </View>
                        </View>

                        {/* Acciones */}
                        <View style={styles.colActions}>
                          {/* Clave */}
                          <Pressable
                            style={({ pressed }) => [
                              styles.actionBtnKey,
                              {
                                backgroundColor: pressed
                                  ? colors.border
                                  : isDark
                                  ? 'rgba(56, 189, 248, 0.15)'
                                  : '#E0F2FE',
                                borderColor: isDark ? 'rgba(56, 189, 248, 0.3)' : '#BAE6FD',
                              },
                            ]}
                            onPress={() => handleOpenPasswordReset(u)}
                            accessibilityRole="button"
                            accessibilityLabel={`Restablecer contraseña de ${u.name}`}
                          >
                            <KeyRound size={12} color="#0284C7" strokeWidth={1.5} />
                            <Text style={styles.actionBtnKeyText}>Clave</Text>
                          </Pressable>

                          {/* Editar */}
                          <Pressable
                            style={({ pressed }) => [
                              styles.actionBtnEdit,
                              {
                                backgroundColor: pressed ? colors.border : colors.surfaceSubtle,
                                borderColor: colors.border,
                              },
                            ]}
                            onPress={() => handleOpenEdit(u)}
                            accessibilityRole="button"
                            accessibilityLabel={`Editar datos de ${u.name}`}
                          >
                            <Pencil size={12} color={colors.primary} strokeWidth={1.5} />
                            <Text style={[styles.actionBtnEditText, { color: colors.primary }]}>
                              Editar
                            </Text>
                          </Pressable>

                          {/* Alternar Estado */}
                          <Pressable
                            style={({ pressed }) => [
                              styles.actionBtnToggle,
                              {
                                backgroundColor: u.isActive
                                  ? isDark
                                    ? 'rgba(239, 68, 68, 0.15)'
                                    : '#FEE2E2'
                                  : colors.primarySoft,
                                borderColor: u.isActive ? colors.danger : colors.primary,
                              },
                            ]}
                            onPress={() => handleToggleActive(u)}
                            accessibilityRole="button"
                            accessibilityLabel={u.isActive ? 'Deshabilitar cuenta' : 'Habilitar cuenta'}
                          >
                            {u.isActive ? (
                              <UserX size={13} color={colors.danger} strokeWidth={1.5} />
                            ) : (
                              <UserCheck size={13} color={colors.primary} strokeWidth={1.5} />
                            )}
                          </Pressable>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </ScrollView>
            </Card>
          ) : (
            /* MODO TARJETAS MÓVILES */
            <View style={styles.cardsGrid}>
              {filteredUsers.map((u) => {
                const isAdmin = u.role === 'admin';
                return (
                  <Card
                    key={u.id || u.dni}
                    style={[
                      styles.userCard,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                      !u.isActive && { opacity: 0.85 },
                    ]}
                  >
                    <View style={styles.userCardHeader}>
                      <View style={styles.userCardHeaderLeft}>
                        <View
                          style={[
                            styles.avatarBox,
                            {
                              backgroundColor: isAdmin
                                ? isDark
                                  ? 'rgba(56, 189, 248, 0.15)'
                                  : '#E0F2FE'
                                : colors.primarySoft,
                            },
                          ]}
                        >
                          {isAdmin ? (
                            <Shield size={18} color="#0284C7" strokeWidth={1.5} />
                          ) : (
                            <Sprout size={18} color={colors.primary} strokeWidth={1.5} />
                          )}
                        </View>
                        <View>
                          <Text style={[styles.userNameCard, { color: colors.text }]}>{u.name}</Text>
                          <View style={styles.dniRowCard}>
                            <BadgeCheck size={12} color={colors.primary} strokeWidth={1.5} />
                            <Text style={[styles.dniTextCard, { color: colors.primary }]}>
                              DNI: {u.dni}
                            </Text>
                          </View>
                        </View>
                      </View>

                      <View
                        style={[
                          styles.statusBadgeBox,
                          {
                            backgroundColor: u.isActive
                              ? colors.primarySoft
                              : isDark
                              ? 'rgba(239, 68, 68, 0.15)'
                              : '#FEE2E2',
                            borderColor: u.isActive ? colors.primary : colors.danger,
                          },
                        ]}
                      >
                        {u.isActive ? (
                          <CheckCircle2 size={11} color={colors.primary} strokeWidth={1.5} />
                        ) : (
                          <Ban size={11} color={colors.danger} strokeWidth={1.5} />
                        )}
                        <Text
                          style={[
                            styles.statusBadgeLabel,
                            {
                              color: u.isActive ? colors.primary : colors.danger,
                            },
                          ]}
                        >
                          {u.isActive ? 'ACTIVO' : 'INACTIVO'}
                        </Text>
                      </View>
                    </View>

                    <View
                      style={[
                        styles.userCardDetails,
                        {
                          backgroundColor: colors.surfaceSubtle,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <View style={styles.detailItem}>
                        <Text style={[styles.detailItemLabel, { color: colors.textMuted }]}>
                          ROL ASIGNADO:
                        </Text>
                        <View
                          style={[
                            styles.roleBadgeBox,
                            {
                              backgroundColor: isAdmin
                                ? isDark
                                  ? 'rgba(56, 189, 248, 0.15)'
                                  : '#E0F2FE'
                                : colors.primarySoft,
                              borderColor: isAdmin ? '#0284C7' : colors.primaryBorder,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.roleBadgeLabel,
                              {
                                color: isAdmin ? '#0284C7' : colors.primary,
                              },
                            ]}
                          >
                            {isAdmin ? 'ADMINISTRADOR' : 'PRODUCTOR HASS'}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.detailItem}>
                        <Text style={[styles.detailItemLabel, { color: colors.textMuted }]}>
                          TELÉFONO:
                        </Text>
                        <Text style={[styles.detailItemValue, { color: colors.text }]}>
                          {u.phone || 'No registrado'}
                        </Text>
                      </View>
                    </View>

                    {/* Acciones Móviles */}
                    <View style={styles.userCardActions}>
                      <Button
                        title="Clave"
                        variant="outline"
                        size="sm"
                        leftIcon={<KeyRound size={13} color="#0284C7" strokeWidth={1.5} />}
                        onPress={() => handleOpenPasswordReset(u)}
                        style={styles.cardActionFlex}
                      />

                      <Button
                        title="Editar"
                        variant="secondary"
                        size="sm"
                        leftIcon={<Pencil size={13} color={colors.primary} strokeWidth={1.5} />}
                        onPress={() => handleOpenEdit(u)}
                        style={styles.cardActionFlex}
                      />

                      <Button
                        title={u.isActive ? 'Deshabilitar' : 'Habilitar'}
                        variant={u.isActive ? 'danger' : 'primary'}
                        size="sm"
                        leftIcon={
                          u.isActive ? (
                            <UserX size={13} color="#FFFFFF" strokeWidth={1.5} />
                          ) : (
                            <UserCheck size={13} color="#FFFFFF" strokeWidth={1.5} />
                          )
                        }
                        onPress={() => handleToggleActive(u)}
                        style={styles.cardActionFlex}
                      />
                    </View>
                  </Card>
                );
              })}
            </View>
          )}
        </View>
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
  },
  scrollContent: {
    padding: Spacing.sm + 4,
    alignItems: 'center',
    paddingBottom: 80,
  },
  scrollContentDesktop: {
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

  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metricCard: {
    flex: 1,
    minWidth: 150,
    padding: Spacing.sm + 4,
    gap: 4,
    borderWidth: 1,
    borderRadius: Radius.lg,
    ...Shadows.tactile1,
  },
  metricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metricLabel: {
    fontSize: 9,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  metricIconBox: {
    width: 28,
    height: 28,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricValue: {
    fontSize: 22,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    marginTop: 2,
    lineHeight: 26,
  },
  metricSub: {
    fontSize: 10,
    fontFamily: Fonts.body,
  },
  statusSplit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  statusSplitActive: {
    fontSize: 13,
    fontFamily: Fonts.heading,
    fontWeight: '700',
  },
  statusSplitInactive: {
    fontSize: 13,
    fontFamily: Fonts.heading,
    fontWeight: '700',
  },

  filterCard: {
    padding: Spacing.sm + 2,
    borderWidth: 1,
    borderRadius: Radius.lg,
    ...Shadows.tactile1,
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
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: 10,
    height: 40,
    gap: 8,
    minWidth: 240,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontFamily: Fonts.body,
  },
  chipsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.sm,
    borderWidth: 1,
    minHeight: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterChipText: {
    fontSize: 11,
    fontFamily: Fonts.body,
  },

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
  colUser: {
    flex: 1,
    minWidth: 260,
    justifyContent: 'center',
    paddingRight: Spacing.sm,
  },
  colRole: {
    width: 150,
    justifyContent: 'center',
  },
  colPhone: {
    width: 130,
    justifyContent: 'center',
  },
  colStatus: {
    width: 110,
    justifyContent: 'center',
  },
  colActions: {
    width: 190,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 5,
  },
  dniText: {
    fontSize: 12,
    fontFamily: Fonts.mono,
    fontWeight: '700',
  },
  userNameText: {
    fontSize: 13,
    fontFamily: Fonts.heading,
    fontWeight: '800',
  },
  userDateText: {
    fontSize: 10,
    fontFamily: Fonts.body,
    marginTop: 1,
  },
  roleBadgeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.xs,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  roleBadgeLabel: {
    fontSize: 9,
    fontFamily: Fonts.mono,
    fontWeight: '800',
  },
  phoneText: {
    fontSize: 12,
    fontFamily: Fonts.body,
  },
  statusBadgeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: Radius.xs,
    alignSelf: 'flex-start',
    borderWidth: 1,
  },
  statusBadgeLabel: {
    fontSize: 9,
    fontFamily: Fonts.mono,
    fontWeight: '800',
  },
  actionBtnKey: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: Radius.xs,
    borderWidth: 1,
    minHeight: 30,
  },
  actionBtnKeyText: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    color: '#0284C7',
  },
  actionBtnEdit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: Radius.xs,
    borderWidth: 1,
    minHeight: 30,
  },
  actionBtnEditText: {
    fontSize: 11,
    fontFamily: Fonts.body,
    fontWeight: '700',
  },
  actionBtnToggle: {
    width: 30,
    height: 30,
    borderRadius: Radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },

  cardsGrid: {
    gap: 10,
    width: '100%',
  },
  userCard: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: 10,
    ...Shadows.tactile1,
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
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userNameCard: {
    fontSize: 14,
    fontFamily: Fonts.heading,
    fontWeight: '800',
  },
  dniRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  dniTextCard: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    fontWeight: '600',
  },
  userCardDetails: {
    borderWidth: 1,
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
    fontFamily: Fonts.mono,
    fontWeight: '800',
  },
  detailItemValue: {
    fontSize: 11,
    fontFamily: Fonts.body,
    fontWeight: '600',
  },
  userCardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  cardActionFlex: {
    flex: 1,
  },
  emptyCard: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: Spacing.md,
    ...Shadows.tactile1,
  },
});
