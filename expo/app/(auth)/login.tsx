// expo/app/(auth)/login.tsx
// Portal de Inicio de Sesión Oficial - AGRONEX Enterprise Agritech OS
// Rediseño Symmetrical Andean Botanical Precision • Cero Emojis • WCAG AA/AAA
// Layout simétrico responsivo con ancho máximo de escritorio (max-w-md: 448px)
// Cumple con VAL-AUTH-001, VAL-AUTH-002, VAL-AUTH-003

import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Pressable,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '../../src/context/AppProvider';
import { useTheme } from '../../src/theme/ThemeProvider';
import { useResponsive } from '../../src/theme/useResponsive';
import { Radius, Spacing } from '../../src/theme/tokens';
import {
  Text,
  Input,
  Button,
  Card,
  Badge,
} from '../../src/components/ui';
import { Icon } from '../../src/theme/icons';
import { AgronexLogo } from '../../src/components/AgronexLogo';
import { UserAvatar } from '../../src/components/UserAvatar';
import { useToast } from '../../src/components';
import { isValidDni } from '../../src/utils/formValidation';

const DON_FORTUNATO_AVATAR =
  'https://lh3.googleusercontent.com/aida/AEtjO1WxLk_6jBkzbPkAqjaqo6revmqbLzTMyNwewpWw6BsDRobMr-LDcX0Agd_RZ-ltaAsVYv1wbKH6yWhjW2rbz1jYrQdVgPki_GC_Yu9K__Lkni24VOxwyvNH-o6AiBINXhY3BqX85LfeJgv0CPFZuEdQw2pq6ux1eBYY5ED0xgg4SvcuKwEKWwmKMt3T76kDO0MPTNu50VuVSWtmZnMW9369Sf754YMUuOC1cOWbYycqPQkQI-xcfElxLLo';

// El selector de roles demo está activo por defecto para pruebas y evaluación de campo
const SHOW_DEMO_ACCESS = process.env.EXPO_PUBLIC_ENABLE_DEMO_ACCESS !== '0';

export default function LoginScreen() {
  const router = useRouter();
  const { login, isOnline, user, isLoadingSession } = useApp();
  const { colors, isDark } = useTheme();
  const { isDesktop } = useResponsive();
  const toast = useToast();

  const [dni, setDni] = useState('');
  const [password, setPassword] = useState('');
  const [dniError, setDniError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Redirección reactiva si ya existe una sesión autenticada
  useEffect(() => {
    if (!isLoadingSession && user) {
      if (user.role === 'admin') {
        router.replace('/(admin)');
      } else {
        router.replace('/(productor)');
      }
    }
  }, [user, isLoadingSession]);

  const handleLogin = async (targetDni?: string, targetPass?: string) => {
    const finalDni = (targetDni !== undefined ? targetDni : dni).trim();
    const finalPass = (targetPass !== undefined ? targetPass : password).trim();

    let hasValidationError = false;

    // Validación estricta de DNI: exactamente 8 dígitos numéricos (VAL-AUTH-002)
    if (!finalDni) {
      setDniError('El DNI es obligatorio y debe tener 8 dígitos numéricos');
      hasValidationError = true;
    } else if (!isValidDni(finalDni)) {
      setDniError('El DNI debe contener exactamente 8 dígitos numéricos');
      hasValidationError = true;
    } else {
      setDniError(null);
    }

    // Validación de contraseña obligatoria
    if (!finalPass) {
      setPasswordError('Por favor ingrese su contraseña de acceso');
      hasValidationError = true;
    } else {
      setPasswordError(null);
    }

    if (hasValidationError) {
      return;
    }

    setLoading(true);
    setFormError(null);

    try {
      const result = await login(finalDni, finalPass);
      if (result.ok && result.user) {
        toast.success(
          'Sesión Iniciada',
          `Bienvenido a AGRONEX, ${result.user.name || 'Usuario'}.`
        );
        // Redirección basada en roles institucional (VAL-AUTH-003)
        if (result.user.role === 'admin') {
          router.replace('/(admin)');
        } else {
          router.replace('/(productor)');
        }
      } else {
        const msg = result.error || 'Credenciales no reconocidas en el sistema.';
        setFormError(msg);
      }
    } catch {
      setFormError('Error de conexión con el servidor. Intente nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  const selectDemoRole = (role: 'productor' | 'admin') => {
    setDniError(null);
    setPasswordError(null);
    setFormError(null);

    if (role === 'productor') {
      const demoDni = '20000002';
      const demoPass = 'DemoPassword2026';
      setDni(demoDni);
      setPassword(demoPass);
      handleLogin(demoDni, demoPass);
    } else {
      const demoDni = '10000001';
      const demoPass = 'DemoPassword2026';
      setDni(demoDni);
      setPassword(demoPass);
      handleLogin(demoDni, demoPass);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.rootContainer, { backgroundColor: colors.background }]}
    >
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingVertical: isDesktop ? Spacing['4xl'] : Spacing.xl,
            paddingHorizontal: Spacing.base,
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Contenedor central simétrico con restricción max-w-md (448px) (VAL-AUTH-001) */}
        <View style={styles.formConstraintContainer}>
          {/* 1. Encabezado de Marca AGRONEX Simétrico */}
          <View style={styles.brandingHeader}>
            <AgronexLogo
              variant="principal"
              theme={isDark ? 'dark' : 'light'}
              height={104}
              showTagline={false}
            />
            <Text
              variant="body"
              color="secondary"
              align="center"
              style={styles.brandingSubtitle}
            >
              Sistema de Trazabilidad y Gestión Agrícola
            </Text>
            <View style={styles.telemetryBadgeRow}>
              <Badge
                label="Andarapa (2,850 m s.n.m.)"
                variant="altitude"
                size="sm"
              />
              <Badge
                label={isOnline ? 'En línea' : 'Sin red'}
                variant={isOnline ? 'online' : 'offline'}
                size="sm"
              />
            </View>
          </View>

          {/* 2. Selector Rápido de Roles Demo */}
          {SHOW_DEMO_ACCESS && (
            <Card
              variant="flat"
              padding="md"
              style={[
                styles.demoCardContainer,
                {
                  backgroundColor: isDark ? colors.surfaceSubtle : '#F2F6F3',
                  borderColor: isDark ? colors.border : '#D5E2D8',
                },
              ]}
            >
              <View style={styles.demoSectionHeader}>
                <Icon name="sparkles" size={14} color={colors.primary} />
                <Text
                  variant="caption"
                  weight="bold"
                  color="primary"
                  style={styles.demoSectionTitle}
                >
                  ACCESO DEMO RÁPIDO
                </Text>
              </View>

              <View
                style={[
                  styles.demoRolesGrid,
                  { flexDirection: isDesktop ? 'row' : 'column' },
                ]}
              >
                {/* Don Fortunato Quispe - Productor */}
                <Pressable
                  style={({ pressed }) => [
                    styles.demoRoleButton,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      opacity: pressed || loading ? 0.85 : 1,
                    },
                    Platform.OS === 'web' && ({
                      cursor: loading ? 'not-allowed' : 'pointer',
                    } as any),
                  ]}
                  onPress={() => selectDemoRole('productor')}
                  disabled={loading}
                  accessibilityRole="button"
                  accessibilityLabel="Ingresar como Productor Don Fortunato Quispe"
                >
                  <UserAvatar
                    uri={DON_FORTUNATO_AVATAR}
                    size={34}
                    role="productor"
                    name="Don Fortunato Quispe"
                    showOnlinePip={false}
                  />
                  <View style={styles.demoRoleTextCol}>
                    <Text variant="bodySm" weight="bold" color="text" numberOfLines={1}>
                      {isDesktop ? 'D. Fortunato' : 'Don Fortunato Quispe'}
                    </Text>
                    <Text variant="caption" color="secondary" numberOfLines={1}>
                      {isDesktop ? 'Productor • 20000002' : 'Productor Agrícola • DNI 20000002'}
                    </Text>
                  </View>
                  <Icon name="arrow_right" size={14} color={colors.primary} />
                </Pressable>

                {/* Ing. Administrador - Admin */}
                <Pressable
                  style={({ pressed }) => [
                    styles.demoRoleButton,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      opacity: pressed || loading ? 0.85 : 1,
                    },
                    Platform.OS === 'web' && ({
                      cursor: loading ? 'not-allowed' : 'pointer',
                    } as any),
                  ]}
                  onPress={() => selectDemoRole('admin')}
                  disabled={loading}
                  accessibilityRole="button"
                  accessibilityLabel="Ingresar como Administrador"
                >
                  <UserAvatar
                    uri={null}
                    size={34}
                    role="admin"
                    name="Ing. Administrador"
                    showOnlinePip={false}
                  />
                  <View style={styles.demoRoleTextCol}>
                    <Text variant="bodySm" weight="bold" color="text" numberOfLines={1}>
                      {isDesktop ? 'Administrador' : 'Ing. Administrador'}
                    </Text>
                    <Text variant="caption" color="secondary" numberOfLines={1}>
                      {isDesktop ? 'Gestión • 10000001' : 'Administrador • DNI 10000001'}
                    </Text>
                  </View>
                  <Icon name="arrow_right" size={14} color={colors.primary} />
                </Pressable>
              </View>
            </Card>
          )}

          {/* 3. Tarjeta Principal de Autenticación con Hairline Border */}
          <Card variant="elevated" padding="xl" style={styles.authCard}>
            <View style={styles.authCardHeader}>
              <Text variant="h2" weight="bold" color="text" align="center">
                Iniciar Sesión
              </Text>
              <Text variant="bodySm" color="muted" align="center">
                Ingrese sus credenciales de acceso institucional
              </Text>
            </View>

            {/* Alerta de Error de Servidor Contextual */}
            {formError && (
              <View
                style={[
                  styles.errorAlertBanner,
                  {
                    backgroundColor: isDark ? 'rgba(239, 68, 68, 0.15)' : '#FEF3F2',
                    borderColor: isDark ? 'rgba(239, 68, 68, 0.4)' : '#FECDCA',
                  },
                ]}
                accessibilityRole="alert"
                accessibilityLiveRegion="assertive"
              >
                <Icon name="circle_alert" size={16} color={colors.danger} />
                <Text
                  variant="bodySm"
                  color="danger"
                  weight="medium"
                  style={styles.errorAlertText}
                >
                  {formError}
                </Text>
              </View>
            )}

            <View style={styles.fieldsContainer}>
              {/* Campo DNI con validación estricta de 8 dígitos numéricos (VAL-AUTH-002) */}
              <Input
                label="DOCUMENTO DE IDENTIDAD (DNI)"
                placeholder="8 dígitos numéricos"
                value={dni}
                onChangeText={(val) => {
                  const sanitized = val.replace(/\D/g, '').slice(0, 8);
                  setDni(sanitized);
                  if (dniError) setDniError(null);
                  if (formError) setFormError(null);
                }}
                keyboardType="number-pad"
                maxLength={8}
                error={dniError || undefined}
                required
                clearable
                leftIcon={
                  <Icon
                    name="user"
                    size={18}
                    color={dniError ? colors.danger : colors.textSecondary}
                  />
                }
                accessibilityLabel="Número de DNI"
                accessibilityHint="Ingrese su documento de identidad de 8 dígitos numéricos"
                autoComplete="username"
                textContentType="username"
              />

              {/* Campo Contraseña con alternador de visibilidad */}
              <Input
                label="CONTRASEÑA"
                placeholder="Ingrese su contraseña"
                value={password}
                onChangeText={(val) => {
                  setPassword(val);
                  if (passwordError) setPasswordError(null);
                  if (formError) setFormError(null);
                }}
                secureTextEntry
                showPasswordToggle
                error={passwordError || undefined}
                required
                leftIcon={
                  <Icon
                    name="shield"
                    size={18}
                    color={passwordError ? colors.danger : colors.textSecondary}
                  />
                }
                accessibilityLabel="Contraseña de Acceso"
                accessibilityHint="Ingrese su contraseña institucional"
                autoComplete="current-password"
                textContentType="password"
              />

              {/* Botón de Envío Ergonómico Táctil */}
              <Button
                title="Iniciar Sesión"
                variant="primary"
                size="lg"
                fullWidth
                loading={loading}
                disabled={loading}
                rightIcon={<Icon name="arrow_right" size={18} color="#FFFFFF" />}
                onPress={() => handleLogin()}
                accessibilityLabel="Iniciar Sesión en AGRONEX"
                style={styles.submitButton}
              />
            </View>
          </Card>

          {/* 4. Pie de Página Institucional */}
          <View style={styles.footerContainer}>
            <Text variant="caption" color="muted" align="center">
              AGRONEX OS • Palto Hass Andarapa
            </Text>
            <Text variant="caption" color="muted" align="center">
              Trazabilidad Territorial y Cuaderno Digital de Campo
            </Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Contenedor estricto centrado con max-w-md (448px) tanto en móvil como en escritorio (VAL-AUTH-001)
  formConstraintContainer: {
    width: '100%',
    maxWidth: 448,
    gap: Spacing.lg,
    alignSelf: 'center',
  },
  brandingHeader: {
    alignItems: 'center',
    gap: Spacing.xs,
  },
  brandingSubtitle: {
    marginTop: 2,
    letterSpacing: -0.2,
  },
  telemetryBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.xs,
  },
  demoCardContainer: {
    borderWidth: 1,
    borderRadius: Radius.md,
    gap: Spacing.sm,
  },
  demoSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  demoSectionTitle: {
    letterSpacing: 0.6,
  },
  demoRolesGrid: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  demoRoleButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.sm,
    borderRadius: Radius.sm,
    borderWidth: 1,
    minHeight: 48,
  },
  demoRoleTextCol: {
    flex: 1,
    gap: 1,
  },
  authCard: {
    borderRadius: Radius.lg,
    gap: Spacing.lg,
  },
  authCardHeader: {
    alignItems: 'center',
    gap: 4,
  },
  errorAlertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  errorAlertText: {
    flex: 1,
    lineHeight: 18,
  },
  fieldsContainer: {
    gap: Spacing.md,
  },
  submitButton: {
    marginTop: Spacing.xs,
  },
  footerContainer: {
    alignItems: 'center',
    gap: 2,
    paddingVertical: Spacing.xs,
  },
});
