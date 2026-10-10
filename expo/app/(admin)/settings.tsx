// expo/app/(admin)/settings.tsx
// Panel Oficial de Configuración del Sistema - AGRONEX OS (Andean Botanical Precision)
// Gestión de Entorno (Pruebas N=14 vs Producción Limpia), Modo de Mantenimiento,
// Preferencias de Tema Visual y Telemetría de Servidor con Auditoría en Tiempo Real.
// REGLAS INMUTABLES: Cero emojis. Cero em-dashes. Iconografía vectorial unificada (Lucide 1.5).

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  Platform,
  Modal,
  Pressable,
  ActivityIndicator,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import {
  Settings,
  Server,
  Database,
  ShieldAlert,
  RefreshCw,
  Sun,
  Moon,
  Monitor,
  Activity,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  History,
  Clock,
  User,
  ArrowRight,
  Radio,
  FileText,
  Check,
  Zap,
  Info,
  Layers,
  BookOpen,
  Volume2,
  VolumeX,
} from 'lucide-react-native';
import { useSoundFeedback } from '../../src/utils/soundFeedback';
import { useApp } from '../../src/context/AppProvider';
import { useTheme } from '../../src/theme/ThemeProvider';
import { useResponsive } from '../../src/theme/useResponsive';
import { Radius, Spacing, Typography, Fonts } from '../../src/theme/tokens';
import {
  Card,
  Badge,
  Button,
  Input,
  Switch,
  Text,
  Box,
  Stack,
  Header,
  EmptyState,
  Skeleton,
} from '../../src/components/ui';
import { OnboardingGuideModal } from '../../src/components/modals/OnboardingGuideModal';
import { resetAllOnboarding } from '../../src/services/onboardingService';
import { useToast } from '../../src/context/ToastContext';
import { apiRequest } from '../../src/api/client';
import type {
  SystemMode,
  SystemConfigState,
  SystemAuditLog,
  SwitchModeRequest,
  ResetDataRequest,
  MaintenanceModeRequest,
} from '../../../packages/contracts/src';

interface HealthData {
  status: string;
  system: string;
  runtime: string;
  framework: string;
  timestamp: string;
}

export default function AdminSettingsScreen() {
  const { colors, isDark, mode: currentThemeMode, setThemeMode } = useTheme();
  const { isDesktop, isMobile } = useResponsive();
  const { user, token, isOnline } = useApp();
  const toast = useToast();

  // Estados de datos remotos
  const [config, setConfig] = useState<SystemConfigState | null>(null);
  const [health, setHealth] = useState<HealthData | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  // Estados locales para Modo de Mantenimiento
  const [isMaintenanceActive, setIsMaintenanceActive] = useState<boolean>(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState<string>('');
  const [isSavingMaintenance, setIsSavingMaintenance] = useState<boolean>(false);

  // Modales de confirmación
  const [showSwitchModeModal, setShowSwitchModeModal] = useState<boolean>(false);
  const [switchModeTarget, setSwitchModeTarget] = useState<SystemMode | null>(null);
  const [switchModeReason, setSwitchModeReason] = useState<string>('');
  const [isSubmittingSwitchMode, setIsSubmittingSwitchMode] = useState<boolean>(false);

  const [showResetModal, setShowResetModal] = useState<boolean>(false);
  const [resetConfirmInput, setResetConfirmInput] = useState<string>('');
  const [resetReason, setResetReason] = useState<string>('');
  const [isSubmittingReset, setIsSubmittingReset] = useState<boolean>(false);

  // Estados locales para Guía Interactiva de Primer Uso (VAL-ONBOARD-001)
  const [showOnboardingModal, setShowOnboardingModal] = useState<boolean>(false);
  const [onboardingModalRole, setOnboardingModalRole] = useState<'admin' | 'productor'>('admin');

  // Retroalimentación Acústica Opcional (VAL-MOTION-001)
  const { isSoundEnabled, setSoundEnabled, playPreviewSound } = useSoundFeedback();

  const handleToggleSound = async (newValue: boolean) => {
    await setSoundEnabled(newValue);
    if (newValue) {
      toast.success(
        'Efectos de Sonido Activados',
        'Se reproducirán tonos acústicos discretos al guardar labores y sincronizar.'
      );
      playPreviewSound('sync_success');
    } else {
      toast.info(
        'Efectos de Sonido Desactivados',
        'La aplicación operará en modo silencioso sin tonos auditivos.'
      );
    }
  };

  const handleOpenOnboarding = (roleToOpen: 'admin' | 'productor') => {
    setOnboardingModalRole(roleToOpen);
    setShowOnboardingModal(true);
  };

  const handleResetAllOnboarding = async () => {
    try {
      await resetAllOnboarding();
      toast.success(
        'Recorridos Reiniciados',
        'La guía de primer uso se mostrará en el próximo inicio de sesión de cada rol.'
      );
    } catch {
      toast.error('Error', 'No se pudieron reiniciar los recorridos de bienvenida.');
    }
  };

  // 1. Cargar Configuración y Telemetría del Sistema
  const fetchSystemData = useCallback(async () => {
    const startTime = Date.now();
    try {
      const [configRes, healthRes] = await Promise.all([
        apiRequest<SystemConfigState>('/api/system/config', {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }),
        apiRequest<HealthData>('/api/health'),
      ]);

      const roundtrip = Date.now() - startTime;
      setLatencyMs(roundtrip);

      if (configRes.ok && configRes.data) {
        // En algunas respuestas viene empaquetado en { ok: true, data: { ... } }
        const configData =
          (configRes.data as any)?.data !== undefined
            ? (configRes.data as any).data
            : configRes.data;

        setConfig(configData);
        setIsMaintenanceActive(Boolean(configData.isMaintenanceMode));
        setMaintenanceMessage(configData.maintenanceMessage || '');
      }

      if (healthRes.ok && healthRes.data) {
        setHealth(healthRes.data);
      }
    } catch (err) {
      console.warn('Error al consultar configuración y telemetría:', err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    fetchSystemData();
  }, [fetchSystemData]);

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    await fetchSystemData();
    toast.success('Telemetría Actualizada', 'Datos de salud y auditoría sincronizados.');
  };

  // 2. Manejo de Modo de Mantenimiento
  const handleToggleMaintenance = async (newValue: boolean) => {
    setIsMaintenanceActive(newValue);
    setIsSavingMaintenance(true);
    try {
      const payload: MaintenanceModeRequest = {
        isMaintenanceMode: newValue,
        message: maintenanceMessage.trim(),
        reason: newValue
          ? 'Activación de mantenimiento desde panel de control'
          : 'Desactivación de mantenimiento desde panel de control',
      };

      const res = await apiRequest('/api/system/maintenance', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        toast.success(
          newValue ? 'Mantenimiento Activado' : 'Operación Reanudada',
          newValue
            ? 'Los productores no podrán enviar mutaciones durante el mantenimiento.'
            : 'Las operaciones de campo se han reactivado para todos los usuarios.'
        );
        await fetchSystemData();
      } else {
        setIsMaintenanceActive(!newValue);
        toast.error('Error al Conmutar Mantenimiento', res.error || 'No se pudo actualizar el estado.');
      }
    } catch (err) {
      setIsMaintenanceActive(!newValue);
      toast.error('Error de Comunicación', 'Ocurrió un error inesperado al actualizar el modo.');
    } finally {
      setIsSavingMaintenance(false);
    }
  };

  const handleSaveMaintenanceMessage = async () => {
    setIsSavingMaintenance(true);
    try {
      const payload: MaintenanceModeRequest = {
        isMaintenanceMode: isMaintenanceActive,
        message: maintenanceMessage.trim(),
        reason: 'Actualización del mensaje de aviso de mantenimiento',
      };

      const res = await apiRequest('/api/system/maintenance', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        toast.success('Mensaje Guardado', 'El aviso para los productores ha sido actualizado.');
        await fetchSystemData();
      } else {
        toast.error('Error al Guardar Mensaje', res.error || 'No se pudo guardar el aviso.');
      }
    } catch (err) {
      toast.error('Error de Comunicación', 'Ocurrió un error inesperado al guardar el mensaje.');
    } finally {
      setIsSavingMaintenance(false);
    }
  };

  // 3. Conmutación de Modo de Entorno (PRUEBAS <-> PRODUCCION)
  const openSwitchModeModal = (targetMode: SystemMode) => {
    setSwitchModeTarget(targetMode);
    setSwitchModeReason('');
    setShowSwitchModeModal(true);
  };

  const confirmSwitchMode = async () => {
    if (!switchModeTarget) return;
    setIsSubmittingSwitchMode(true);
    try {
      const payload: SwitchModeRequest = {
        mode: switchModeTarget,
        reason: switchModeReason.trim() || `Cambio de modo a ${switchModeTarget} desde panel administrativo`,
      };

      const res = await apiRequest('/api/system/mode', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        toast.success(
          'Entorno Modificado',
          `El sistema opera ahora en modo ${switchModeTarget === 'PRODUCCION' ? 'Producción Limpia' : 'Pruebas N=14'}.`
        );
        setShowSwitchModeModal(false);
        await fetchSystemData();
      } else {
        toast.error('Error al Cambiar Modo', res.error || 'No se pudo cambiar el entorno.');
      }
    } catch (err) {
      toast.error('Error de Servidor', 'Ocurrió un error al procesar el cambio de modo.');
    } finally {
      setIsSubmittingSwitchMode(false);
    }
  };

  // 4. Restablecimiento Total de Datos
  const openResetModal = () => {
    setResetConfirmInput('');
    setResetReason('');
    setShowResetModal(true);
  };

  const confirmResetData = async () => {
    if (resetConfirmInput.trim() !== 'RESET_CONFIRM') {
      toast.error('Confirmación Inválida', 'Debe escribir exactamente "RESET_CONFIRM" para proceder.');
      return;
    }

    setIsSubmittingReset(true);
    try {
      const payload: ResetDataRequest = {
        confirmToken: 'RESET_CONFIRM',
        reason: resetReason.trim() || 'Restablecimiento de datos iniciales solicitado por administrador',
      };

      const res = await apiRequest('/api/system/reset', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        toast.success(
          'Datos Restablecidos',
          'La base de datos se ha reinicializado al estado base del entorno actual.'
        );
        setShowResetModal(false);
        await fetchSystemData();
      } else {
        toast.error('Error al Restablecer', res.error || 'No se pudo restablecer la base de datos.');
      }
    } catch (err) {
      toast.error('Error de Servidor', 'Ocurrió un error al ejecutar el restablecimiento de datos.');
    } finally {
      setIsSubmittingReset(false);
    }
  };

  // 5. Selector de Preferencia de Tema
  const handleSelectTheme = async (selectedMode: 'light' | 'dark' | 'system') => {
    await setThemeMode(selectedMode);
    toast.success(
      'Preferencia Actualizada',
      `Tema establecido en modo ${selectedMode === 'light' ? 'Claro' : selectedMode === 'dark' ? 'Oscuro' : 'Automático del Sistema'}.`
    );
  };

  const currentMode = config?.mode || 'PRUEBAS';
  const isPruebas = currentMode === 'PRUEBAS';

  // Formateador de fechas para registros de auditoría
  const formatTimestamp = (isoString?: string) => {
    if (!isoString) return 'No registrado';
    try {
      const d = new Date(isoString);
      return d.toLocaleString('es-PE', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header
        title="Configuración del Sistema"
        subtitle="Parámetros de entorno, mantenimiento y telemetría operativa"
        showBack
        rightAction={
          <Button
            title={isDesktop ? 'Actualizar' : undefined}
            variant="outline"
            size="sm"
            loading={isRefreshing}
            leftIcon={<RefreshCw size={15} color={colors.primary} strokeWidth={1.5} />}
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
            <View style={styles.loadingContainer}>
              <Skeleton width="100%" height={160} borderRadius="md" style={{ marginBottom: Spacing.base }} />
              <Skeleton width="100%" height={180} borderRadius="md" style={{ marginBottom: Spacing.base }} />
              <Skeleton width="100%" height={140} borderRadius="md" style={{ marginBottom: Spacing.base }} />
              <Skeleton width="100%" height={260} borderRadius="md" />
            </View>
          ) : (
            <>
              {/* TARJETA 1: MODO DE ENTORNO (Pruebas N=14 vs Producción Limpia) */}
              <Card
                style={[
                  styles.sectionCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: isPruebas ? colors.warning : colors.primaryBorder,
                  },
                ]}
              >
                <View style={styles.cardHeaderRow}>
                  <View style={styles.cardHeaderLeft}>
                    <View
                      style={[
                        styles.iconBadgeBox,
                        {
                          backgroundColor: isPruebas ? colors.warningSoft : colors.primarySoft,
                          borderColor: isPruebas ? colors.warning : colors.primaryBorder,
                        },
                      ]}
                    >
                      <Database
                        size={18}
                        color={isPruebas ? colors.warning : colors.primary}
                        strokeWidth={1.5}
                      />
                    </View>
                    <View style={styles.cardHeaderText}>
                      <Text variant="h3" weight="bold" style={{ color: colors.text }}>
                        Modo de Entorno
                      </Text>
                      <Text variant="bodySm" style={{ color: colors.textSecondary }}>
                        Configuración de la base de datos y padrón operativo
                      </Text>
                    </View>
                  </View>

                  <Badge
                    size="md"
                    variant={isPruebas ? 'warning' : 'success'}
                    label={isPruebas ? 'Pruebas (N=14)' : 'Producción Limpia'}
                    iconName={isPruebas ? 'science' : 'verified'}
                  />
                </View>

                {/* Explicación de contexto */}
                <View
                  style={[
                    styles.infoBox,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text variant="body" style={{ color: colors.text }}>
                    {isPruebas
                      ? 'El sistema está en Modo Pruebas / Demostración. Cuenta con los 14 productores del estudio cuasi-experimental en Andarapa, parcelas georreferenciadas y evaluaciones base cargadas.'
                      : 'El sistema está en Modo Producción Limpia. La base de datos opera exclusivamente con cuentas oficiales autorizadas y sin registros de prueba.'}
                  </Text>
                  {config?.lastResetAt ? (
                    <View style={styles.metaRow}>
                      <Clock size={13} color={colors.textMuted} strokeWidth={1.5} />
                      <Text variant="caption" style={{ color: colors.textMuted, marginLeft: 4 }}>
                        Último restablecimiento: {formatTimestamp(config.lastResetAt)}
                        {config.lastResetBy ? ` por ${config.lastResetBy}` : ''}
                      </Text>
                    </View>
                  ) : null}
                </View>

                {/* Botones de acción de entorno */}
                <View style={[styles.actionsRow, isMobile && styles.actionsRowMobile]}>
                  {isPruebas ? (
                    <Button
                      title="Cambiar a Producción Limpia"
                      variant="primary"
                      size="md"
                      leftIcon={<CheckCircle2 size={16} color="#FFFFFF" strokeWidth={1.5} />}
                      onPress={() => openSwitchModeModal('PRODUCCION')}
                      style={styles.actionBtn}
                    />
                  ) : (
                    <Button
                      title="Cambiar a Modo Pruebas (N=14)"
                      variant="secondary"
                      size="md"
                      leftIcon={<RefreshCw size={16} color={colors.text} strokeWidth={1.5} />}
                      onPress={() => openSwitchModeModal('PRUEBAS')}
                      style={styles.actionBtn}
                    />
                  )}

                  <Button
                    title="Restablecer Datos Iniciales"
                    variant="danger"
                    size="md"
                    leftIcon={<RotateCcw size={16} color="#FFFFFF" strokeWidth={1.5} />}
                    onPress={openResetModal}
                    style={styles.actionBtn}
                  />
                </View>
              </Card>

              {/* TARJETA 2: MODO DE MANTENIMIENTO */}
              <Card
                style={[
                  styles.sectionCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: isMaintenanceActive ? colors.danger : colors.border,
                  },
                ]}
              >
                <View style={styles.cardHeaderRow}>
                  <View style={styles.cardHeaderLeft}>
                    <View
                      style={[
                        styles.iconBadgeBox,
                        {
                          backgroundColor: isMaintenanceActive ? colors.dangerSoft : colors.surfaceSubtle,
                          borderColor: isMaintenanceActive ? colors.danger : colors.border,
                        },
                      ]}
                    >
                      <ShieldAlert
                        size={18}
                        color={isMaintenanceActive ? colors.danger : colors.textSecondary}
                        strokeWidth={1.5}
                      />
                    </View>
                    <View style={styles.cardHeaderText}>
                      <Text variant="h3" weight="bold" style={{ color: colors.text }}>
                        Modo de Mantenimiento
                      </Text>
                      <Text variant="bodySm" style={{ color: colors.textSecondary }}>
                        Control de sincronización y mutaciones de campo
                      </Text>
                    </View>
                  </View>

                  <Badge
                    size="md"
                    variant={isMaintenanceActive ? 'danger' : 'neutral'}
                    label={isMaintenanceActive ? 'Mantenimiento Activo' : 'Operación Normal'}
                    iconName={isMaintenanceActive ? 'lock' : 'check'}
                  />
                </View>

                {/* Interruptor Principal */}
                <View style={styles.switchWrapper}>
                  <Switch
                    value={isMaintenanceActive}
                    onValueChange={handleToggleMaintenance}
                    disabled={isSavingMaintenance}
                    label="Pausar sincronización de productores"
                    description="Al activarse, las peticiones de mutación a /api/sync responderán con código de pausa de mantenimiento, preservando las acciones seguras en outbox local."
                  />
                </View>

                {/* Advertencia de Impacto */}
                <View
                  style={[
                    styles.impactWarningBox,
                    {
                      backgroundColor: isMaintenanceActive ? colors.dangerSoft : colors.surfaceSubtle,
                      borderColor: isMaintenanceActive ? colors.danger : colors.border,
                    },
                  ]}
                >
                  <AlertTriangle
                    size={16}
                    color={isMaintenanceActive ? colors.danger : colors.warning}
                    strokeWidth={1.5}
                    style={{ marginTop: 2, marginRight: Spacing.xs + 2 }}
                  />
                  <View style={{ flex: 1 }}>
                    <Text
                      variant="bodySm"
                      weight="medium"
                      style={{ color: isMaintenanceActive ? colors.danger : colors.text }}
                    >
                      Impacto en Productores y Campo
                    </Text>
                    <Text
                      variant="caption"
                      style={{
                        color: isMaintenanceActive ? colors.danger : colors.textSecondary,
                        marginTop: 2,
                      }}
                    >
                      Los administradores conservan acceso total al sistema. Las labores capturadas por los productores en campo permanecerán encoladas en su almacenamiento local hasta que se desactive este modo.
                    </Text>
                  </View>
                </View>

                {/* Campo de Mensaje Informativo */}
                <View style={styles.messageInputWrapper}>
                  <Input
                    label="Mensaje para Productores (Opcional)"
                    helperText="Este aviso se mostrará a los productores cuando intenten sincronizar datos."
                    placeholder="Ej. Sistema en mantenimiento programado. Sus datos se sincronizarán al finalizar."
                    value={maintenanceMessage}
                    onChangeText={setMaintenanceMessage}
                    editable={!isSavingMaintenance}
                    rightIcon={
                      <Button
                        title="Guardar"
                        variant="secondary"
                        size="sm"
                        loading={isSavingMaintenance}
                        onPress={handleSaveMaintenanceMessage}
                      />
                    }
                  />
                </View>
              </Card>

              {/* TARJETA 3: PREFERENCIAS DE TEMA VISUAL */}
              <Card
                style={[
                  styles.sectionCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={styles.cardHeaderRow}>
                  <View style={styles.cardHeaderLeft}>
                    <View
                      style={[
                        styles.iconBadgeBox,
                        {
                          backgroundColor: colors.primarySoft,
                          borderColor: colors.primaryBorder,
                        },
                      ]}
                    >
                      <Sun size={18} color={colors.primary} strokeWidth={1.5} />
                    </View>
                    <View style={styles.cardHeaderText}>
                      <Text variant="h3" weight="bold" style={{ color: colors.text }}>
                        Preferencia de Tema
                      </Text>
                      <Text variant="bodySm" style={{ color: colors.textSecondary }}>
                        Andean Botanical Precision con adaptación a luz solar andina
                      </Text>
                    </View>
                  </View>

                  <Badge
                    size="sm"
                    variant="brand"
                    label={
                      currentThemeMode === 'light'
                        ? 'Modo Claro'
                        : currentThemeMode === 'dark'
                        ? 'Modo Oscuro'
                        : 'Sistema Automático'
                    }
                  />
                </View>

                {/* Selector de 3 Opciones */}
                <View style={[styles.themeGrid, isMobile && styles.themeGridMobile]}>
                  {/* Opción 1: Claro */}
                  <Pressable
                    style={[
                      styles.themeOptionCard,
                      {
                        backgroundColor:
                          currentThemeMode === 'light' ? colors.primarySoft : colors.surfaceSubtle,
                        borderColor:
                          currentThemeMode === 'light' ? colors.primary : colors.border,
                      },
                      Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
                    ]}
                    onPress={() => handleSelectTheme('light')}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: currentThemeMode === 'light' }}
                    accessibilityLabel="Tema Claro"
                  >
                    <View style={styles.themeOptionHeader}>
                      <Sun
                        size={20}
                        color={currentThemeMode === 'light' ? colors.primary : colors.textSecondary}
                        strokeWidth={1.5}
                      />
                      {currentThemeMode === 'light' ? (
                        <Check size={16} color={colors.primary} strokeWidth={2} />
                      ) : null}
                    </View>
                    <Text
                      variant="body"
                      weight="bold"
                      style={{
                        color: currentThemeMode === 'light' ? colors.primaryDark : colors.text,
                        marginTop: Spacing.xs,
                      }}
                    >
                      Claro (Solar)
                    </Text>
                    <Text variant="caption" style={{ color: colors.textSecondary, marginTop: 2 }}>
                      Recomendado para trabajo en campo bajo radiación solar directa (WCAG AAA).
                    </Text>
                  </Pressable>

                  {/* Opción 2: Oscuro */}
                  <Pressable
                    style={[
                      styles.themeOptionCard,
                      {
                        backgroundColor:
                          currentThemeMode === 'dark' ? colors.primarySoft : colors.surfaceSubtle,
                        borderColor:
                          currentThemeMode === 'dark' ? colors.primary : colors.border,
                      },
                      Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
                    ]}
                    onPress={() => handleSelectTheme('dark')}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: currentThemeMode === 'dark' }}
                    accessibilityLabel="Tema Oscuro"
                  >
                    <View style={styles.themeOptionHeader}>
                      <Moon
                        size={20}
                        color={currentThemeMode === 'dark' ? colors.primary : colors.textSecondary}
                        strokeWidth={1.5}
                      />
                      {currentThemeMode === 'dark' ? (
                        <Check size={16} color={colors.primary} strokeWidth={2} />
                      ) : null}
                    </View>
                    <Text
                      variant="body"
                      weight="bold"
                      style={{
                        color: currentThemeMode === 'dark' ? colors.primaryDark : colors.text,
                        marginTop: Spacing.xs,
                      }}
                    >
                      Oscuro (Gabinete)
                    </Text>
                    <Text variant="caption" style={{ color: colors.textSecondary, marginTop: 2 }}>
                      Carbón andino profundo para ambientes interiores y reducción de fatiga visual.
                    </Text>
                  </Pressable>

                  {/* Opción 3: Sistema */}
                  <Pressable
                    style={[
                      styles.themeOptionCard,
                      {
                        backgroundColor:
                          currentThemeMode === 'system' ? colors.primarySoft : colors.surfaceSubtle,
                        borderColor:
                          currentThemeMode === 'system' ? colors.primary : colors.border,
                      },
                      Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
                    ]}
                    onPress={() => handleSelectTheme('system')}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: currentThemeMode === 'system' }}
                    accessibilityLabel="Tema del Sistema"
                  >
                    <View style={styles.themeOptionHeader}>
                      <Monitor
                        size={20}
                        color={currentThemeMode === 'system' ? colors.primary : colors.textSecondary}
                        strokeWidth={1.5}
                      />
                      {currentThemeMode === 'system' ? (
                        <Check size={16} color={colors.primary} strokeWidth={2} />
                      ) : null}
                    </View>
                    <Text
                      variant="body"
                      weight="bold"
                      style={{
                        color: currentThemeMode === 'system' ? colors.primaryDark : colors.text,
                        marginTop: Spacing.xs,
                      }}
                    >
                      Automático
                    </Text>
                    <Text variant="caption" style={{ color: colors.textSecondary, marginTop: 2 }}>
                      Se adapta de forma transparente a las preferencias de su dispositivo.
                    </Text>
                  </Pressable>
                </View>
              </Card>

              {/* TARJETA 4: RETROALIMENTACIÓN ACÚSTICA Y SENSORIAL (VAL-MOTION-001) */}
              <Card
                style={[
                  styles.sectionCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: isSoundEnabled ? colors.primaryBorder : colors.border,
                  },
                ]}
              >
                <View style={styles.cardHeaderRow}>
                  <View style={styles.cardHeaderLeft}>
                    <View
                      style={[
                        styles.iconBadgeBox,
                        {
                          backgroundColor: isSoundEnabled ? colors.primarySoft : colors.surfaceSubtle,
                          borderColor: isSoundEnabled ? colors.primaryBorder : colors.border,
                        },
                      ]}
                    >
                      {isSoundEnabled ? (
                        <Volume2 size={18} color={colors.primary} strokeWidth={1.5} />
                      ) : (
                        <VolumeX size={18} color={colors.textSecondary} strokeWidth={1.5} />
                      )}
                    </View>
                    <View style={styles.cardHeaderText}>
                      <Text variant="h3" weight="bold" style={{ color: colors.text }}>
                        Retroalimentación Acústica
                      </Text>
                      <Text variant="bodySm" style={{ color: colors.textSecondary }}>
                        Tonos sensoriales discretos para operaciones de campo
                      </Text>
                    </View>
                  </View>

                  <Badge
                    size="sm"
                    variant={isSoundEnabled ? 'success' : 'neutral'}
                    label={isSoundEnabled ? 'Activo' : 'Desactivado'}
                  />
                </View>

                {/* Switch accesible para activar / desactivar sonido */}
                <View
                  style={[
                    styles.soundSwitchRow,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Switch
                    value={isSoundEnabled}
                    onValueChange={handleToggleSound}
                    label="Efectos de Sonido"
                    description="Reproducir tonos acústicos discretos al guardar labores en la cola offline y completar la sincronización."
                    accessibilityLabel="Activar o desactivar efectos de sonido"
                    accessibilityHint="Desactivado por defecto. Proporciona confirmación acústica en campo."
                    testID="sound-effects-switch"
                  />
                </View>

                {/* Botones de prueba interactiva */}
                <View style={styles.soundActionsRow}>
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Volume2 size={15} color={colors.primary} strokeWidth={1.5} />}
                    onPress={() => playPreviewSound('outbox_save')}
                    accessibilityLabel="Probar tono de guardado en cola offline"
                    testID="test-sound-outbox-btn"
                  >
                    Probar Guardado Offline
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Volume2 size={15} color={colors.primary} strokeWidth={1.5} />}
                    onPress={() => playPreviewSound('sync_success')}
                    accessibilityLabel="Probar tono de sincronización exitosa"
                    testID="test-sound-sync-btn"
                  >
                    Probar Sincronización
                  </Button>
                </View>

                {/* Nota técnica y accesibilidad */}
                <View
                  style={[
                    styles.soundInfoBanner,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Info size={16} color={colors.primary} strokeWidth={1.5} />
                  <Text
                    variant="caption"
                    style={{
                      color: colors.textSecondary,
                      marginLeft: Spacing.sm,
                      flex: 1,
                    }}
                  >
                    Desactivado por defecto. Diseñado con frecuencias puras y suaves (D5 / A5). Las transiciones táctiles respetan la preferencia useReducedMotion().
                  </Text>
                </View>
              </Card>

              {/* TARJETA 5: GUÍA INTERACTIVA DE PRIMER USO (VAL-ONBOARD-001) */}
              <Card
                style={[
                  styles.sectionCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={styles.cardHeaderRow}>
                  <View style={styles.cardHeaderLeft}>
                    <View
                      style={[
                        styles.iconBadgeBox,
                        {
                          backgroundColor: colors.primarySoft,
                          borderColor: colors.primaryBorder,
                        },
                      ]}
                    >
                      <BookOpen size={18} color={colors.primary} strokeWidth={1.5} />
                    </View>
                    <View style={styles.cardHeaderText}>
                      <Text variant="h3" weight="bold" style={{ color: colors.text }}>
                        Guía Interactiva de Primer Uso
                      </Text>
                      <Text variant="bodySm" style={{ color: colors.textSecondary }}>
                        Recorridos guiados por rol y persistencia de bienvenida
                      </Text>
                    </View>
                  </View>

                  <Badge
                    size="sm"
                    variant="neutral"
                    label="VAL-ONBOARD-001"
                  />
                </View>

                <Text
                  variant="body"
                  style={{
                    color: colors.text,
                    lineHeight: 20,
                    marginTop: Spacing.sm,
                    marginBottom: Spacing.md,
                  }}
                >
                  Proporciona un recorrido paso a paso no técnico de las funciones esenciales
                  para productores (cuaderno digital, fotos en campo, modo offline) y administradores
                  (consola ejecutiva, padrón, catastro satelital y configuración).
                </Text>

                <View style={[styles.onboardingActionsRow, isMobile && styles.onboardingActionsRowMobile]}>
                  <Button
                    variant="primary"
                    size="md"
                    onPress={() => handleOpenOnboarding('admin')}
                    accessibilityLabel="Iniciar guía de administrador"
                    testID="settings-admin-tour-btn"
                  >
                    Ver Guía de Administrador
                  </Button>

                  <Button
                    variant="outline"
                    size="md"
                    onPress={() => handleOpenOnboarding('productor')}
                    accessibilityLabel="Iniciar guía de productor"
                    testID="settings-producer-tour-btn"
                  >
                    Ver Guía de Productor
                  </Button>

                  <Button
                    variant="ghost"
                    size="md"
                    onPress={handleResetAllOnboarding}
                    accessibilityLabel="Reiniciar guías para todos los roles"
                    testID="settings-reset-tour-btn"
                  >
                    Reiniciar Recorridos
                  </Button>
                </View>
              </Card>

              {/* TARJETA 5: TELEMETRÍA Y ESTADO DEL SISTEMA */}
              <Card
                style={[
                  styles.sectionCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={styles.cardHeaderRow}>
                  <View style={styles.cardHeaderLeft}>
                    <View
                      style={[
                        styles.iconBadgeBox,
                        {
                          backgroundColor: colors.primarySoft,
                          borderColor: colors.primaryBorder,
                        },
                      ]}
                    >
                      <Activity size={18} color={colors.primary} strokeWidth={1.5} />
                    </View>
                    <View style={styles.cardHeaderText}>
                      <Text variant="h3" weight="bold" style={{ color: colors.text }}>
                        Telemetría y Salud del Sistema
                      </Text>
                      <Text variant="bodySm" style={{ color: colors.textSecondary }}>
                        Diagnóstico en tiempo real y componentes de ejecución
                      </Text>
                    </View>
                  </View>

                  <Badge
                    size="sm"
                    variant={isOnline ? 'online' : 'offline'}
                    label={isOnline ? 'Online' : 'Offline'}
                  />
                </View>

                {/* Métricas Técnicas */}
                <View style={styles.telemetryGrid}>
                  <View
                    style={[
                      styles.telemetryItem,
                      {
                        backgroundColor: colors.surfaceSubtle,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text variant="caption" weight="semibold" style={{ color: colors.textMuted }}>
                      ESTADO SERVICIO
                    </Text>
                    <Text variant="body" weight="bold" style={{ color: colors.primary, marginTop: 2 }}>
                      {health?.status === 'online' ? 'Operativo' : 'Desconectado'}
                    </Text>
                    <Text variant="caption" style={{ color: colors.textSecondary, marginTop: 2 }}>
                      GET /api/health
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.telemetryItem,
                      {
                        backgroundColor: colors.surfaceSubtle,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text variant="caption" weight="semibold" style={{ color: colors.textMuted }}>
                      RUNTIME BACKEND
                    </Text>
                    <Text variant="body" weight="bold" style={{ color: colors.text, marginTop: 2 }}>
                      {health?.runtime || 'Bun v1.3.6'}
                    </Text>
                    <Text variant="caption" style={{ color: colors.textSecondary, marginTop: 2 }}>
                      {health?.framework || 'Hono v4'}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.telemetryItem,
                      {
                        backgroundColor: colors.surfaceSubtle,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text variant="caption" weight="semibold" style={{ color: colors.textMuted }}>
                      BASE DE DATOS
                    </Text>
                    <Text variant="body" weight="bold" style={{ color: colors.text, marginTop: 2 }}>
                      PostgreSQL 17
                    </Text>
                    <Text variant="caption" style={{ color: colors.textSecondary, marginTop: 2 }}>
                      Cliente nativo pg con withTx
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.telemetryItem,
                      {
                        backgroundColor: colors.surfaceSubtle,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text variant="caption" weight="semibold" style={{ color: colors.textMuted }}>
                      LATENCIA LOCAL
                    </Text>
                    <Text variant="body" weight="bold" style={{ color: colors.text, marginTop: 2 }}>
                      {latencyMs !== null ? `${latencyMs} ms` : 'Calculando...'}
                    </Text>
                    <Text variant="caption" style={{ color: colors.textSecondary, marginTop: 2 }}>
                      Tiempo de respuesta de API
                    </Text>
                  </View>
                </View>

                {/* HISTORIAL DE AUDITORÍA DE SISTEMA */}
                <View style={styles.auditSection}>
                  <View style={styles.auditHeaderRow}>
                    <History size={16} color={colors.textSecondary} strokeWidth={1.5} />
                    <Text
                      variant="body"
                      weight="bold"
                      style={{ color: colors.text, marginLeft: Spacing.xs }}
                    >
                      Historial de Auditoría de Sistema ({config?.auditHistory?.length || 0})
                    </Text>
                  </View>

                  {config?.auditHistory && config.auditHistory.length > 0 ? (
                    <View style={styles.auditList}>
                      {config.auditHistory.slice(0, 10).map((log, index) => {
                        const isModeChange = log.action === 'SWITCH_MODE';
                        const isReset = log.action === 'RESET_DATA';
                        const isMaint = log.action === 'MAINTENANCE_TOGGLE';

                        return (
                          <View
                            key={log.id || `audit-${index}`}
                            style={[
                              styles.auditCard,
                              {
                                backgroundColor: colors.surfaceSubtle,
                                borderColor: colors.border,
                              },
                            ]}
                          >
                            <View style={styles.auditTopRow}>
                              <Badge
                                size="sm"
                                variant={
                                  isReset
                                    ? 'danger'
                                    : isModeChange
                                    ? 'warning'
                                    : isMaint
                                    ? 'altitude'
                                    : 'neutral'
                                }
                                label={log.action}
                              />
                              <Text variant="caption" style={{ color: colors.textMuted }}>
                                {formatTimestamp(log.timestamp)}
                              </Text>
                            </View>

                            <View style={styles.auditDetailsRow}>
                              <Text variant="bodySm" weight="medium" style={{ color: colors.text }}>
                                Ejecutado por: {log.executedBy || 'Administrador'}
                              </Text>
                              {log.newMode ? (
                                <Text
                                  variant="caption"
                                  weight="bold"
                                  style={{ color: colors.textSecondary }}
                                >
                                  Modo: {log.newMode}
                                </Text>
                              ) : null}
                            </View>

                            {log.details ? (
                              <Text
                                variant="caption"
                                style={{ color: colors.textSecondary, marginTop: 3 }}
                              >
                                {log.details}
                              </Text>
                            ) : null}

                            {log.reason ? (
                              <Text
                                variant="caption"
                                style={{ color: colors.textMuted, fontStyle: 'italic', marginTop: 2 }}
                              >
                                Motivo: {log.reason}
                              </Text>
                            ) : null}
                          </View>
                        );
                      })}
                    </View>
                  ) : (
                    <View
                      style={[
                        styles.emptyAuditBox,
                        {
                          backgroundColor: colors.surfaceSubtle,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <FileText size={20} color={colors.textMuted} strokeWidth={1.5} />
                      <Text
                        variant="bodySm"
                        style={{ color: colors.textMuted, marginTop: Spacing.xs }}
                      >
                        No hay registros de auditoría aún.
                      </Text>
                    </View>
                  )}
                </View>
              </Card>
            </>
          )}
        </View>
      </ScrollView>

      {/* MODAL: CAMBIO DE MODO DE ENTORNO */}
      <Modal
        visible={showSwitchModeModal}
        transparent
        animationType="fade"
        onRequestClose={() => !isSubmittingSwitchMode && setShowSwitchModeModal(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => !isSubmittingSwitchMode && setShowSwitchModeModal(false)}
          />
          <View
            style={[
              styles.modalDialog,
              {
                backgroundColor: colors.surface,
                borderColor: colors.borderStrong,
              },
            ]}
          >
            <View style={styles.modalHeaderRow}>
              <View
                style={[
                  styles.modalIconBox,
                  {
                    backgroundColor:
                      switchModeTarget === 'PRODUCCION' ? colors.primarySoft : colors.warningSoft,
                    borderColor:
                      switchModeTarget === 'PRODUCCION' ? colors.primaryBorder : colors.warning,
                  },
                ]}
              >
                <Database
                  size={20}
                  color={switchModeTarget === 'PRODUCCION' ? colors.primary : colors.warning}
                  strokeWidth={1.5}
                />
              </View>
              <View style={styles.modalHeaderText}>
                <Text variant="h3" weight="bold" style={{ color: colors.text }}>
                  Confirmar Cambio de Entorno
                </Text>
                <Text variant="caption" style={{ color: colors.textSecondary }}>
                  Acción de control administrativo y auditoría
                </Text>
              </View>
            </View>

            <View style={styles.modalBody}>
              <Text variant="body" style={{ color: colors.text, marginBottom: Spacing.sm }}>
                Está a punto de cambiar el sistema al entorno{' '}
                <Text variant="body" weight="bold" style={{ color: colors.primary }}>
                  {switchModeTarget === 'PRODUCCION' ? 'Producción Limpia' : 'Pruebas N=14'}
                </Text>
                .
              </Text>

              <View
                style={[
                  styles.modalWarningBox,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Info size={16} color={colors.textSecondary} strokeWidth={1.5} style={{ marginRight: 6 }} />
                <Text variant="caption" style={{ color: colors.textSecondary, flex: 1 }}>
                  {switchModeTarget === 'PRODUCCION'
                    ? 'Se reconfigurará la base de datos limpia para operación agronómica real, conservando su cuenta de administrador.'
                    : 'Se sembrarán automáticamente los 14 productores cuasi-experimentales de Andarapa con parcelas y datos de prueba.'}
                </Text>
              </View>

              <Input
                label="Motivo del cambio (Opcional)"
                placeholder="Ej. Inicio de campaña agrícola 2026-2027"
                value={switchModeReason}
                onChangeText={setSwitchModeReason}
                editable={!isSubmittingSwitchMode}
                containerStyle={{ marginTop: Spacing.sm }}
              />
            </View>

            <View style={styles.modalFooter}>
              <Button
                title="Cancelar"
                variant="outline"
                size="md"
                disabled={isSubmittingSwitchMode}
                onPress={() => setShowSwitchModeModal(false)}
                style={{ flex: 1 }}
              />
              <Button
                title={switchModeTarget === 'PRODUCCION' ? 'Activar Producción' : 'Activar Pruebas'}
                variant={switchModeTarget === 'PRODUCCION' ? 'primary' : 'secondary'}
                size="md"
                loading={isSubmittingSwitchMode}
                onPress={confirmSwitchMode}
                style={{ flex: 1.3 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL: RESTABLECIMIENTO TOTAL DE DATOS */}
      <Modal
        visible={showResetModal}
        transparent
        animationType="fade"
        onRequestClose={() => !isSubmittingReset && setShowResetModal(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => !isSubmittingReset && setShowResetModal(false)}
          />
          <View
            style={[
              styles.modalDialog,
              {
                backgroundColor: colors.surface,
                borderColor: colors.danger,
              },
            ]}
          >
            <View style={styles.modalHeaderRow}>
              <View
                style={[
                  styles.modalIconBox,
                  {
                    backgroundColor: colors.dangerSoft,
                    borderColor: colors.danger,
                  },
                ]}
              >
                <RotateCcw size={20} color={colors.danger} strokeWidth={1.5} />
              </View>
              <View style={styles.modalHeaderText}>
                <Text variant="h3" weight="bold" style={{ color: colors.danger }}>
                  Restablecer Datos Iniciales
                </Text>
                <Text variant="caption" style={{ color: colors.textSecondary }}>
                  Acción irreversible sobre el estado actual
                </Text>
              </View>
            </View>

            <View style={styles.modalBody}>
              <Text variant="body" style={{ color: colors.text, marginBottom: Spacing.xs }}>
                Esta acción restablecerá por completo todos los registros agronómicos y labores al estado inicial del modo{' '}
                <Text variant="body" weight="bold" style={{ color: colors.text }}>
                  {currentMode}
                </Text>
                .
              </Text>

              <View
                style={[
                  styles.modalWarningBox,
                  {
                    backgroundColor: colors.dangerSoft,
                    borderColor: colors.danger,
                    marginVertical: Spacing.sm,
                  },
                ]}
              >
                <AlertTriangle
                  size={16}
                  color={colors.danger}
                  strokeWidth={1.5}
                  style={{ marginRight: 6 }}
                />
                <Text variant="caption" weight="medium" style={{ color: colors.danger, flex: 1 }}>
                  Todas las labores registradas, evidencias fotográficas temporales y actividades se reiniciarán.
                </Text>
              </View>

              <Input
                label='Escriba "RESET_CONFIRM" para autorizar'
                placeholder="RESET_CONFIRM"
                value={resetConfirmInput}
                onChangeText={setResetConfirmInput}
                editable={!isSubmittingReset}
                autoCapitalize="characters"
                containerStyle={{ marginBottom: Spacing.xs }}
              />

              <Input
                label="Motivo del restablecimiento (Opcional)"
                placeholder="Ej. Reinicio de pruebas cuasi-experimentales"
                value={resetReason}
                onChangeText={setResetReason}
                editable={!isSubmittingReset}
              />
            </View>

            <View style={styles.modalFooter}>
              <Button
                title="Cancelar"
                variant="outline"
                size="md"
                disabled={isSubmittingReset}
                onPress={() => setShowResetModal(false)}
                style={{ flex: 1 }}
              />
              <Button
                title="Confirmar Restablecimiento"
                variant="danger"
                size="md"
                loading={isSubmittingReset}
                disabled={resetConfirmInput.trim() !== 'RESET_CONFIRM'}
                onPress={confirmResetData}
                style={{ flex: 1.4 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL: GUÍA INTERACTIVA DE PRIMER USO */}
      <OnboardingGuideModal
        visible={showOnboardingModal}
        onClose={() => setShowOnboardingModal(false)}
        role={onboardingModalRole}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  onboardingActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  onboardingActionsRowMobile: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  scrollContent: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.base,
  },
  scrollContentDesktop: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.xl,
    alignItems: 'center',
  },
  mainWrapper: {
    width: '100%',
  },
  mainWrapperDesktop: {
    maxWidth: 1280, // Restricción max-w-7xl
  },
  loadingContainer: {
    paddingVertical: Spacing.md,
  },
  sectionCard: {
    marginBottom: Spacing.base,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.base,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: Spacing.sm,
  },
  iconBadgeBox: {
    width: 38,
    height: 38,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  cardHeaderText: {
    flex: 1,
  },
  infoBox: {
    padding: Spacing.md,
    borderRadius: Radius.sm,
    borderWidth: 1,
    marginBottom: Spacing.base,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing.xs + 2,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  actionsRowMobile: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  actionBtn: {
    flex: 1,
  },
  switchWrapper: {
    paddingVertical: Spacing.xs,
    marginBottom: Spacing.sm,
  },
  impactWarningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: Spacing.md,
    borderRadius: Radius.sm,
    borderWidth: 1,
    marginBottom: Spacing.base,
  },
  messageInputWrapper: {
    marginTop: Spacing.xs,
  },
  themeGrid: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  themeGridMobile: {
    flexDirection: 'column',
  },
  themeOptionCard: {
    flex: 1,
    padding: Spacing.md,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  themeOptionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  soundSwitchRow: {
    padding: Spacing.md,
    borderRadius: Radius.sm,
    borderWidth: 1,
    marginTop: Spacing.md,
  },
  soundActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  soundInfoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: Radius.sm,
    borderWidth: 1,
    marginTop: Spacing.md,
  },
  telemetryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.base,
  },
  telemetryItem: {
    flex: 1,
    minWidth: 140,
    padding: Spacing.md,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  auditSection: {
    marginTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.06)',
    paddingTop: Spacing.md,
  },
  auditHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  auditList: {
    gap: Spacing.sm,
  },
  auditCard: {
    padding: Spacing.md,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  auditTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs,
  },
  auditDetailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  emptyAuditBox: {
    padding: Spacing.xl,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.base,
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  modalDialog: {
    width: '100%',
    maxWidth: 480,
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.lg,
    zIndex: 10,
    elevation: 8,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  modalIconBox: {
    width: 40,
    height: 40,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  modalHeaderText: {
    flex: 1,
  },
  modalBody: {
    marginBottom: Spacing.lg,
  },
  modalWarningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.sm + 2,
    borderRadius: Radius.sm,
    borderWidth: 1,
    marginBottom: Spacing.xs,
  },
  modalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
});
