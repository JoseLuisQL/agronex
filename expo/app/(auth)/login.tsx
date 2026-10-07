// expo/app/(auth)/login.tsx
// Portal de Inicio de Sesión Profesional - Andarapa OS (Palto Hass Andarapa)
// Basado en el sistema de diseño Enterprise Agritech OS (OpenDesign / Stitch MCP)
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
  Image,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Typography, Fonts, Shadows } from '../../src/theme/tokens';
import { UserAvatar } from '../../src/components/UserAvatar';
import { useToast, AvocadoFruitIcon, AndarapaTerracesBanner } from '../../src/components';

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

  // Renderizador de la Consola de Autenticación
  const renderAuthForm = () => (
    <View style={[styles.webWrapper, isDesktop && styles.authConsoleDesktop]}>
      {/* Top Technical Band */}
      <View style={styles.technicalBand}>
        <View style={styles.bandLeft}>
          <View style={styles.pulseDot} />
          <Text style={styles.bandTitle}>ANDARAPA • 2,850 MSNM</Text>
        </View>
        <View style={styles.bandRight}>
          <View style={styles.senasaPill}>
            <Text style={styles.senasaText}>SENASA / INIA</Text>
          </View>
          <View style={styles.syncIndicator}>
            <MaterialIcons
              name={isOnline ? 'cloud-done' : 'cloud-off'}
              size={12}
              color={isOnline ? Colors.primaryFixed : Colors.tertiaryFixedDim}
            />
            <Text style={styles.syncText}>{isOnline ? 'EN LÍNEA' : 'LOCAL'}</Text>
          </View>
        </View>
      </View>

      {!isDesktop && (
        <View style={styles.brandHero}>
          <View style={styles.brandLogoBox}>
            <AvocadoFruitIcon size={38} />
          </View>
          <View style={styles.brandBadge}>
            <Text style={styles.brandBadgeText}>SUITE MULTIPLATAFORMA ANDARAPA</Text>
          </View>
          <Text style={styles.appTitle}>AGRONEX</Text>
          <Text style={styles.appSubtitle}>
            Sistema de Trazabilidad Fitosanitaria y Origen para Palto Hass
          </Text>
          <Text style={styles.appDistrict}>
            Distrito de Andarapa • Andahuaylas, Apurímac, Perú
          </Text>
        </View>
      )}

      {isDesktop && (
        <View style={styles.desktopConsoleHeader}>
          <Text style={styles.desktopConsoleTitle}>Portal de Acceso Institucional</Text>
          <Text style={styles.desktopConsoleSubtitle}>
            Ingrese su documento nacional de identidad (DNI) para acceder al sistema de campo y supervisión
          </Text>
        </View>
      )}

      {/* Quick Access Card (Demo Roles) - solo con EXPO_PUBLIC_ENABLE_DEMO_ACCESS=1 */}
      {SHOW_DEMO_ACCESS && (
        <View style={styles.quickAccessCard}>
          <View style={styles.quickAccessHeader}>
            <MaterialIcons name="touch-app" size={18} color={Colors.primary} />
            <Text style={styles.quickAccessTitle}>ACCESO RÁPIDO PARA EVALUACIÓN</Text>
          </View>
          <Text style={styles.quickAccessDesc}>
            Seleccione un perfil para ingresar instantáneamente con datos de campo reales y catálogo sincronizado:
          </Text>

          <View style={styles.rolesRow}>
            {/* Rol Productor */}
            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.roleCard, styles.roleCardActive]}
              onPress={() => selectDemoRole('productor')}
              accessibilityRole="button"
              accessibilityLabel="Seleccionar perfil demo Don Fortunato Quispe, Productor de Campo"
            >
              <View style={styles.roleCardTop}>
                <UserAvatar
                  uri={DON_FORTUNATO_AVATAR}
                  size={40}
                  role="productor"
                  name="Don Fortunato Quispe"
                  showOnlinePip={false}
                />
                <View style={styles.roleBadgePill}>
                  <Text style={styles.roleBadgeText}>CAMPO</Text>
                </View>
              </View>
              <Text style={styles.roleTitle}>Don Fortunato Quispe</Text>
              <Text style={styles.roleSubtitle}>Productor • Lote 01 Huaycco</Text>
              <View style={styles.roleDniPill}>
                <Text style={styles.roleDniText}>DNI: 20000002</Text>
              </View>
            </TouchableOpacity>

            {/* Rol Administrador */}
            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.roleCard}
              onPress={() => selectDemoRole('admin')}
              accessibilityRole="button"
              accessibilityLabel="Seleccionar perfil demo Ing. Administrador, Supervisor y Auditoría"
            >
              <View style={styles.roleCardTop}>
                <UserAvatar
                  uri={null}
                  size={40}
                  role="admin"
                  name="Ing. Administrador"
                  showOnlinePip={false}
                />
                <View style={[styles.roleBadgePill, styles.adminBadgePill]}>
                  <Text style={styles.adminBadgeText}>SUPERVISOR</Text>
                </View>
              </View>
              <Text style={styles.roleTitle}>Ing. Administrador</Text>
              <Text style={styles.roleSubtitle}>Auditoría & Tesis SPSS</Text>
              <View style={styles.roleDniPill}>
                <Text style={styles.roleDniText}>DNI: 10000001</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Formulario Manual de Credenciales */}
      <View style={styles.formCard}>
        <View style={styles.formHeader}>
          <MaterialIcons name="key" size={18} color={Colors.primary} />
          <Text style={styles.formTitle}>Ingreso Manual con Credenciales</Text>
        </View>

        {errorMsg && (
          <View style={styles.errorBanner} accessibilityRole="alert" accessibilityLiveRegion="assertive">
            <MaterialIcons name="error-outline" size={18} color={Colors.danger} />
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        )}

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>NÚMERO DE DNI</Text>
          <View style={styles.inputWrapper}>
            <MaterialIcons
              name="badge"
              size={20}
              color={Colors.textSecondary}
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.textInput}
              placeholder="Ingrese DNI (8 dígitos)"
              placeholderTextColor={Colors.textMuted}
              keyboardType="numeric"
              maxLength={8}
              value={dni}
              onChangeText={setDni}
              accessibilityLabel="Número de DNI"
              accessibilityHint="Ingrese su documento nacional de identidad de 8 dígitos"
              autoComplete="username"
              textContentType="username"
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>CONTRASEÑA DE ACCESO</Text>
          <View style={styles.inputWrapper}>
            <MaterialIcons
              name="lock"
              size={20}
              color={Colors.textSecondary}
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.textInput}
              placeholder="Ingrese su contraseña"
              placeholderTextColor={Colors.textMuted}
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              accessibilityLabel="Contraseña de Acceso"
              accessibilityHint="Ingrese su contraseña institucional"
              autoComplete="current-password"
              textContentType="password"
            />
          </View>
        </View>

        <TouchableOpacity
          activeOpacity={0.85}
          style={[styles.loginBtn, loading && styles.loginBtnDisabled]}
          onPress={() => handleLogin()}
          disabled={loading}
          accessibilityRole="button"
          accessibilityState={{ disabled: loading, busy: loading }}
          accessibilityLabel="Iniciar Sesión en Agronex"
        >
          {loading ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <MaterialIcons name="login" size={20} color="#FFFFFF" />
          )}
          <Text style={styles.loginBtnText}>
            {loading ? 'Verificando credenciales...' : 'Iniciar Sesión'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Resguardo & Conectividad */}
      <View style={styles.securityBox}>
        <View style={styles.securityHeader}>
          <MaterialIcons name="security" size={16} color={Colors.primary} />
          <Text style={styles.securityTitle}>Modo Fuera de Línea Garantizado</Text>
        </View>
        <Text style={styles.securityText}>
          Permite el registro continuo de labores y fotos en campo sin necesidad de internet. Todas las acciones se guardan de forma segura en el teléfono y se sincronizan al conectarse a una red.
        </Text>
      </View>

      {/* Footer Oficial */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Andarapa OS • Palto Hass de Exportación{'\n'}
          SENASA • INIA • Cooperativa Agrícola Andarapa
        </Text>
      </View>
    </View>
  );

  if (isDesktop) {
    return (
      <View style={styles.desktopContainer}>
        {/* PANEL IZQUIERDO: Branding, Telemetría y Contexto Andino */}
        <View style={styles.desktopLeftPanel}>
          {!desktopImgError ? (
            <Image
              source={{ uri: SCENIC_ANDES_ORCHARD }}
              style={styles.desktopLeftImage}
              resizeMode="cover"
              onError={() => setDesktopImgError(true)}
            />
          ) : (
            <View style={[styles.desktopLeftImage, { overflow: 'hidden' }]}>
              <AndarapaTerracesBanner width="100%" height="100%" />
            </View>
          )}
          <View style={styles.desktopLeftOverlay} />

          <View style={styles.desktopLeftContent}>
            {/* Telemetría Top */}
            <View style={styles.telemetryTagDesktop}>
              <MaterialIcons name="landscape" size={16} color={Colors.primaryFixed} style={{ marginRight: 6 }} />
              <Text style={styles.telemetryTextDesktop}>VALLE DE ANDARAPA • 2,850 MSNM • UV 11+ • SUELO 74%</Text>
            </View>

            {/* Encabezado de Marca */}
            <View style={styles.desktopBrandBox}>
              <View style={styles.desktopLogoBox}>
                <MaterialIcons name="eco" size={36} color="#FFFFFF" />
              </View>
              <View style={styles.desktopVersionBadge}>
                <Text style={styles.desktopVersionBadgeText}>AGRONEX V2 • ANDEAN AGRITECH OS</Text>
              </View>
              <Text style={styles.desktopBrandHeading}>AGRONEX</Text>
              <Text style={styles.desktopBrandSub}>
                Sistema Multiplataforma de Trazabilidad Fitosanitaria y Certificación de Origen para Palto Hass
              </Text>
              <Text style={styles.desktopBrandLoc}>
                Distrito de Andarapa, Andahuaylas, Apurímac, Perú
              </Text>
            </View>

            {/* Matriz Técnica de Especificación Agronómica y Científica */}
            <View style={styles.desktopSpecMatrix}>
              <View style={styles.specMatrixHeader}>
                <MaterialIcons name="analytics" size={16} color={Colors.primaryFixed} />
                <Text style={styles.specMatrixTitle}>ESPECIFICACIÓN OPERATIVA & RIGOR CIENTÍFICO</Text>
              </View>

              <View style={styles.specRow}>
                <View style={styles.specMetaCol}>
                  <Text style={styles.specCode}>RN-01 • RN-03</Text>
                  <Text style={styles.specLabel}>Trazabilidad & Cosecha</Text>
                </View>
                <View style={styles.specDataCol}>
                  <Text style={styles.specValue}>Materia Seca {'>='} 21.5% • QR Inmutable</Text>
                  <Text style={styles.specDetail}>
                    Certificación de origen y cuaderno de campo fitosanitario SENASA BPA / GlobalG.A.P.
                  </Text>
                </View>
              </View>

              <View style={styles.specRow}>
                <View style={styles.specMetaCol}>
                  <Text style={styles.specCode}>TESIS • N=14</Text>
                  <Text style={styles.specLabel}>Contraste Estadístico</Text>
                </View>
                <View style={styles.specDataCol}>
                  <Text style={styles.specValue}>gl=13 • t-Student p {'<'} 0.001</Text>
                  <Text style={styles.specDetail}>
                    Matrices pareadas Pretest/Posttest y exportación directa de sintaxis a IBM SPSS (.sps).
                  </Text>
                </View>
              </View>

              <View style={[styles.specRow, styles.specRowLast]}>
                <View style={styles.specMetaCol}>
                  <Text style={styles.specCode}>OPERACIÓN LOCAL</Text>
                  <Text style={styles.specLabel}>Sin Internet</Text>
                </View>
                <View style={styles.specDataCol}>
                  <Text style={styles.specValue}>Disponibilidad Total en Campo</Text>
                  <Text style={styles.specDetail}>
                    Captura instantánea de cuadernos agrícolas y sincronización automática y segura con el servidor central.
                  </Text>
                </View>
              </View>
            </View>

            {/* Sellos Oficiales Footer */}
            <View style={styles.stampsRowDesktop}>
              <View style={styles.stampPillDesktop}>
                <Text style={styles.stampPillText}>SENASA BPA</Text>
              </View>
              <View style={styles.stampPillDesktop}>
                <Text style={styles.stampPillText}>MIDAGRI / INIA</Text>
              </View>
              <View style={styles.stampPillDesktop}>
                <Text style={styles.stampPillText}>GLOBALG.A.P. IFA</Text>
              </View>
              <View style={styles.stampPillDesktop}>
                <Text style={styles.stampPillText}>FAIR TRADE</Text>
              </View>
            </View>
          </View>
        </View>

        {/* PANEL DERECHO: Consola de Autenticación */}
        <View style={styles.desktopRightPanel}>
          <ScrollView
            style={styles.desktopRightScroll}
            contentContainerStyle={styles.desktopRightContent}
            showsVerticalScrollIndicator={false}
          >
            {renderAuthForm()}
          </ScrollView>
        </View>
      </View>
    );
  }

  // Modo Móvil Clásico Ergonómico
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.screen}
    >
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        {renderAuthForm()}
      </ScrollView>
    </KeyboardAvoidingView>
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
    paddingBottom: 40,
  },
  webWrapper: {
    width: '100%',
    maxWidth: 448,
    alignSelf: 'center',
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    gap: Spacing.md,
  },

  // Technical Band
  technicalBand: {
    width: '100%',
    backgroundColor: Colors.inverseSurface,
    paddingHorizontal: Spacing.md,
    paddingVertical: 7,
    borderRadius: Radius.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bandLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primaryFixed,
  },
  bandTitle: {
    color: Colors.inverseOnSurface,
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  bandRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  senasaPill: {
    backgroundColor: Colors.primaryContainer,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
  },
  senasaText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontFamily: Fonts.mono,
    fontWeight: '700',
  },
  syncIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  syncText: {
    color: Colors.inverseOnSurface,
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '700',
  },

  // Hero Branding
  brandHero: {
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  brandLogoBox: {
    width: 56,
    height: 56,
    borderRadius: Radius.lg,
    backgroundColor: Colors.primary,
    borderWidth: 1,
    borderColor: Colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  brandBadge: {
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryLine,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
    marginBottom: 6,
  },
  brandBadgeText: {
    fontSize: 9,
    fontFamily: Fonts.mono,
    fontWeight: '700',
    color: Colors.primaryDark,
    letterSpacing: 0.5,
  },
  appTitle: {
    fontSize: 32,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    color: Colors.primaryDark,
    letterSpacing: -0.5,
  },
  appSubtitle: {
    fontSize: 13,
    fontFamily: Fonts.body,
    fontWeight: '600',
    color: Colors.text,
    textAlign: 'center',
    marginTop: 4,
    maxWidth: 320,
    lineHeight: 18,
  },
  appDistrict: {
    fontSize: 11,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },

  // Quick Access Card
  quickAccessCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: Spacing.md,
    ...Shadows.card,
    gap: 10,
  },
  quickAccessHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  quickAccessTitle: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    fontWeight: '700',
    color: Colors.primaryDark,
    letterSpacing: 0.5,
  },
  quickAccessDesc: {
    fontSize: 12,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
    lineHeight: 17,
  },
  rolesRow: {
    flexDirection: 'row',
    gap: 8,
  },
  roleCard: {
    flex: 1,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: 10,
    gap: 4,
  },
  roleCardActive: {
    borderColor: Colors.primary,
    borderWidth: 1.5,
    backgroundColor: Colors.surface,
    ...Shadows.activeCard,
  },
  roleCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  roleBadgePill: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
  },
  roleBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontFamily: Fonts.mono,
    fontWeight: '700',
  },
  adminBadgePill: {
    backgroundColor: Colors.primaryDark,
  },
  adminBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontFamily: Fonts.mono,
    fontWeight: '700',
  },
  roleTitle: {
    fontSize: 13,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    color: Colors.ink,
  },
  roleSubtitle: {
    fontSize: 10,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
  },
  roleDniPill: {
    backgroundColor: Colors.primarySoft,
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
    marginTop: 2,
  },
  roleDniText: {
    fontSize: 9,
    fontFamily: Fonts.mono,
    fontWeight: '700',
    color: Colors.primaryDark,
  },

  // Form Card
  formCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: Spacing.md,
    ...Shadows.card,
    gap: 12,
  },
  formHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  formTitle: {
    fontSize: 14,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    color: Colors.ink,
  },
  errorBanner: {
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1,
    borderColor: '#F3C5C0',
    borderRadius: Radius.sm,
    padding: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  errorText: {
    fontSize: 11,
    fontFamily: Fonts.body,
    color: Colors.danger,
    flex: 1,
  },
  inputGroup: {
    gap: 4,
  },
  inputLabel: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '700',
    color: Colors.textSecondary,
    letterSpacing: 0.5,
  },
  inputWrapper: {
    position: 'relative',
    width: '100%',
  },
  inputIcon: {
    position: 'absolute',
    left: 12,
    top: 14,
    zIndex: 1,
  },
  textInput: {
    width: '100%',
    height: 48,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingLeft: 40,
    paddingRight: 12,
    fontSize: 14,
    fontFamily: Fonts.body,
    color: Colors.ink,
  },
  loginBtn: {
    width: '100%',
    height: 52,
    backgroundColor: Colors.primary,
    borderWidth: 1,
    borderColor: Colors.primaryDark,
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
    ...Shadows.tactile1,
  },
  loginBtnDisabled: {
    opacity: 0.6,
  },
  loginBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: Fonts.body,
    fontWeight: '700',
    letterSpacing: -0.1,
  },

  // Security Box
  securityBox: {
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryLine,
    borderRadius: Radius.md,
    padding: 12,
    gap: 4,
  },
  securityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  securityTitle: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  securityText: {
    fontSize: 11,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
    lineHeight: 16,
  },

  // Footer
  footer: {
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  footerText: {
    fontSize: 10,
    fontFamily: Fonts.body,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 15,
  },

  // Desktop Split Layout Styles
  desktopContainer: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: Colors.background,
    height: '100%',
    minHeight: '100vh' as any,
  },
  desktopLeftPanel: {
    flex: 55,
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: Colors.primaryDark,
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  desktopLeftImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
    opacity: 0.22,
  },
  desktopLeftOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(12, 59, 36, 0.90)',
  },
  desktopLeftContent: {
    position: 'relative',
    zIndex: 2,
    maxWidth: 620,
    alignSelf: 'center',
    gap: Spacing.md,
  },
  telemetryTagDesktop: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(230, 241, 234, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(201, 222, 210, 0.25)',
    borderRadius: Radius.full,
    paddingHorizontal: 12,
    paddingVertical: 5,
    alignSelf: 'flex-start',
  },
  telemetryTextDesktop: {
    color: Colors.inverseOnSurface,
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  desktopBrandBox: {
    gap: 8,
  },
  desktopLogoBox: {
    width: 60,
    height: 60,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
    borderWidth: 1,
    borderColor: Colors.primaryLine,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  desktopVersionBadge: {
    backgroundColor: 'rgba(230, 241, 234, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
    alignSelf: 'flex-start',
  },
  desktopVersionBadgeText: {
    color: Colors.primaryFixed,
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  desktopBrandHeading: {
    fontSize: 38,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -1,
  },
  desktopBrandSub: {
    fontSize: 15,
    fontFamily: Fonts.body,
    fontWeight: '500',
    color: '#DCE8E1',
    lineHeight: 22,
    maxWidth: 580,
  },
  desktopBrandLoc: {
    fontSize: 12,
    fontFamily: Fonts.mono,
    color: '#A9C4B3',
    letterSpacing: 0.3,
  },
  desktopSpecMatrix: {
    backgroundColor: 'rgba(7, 36, 22, 0.65)',
    borderWidth: 1,
    borderColor: 'rgba(201, 222, 210, 0.20)',
    borderRadius: Radius.md,
    overflow: 'hidden',
    marginTop: Spacing.xs,
  },
  specMatrixHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(230, 241, 234, 0.08)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(201, 222, 210, 0.15)',
  },
  specMatrixTitle: {
    color: Colors.primaryFixed,
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  specRow: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(201, 222, 210, 0.12)',
    gap: 16,
    alignItems: 'flex-start',
  },
  specRowLast: {
    borderBottomWidth: 0,
  },
  specMetaCol: {
    width: 140,
    gap: 2,
  },
  specCode: {
    color: Colors.primaryFixed,
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  specLabel: {
    color: '#E6F1EA',
    fontSize: 11,
    fontFamily: Fonts.heading,
    fontWeight: '600',
  },
  specDataCol: {
    flex: 1,
    gap: 2,
  },
  specValue: {
    color: '#FFFFFF',
    fontSize: 12,
    fontFamily: Fonts.mono,
    fontWeight: '700',
  },
  specDetail: {
    color: '#C4D6CB',
    fontSize: 11,
    fontFamily: Fonts.body,
    lineHeight: 16,
  },
  stampsRowDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: Spacing.xs,
  },
  stampPillDesktop: {
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  stampPillText: {
    color: '#DCE8E1',
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '700',
    letterSpacing: 0.5,
  },

  // Desktop Right Column Console
  desktopRightPanel: {
    flex: 45,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  desktopRightScroll: {
    width: '100%',
    maxWidth: 480,
  },
  desktopRightContent: {
    paddingVertical: Spacing.xl,
    justifyContent: 'center',
    alignItems: 'center',
  },
  authConsoleDesktop: {
    maxWidth: 480,
    paddingHorizontal: 0,
    paddingTop: 0,
  },
  desktopConsoleHeader: {
    gap: 4,
    marginBottom: Spacing.xs,
  },
  desktopConsoleTitle: {
    fontSize: 20,
    fontFamily: Fonts.heading,
    fontWeight: '700',
    color: Colors.ink,
    letterSpacing: -0.5,
  },
  desktopConsoleSubtitle: {
    fontSize: 12,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
    lineHeight: 17,
  },
});
