// expo/app/(auth)/login.tsx
// Portal de Inicio de Sesión Oficial - AGRONEX
// Diseño Minimalista y Simétrico - Cero sobrecarga de texto
// REGLA: Cero emojis. Iconografía vectorial estricta con MaterialIcons.

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Fonts, Shadows } from '../../src/theme/tokens';
import { UserAvatar } from '../../src/components/UserAvatar';
import { useToast, AgronexLogo } from '../../src/components';

const DON_FORTUNATO_AVATAR =
  'https://lh3.googleusercontent.com/aida/AEtjO1WxLk_6jBkzbPkAqjaqo6revmqbLzTMyNwewpWw6BsDRobMr-LDcX0Agd_RZ-ltaAsVYv1wbKH6yWhjW2rbz1jYrQdVgPki_GC_Yu9K__Lkni24VOxwyvNH-o6AiBINXhY3BqX85LfeJgv0CPFZuEdQw2pq6ux1eBYY5ED0xgg4SvcuKwEKWwmKMt3T76kDO0MPTNu50VuVSWtmZnMW9369Sf754YMUuOC1cOWbYycqPQkQI-xcfElxLLo';

const SHOW_DEMO_ACCESS = process.env.EXPO_PUBLIC_ENABLE_DEMO_ACCESS === '1';

export default function LoginScreen() {
  const router = useRouter();
  const { login, isOnline, user, isLoadingSession } = useApp();
  const toast = useToast();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;

  const [dni, setDni] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isDniFocused, setIsDniFocused] = useState(false);
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
    const finalDni = targetDni || dni.trim();
    const finalPass = targetPass || password.trim();

    if (!finalDni || finalDni.length !== 8) {
      const msg = 'Por favor ingrese un DNI válido de 8 dígitos';
      setErrorMsg(msg);
      toast.warning('DNI Inválido', msg);
      return;
    }

    if (!finalPass) {
      const msg = 'Por favor ingrese su contraseña de acceso';
      setErrorMsg(msg);
      toast.warning('Contraseña Requerida', msg);
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    const result = await login(finalDni, finalPass);
    setLoading(false);

    if (result.ok) {
      toast.success(
        'Sesión Iniciada',
        `Bienvenido a AGRONEX, ${result.user?.name || 'Usuario'}.`
      );
      if (result.user?.role === 'admin') {
        router.replace('/(admin)');
      } else {
        router.replace('/(productor)');
      }
    } else {
      const msg = result.error || 'Credenciales no reconocidas en el sistema.';
      setErrorMsg(msg);
      toast.error('Acceso Denegado', msg);
    }
  };

  const selectDemoRole = (role: 'productor' | 'admin') => {
    if (role === 'productor') {
      setDni('20000002');
      setPassword('DemoPassword2026');
      handleLogin('20000002', 'DemoPassword2026');
    } else {
      setDni('10000001');
      setPassword('DemoPassword2026');
      handleLogin('10000001', 'DemoPassword2026');
    }
  };

  const renderAuthForm = () => (
    <View style={[styles.formContainer, isDesktop && styles.formContainerDesktop]}>
      {!isDesktop && (
        <View style={styles.mobileHero}>
          <AgronexLogo
            variant="principal"
            theme="light"
            height={112}
            showTagline={false}
          />
        </View>
      )}

      {isDesktop && (
        <View style={styles.desktopConsoleHeader}>
          <View style={styles.desktopLogoRow}>
            <AgronexLogo
              variant="horizontal"
              theme="light"
              height={42}
              showTagline={false}
            />
            <View style={styles.networkStatusPill}>
              <View
                style={[
                  styles.networkStatusDot,
                  { backgroundColor: isOnline ? Colors.primary : Colors.warning },
                ]}
              />
              <Text style={styles.networkStatusText}>
                {isOnline ? 'En línea' : 'Sin red'}
              </Text>
            </View>
          </View>
          <Text style={styles.desktopConsoleTitle}>Iniciar Sesión</Text>
          <Text style={styles.desktopConsoleSubtitle}>
            Ingrese su DNI y contraseña para acceder al sistema
          </Text>
        </View>
      )}

      {SHOW_DEMO_ACCESS && (
        <View style={styles.demoSection}>
          <View style={styles.demoHeader}>
            <MaterialIcons name="person-pin" size={16} color={Colors.primary} />
            <Text style={styles.demoTitle}>ACCESO DEMO</Text>
          </View>
          <View style={styles.demoRolesGrid}>
            <TouchableOpacity
              activeOpacity={0.88}
              style={styles.demoRoleCard}
              onPress={() => selectDemoRole('productor')}
              accessibilityRole="button"
              accessibilityLabel="Ingresar como Productor"
            >
              <UserAvatar
                uri={DON_FORTUNATO_AVATAR}
                size={34}
                role="productor"
                name="Don Fortunato Quispe"
                showOnlinePip={false}
              />
              <View style={styles.demoRoleInfo}>
                <Text style={styles.demoRoleName}>D. Fortunato Quispe</Text>
                <Text style={styles.demoRoleMeta}>Productor</Text>
              </View>
              <MaterialIcons name="chevron-right" size={18} color={Colors.primary} />
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.88}
              style={styles.demoRoleCard}
              onPress={() => selectDemoRole('admin')}
              accessibilityRole="button"
              accessibilityLabel="Ingresar como Administrador"
            >
              <UserAvatar
                uri={null}
                size={34}
                role="admin"
                name="Administrador"
                showOnlinePip={false}
              />
              <View style={styles.demoRoleInfo}>
                <Text style={styles.demoRoleName}>Administrador</Text>
                <Text style={styles.demoRoleMeta}>Gestión general</Text>
              </View>
              <MaterialIcons name="chevron-right" size={18} color={Colors.primary} />
            </TouchableOpacity>
          </View>
        </View>
      )}

      <View style={styles.authCard}>
        {!isDesktop && (
          <View style={styles.authCardHeader}>
            <Text style={styles.cardHeading}>Iniciar Sesión</Text>
            <Text style={styles.cardSubheading}>
              Ingrese sus credenciales de acceso
            </Text>
          </View>
        )}

        {errorMsg && (
          <View
            style={styles.errorAlert}
            accessibilityRole="alert"
            accessibilityLiveRegion="assertive"
          >
            <MaterialIcons name="error-outline" size={18} color={Colors.danger} />
            <Text style={styles.errorAlertText}>{errorMsg}</Text>
          </View>
        )}

        <View style={styles.fieldBlock}>
          <View style={styles.labelRow}>
            <Text style={styles.fieldLabel}>DOCUMENTO DE IDENTIDAD (DNI)</Text>
            <Text style={styles.fieldHint}>8 dígitos</Text>
          </View>
          <View
            style={[
              styles.inputContainer,
              isDniFocused && styles.inputContainerFocused,
            ]}
          >
            <MaterialIcons
              name="badge"
              size={20}
              color={isDniFocused ? Colors.primary : Colors.textMuted}
              style={styles.fieldIconLeft}
            />
            <TextInput
              style={styles.textInputField}
              placeholder="Ingrese su número de DNI"
              placeholderTextColor={Colors.textMuted}
              keyboardType="number-pad"
              maxLength={8}
              value={dni}
              onChangeText={setDni}
              onFocus={() => setIsDniFocused(true)}
              onBlur={() => setIsDniFocused(false)}
              accessibilityLabel="Número de DNI"
              autoComplete="username"
              textContentType="username"
            />
          </View>
        </View>

        <View style={styles.fieldBlock}>
          <View style={styles.labelRow}>
            <Text style={styles.fieldLabel}>CONTRASEÑA</Text>
          </View>
          <View
            style={[
              styles.inputContainer,
              isPasswordFocused && styles.inputContainerFocused,
            ]}
          >
            <MaterialIcons
              name="lock-outline"
              size={20}
              color={isPasswordFocused ? Colors.primary : Colors.textMuted}
              style={styles.fieldIconLeft}
            />
            <TextInput
              style={[styles.textInputField, { paddingRight: 44 }]}
              placeholder="Ingrese su contraseña"
              placeholderTextColor={Colors.textMuted}
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={setPassword}
              onFocus={() => setIsPasswordFocused(true)}
              onBlur={() => setIsPasswordFocused(false)}
              accessibilityLabel="Contraseña de Acceso"
              autoComplete="current-password"
              textContentType="password"
            />
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setShowPassword(!showPassword)}
              style={styles.fieldIconRightButton}
              accessibilityLabel={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <MaterialIcons
                name={showPassword ? 'visibility-off' : 'visibility'}
                size={20}
                color={Colors.textMuted}
              />
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity
          activeOpacity={0.88}
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={() => handleLogin()}
          disabled={loading}
          accessibilityRole="button"
          accessibilityState={{ disabled: loading, busy: loading }}
          accessibilityLabel="Iniciar Sesión en AGRONEX"
        >
          {loading ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <Text style={styles.submitButtonText}>Iniciar Sesión</Text>
              <MaterialIcons name="arrow-forward" size={18} color="#FFFFFF" />
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );

  if (isDesktop) {
    return (
      <View style={styles.desktopLayout}>
        <View style={styles.leftShowcasePanel}>
          <View style={styles.showcaseContent}>
            <AgronexLogo
              variant="principal"
              theme="dark"
              height={160}
              showTagline={false}
            />
            <Text style={styles.showcaseHeading}>
              Sistema de Trazabilidad y Gestión Agrícola
            </Text>
            <Text style={styles.showcaseLead}>
              Control de lotes, registro de labores en campo y pasaporte QR verificable.
            </Text>
          </View>
        </View>

        <View style={styles.rightAuthPanel}>
          <ScrollView
            style={styles.rightAuthScroll}
            contentContainerStyle={styles.rightAuthScrollContent}
            showsVerticalScrollIndicator={false}
          >
            {renderAuthForm()}
          </ScrollView>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.mobileScreen}
    >
      <ScrollView
        style={styles.mobileScroll}
        contentContainerStyle={styles.mobileScrollContent}
        showsVerticalScrollIndicator={false}
      >
        {renderAuthForm()}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  mobileScreen: {
    flex: 1,
    backgroundColor: '#F8FAF8',
  },
  mobileScroll: {
    flex: 1,
  },
  mobileScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.md,
    alignItems: 'center',
  },
  formContainer: {
    width: '100%',
    maxWidth: 400,
    gap: Spacing.md,
  },
  formContainerDesktop: {
    maxWidth: 420,
  },
  mobileHero: {
    alignItems: 'center',
    paddingBottom: Spacing.xs,
  },
  desktopConsoleHeader: {
    marginBottom: Spacing.xs,
    gap: 6,
  },
  desktopLogoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  networkStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8E4',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  networkStatusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  networkStatusText: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    fontWeight: '700',
    color: Colors.ink,
  },
  desktopConsoleTitle: {
    fontSize: 24,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    color: Colors.ink,
    letterSpacing: -0.4,
  },
  desktopConsoleSubtitle: {
    fontSize: 13,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  authCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8E4',
    borderRadius: 16,
    padding: 24,
    gap: 16,
    ...Shadows.card,
  },
  authCardHeader: {
    gap: 2,
    marginBottom: 2,
    alignItems: 'center',
  },
  cardHeading: {
    fontSize: 18,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    color: Colors.ink,
    letterSpacing: -0.2,
  },
  cardSubheading: {
    fontSize: 12,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
  },
  errorAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF3F2',
    borderWidth: 1,
    borderColor: '#FECDCA',
    borderRadius: Radius.sm,
    padding: 10,
  },
  errorAlertText: {
    flex: 1,
    fontSize: 12,
    fontFamily: Fonts.body,
    color: Colors.danger,
    lineHeight: 16,
  },
  fieldBlock: {
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  fieldLabel: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '700',
    color: '#4B554E',
    letterSpacing: 0.6,
  },
  fieldHint: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    color: Colors.textMuted,
  },
  inputContainer: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#D8E0DA',
    borderRadius: Radius.md,
    height: 48,
  },
  inputContainerFocused: {
    borderColor: Colors.primary,
  },
  fieldIconLeft: {
    position: 'absolute',
    left: 14,
    zIndex: 1,
  },
  textInputField: {
    flex: 1,
    height: '100%',
    paddingLeft: 44,
    paddingRight: 14,
    fontSize: 14,
    fontFamily: Fonts.body,
    color: Colors.ink,
  },
  fieldIconRightButton: {
    position: 'absolute',
    right: 12,
    height: 36,
    width: 36,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  submitButton: {
    height: 50,
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
    ...Shadows.tactile1,
  },
  submitButtonDisabled: {
    opacity: 0.65,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: Fonts.body,
    fontWeight: '700',
  },
  demoSection: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8E4',
    borderRadius: Radius.md,
    padding: 12,
    gap: 8,
  },
  demoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  demoTitle: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '700',
    color: Colors.primaryDark,
    letterSpacing: 0.6,
  },
  demoRolesGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  demoRoleCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F5F9F6',
    borderWidth: 1,
    borderColor: '#DCE8DF',
    borderRadius: Radius.sm,
    padding: 8,
  },
  demoRoleInfo: {
    flex: 1,
  },
  demoRoleName: {
    fontSize: 12,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    color: Colors.ink,
  },
  demoRoleMeta: {
    fontSize: 10,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
  },
  desktopLayout: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#F8FAF8',
  },
  leftShowcasePanel: {
    flex: 1,
    backgroundColor: '#0F2E1E',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 48,
  },
  showcaseContent: {
    maxWidth: 420,
    alignItems: 'center',
    gap: 16,
  },
  showcaseHeading: {
    fontSize: 22,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
    lineHeight: 28,
    marginTop: 8,
  },
  showcaseLead: {
    fontSize: 14,
    fontFamily: Fonts.body,
    color: '#A7C4B3',
    textAlign: 'center',
    lineHeight: 20,
  },
  rightAuthPanel: {
    flex: 1,
    backgroundColor: '#F8FAF8',
    justifyContent: 'center',
  },
  rightAuthScroll: {
    flex: 1,
  },
  rightAuthScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 36,
  },
});
