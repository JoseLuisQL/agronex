// expo/app/(auth)/login.tsx
// Portal Minimalista de Inicio de Sesión - AGRONEX OS
// Andean Clarity System - Cero Emojis - Cero Em-Dashes - WCAG AA/AAA

import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Pressable,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '../../src/context/AppProvider';
import { useTheme } from '../../src/theme/ThemeProvider';
import { Radius, Spacing, Fonts } from '../../src/theme/tokens';
import {
  Text,
  Input,
  Button,
  Card,
  SystemIllustration,
} from '../../src/components/ui';
import { Icon } from '../../src/theme/icons';
import { AgronexLogo } from '../../src/components/AgronexLogo';
import { useToast } from '../../src/components';
import { isValidDni } from '../../src/utils/formValidation';

const SHOW_DEMO_ACCESS = process.env.EXPO_PUBLIC_ENABLE_DEMO_ACCESS === '1';

export default function LoginScreen() {
  const router = useRouter();
  const { login, isOnline, user, isLoadingSession, systemMode } = useApp();
  const { colors, isDark, toggleTheme } = useTheme();
  const { width: windowWidth } = useWindowDimensions();
  const isWideLayout = windowWidth >= 920;
  const toast = useToast();
  const showQuickTestAccess = SHOW_DEMO_ACCESS && systemMode !== 'PRODUCCION';

  const [dni, setDni] = useState('');
  const [password, setPassword] = useState('');
  const [dniError, setDniError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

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

    if (!finalDni) {
      setDniError('Ingrese su número de DNI (8 dígitos)');
      hasValidationError = true;
    } else if (!isValidDni(finalDni)) {
      setDniError('El DNI debe contener 8 dígitos numéricos');
      hasValidationError = true;
    } else {
      setDniError(null);
    }

    if (!finalPass) {
      setPasswordError('Ingrese su contraseña');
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
          `Bienvenido, ${result.user.name || 'Usuario'}.`
        );
        if (result.user.role === 'admin') {
          router.replace('/(admin)');
        } else {
          router.replace('/(productor)');
        }
      } else {
        setFormError(result.error || 'Credenciales incorrectas.');
      }
    } catch {
      setFormError('No se pudo conectar con el servidor.');
    } finally {
      setLoading(false);
    }
  };

  const selectDemoRole = (role: 'productor' | 'admin') => {
    setDniError(null);
    setPasswordError(null);
    setFormError(null);

    const demoDni = role === 'productor' ? '20000002' : '10000001';
    setDni(demoDni);
    setPassword('');
    toast.info(
      'DNI demo completado',
      'Ingrese la contraseña explícitamente provisionada para este entorno.'
    );
  };

  const resolvedDangerBorder =
    (colors as { dangerBorder?: string }).dangerBorder ?? colors.danger;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.rootContainer, { backgroundColor: colors.background }]}
    >
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.container, isWideLayout && styles.containerWide]}>
          {/* Barra Superior: Identidad + Estado + Tema */}
          <View style={styles.topBar}>
            <View style={styles.brandRow}>
              <AgronexLogo
                variant="symbol"
                theme={isDark ? 'dark' : 'light'}
                height={28}
              />
              <View>
                <Text style={[styles.brandTitle, { color: colors.text }]}>
                  AGRONEX
                </Text>
                <Text style={[styles.brandSubtitle, { color: colors.textMuted }]}>
                  TRAZABILIDAD AGRÍCOLA
                </Text>
              </View>
            </View>

            <View style={styles.topRightActions}>
              <View
                style={[
                  styles.statusPill,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View
                  style={[
                    styles.statusDot,
                    {
                      backgroundColor: isOnline ? colors.primary : colors.warning,
                    },
                  ]}
                />
                <Text style={[styles.statusText, { color: colors.textSecondary }]}>
                  {isOnline ? 'En línea' : 'Local'}
                </Text>
              </View>

              <Pressable
                onPress={toggleTheme}
                style={({ pressed, hovered }: any) => [
                  styles.themeBtn,
                  {
                    backgroundColor:
                      hovered || pressed ? colors.primarySoft : colors.surfaceSubtle,
                    borderColor: colors.border,
                  },
                  Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
                ]}
                accessibilityRole="button"
                accessibilityLabel={
                  isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
                }
                hitSlop={8}
              >
                <Icon
                  name={isDark ? 'sun' : 'moon'}
                  size={16}
                  color={isDark ? colors.warning : colors.textSecondary}
                />
              </Pressable>
            </View>
          </View>

          {/* Tarjeta Única de Autenticación */}
          <Card variant="elevated" padding={0} style={styles.authCard}>
            <View style={[styles.authCardBody, isWideLayout && styles.authCardBodyWide]}>
              <View
                style={[
                  styles.loginHeroPanel,
                  isWideLayout ? styles.loginHeroPanelWide : styles.loginHeroPanelMobile,
                ]}
              >
                <SystemIllustration
                  name="loginAndeanLandscape"
                  contentFit="cover"
                  style={styles.loginHeroImage}
                  accessibilityLabel="Paisaje andino de parcelas de palto Hass"
                />
              </View>

              <View style={[styles.authFormPanel, isWideLayout && styles.authFormPanelWide]}>
            <View style={styles.cardHeader}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                Iniciar sesión
              </Text>
              <Text style={[styles.cardSubtitle, { color: colors.textSecondary }]}>
                Ingrese su DNI y contraseña para continuar
              </Text>
            </View>

            {formError ? (
              <View
                style={[
                  styles.errorBanner,
                  {
                    backgroundColor: colors.dangerSoft,
                    borderColor: resolvedDangerBorder,
                  },
                ]}
                accessibilityRole="alert"
                accessibilityLiveRegion="assertive"
              >
                <Icon name="alert_circle" size={15} color={colors.danger} />
                <Text style={[styles.errorText, { color: colors.danger }]}>
                  {formError}
                </Text>
              </View>
            ) : null}

            <View style={styles.fieldsStack}>
              <Input
                label="DNI"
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
                    size={16}
                    color={dniError ? colors.danger : colors.textSecondary}
                  />
                }
                accessibilityLabel="Documento de Identidad (DNI)"
                autoComplete="username"
                textContentType="username"
              />

              <Input
                label="Contraseña"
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
                    name="lock"
                    size={16}
                    color={passwordError ? colors.danger : colors.textSecondary}
                  />
                }
                accessibilityLabel="Contraseña"
                autoComplete="current-password"
                textContentType="password"
              />

              <Button
                title={loading ? 'Verificando...' : 'Ingresar'}
                variant="primary"
                size="md"
                fullWidth
                loading={loading}
                disabled={loading}
                rightIcon={
                  <Icon
                    name="arrow_right"
                    size={16}
                    color={colors.onPrimary || colors.textInverse}
                  />
                }
                onPress={() => handleLogin()}
                accessibilityLabel="Ingresar al Sistema"
                style={styles.submitBtn}
              />
            </View>

            {/* Acceso Rápido Compacto Integrado (Solo visible en Modo Pruebas) */}
            {showQuickTestAccess ? (
              <View
                style={[
                  styles.demoBlock,
                  { borderTopColor: colors.border },
                ]}
              >
                <Text style={[styles.demoLabel, { color: colors.textMuted }]}>
                  ACCESO RÁPIDO DE PRUEBA
                </Text>

                <View style={styles.demoRow}>
                  <Pressable
                    onPress={() => selectDemoRole('productor')}
                    disabled={loading}
                    style={({ pressed, hovered }: any) => [
                      styles.demoChip,
                      {
                        backgroundColor:
                          hovered || pressed ? colors.primarySoft : colors.surfaceSubtle,
                        borderColor: colors.border,
                        opacity: loading ? 0.6 : 1,
                      },
                      Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Acceso directo Productor"
                  >
                    <Icon name="sprout" size={14} color={colors.primary} />
                    <View style={styles.demoChipTextCol}>
                      <Text
                        style={[styles.demoChipTitle, { color: colors.text }]}
                        numberOfLines={1}
                      >
                        Productor
                      </Text>
                      <Text
                        style={[styles.demoChipSub, { color: colors.textMuted }]}
                        numberOfLines={1}
                      >
                        20000002
                      </Text>
                    </View>
                  </Pressable>

                  <Pressable
                    onPress={() => selectDemoRole('admin')}
                    disabled={loading}
                    style={({ pressed, hovered }: any) => [
                      styles.demoChip,
                      {
                        backgroundColor:
                          hovered || pressed ? colors.primarySoft : colors.surfaceSubtle,
                        borderColor: colors.border,
                        opacity: loading ? 0.6 : 1,
                      },
                      Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Acceso directo Administrador"
                  >
                    <Icon name="shield_check" size={14} color={colors.primary} />
                    <View style={styles.demoChipTextCol}>
                      <Text
                        style={[styles.demoChipTitle, { color: colors.text }]}
                        numberOfLines={1}
                      >
                        Administrador
                      </Text>
                      <Text
                        style={[styles.demoChipSub, { color: colors.textMuted }]}
                        numberOfLines={1}
                      >
                        10000001
                      </Text>
                    </View>
                  </Pressable>
                </View>
              </View>
            ) : null}
              </View>
            </View>
          </Card>

          {/* Pie Minimalista de 1 Línea */}
          <Text style={[styles.footerText, { color: colors.textMuted }]}>
            AGRONEX OS · Cuaderno de Campo y Trazabilidad QR
          </Text>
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
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.lg,
  },
  container: {
    width: '100%',
    maxWidth: 380,
    gap: Spacing.md,
    alignSelf: 'center',
  },
  containerWide: {
    maxWidth: 920,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandTitle: {
    fontSize: 15,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    letterSpacing: 0.4,
    lineHeight: 18,
  },
  brandSubtitle: {
    fontSize: 9,
    fontFamily: Fonts.mono,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  topRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: Radius.full,
  },
  statusText: {
    fontSize: 11,
    fontFamily: Fonts.body,
    fontWeight: '600',
  },
  themeBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  authCard: {
    borderRadius: Radius.lg,
    overflow: 'hidden',
  },
  authCardBody: {
    width: '100%',
  },
  authCardBodyWide: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  loginHeroPanel: {
    width: '100%',
    overflow: 'hidden',
  },
  loginHeroPanelMobile: {
    height: 132,
  },
  loginHeroPanelWide: {
    width: 410,
    minHeight: 500,
  },
  loginHeroImage: {
    width: '100%',
    height: '100%',
  },
  authFormPanel: {
    width: '100%',
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  authFormPanelWide: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
  cardHeader: {
    gap: 2,
  },
  cardTitle: {
    fontSize: 18,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  cardSubtitle: {
    fontSize: 12,
    fontFamily: Fonts.body,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontFamily: Fonts.body,
    fontWeight: '500',
    lineHeight: 16,
  },
  fieldsStack: {
    gap: 12,
  },
  submitBtn: {
    marginTop: 4,
  },
  demoBlock: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    gap: 8,
  },
  demoLabel: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  demoRow: {
    flexDirection: 'row',
    gap: 8,
  },
  demoChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: Radius.sm,
    borderWidth: 1,
    minHeight: 44,
  },
  demoChipTextCol: {
    flex: 1,
    minWidth: 0,
  },
  demoChipTitle: {
    fontSize: 12,
    fontFamily: Fonts.heading,
    fontWeight: '700',
  },
  demoChipSub: {
    fontSize: 10,
    fontFamily: Fonts.mono,
  },
  footerText: {
    fontSize: 11,
    fontFamily: Fonts.body,
    textAlign: 'center',
  },
});
