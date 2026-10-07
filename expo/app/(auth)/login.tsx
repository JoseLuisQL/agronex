// expo/app/(auth)/login.tsx
// Portal de Inicio de Sesión Oficial - Andarapa OS (Palto Hass Andarapa)
// Enterprise Agritech Design System - Optimizado para Producción y Campo
// REGLA: Cero emojis. Cero em-dashes. Iconografía vectorial estricta con MaterialIcons.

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
  Image,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Fonts, Shadows } from '../../src/theme/tokens';
import { UserAvatar } from '../../src/components/UserAvatar';
import { useToast, AndarapaTerracesBanner, AgronexLogo } from '../../src/components';

const DON_FORTUNATO_AVATAR =
  'https://lh3.googleusercontent.com/aida/AEtjO1WxLk_6jBkzbPkAqjaqo6revmqbLzTMyNwewpWw6BsDRobMr-LDcX0Agd_RZ-ltaAsVYv1wbKH6yWhjW2rbz1jYrQdVgPki_GC_Yu9K__Lkni24VOxwyvNH-o6AiBINXhY3BqX85LfeJgv0CPFZuEdQw2pq6ux1eBYY5ED0xgg4SvcuKwEKWwmKMt3T76kDO0MPTNu50VuVSWtmZnMW9369Sf754YMUuOC1cOWbYycqPQkQI-xcfElxLLo';

const SCENIC_ANDES_ORCHARD =
  'https://lh3.googleusercontent.com/aida/AEtjO1VM72gtBARa7ns7emzpHxjKpMF0eaUAcvg-_LyOURq-nP_RraLDgDwWBqFWolifD0kNgK28FEhWj1JC_Xv7ZYY_Yr5Dc99BXVkW_FC0Ym_u9NFcH5cK7yFjIr8f02LMC5_HX1gV6VI93-EQo1B6kcbMPmYkNQ6ur1dX9uB2Q7XjtBoAsW9V1jxtitdOK6RAv0M5zmmM6OUYmzNxrEZj5_Ycrw8iDufECy4Pb7DifGD90VYjrG6NMpQ_rNs';

// Norma de Seguridad 8.2 (cero credenciales por defecto): los accesos demo
// solo se exponen cuando el operador habilita la bandera en el build.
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
  const [desktopImgError, setDesktopImgError] = useState(false);

  // Redirigir si ya existe una sesión activa persistida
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
        `Bienvenido a Agronex OS, ${result.user?.name || 'Productor'}.`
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

  // Renderizador del Formulario de Acceso Principal
  const renderAuthForm = () => (
    <View style={[styles.formContainer, isDesktop && styles.formContainerDesktop]}>
      {/* Barra de Estado y Telemetría Andina (Mobile) */}
      {!isDesktop && (
        <View style={styles.topStatusBar}>
          <View style={styles.statusPillGroup}>
            <View style={styles.networkStatusPill}>
              <View
                style={[
                  styles.networkStatusDot,
                  { backgroundColor: isOnline ? Colors.primary : Colors.warning },
                ]}
              />
              <Text style={styles.networkStatusText}>
                {isOnline ? 'En Línea' : 'Modo Local'}
              </Text>
            </View>
            <View style={styles.statusDivider} />
            <Text style={styles.altitudeText}>Andarapa · 2,850 m s.n.m.</Text>
          </View>
          <View style={styles.authorityPill}>
            <Text style={styles.authorityPillText}>SENASA / INIA</Text>
          </View>
        </View>
      )}

      {/* Hero de Marca Móvil */}
      {!isDesktop && (
        <View style={styles.mobileHero}>
          <AgronexLogo
            variant="horizontal"
            theme="light"
            height={50}
            showTagline={false}
            style={{ marginBottom: Spacing.xs }}
          />
          <Text style={styles.mobileHeroTitle}>
            Trazabilidad y Gestión Agrícola
          </Text>
          <Text style={styles.mobileHeroSubtitle}>
            Palto Hass · Valle de Andarapa, Apurímac
          </Text>
        </View>
      )}

      {/* Encabezado Desktop */}
      {isDesktop && (
        <View style={styles.desktopConsoleHeader}>
          <View style={styles.desktopLogoRow}>
            <AgronexLogo
              variant="horizontal"
              theme="light"
              height={44}
              showTagline={false}
              style={{ alignSelf: 'flex-start' }}
            />
            <View style={styles.networkStatusPill}>
              <View
                style={[
                  styles.networkStatusDot,
                  { backgroundColor: isOnline ? Colors.primary : Colors.warning },
                ]}
              />
              <Text style={styles.networkStatusText}>
                {isOnline ? 'Servidor Conectado' : 'Operación Local'}
              </Text>
            </View>
          </View>
          <Text style={styles.desktopConsoleTitle}>Portal de Acceso Institucional</Text>
          <Text style={styles.desktopConsoleSubtitle}>
            Ingrese su DNI y clave autorizada para supervisión y cuaderno de campo
          </Text>
        </View>
      )}

      {/* Selector Rápido de Perfiles Demo (Solo habilitado con variable de entorno) */}
      {SHOW_DEMO_ACCESS && (
        <View style={styles.demoSection}>
          <View style={styles.demoHeader}>
            <MaterialIcons name="person-pin" size={16} color={Colors.primary} />
            <Text style={styles.demoTitle}>PERFILES DEMO AUTORIZADOS</Text>
          </View>
          <View style={styles.demoRolesGrid}>
            <TouchableOpacity
              activeOpacity={0.88}
              style={styles.demoRoleCard}
              onPress={() => selectDemoRole('productor')}
              accessibilityRole="button"
              accessibilityLabel="Ingresar como Productor Don Fortunato Quispe"
            >
              <UserAvatar
                uri={DON_FORTUNATO_AVATAR}
                size={36}
                role="productor"
                name="Don Fortunato Quispe"
                showOnlinePip={false}
              />
              <View style={styles.demoRoleInfo}>
                <Text style={styles.demoRoleName}>D. Fortunato Quispe</Text>
                <Text style={styles.demoRoleMeta}>Productor · Lote 01</Text>
              </View>
              <MaterialIcons name="chevron-right" size={20} color={Colors.primary} />
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.88}
              style={styles.demoRoleCard}
              onPress={() => selectDemoRole('admin')}
              accessibilityRole="button"
              accessibilityLabel="Ingresar como Ing. Administrador y Supervisor"
            >
              <UserAvatar
                uri={null}
                size={36}
                role="admin"
                name="Ing. Administrador"
                showOnlinePip={false}
              />
              <View style={styles.demoRoleInfo}>
                <Text style={styles.demoRoleName}>Ing. Administrador</Text>
                <Text style={styles.demoRoleMeta}>Auditoría & Tesis</Text>
              </View>
              <MaterialIcons name="chevron-right" size={20} color={Colors.primary} />
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Tarjeta Principal del Formulario */}
      <View style={styles.authCard}>
        <View style={styles.authCardHeader}>
          <Text style={styles.cardHeading}>Acceso al Cuaderno Agrícola</Text>
          <Text style={styles.cardSubheading}>
            Identificación de productor o personal de supervisión
          </Text>
        </View>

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

        {/* Input DNI */}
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
              accessibilityHint="Ingrese su documento nacional de identidad de 8 dígitos"
              autoComplete="username"
              textContentType="username"
            />
          </View>
        </View>

        {/* Input Contraseña */}
        <View style={styles.fieldBlock}>
          <View style={styles.labelRow}>
            <Text style={styles.fieldLabel}>CONTRASEÑA DE ACCESO</Text>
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
              placeholder="Ingrese su clave"
              placeholderTextColor={Colors.textMuted}
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={setPassword}
              onFocus={() => setIsPasswordFocused(true)}
              onBlur={() => setIsPasswordFocused(false)}
              accessibilityLabel="Contraseña de Acceso"
              accessibilityHint="Ingrese su contraseña de acceso"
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

        {/* Botón Principal de Inicio de Sesión */}
        <TouchableOpacity
          activeOpacity={0.88}
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={() => handleLogin()}
          disabled={loading}
          accessibilityRole="button"
          accessibilityState={{ disabled: loading, busy: loading }}
          accessibilityLabel="Iniciar Sesión en Agronex"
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

      {/* Bloque de Garantía y Continuidad Operativa Offline */}
      <View style={styles.continuityCard}>
        <View style={styles.continuityIconWrap}>
          <MaterialIcons name="offline-pin" size={20} color={Colors.primary} />
        </View>
        <View style={styles.continuityContent}>
          <Text style={styles.continuityTitle}>Continuidad Operativa de Campo</Text>
          <Text style={styles.continuityDesc}>
            Registre labores y fotos sin necesidad de internet. Los datos se resguardan en su teléfono y se sincronizan al detectar red.
          </Text>
        </View>
      </View>

      {/* Pie de Página Institucional */}
      <View style={styles.institutionalFooter}>
        <Text style={styles.footerNote}>
          Andarapa OS · Palto Hass de Exportación
        </Text>
        <Text style={styles.footerEntities}>
          Supervisión fitosanitaria con SENASA, INIA y Cooperativa Agrícola Andarapa
        </Text>
      </View>
    </View>
  );

  // Vista Dividida para Pantallas de Escritorio (Desktop Split View)
  if (isDesktop) {
    return (
      <View style={styles.desktopLayout}>
        {/* PANEL IZQUIERDO: Fotografía Andina, Rigor Científico y Trazabilidad */}
        <View style={styles.leftShowcasePanel}>
          {!desktopImgError ? (
            <Image
              source={{ uri: SCENIC_ANDES_ORCHARD }}
              style={styles.showcaseBackgroundImage}
              resizeMode="cover"
              onError={() => setDesktopImgError(true)}
            />
          ) : (
            <View style={[styles.showcaseBackgroundImage, { overflow: 'hidden' }]}>
              <AndarapaTerracesBanner width="100%" height="100%" />
            </View>
          )}
          <View style={styles.showcaseOverlay} />

          <View style={styles.showcaseContent}>
            {/* Tag de Telemetría */}
            <View style={styles.telemetryTag}>
              <MaterialIcons name="terrain" size={15} color={Colors.primaryFixed} />
              <Text style={styles.telemetryTagText}>
                VALLE DE ANDARAPA · 2,850 MSNM · APURÍMAC, PERÚ
              </Text>
            </View>

            {/* Bloque de Marca Principal */}
            <View style={styles.showcaseBrandBlock}>
              <AgronexLogo
                variant="horizontal"
                theme="dark"
                height={52}
                showTagline
                style={{ alignSelf: 'flex-start', marginBottom: Spacing.sm }}
              />
              <Text style={styles.showcaseHeading}>
                Sistema Multiplataforma de Trazabilidad Fitosanitaria y Certificación de Origen
              </Text>
              <Text style={styles.showcaseLead}>
                Especializado en la cadena de valor de palto Hass para pequeños y medianos productores del distrito de Andarapa.
              </Text>
            </View>

            {/* Matriz Técnica de Especificaciones */}
            <View style={styles.specificationsMatrix}>
              <View style={styles.specHeaderRow}>
                <MaterialIcons name="verified" size={16} color={Colors.primaryFixed} />
                <Text style={styles.specHeaderTitle}>
                  ESTÁNDAR AGRONÓMICO Y RIGOR METODOLÓGICO
                </Text>
              </View>

              <View style={styles.specItem}>
                <View style={styles.specCodeBadge}>
                  <Text style={styles.specCodeText}>RN-01 · RN-03</Text>
                </View>
                <View style={styles.specData}>
                  <Text style={styles.specDataTitle}>Materia Seca {'>='} 21.5% · QR Inmutable</Text>
                  <Text style={styles.specDataDesc}>
                    Certificación fitosanitaria SENASA BPA y cuaderno de labores agrícolas GlobalG.A.P.
                  </Text>
                </View>
              </View>

              <View style={styles.specItem}>
                <View style={styles.specCodeBadge}>
                  <Text style={styles.specCodeText}>TESIS · N=14</Text>
                </View>
                <View style={styles.specData}>
                  <Text style={styles.specDataTitle}>Contraste Estadístico t-Student (p {'<'} 0.001)</Text>
                  <Text style={styles.specDataDesc}>
                    Evaluación Pretest/Posttest en parcelas piloto y generación directa de matrices SPSS.
                  </Text>
                </View>
              </View>

              <View style={[styles.specItem, { borderBottomWidth: 0 }]}>
                <View style={styles.specCodeBadge}>
                  <Text style={styles.specCodeText}>OFFLINE</Text>
                </View>
                <View style={styles.specData}>
                  <Text style={styles.specDataTitle}>Disponibilidad 100% en Campo</Text>
                  <Text style={styles.specDataDesc}>
                    Captura instantánea de cuadernos agrícolas y sincronización automática bidireccional.
                  </Text>
                </View>
              </View>
            </View>

            {/* Sellos de Calidad y Entidades */}
            <View style={styles.sealsContainer}>
              <View style={styles.sealPill}>
                <Text style={styles.sealPillText}>SENASA BPA</Text>
              </View>
              <View style={styles.sealPill}>
                <Text style={styles.sealPillText}>MIDAGRI / INIA</Text>
              </View>
              <View style={styles.sealPill}>
                <Text style={styles.sealPillText}>GLOBALG.A.P. IFA</Text>
              </View>
              <View style={styles.sealPill}>
                <Text style={styles.sealPillText}>FAIR TRADE</Text>
              </View>
            </View>
          </View>
        </View>

        {/* PANEL DERECHO: Consola de Ingreso */}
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

  // Vista Móvil Clásica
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
  // Base Móvil
  mobileScreen: {
    flex: 1,
    backgroundColor: '#F8FAF8',
  },
  mobileScroll: {
    flex: 1,
  },
  mobileScrollContent: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    alignItems: 'center',
  },
  formContainer: {
    width: '100%',
    maxWidth: 420,
    gap: Spacing.md,
  },
  formContainerDesktop: {
    maxWidth: 440,
  },

  // Barra de Estado Superior Móvil
  topStatusBar: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E6EBE7',
    borderRadius: Radius.full,
    marginBottom: Spacing.xs,
  },
  statusPillGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  networkStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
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
  statusDivider: {
    width: 1,
    height: 12,
    backgroundColor: '#DDE3DE',
  },
  altitudeText: {
    fontSize: 11,
    fontFamily: Fonts.body,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  authorityPill: {
    backgroundColor: '#EAF3ED',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: Radius.xs,
  },
  authorityPillText: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '700',
    color: Colors.primaryDark,
  },

  // Hero Móvil
  mobileHero: {
    alignItems: 'center',
    paddingVertical: Spacing.xs,
  },
  mobileHeroTitle: {
    fontSize: 15,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    color: Colors.primaryDark,
    textAlign: 'center',
    marginTop: 2,
    letterSpacing: -0.2,
  },
  mobileHeroSubtitle: {
    fontSize: 12,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 2,
  },

  // Encabezado de Consola Desktop
  desktopConsoleHeader: {
    marginBottom: Spacing.xs,
    gap: 6,
  },
  desktopLogoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  desktopConsoleTitle: {
    fontSize: 22,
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

  // Tarjeta de Formulario de Autenticación
  authCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8E4',
    borderRadius: 16,
    padding: 22,
    gap: 16,
    ...Shadows.card,
  },
  authCardHeader: {
    gap: 2,
    marginBottom: 2,
  },
  cardHeading: {
    fontSize: 17,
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
    height: 50,
  },
  inputContainerFocused: {
    borderColor: Colors.primary,
    backgroundColor: '#FFFFFF',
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
    height: 52,
    backgroundColor: Colors.primary,
    borderWidth: 1,
    borderColor: '#175334',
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
    letterSpacing: -0.2,
  },

  // Sección de Continuidad Offline
  continuityCard: {
    flexDirection: 'row',
    backgroundColor: '#F2F7F4',
    borderWidth: 1,
    borderColor: '#D7E5DC',
    borderRadius: Radius.md,
    padding: 14,
    gap: 12,
    alignItems: 'flex-start',
  },
  continuityIconWrap: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    backgroundColor: '#E2EDE6',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  continuityContent: {
    flex: 1,
    gap: 2,
  },
  continuityTitle: {
    fontSize: 12,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  continuityDesc: {
    fontSize: 11,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
    lineHeight: 16,
  },

  // Perfiles Demo Opcionales
  demoSection: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E6EBE7',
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
    letterSpacing: 0.5,
  },
  demoRolesGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  demoRoleCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAF8',
    borderWidth: 1,
    borderColor: '#E2E8E4',
    borderRadius: Radius.sm,
    padding: 8,
    gap: 8,
  },
  demoRoleInfo: {
    flex: 1,
  },
  demoRoleName: {
    fontSize: 11,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    color: Colors.ink,
  },
  demoRoleMeta: {
    fontSize: 9,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
  },

  // Footer Institucional
  institutionalFooter: {
    alignItems: 'center',
    paddingVertical: Spacing.xs,
    gap: 4,
  },
  footerNote: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    fontWeight: '700',
    color: Colors.primaryDark,
    textAlign: 'center',
  },
  footerEntities: {
    fontSize: 10,
    fontFamily: Fonts.body,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 14,
    maxWidth: 320,
  },

  // Estilos de Vista Dividida Desktop
  desktopLayout: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#F8FAF8',
    height: '100%',
    minHeight: '100vh' as any,
  },
  leftShowcasePanel: {
    flex: 54,
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#0C3B24',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  showcaseBackgroundImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
    opacity: 0.24,
  },
  showcaseOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10, 48, 29, 0.92)',
  },
  showcaseContent: {
    position: 'relative',
    zIndex: 2,
    maxWidth: 580,
    alignSelf: 'center',
    gap: Spacing.md,
  },
  telemetryTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(230, 241, 234, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(201, 222, 210, 0.25)',
    borderRadius: Radius.full,
    paddingHorizontal: 12,
    paddingVertical: 5,
    alignSelf: 'flex-start',
    gap: 6,
  },
  telemetryTagText: {
    color: Colors.inverseOnSurface,
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  showcaseBrandBlock: {
    gap: 6,
  },
  showcaseHeading: {
    fontSize: 24,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    color: '#FFFFFF',
    lineHeight: 32,
    letterSpacing: -0.4,
  },
  showcaseLead: {
    fontSize: 13,
    fontFamily: Fonts.body,
    color: '#D2E3D8',
    lineHeight: 20,
  },
  specificationsMatrix: {
    backgroundColor: 'rgba(7, 34, 21, 0.65)',
    borderWidth: 1,
    borderColor: 'rgba(201, 222, 210, 0.20)',
    borderRadius: Radius.md,
    overflow: 'hidden',
    marginTop: Spacing.xs,
  },
  specHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(230, 241, 234, 0.08)',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(201, 222, 210, 0.15)',
  },
  specHeaderTitle: {
    color: Colors.primaryFixed,
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  specItem: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(201, 222, 210, 0.12)',
    gap: 14,
    alignItems: 'flex-start',
  },
  specCodeBadge: {
    width: 110,
  },
  specCodeText: {
    color: Colors.primaryFixed,
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  specData: {
    flex: 1,
    gap: 2,
  },
  specDataTitle: {
    color: '#FFFFFF',
    fontSize: 12,
    fontFamily: Fonts.heading,
    fontWeight: '700',
  },
  specDataDesc: {
    color: '#C4D6CB',
    fontSize: 11,
    fontFamily: Fonts.body,
    lineHeight: 16,
  },
  sealsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: Spacing.xs,
  },
  sealPill: {
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  sealPillText: {
    color: '#DCE8E1',
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  rightAuthPanel: {
    flex: 46,
    backgroundColor: '#F8FAF8',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  rightAuthScroll: {
    width: '100%',
    maxWidth: 460,
  },
  rightAuthScrollContent: {
    paddingVertical: Spacing.xl,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
