// expo/app/(admin)/settings.tsx
// Panel Minimalista de Configuración del Sistema - AGRONEX OS (Andean Botanical Precision)
// Secciones oficiales:
// - Modo de Entorno: Pruebas (N=14) vs Producción Limpia, Cambiar a Producción Limpia, Restablecer Datos Iniciales
// - Modo de Mantenimiento: Mantenimiento Activo, Operación Normal, Impacto en Productores y Campo, Mensaje para Productores
// - Preferencia de Tema: Claro (Solar), Oscuro (Gabinete), Automático
// - Retroalimentación Acústica: Efectos de Sonido, Desactivado por defecto, useReducedMotion(), Probar Guardado Offline, Probar Sincronización
// - Telemetría y Salud del Sistema: ESTADO SERVICIO, RUNTIME BACKEND, BASE DE DATOS, Historial de Auditoría de Sistema
// REGLAS INMUTABLES: Cero emojis. Cero em-dashes. Iconografía vectorial unificada (Lucide 1.5).

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  Platform,
  Pressable,
} from 'react-native';
import { useSoundFeedback } from '../../src/utils/soundFeedback';
import { useApp } from '../../src/context/AppProvider';
import { useTheme } from '../../src/theme/ThemeProvider';
import { useResponsive } from '../../src/theme/useResponsive';
import { Icon } from '../../src/theme/icons';
import { Radius, Spacing, Fonts } from '../../src/theme/tokens';
import {
  Card,
  Badge,
  Button,
  Input,
  Switch,
  Text,
  Header,
  Skeleton,
  TourTarget,
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
} from '../../src/components/ui';
import { OnboardingGuideModal } from '../../src/components/modals/OnboardingGuideModal';
import { BranchManagementModal } from '../../src/components/modals/BranchManagementModal';
import { useBranches, formatBranchBadge } from '../../src/services/branchService';
import { resetAllOnboarding } from '../../src/services/onboardingService';
import { useToast } from '../../src/context/ToastContext';
import { apiRequest } from '../../src/api/client';
import type {
  SystemMode,
  SystemConfigState,
  SwitchModeRequest,
  ResetDataRequest,
  MaintenanceModeRequest,
  SystemMutationResponse,
} from '../../../packages/contracts/src';

interface HealthData {
  status: string;
  system: string;
  runtime: string;
  framework: string;
  databaseStatus?: 'online' | 'unavailable';
  databaseVersion?: string | null;
  timestamp: string;
}

export default function AdminSettingsScreen() {
  const { colors, mode: currentThemeMode, setThemeMode } = useTheme();
  const { isDesktop } = useResponsive();
  const {
    token,
    isOnline,
    systemMode,
    isMaintenanceMode: globalMaintenanceMode,
    maintenanceMessage: globalMaintenanceMessage,
    applySystemModeSnapshot,
    applyMaintenanceState,
  } = useApp();
  const { branches, activeBranch, selectBranch } = useBranches();
  const toast = useToast();
  const [showBranchModal, setShowBranchModal] = useState<boolean>(false);

  const [config, setConfig] = useState<SystemConfigState | null>(null);
  const [health, setHealth] = useState<HealthData | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const [isMaintenanceActive, setIsMaintenanceActive] = useState<boolean>(globalMaintenanceMode);
  const [maintenanceMessage, setMaintenanceMessage] = useState<string>(globalMaintenanceMessage);
  const [isSavingMaintenance, setIsSavingMaintenance] = useState<boolean>(false);

  const [showSwitchModeModal, setShowSwitchModeModal] = useState<boolean>(false);
  const [switchModeTarget, setSwitchModeTarget] = useState<SystemMode | null>(null);
  const [switchModeReason, setSwitchModeReason] = useState<string>('');
  const [switchModeConfirmInput, setSwitchModeConfirmInput] = useState<string>('');
  const [switchModeAdminPassword, setSwitchModeAdminPassword] = useState<string>('');
  const [isSubmittingSwitchMode, setIsSubmittingSwitchMode] = useState<boolean>(false);

  const [showResetModal, setShowResetModal] = useState<boolean>(false);
  const [resetConfirmInput, setResetConfirmInput] = useState<string>('');
  const [resetReason, setResetReason] = useState<string>('');
  const [isSubmittingReset, setIsSubmittingReset] = useState<boolean>(false);
  const [generatedProducerPassword, setGeneratedProducerPassword] = useState<string | null>(null);

  const [showOnboardingModal, setShowOnboardingModal] = useState<boolean>(false);
  const [onboardingModalRole, setOnboardingModalRole] = useState<'admin' | 'productor'>('admin');

  const { isSoundEnabled, setSoundEnabled, playPreviewSound } = useSoundFeedback();

  const handleToggleSound = async (newValue: boolean) => {
    await setSoundEnabled(newValue);
    if (newValue) {
      toast.success('Sonido Activado', 'Tonos discretos al guardar y sincronizar.');
      playPreviewSound('sync_success');
    } else {
      toast.info('Sonido Desactivado', 'Modo silencioso activo.');
    }
  };

  const handleOpenOnboarding = (roleToOpen: 'admin' | 'productor') => {
    setOnboardingModalRole(roleToOpen);
    setShowOnboardingModal(true);
  };

  const handleResetAllOnboarding = async () => {
    try {
      await resetAllOnboarding();
      toast.success('Guías Reiniciadas', 'Se mostrarán en el próximo inicio de sesión.');
    } catch {
      toast.error('Error', 'No se pudieron reiniciar las guías.');
    }
  };

  const fetchSystemData = useCallback(async () => {
    const startTime = Date.now();
    try {
      const [configRes, healthRes] = await Promise.all([
        apiRequest<SystemConfigState>('/api/system/config', {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }),
        apiRequest<HealthData>('/api/health'),
      ]);

      setLatencyMs(Date.now() - startTime);

      if (configRes.ok && configRes.data) {
        const configData =
          (configRes.data as any)?.data !== undefined
            ? (configRes.data as any).data
            : configRes.data;

        setConfig(configData);
        setIsMaintenanceActive(Boolean(configData.isMaintenanceMode));
        setMaintenanceMessage(configData.maintenanceMessage || '');
        await applyMaintenanceState(
          Boolean(configData.isMaintenanceMode),
          configData.maintenanceMessage || ''
        );
      }

      if (healthRes.ok && healthRes.data) {
        setHealth(healthRes.data);
      }
    } catch (err) {
      console.warn('Error al consultar configuración:', err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [applyMaintenanceState, token]);

  useEffect(() => {
    fetchSystemData();
  }, [fetchSystemData]);

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    await fetchSystemData();
    toast.success('Actualizado', 'Estado del sistema sincronizado.');
  };

  const handleToggleMaintenance = async (newValue: boolean) => {
    const rollbackMaintenanceState = async () => {
      setIsMaintenanceActive(globalMaintenanceMode);
      setMaintenanceMessage(globalMaintenanceMessage);
      await applyMaintenanceState(globalMaintenanceMode, globalMaintenanceMessage, {
        broadcast: false,
      });
    };

    setIsMaintenanceActive(newValue);
    setIsSavingMaintenance(true);
    try {
      // Propagación optimista solo local; la difusión a otras sesiones espera confirmación del backend.
      await applyMaintenanceState(newValue, maintenanceMessage.trim(), {
        broadcast: false,
      });

      const payload: MaintenanceModeRequest = {
        isMaintenanceMode: newValue,
        message: maintenanceMessage.trim(),
        reason: newValue ? 'Mantenimiento activado' : 'Mantenimiento desactivado',
      };

      const res = await apiRequest('/api/system/maintenance', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        await applyMaintenanceState(newValue, maintenanceMessage.trim(), {
          broadcast: true,
        });
        toast.success(
          newValue ? 'Mantenimiento Activo' : 'Operación Normal',
          newValue
            ? 'Vista de mantenimiento activada para productores.'
            : 'Operaciones reactivadas para productores.'
        );
        await fetchSystemData();
      } else {
        await rollbackMaintenanceState();
        toast.error(
          res.status === 0 || !isOnline ? 'Sin conexión con el servidor' : 'Error',
          res.error || 'El modo de mantenimiento global no fue actualizado.'
        );
      }
    } catch {
      await rollbackMaintenanceState();
      toast.error('Error', 'El modo de mantenimiento global no fue actualizado.');
    } finally {
      setIsSavingMaintenance(false);
    }
  };

  const handleSaveMaintenanceMessage = async () => {
    const rollbackMaintenanceState = async () => {
      setIsMaintenanceActive(globalMaintenanceMode);
      setMaintenanceMessage(globalMaintenanceMessage);
      await applyMaintenanceState(globalMaintenanceMode, globalMaintenanceMessage, {
        broadcast: false,
      });
    };

    setIsSavingMaintenance(true);
    try {
      // Propagación optimista solo local; la difusión a otras sesiones espera confirmación del backend.
      await applyMaintenanceState(isMaintenanceActive, maintenanceMessage.trim(), {
        broadcast: false,
      });

      const payload: MaintenanceModeRequest = {
        isMaintenanceMode: isMaintenanceActive,
        message: maintenanceMessage.trim(),
        reason: 'Actualización de aviso de mantenimiento',
      };

      const res = await apiRequest('/api/system/maintenance', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        await applyMaintenanceState(isMaintenanceActive, maintenanceMessage.trim(), {
          broadcast: true,
        });
        toast.success('Aviso Guardado', 'Mensaje actualizado para los productores.');
        await fetchSystemData();
      } else {
        await rollbackMaintenanceState();
        toast.error(
          res.status === 0 || !isOnline ? 'Sin conexión con el servidor' : 'Error',
          res.error || 'El aviso global de mantenimiento no fue actualizado.'
        );
      }
    } catch {
      await rollbackMaintenanceState();
      toast.error('Error', 'El aviso global de mantenimiento no fue actualizado.');
    } finally {
      setIsSavingMaintenance(false);
    }
  };

  const openSwitchModeModal = (targetMode: SystemMode) => {
    setSwitchModeTarget(targetMode);
    setSwitchModeReason('');
    setSwitchModeConfirmInput('');
    setSwitchModeAdminPassword('');
    setShowSwitchModeModal(true);
  };

  const confirmSwitchMode = async () => {
    if (!switchModeTarget) return;
    if (
      switchModeTarget === 'PRODUCCION' &&
      switchModeConfirmInput.trim() !== 'PRODUCCION_CONFIRM'
    ) {
      toast.error('Confirmación Inválida', 'Escriba PRODUCCION_CONFIRM para activar Producción Limpia.');
      return;
    }
    if (
      switchModeTarget === 'PRODUCCION' &&
      switchModeAdminPassword.length > 0 &&
      (switchModeAdminPassword.length < 8 || switchModeAdminPassword.trim().length === 0)
    ) {
      toast.error(
        'Contraseña inválida',
        'La nueva contraseña de administrador debe tener al menos 8 caracteres no vacíos.'
      );
      return;
    }
    setIsSubmittingSwitchMode(true);
    try {
      const payload: SwitchModeRequest = {
        mode: switchModeTarget,
        reason: switchModeReason.trim() || `Cambio a ${switchModeTarget}`,
        confirmToken:
          switchModeTarget === 'PRODUCCION' ? switchModeConfirmInput.trim() : undefined,
        adminPassword:
          switchModeTarget === 'PRODUCCION' && switchModeAdminPassword.length > 0
            ? switchModeAdminPassword
            : undefined,
      };

      const res = await apiRequest<SystemMutationResponse>('/api/system/mode', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        await applySystemModeSnapshot(switchModeTarget, res.data?.snapshot);
        setGeneratedProducerPassword(res.data?.generatedProducerPassword || null);
        setConfig((prev) =>
          prev
            ? { ...prev, mode: switchModeTarget }
            : {
                mode: switchModeTarget,
                isMaintenanceMode: isMaintenanceActive,
                maintenanceMessage,
                auditHistory: [],
              }
        );
        toast.success(
          'Entorno Actualizado',
          switchModeTarget === 'PRODUCCION'
            ? 'Producción Limpia activa. Datos de prueba eliminados.'
            : 'Modo Pruebas restaurado.'
        );
        setSwitchModeAdminPassword('');
        setShowSwitchModeModal(false);
        await fetchSystemData();
      } else if (res.status === 0 || !isOnline) {
        toast.error(
          'Sin conexión con el servidor',
          'El modo de entorno es global y no se cambia localmente sin confirmación del backend.'
        );
      } else {
        toast.error('Error', res.error || 'No se pudo cambiar el entorno.');
      }
    } catch {
      toast.error('Error', 'No se pudo procesar el cambio.');
    } finally {
      setIsSubmittingSwitchMode(false);
    }
  };

  const openResetModal = () => {
    setResetConfirmInput('');
    setResetReason('');
    setShowResetModal(true);
  };

  const confirmResetData = async () => {
    if (resetConfirmInput.trim() !== 'RESET_CONFIRM') {
      toast.error('Confirmación Inválida', 'Escriba RESET_CONFIRM para confirmar.');
      return;
    }

    setIsSubmittingReset(true);
    try {
      const payload: ResetDataRequest = {
        confirmToken: 'RESET_CONFIRM',
        reason: resetReason.trim() || 'Restablecimiento solicitado por administrador',
      };

      const res = await apiRequest<SystemMutationResponse>('/api/system/reset', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        await applySystemModeSnapshot(currentMode, res.data?.snapshot);
        setGeneratedProducerPassword(res.data?.generatedProducerPassword || null);
        toast.success('Datos Restablecidos', 'Estado base restaurado.');
        setShowResetModal(false);
        await fetchSystemData();
      } else if (res.status === 0 || !isOnline) {
        toast.error(
          'Sin conexión con el servidor',
          'El restablecimiento de datos es global y no se ejecuta localmente.'
        );
      } else {
        toast.error('Error', res.error || 'No se pudo restablecer.');
      }
    } catch {
      toast.error('Error', 'Fallo al restablecer datos.');
    } finally {
      setIsSubmittingReset(false);
    }
  };

  const handleSelectTheme = async (selectedMode: 'light' | 'dark' | 'system') => {
    await setThemeMode(selectedMode);
    toast.success(
      'Tema Actualizado',
      selectedMode === 'light' ? 'Claro' : selectedMode === 'dark' ? 'Oscuro' : 'Automático'
    );
  };

  const currentMode = config?.mode || systemMode || 'PRUEBAS';
  const isPruebas = currentMode === 'PRUEBAS';

  const formatTimestamp = (isoString?: string) => {
    if (!isoString) return '-';
    try {
      const d = new Date(isoString);
      return d.toLocaleString('es-PE', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header
        title="Configuración"
        subtitle="Entorno, sedes y preferencias"
        showBack
        rightAction={
          <Button
            title={isDesktop ? 'Actualizar' : undefined}
            variant="outline"
            size="sm"
            loading={isRefreshing}
            leftIcon={<Icon name="refresh" size={14} color={colors.primary} />}
            onPress={handleManualRefresh}
            accessibilityLabel="Actualizar telemetría"
          />
        }
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          isDesktop && styles.scrollContentDesktop,
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.mainWrapper, isDesktop && styles.mainWrapperDesktop]}>
          {isLoading ? (
            <View style={styles.sectionsStack}>
              <Skeleton width="100%" height={96} borderRadius="md" />
              <Skeleton width="100%" height={96} borderRadius="md" />
              <Skeleton width="100%" height={120} borderRadius="md" />
            </View>
          ) : (
            <View style={styles.sectionsStack}>
              {/* 1. MODO DE ENTORNO */}
              <TourTarget id="admin-settings-section" padding={4} radius={16}>
                <Card
                  style={[
                    styles.sectionCard,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <View style={styles.rowHeader}>
                    <View style={styles.headerTextBlock}>
                      <View style={styles.titleRow}>
                        <Icon
                          name="storage"
                          size={15}
                          color={isPruebas ? colors.warning : colors.primary}
                        />
                        <Text variant="body" weight="bold" style={{ color: colors.text }}>
                          Modo de Entorno
                        </Text>
                      </View>
                      <Text
                        variant="caption"
                        style={{ color: colors.textSecondary }}
                        numberOfLines={1}
                      >
                        {isPruebas ? 'Datos demostrativos activos' : 'Operación oficial limpia'}
                      </Text>
                    </View>

                    <Badge
                      size="sm"
                      variant={isPruebas ? 'warning' : 'success'}
                      label={isPruebas ? 'Pruebas' : 'Producción'}
                    />
                  </View>

                  <View style={styles.equalButtonsRow}>
                    <View style={styles.equalBtnSlot}>
                      {isPruebas ? (
                        <Button
                          title="Activar Producción"
                          variant="primary"
                          size="sm"
                          leftIcon={<Icon name="check-circle" size={14} color={colors.onPrimary} />}
                          onPress={() => openSwitchModeModal('PRODUCCION')}
                          accessibilityLabel="Cambiar a Producción Limpia"
                          fullWidth
                        />
                      ) : (
                        <Button
                          title="Modo Pruebas"
                          variant="secondary"
                          size="sm"
                          leftIcon={<Icon name="refresh" size={14} color={colors.text} />}
                          onPress={() => openSwitchModeModal('PRUEBAS')}
                          accessibilityLabel="Cambiar a Modo Pruebas"
                          fullWidth
                        />
                      )}
                    </View>

                    <View style={styles.equalBtnSlot}>
                      <Button
                        title="Restablecer"
                        variant="outline"
                        size="sm"
                        leftIcon={<Icon name="history" size={14} color={colors.danger} />}
                        onPress={openResetModal}
                        accessibilityLabel="Restablecer Datos Iniciales"
                        fullWidth
                      />
                    </View>
                  </View>

                  {generatedProducerPassword ? (
                    <View
                      style={{
                        marginTop: Spacing.sm,
                        padding: Spacing.sm,
                        borderRadius: Radius.sm,
                        borderWidth: 1,
                        borderColor: colors.warning,
                        backgroundColor: colors.warningSoft,
                        gap: 4,
                      }}
                    >
                      <Text variant="caption" weight="bold" style={{ color: colors.text }}>
                        Contraseña demo generada para productores
                      </Text>
                      <Text
                        variant="body"
                        selectable
                        style={{ color: colors.text, fontFamily: Fonts.mono }}
                      >
                        {generatedProducerPassword}
                      </Text>
                      <Text variant="caption" style={{ color: colors.textSecondary }}>
                        Visible solo en esta respuesta y no guardada en almacenamiento persistente. Compártala únicamente con el equipo de pruebas.
                      </Text>
                    </View>
                  ) : null}
                </Card>
              </TourTarget>

              {/* 2. SEDES Y SUCURSALES */}
              <Card
                style={[
                  styles.sectionCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={styles.rowHeader}>
                  <View style={styles.headerTextBlock}>
                    <View style={styles.titleRow}>
                      <Icon name="sede" size={15} color={colors.primary} />
                      <Text variant="body" weight="bold" style={{ color: colors.text }}>
                        Sedes y Sucursales
                      </Text>
                    </View>
                    <Text
                      variant="caption"
                      style={{ color: colors.textSecondary }}
                      numberOfLines={1}
                    >
                      {activeBranch.name} · {activeBranch.region}
                    </Text>
                  </View>

                  <Button
                    title="Gestionar"
                    variant="secondary"
                    size="sm"
                    iconName="sede"
                    onPress={() => setShowBranchModal(true)}
                  />
                </View>

                <View style={styles.branchSelectorRow}>
                  {branches.map((branch) => {
                    const isSelected = branch.id === activeBranch.id;
                    return (
                      <Pressable
                        key={branch.id}
                        onPress={async () => {
                          await selectBranch(branch.id);
                          toast.success('Sede Activa', formatBranchBadge(branch));
                        }}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: isSelected }}
                        accessibilityLabel={`Cambiar a sede ${branch.name}`}
                        style={({ pressed }) => [
                          styles.branchChip,
                          {
                            backgroundColor: isSelected
                              ? colors.primarySoft
                              : colors.surfaceSubtle,
                            borderColor: isSelected
                              ? colors.primary
                              : colors.border,
                            opacity: pressed ? 0.85 : 1,
                          },
                        ]}
                      >
                        <Text
                          variant="caption"
                          weight="bold"
                          style={{
                            color: isSelected ? colors.primary : colors.text,
                          }}
                        >
                          {branch.name} · {branch.altitudeMsnm} m
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </Card>

              {/* 3. MODO DE MANTENIMIENTO */}
              <TourTarget id="admin-settings-maintenance" padding={4} radius={16}>
                <Card
                  style={[
                    styles.sectionCard,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <View style={styles.rowHeader}>
                    <View style={styles.headerTextBlock}>
                      <View style={styles.titleRow}>
                        <Icon
                          name="warning"
                          size={15}
                          color={isMaintenanceActive ? colors.danger : colors.textSecondary}
                        />
                        <Text variant="body" weight="bold" style={{ color: colors.text }}>
                          Modo de Mantenimiento
                        </Text>
                      </View>
                      <Text
                        variant="caption"
                        style={{ color: colors.textSecondary }}
                        numberOfLines={1}
                      >
                        Impacto en Productores y Campo
                      </Text>
                    </View>

                    <Badge
                      size="sm"
                      variant={isMaintenanceActive ? 'danger' : 'neutral'}
                      label={isMaintenanceActive ? 'Activo' : 'Normal'}
                    />
                  </View>

                  <Switch
                    value={isMaintenanceActive}
                    onValueChange={handleToggleMaintenance}
                    disabled={isSavingMaintenance}
                    label="Pausar sincronización de campo"
                  />

                  <View style={styles.inlineInputRow}>
                    <View style={styles.inputFlex}>
                      <Input
                        placeholder="Mensaje para Productores (opcional)"
                        value={maintenanceMessage}
                        onChangeText={setMaintenanceMessage}
                        editable={!isSavingMaintenance}
                      />
                    </View>
                    <Button
                      title="Guardar"
                      variant="secondary"
                      size="sm"
                      loading={isSavingMaintenance}
                      onPress={handleSaveMaintenanceMessage}
                    />
                  </View>
                </Card>
              </TourTarget>

              {/* 4. PREFERENCIAS (TEMA, SONIDO Y GUÍAS) */}
              <Card
                style={[
                  styles.sectionCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={styles.titleRow}>
                  <Icon name="sun" size={15} color={colors.primary} />
                  <Text variant="body" weight="bold" style={{ color: colors.text }}>
                    Preferencia de Tema
                  </Text>
                </View>

                <View style={styles.themeGrid}>
                  <Pressable
                    style={[
                      styles.themeOptionCard,
                      {
                        backgroundColor:
                          currentThemeMode === 'light' ? colors.primarySoft : colors.surfaceSubtle,
                        borderColor:
                          currentThemeMode === 'light' ? colors.primary : colors.border,
                      },
                    ]}
                    onPress={() => handleSelectTheme('light')}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: currentThemeMode === 'light' }}
                    accessibilityLabel="Claro (Solar)"
                  >
                    <Icon
                      name="sun"
                      size={14}
                      color={currentThemeMode === 'light' ? colors.primary : colors.textSecondary}
                    />
                    <Text
                      variant="caption"
                      weight="bold"
                      style={{
                        color: currentThemeMode === 'light' ? colors.primary : colors.text,
                      }}
                    >
                      Claro
                    </Text>
                  </Pressable>

                  <Pressable
                    style={[
                      styles.themeOptionCard,
                      {
                        backgroundColor:
                          currentThemeMode === 'dark' ? colors.primarySoft : colors.surfaceSubtle,
                        borderColor:
                          currentThemeMode === 'dark' ? colors.primary : colors.border,
                      },
                    ]}
                    onPress={() => handleSelectTheme('dark')}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: currentThemeMode === 'dark' }}
                    accessibilityLabel="Oscuro (Gabinete)"
                  >
                    <Icon
                      name="moon"
                      size={14}
                      color={currentThemeMode === 'dark' ? colors.primary : colors.textSecondary}
                    />
                    <Text
                      variant="caption"
                      weight="bold"
                      style={{
                        color: currentThemeMode === 'dark' ? colors.primary : colors.text,
                      }}
                    >
                      Oscuro
                    </Text>
                  </Pressable>

                  <Pressable
                    style={[
                      styles.themeOptionCard,
                      {
                        backgroundColor:
                          currentThemeMode === 'system' ? colors.primarySoft : colors.surfaceSubtle,
                        borderColor:
                          currentThemeMode === 'system' ? colors.primary : colors.border,
                      },
                    ]}
                    onPress={() => handleSelectTheme('system')}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: currentThemeMode === 'system' }}
                    accessibilityLabel="Automático"
                  >
                    <Icon
                      name="settings"
                      size={14}
                      color={currentThemeMode === 'system' ? colors.primary : colors.textSecondary}
                    />
                    <Text
                      variant="caption"
                      weight="bold"
                      style={{
                        color: currentThemeMode === 'system' ? colors.primary : colors.text,
                      }}
                    >
                      Auto
                    </Text>
                  </Pressable>
                </View>

                <View style={[styles.divider, { backgroundColor: colors.border }]} />

                <Switch
                  value={isSoundEnabled}
                  onValueChange={handleToggleSound}
                  label="Efectos de Sonido"
                  description="Retroalimentación Acústica · Desactivado por defecto"
                  testID="sound-effects-switch"
                />

                <View style={styles.equalButtonsRow}>
                  <View style={styles.equalBtnSlot}>
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<Icon name="volume-up" size={13} color={colors.primary} />}
                      onPress={() => playPreviewSound('outbox_save')}
                      accessibilityLabel="Probar Guardado Offline"
                      testID="test-sound-outbox-btn"
                      fullWidth
                    >
                      Tono Guardado
                    </Button>
                  </View>

                  <View style={styles.equalBtnSlot}>
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<Icon name="volume-up" size={13} color={colors.primary} />}
                      onPress={() => playPreviewSound('sync_success')}
                      accessibilityLabel="Probar Sincronización"
                      testID="test-sound-sync-btn"
                      fullWidth
                    >
                      Tono Sync
                    </Button>
                  </View>
                </View>

                <View style={[styles.divider, { backgroundColor: colors.border }]} />

                <View style={styles.titleRow}>
                  <Icon name="help-outline" size={15} color={colors.primary} />
                  <Text variant="body" weight="bold" style={{ color: colors.text }}>
                    Guías de Uso
                  </Text>
                </View>

                <View style={styles.equalButtonsRow}>
                  <View style={styles.equalBtnSlot}>
                    <Button
                      variant="secondary"
                      size="sm"
                      onPress={() => handleOpenOnboarding('admin')}
                      testID="settings-start-admin-tour-btn"
                      fullWidth
                    >
                      Admin
                    </Button>
                  </View>
                  <View style={styles.equalBtnSlot}>
                    <Button
                      variant="outline"
                      size="sm"
                      onPress={() => handleOpenOnboarding('productor')}
                      testID="settings-start-producer-tour-btn"
                      fullWidth
                    >
                      Productor
                    </Button>
                  </View>
                  <View style={styles.equalBtnSlot}>
                    <Button
                      variant="ghost"
                      size="sm"
                      onPress={handleResetAllOnboarding}
                      testID="settings-reset-tour-btn"
                      fullWidth
                    >
                      Reiniciar
                    </Button>
                  </View>
                </View>
              </Card>

              {/* 5. TELEMETRÍA Y SALUD DEL SISTEMA */}
              <Card
                style={[
                  styles.sectionCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={styles.rowHeader}>
                  <View style={styles.titleRow}>
                    <Icon name="analytics" size={15} color={colors.primary} />
                    <Text variant="body" weight="bold" style={{ color: colors.text }}>
                      Telemetría y Salud del Sistema
                    </Text>
                  </View>

                  <Badge
                    size="sm"
                    variant={isOnline ? 'online' : 'offline'}
                    label={isOnline ? 'Online' : 'Offline'}
                  />
                </View>

                <View style={styles.telemetryGrid}>
                  <View
                    style={[
                      styles.telemetryItem,
                      { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                    ]}
                  >
                    <Text variant="caption" style={[styles.telemetryLabel, { color: colors.textMuted }]}>
                      ESTADO SERVICIO
                    </Text>
                    <Text variant="bodySm" weight="bold" style={{ color: colors.primary }}>
                      {health?.status === 'online' ? 'Operativo' : health?.status === 'degraded' ? 'Degradado' : 'Activo'}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.telemetryItem,
                      { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                    ]}
                  >
                    <Text variant="caption" style={[styles.telemetryLabel, { color: colors.textMuted }]}>
                      RUNTIME BACKEND
                    </Text>
                    <Text variant="bodySm" weight="bold" style={{ color: colors.text }}>
                      {health?.runtime || 'Bun'} / {health?.framework || 'Hono'}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.telemetryItem,
                      { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                    ]}
                  >
                    <Text variant="caption" style={[styles.telemetryLabel, { color: colors.textMuted }]}>
                      BASE DE DATOS
                    </Text>
                    <Text variant="bodySm" weight="bold" style={{ color: colors.text }}>
                      {health?.databaseVersion ? `PostgreSQL ${health.databaseVersion}` : 'Sin telemetría'}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.telemetryItem,
                      { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                    ]}
                  >
                    <Text variant="caption" style={[styles.telemetryLabel, { color: colors.textMuted }]}>
                      LATENCIA
                    </Text>
                    <Text variant="bodySm" weight="bold" style={{ color: colors.text }}>
                      {latencyMs !== null ? `${latencyMs} ms` : '-'}
                    </Text>
                  </View>
                </View>

                {config?.auditHistory && config.auditHistory.length > 0 && (
                  <View style={[styles.auditSection, { borderTopColor: colors.border }]}>
                    <Text variant="caption" weight="bold" style={{ color: colors.textSecondary, marginBottom: 6 }}>
                      Historial de Auditoría de Sistema
                    </Text>
                    <View style={styles.auditList}>
                      {config.auditHistory.slice(0, 4).map((log, index) => (
                        <View
                          key={log.id || `audit-${index}`}
                          style={[
                            styles.auditRow,
                            { borderBottomColor: colors.border },
                          ]}
                        >
                          <Badge
                            size="sm"
                            variant={log.action === 'RESET_DATA' ? 'danger' : 'neutral'}
                            label={log.action}
                          />
                          <Text
                            variant="caption"
                            style={{ color: colors.textSecondary, flex: 1, minWidth: 0 }}
                            numberOfLines={1}
                          >
                            {log.newMode ? `Modo ${log.newMode}` : log.details || log.executedBy || 'Admin'}
                          </Text>
                          <Text variant="caption" style={{ color: colors.textMuted, fontFamily: Fonts.mono, fontSize: 11 }}>
                            {formatTimestamp(log.timestamp)}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}
              </Card>
            </View>
          )}
        </View>
      </ScrollView>

      {/* MODAL: CAMBIO DE MODO DE ENTORNO */}
      <Modal
        visible={showSwitchModeModal}
        onClose={() => !isSubmittingSwitchMode && setShowSwitchModeModal(false)}
        size="sm"
      >
        <ModalHeader
          title={switchModeTarget === 'PRODUCCION' ? 'Activar Producción Limpia' : 'Cambiar a Pruebas'}
          subtitle={
            switchModeTarget === 'PRODUCCION'
              ? 'Elimina en tiempo real todos los datos demostrativos'
              : 'Restaura los datos demostrativos del sistema'
          }
          iconName="storage"
          tone={switchModeTarget === 'PRODUCCION' ? 'primary' : 'warning'}
          onClose={() => !isSubmittingSwitchMode && setShowSwitchModeModal(false)}
        />
        <ModalBody>
          <View style={{ gap: Spacing.sm }}>
            {switchModeTarget === 'PRODUCCION' && (
              <>
                <Input
                  label='Escriba "PRODUCCION_CONFIRM" para confirmar'
                  placeholder="PRODUCCION_CONFIRM"
                  value={switchModeConfirmInput}
                  onChangeText={setSwitchModeConfirmInput}
                  editable={!isSubmittingSwitchMode}
                  autoCapitalize="characters"
                />
                <Input
                  label="Nueva contraseña de administrador (opcional)"
                  placeholder="Rotar credencial al activar producción"
                  value={switchModeAdminPassword}
                  onChangeText={setSwitchModeAdminPassword}
                  editable={!isSubmittingSwitchMode}
                  secureTextEntry
                  showPasswordToggle
                  autoCapitalize="none"
                  autoCorrect={false}
                  helperText="Úsela para reemplazar credenciales heredadas de entornos de prueba. Si la deja vacía, se conserva la contraseña actual."
                />
              </>
            )}
            <Input
              label="Motivo (Opcional)"
              placeholder="Ej. Inicio de operación oficial"
              value={switchModeReason}
              onChangeText={setSwitchModeReason}
              editable={!isSubmittingSwitchMode}
            />
          </View>
        </ModalBody>
        <ModalFooter>
          <View style={styles.modalFooterRow}>
            <Button
              title="Cancelar"
              variant="ghost"
              size="sm"
              disabled={isSubmittingSwitchMode}
              onPress={() => setShowSwitchModeModal(false)}
            />
            <Button
              title={switchModeTarget === 'PRODUCCION' ? 'Activar Producción' : 'Activar Pruebas'}
              variant="primary"
              size="sm"
              loading={isSubmittingSwitchMode}
              onPress={confirmSwitchMode}
            />
          </View>
        </ModalFooter>
      </Modal>

      {/* MODAL: RESTABLECIMIENTO DE DATOS */}
      <Modal
        visible={showResetModal}
        onClose={() => !isSubmittingReset && setShowResetModal(false)}
        size="sm"
      >
        <ModalHeader
          title="Restablecer Datos Iniciales"
          subtitle={`Reinicia los registros del entorno ${currentMode}`}
          iconName="history"
          tone="danger"
          onClose={() => !isSubmittingReset && setShowResetModal(false)}
        />
        <ModalBody>
          <View style={{ gap: Spacing.sm }}>
            <Input
              label='Escriba "RESET_CONFIRM" para confirmar'
              placeholder="RESET_CONFIRM"
              value={resetConfirmInput}
              onChangeText={setResetConfirmInput}
              editable={!isSubmittingReset}
              autoCapitalize="characters"
            />
            <Input
              label="Motivo (Opcional)"
              placeholder="Ej. Limpieza de registros"
              value={resetReason}
              onChangeText={setResetReason}
              editable={!isSubmittingReset}
            />
          </View>
        </ModalBody>
        <ModalFooter>
          <View style={styles.modalFooterRow}>
            <Button
              title="Cancelar"
              variant="ghost"
              size="sm"
              disabled={isSubmittingReset}
              onPress={() => setShowResetModal(false)}
            />
            <Button
              title="Restablecer"
              variant="danger"
              size="sm"
              loading={isSubmittingReset}
              disabled={resetConfirmInput.trim() !== 'RESET_CONFIRM'}
              onPress={confirmResetData}
            />
          </View>
        </ModalFooter>
      </Modal>

      <OnboardingGuideModal
        visible={showOnboardingModal}
        onClose={() => setShowOnboardingModal(false)}
        role={onboardingModalRole}
      />

      <BranchManagementModal
        visible={showBranchModal}
        onClose={() => setShowBranchModal(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xl,
  },
  scrollContentDesktop: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    alignItems: 'center',
  },
  mainWrapper: {
    width: '100%',
  },
  mainWrapperDesktop: {
    maxWidth: 720,
  },
  sectionsStack: {
    gap: Spacing.sm,
  },
  sectionCard: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  rowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  headerTextBlock: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  equalButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  equalBtnSlot: {
    flex: 1,
    minWidth: 0,
  },
  branchSelectorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  branchChip: {
    minHeight: 34,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  inlineInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  inputFlex: {
    flex: 1,
    minWidth: 0,
  },
  themeGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  themeOptionCard: {
    flex: 1,
    minWidth: 0,
    minHeight: 38,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: Radius.sm,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  divider: {
    height: 1,
    width: '100%',
  },
  telemetryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  telemetryItem: {
    flexGrow: 1,
    flexBasis: '46%',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: Radius.sm,
    borderWidth: 1,
    gap: 2,
  },
  telemetryLabel: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '700',
  },
  auditSection: {
    borderTopWidth: 1,
    paddingTop: Spacing.xs + 2,
  },
  auditList: {
    gap: 4,
  },
  auditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.xs,
    width: '100%',
  },
});
