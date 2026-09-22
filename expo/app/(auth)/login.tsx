// expo/app/(auth)/login.tsx
// Portal de Inicio de Sesión Profesional — Andarapa OS (Palto Hass Andarapa)
// Basado en el sistema de diseño Stitch MCP (Andean Agritech Suite)
// REGLA: Cero emojis. Iconografía vectorial estricta con MaterialIcons.

import React, { useState } from 'react';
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
import { Radius, Spacing, Typography, Shadows } from '../../src/theme/tokens';

const DON_FORTUNATO_AVATAR =
  'https://lh3.googleusercontent.com/aida/AEtjO1WxLk_6jBkzbPkAqjaqo6revmqbLzTMyNwewpWw6BsDRobMr-LDcX0Agd_RZ-ltaAsVYv1wbKH6yWhjW2rbz1jYrQdVgPki_GC_Yu9K__Lkni24VOxwyvNH-o6AiBINXhY3BqX85LfeJgv0CPFZuEdQw2pq6ux1eBYY5ED0xgg4SvcuKwEKWwmKMt3T76kDO0MPTNu50VuVSWtmZnMW9369Sf754YMUuOC1cOWbYycqPQkQI-xcfElxLLo';

const SCENIC_ANDES_ORCHARD =
  'https://lh3.googleusercontent.com/aida/AEtjO1VM72gtBARa7ns7emzpHxjKpMF0eaUAcvg-_LyOURq-nP_RraLDgDwWBqFWolifD0kNgK28FEhWj1JC_Xv7ZYY_Yr5Dc99BXVkW_FC0Ym_u9NFcH5cK7yFjIr8f02LMC5_HX1gV6VI93-EQo1B6kcbMPmYkNQ6ur1dX9uB2Q7XjtBoAsW9V1jxtitdOK6RAv0M5zmmM6OUYmzNxrEZj5_Ycrw8iDufECy4Pb7DifGD90VYjrG6NMpQ_rNs';

export default function LoginScreen() {
  const router = useRouter();
  const { login, isOnline } = useApp();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;

  const [dni, setDni] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLogin = async (targetDni?: string, targetPass?: string) => {
    const finalDni = targetDni || dni.trim();
    const finalPass = targetPass || password.trim();

    if (!finalDni || finalDni.length !== 8) {
      setErrorMsg('Por favor ingrese un DNI válido de 8 dígitos');
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    const result = await login(finalDni, finalPass);
    setLoading(false);

    if (result.ok) {
      if (finalDni === '10000001') {
        router.replace('/(admin)');
      } else {
        router.replace('/(productor)');
      }
    } else {
      setErrorMsg(result.error || 'Error al iniciar sesión');
    }
  };

  const selectDemoRole = (role: 'productor' | 'admin') => {
    if (role === 'productor') {
      setDni('20000002');
      setPassword('agronex2026');
      handleLogin('20000002', 'agronex2026');
    } else {
      setDni('10000001');
      setPassword('agronex2026');
      handleLogin('10000001', 'agronex2026');
    }
  };

  // Renderizador de la Consola de Autenticación
  const renderAuthForm = () => (
    <View style={[styles.webWrapper, isDesktop && styles.authConsoleDesktop]}>
      {/* Top Technical Band */}
      <View style={styles.technicalBand}>
        <View style={styles.bandLeft}>
          <View style={styles.pulseDot} />
          <Text style={styles.bandTitle}>ANDARAPA • 2850 MSNM</Text>
        </View>
        <View style={styles.bandRight}>
          <View style={styles.senasaPill}>
            <Text style={styles.senasaText}>SENASA / INIA</Text>
          </View>
          <View style={styles.syncIndicator}>
            <MaterialIcons name="cloud-done" size={12} color="#B2F1BE" />
            <Text style={styles.syncText}>{isOnline ? 'ONLINE' : 'OFFLINE'}</Text>
          </View>
        </View>
      </View>

      {!isDesktop && (
        <View style={styles.brandHero}>
          <View style={styles.brandLogoBox}>
            <MaterialIcons name="eco" size={32} color={Colors.primary} />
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

      {/* Quick Access Card (Demo Roles) */}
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
          >
            <View style={styles.roleCardTop}>
              <View style={styles.roleAvatar}>
                <Image
                  source={{ uri: DON_FORTUNATO_AVATAR }}
                  style={styles.roleAvatarImg}
                  resizeMode="cover"
                />
              </View>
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
          >
            <View style={styles.roleCardTop}>
              <View style={styles.adminIconBox}>
                <MaterialIcons name="admin-panel-settings" size={24} color={Colors.primary} />
              </View>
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

      {/* Formulario Manual de Credenciales */}
      <View style={styles.formCard}>
        <View style={styles.formHeader}>
          <MaterialIcons name="key" size={18} color={Colors.secondary} />
          <Text style={styles.formTitle}>Ingreso Manual con Credenciales</Text>
        </View>

        {errorMsg && (
          <View style={styles.errorBanner}>
            <MaterialIcons name="error-outline" size={18} color="#BA1A1A" />
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        )}

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>NÚMERO DE DNI</Text>
          <View style={styles.inputWrapper}>
            <MaterialIcons
              name="badge"
              size={20}
              color={Colors.onSurfaceVariant}
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.textInput}
              placeholder="Ingrese DNI (8 dígitos)"
              placeholderTextColor="#6F7A6F"
              keyboardType="numeric"
              maxLength={8}
              value={dni}
              onChangeText={setDni}
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>CONTRASEÑA DE ACCESO</Text>
          <View style={styles.inputWrapper}>
            <MaterialIcons
              name="lock"
              size={20}
              color={Colors.onSurfaceVariant}
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.textInput}
              placeholder="Ingrese su contraseña"
              placeholderTextColor="#6F7A6F"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />
          </View>
        </View>

        <TouchableOpacity
          activeOpacity={0.85}
          style={[styles.loginBtn, loading && styles.loginBtnDisabled]}
          onPress={() => handleLogin()}
          disabled={loading}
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

      {/* Resguardo Criptográfico & Certificación */}
      <View style={styles.securityBox}>
        <View style={styles.securityHeader}>
          <MaterialIcons name="security" size={16} color={Colors.primary} />
          <Text style={styles.securityTitle}>Almacenamiento Seguro Particionado</Text>
        </View>
        <Text style={styles.securityText}>
          Cada sesión en Andarapa OS almacena las labores de campo en SQLite local particionado por DNI, permitiendo el trabajo continuo sin conectividad a internet (0 ms de latencia visual).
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
          <Image source={{ uri: SCENIC_ANDES_ORCHARD }} style={styles.desktopLeftImage} resizeMode="cover" />
          <View style={styles.desktopLeftOverlay} />

          <View style={styles.desktopLeftContent}>
            {/* Telemetría Top */}
            <View style={styles.telemetryTagDesktop}>
              <MaterialIcons name="landscape" size={16} color="#7FDA96" style={{ marginRight: 6 }} />
              <Text style={styles.telemetryTextDesktop}>VALLE DE ANDARAPA • 2,850 MSNM • UV 11+ • SUELO 74%</Text>
            </View>

            {/* Encabezado de Marca */}
            <View style={styles.desktopBrandBox}>
              <View style={styles.desktopLogoBox}>
                <MaterialIcons name="eco" size={36} color={Colors.primary} />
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

            {/* Tarjetas de Rigor Técnico y Científico */}
            <View style={styles.desktopHighlightsCol}>
              <View style={styles.desktopHighlightCard}>
                <View style={styles.highlightIconBox}>
                  <MaterialIcons name="verified" size={20} color={Colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.highlightTitle}>Certificación SENASA & Origen Inmutable</Text>
                  <Text style={styles.highlightDesc}>
                    Registro de campo fitosanitario y emisión de pasaportes QR criptográficos para exportación (RN-01, RN-03).
                  </Text>
                </View>
              </View>

              <View style={styles.desktopHighlightCard}>
                <View style={styles.highlightIconBox}>
                  <MaterialIcons name="science" size={20} color={Colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.highlightTitle}>Muestra Cuasi-Experimental N=14 (Tesis)</Text>
                  <Text style={styles.highlightDesc}>
                    Contraste estadístico de hipótesis t de Student (p {'<'} 0.001, gl=13) y matrices exportables IBM SPSS.
                  </Text>
                </View>
              </View>

              <View style={styles.desktopHighlightCard}>
                <View style={styles.highlightIconBox}>
                  <MaterialIcons name="offline-bolt" size={20} color={Colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.highlightTitle}>Offline-First Radical (0 ms de Latencia)</Text>
                  <Text style={styles.highlightDesc}>
                    Captura instantánea de labores agrícolas sin red y particionamiento por DNI en almacenamiento local.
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
    backgroundColor: '#F7F9F8',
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
    backgroundColor: '#1C3624',
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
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
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#7FDA96',
  },
  bandTitle: {
    color: '#9AF7B0',
    fontSize: 10,
    fontFamily: Typography.fonts.mono,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  bandRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  senasaPill: {
    backgroundColor: '#187A41',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  senasaText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontFamily: Typography.fonts.mono,
    fontWeight: '700',
  },
  syncIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  syncText: {
    color: '#B2F1BE',
    fontSize: 10,
    fontFamily: Typography.fonts.mono,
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
    borderRadius: 28,
    backgroundColor: '#D7F6DC',
    borderWidth: 2,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  brandBadge: {
    backgroundColor: '#D1F0D6',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
    marginBottom: 6,
  },
  brandBadgeText: {
    fontSize: 9,
    fontFamily: Typography.fonts.mono,
    fontWeight: '700',
    color: '#14512C',
    letterSpacing: 0.5,
  },
  appTitle: {
    fontSize: 32,
    fontFamily: Typography.fonts.heading,
    fontWeight: '800',
    color: Colors.primary,
    letterSpacing: -0.5,
  },
  appSubtitle: {
    fontSize: 13,
    fontFamily: Typography.fonts.body,
    fontWeight: '600',
    color: Colors.text,
    textAlign: 'center',
    marginTop: 4,
    maxWidth: 320,
    lineHeight: 18,
  },
  appDistrict: {
    fontSize: 11,
    fontFamily: Typography.fonts.mono,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
    marginTop: 4,
  },

  // Quick Access Card
  quickAccessCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#BECABD',
    borderRadius: Radius.lg,
    padding: Spacing.md,
    boxShadow: '0 2px 0 0 #CBD5CF',
    gap: 10,
  },
  quickAccessHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  quickAccessTitle: {
    fontSize: 11,
    fontFamily: Typography.fonts.mono,
    fontWeight: '700',
    color: Colors.primary,
    letterSpacing: 0.5,
  },
  quickAccessDesc: {
    fontSize: 12,
    fontFamily: Typography.fonts.body,
    color: Colors.onSurfaceVariant,
    lineHeight: 17,
  },
  rolesRow: {
    flexDirection: 'row',
    gap: 8,
  },
  roleCard: {
    flex: 1,
    backgroundColor: '#F7F9F8',
    borderWidth: 1,
    borderColor: '#BECABD',
    borderRadius: Radius.md,
    padding: 10,
    gap: 4,
  },
  roleCardActive: {
    borderColor: '#187A41',
    borderWidth: 2,
    backgroundColor: '#FFFFFF',
    boxShadow: '0 2px 0 0 #005227',
  },
  roleCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  roleAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#187A41',
    overflow: 'hidden',
    backgroundColor: '#D7F6DC',
  },
  roleAvatarImg: {
    width: '100%',
    height: '100%',
  },
  adminIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#D7F6DC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleBadgePill: {
    backgroundColor: '#187A41',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  roleBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontFamily: Typography.fonts.mono,
    fontWeight: '700',
  },
  adminBadgePill: {
    backgroundColor: Colors.secondary,
  },
  adminBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontFamily: Typography.fonts.mono,
    fontWeight: '700',
  },
  roleTitle: {
    fontSize: 13,
    fontFamily: Typography.fonts.heading,
    fontWeight: '700',
    color: Colors.text,
  },
  roleSubtitle: {
    fontSize: 10,
    fontFamily: Typography.fonts.body,
    color: Colors.onSurfaceVariant,
  },
  roleDniPill: {
    backgroundColor: '#DDFBE1',
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.sm,
    marginTop: 2,
  },
  roleDniText: {
    fontSize: 9,
    fontFamily: Typography.fonts.mono,
    fontWeight: '700',
    color: Colors.primary,
  },

  // Form Card
  formCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#BECABD',
    borderRadius: Radius.lg,
    padding: Spacing.md,
    boxShadow: '0 2px 0 0 #CBD5CF',
    gap: 12,
  },
  formHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  formTitle: {
    fontSize: 14,
    fontFamily: Typography.fonts.heading,
    fontWeight: '700',
    color: Colors.text,
  },
  errorBanner: {
    backgroundColor: '#FFDAD6',
    borderWidth: 1,
    borderColor: '#BA1A1A',
    borderRadius: Radius.sm,
    padding: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  errorText: {
    fontSize: 11,
    fontFamily: Typography.fonts.body,
    color: '#93000A',
    flex: 1,
  },
  inputGroup: {
    gap: 4,
  },
  inputLabel: {
    fontSize: 10,
    fontFamily: Typography.fonts.mono,
    fontWeight: '700',
    color: Colors.onSurfaceVariant,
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
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#BECABD',
    borderRadius: Radius.md,
    paddingLeft: 40,
    paddingRight: 12,
    fontSize: 14,
    fontFamily: Typography.fonts.body,
    color: Colors.text,
  },
  loginBtn: {
    width: '100%',
    height: 52,
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
    boxShadow: '0 2px 0 0 #005227',
  },
  loginBtnDisabled: {
    opacity: 0.6,
  },
  loginBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: Typography.fonts.heading,
    fontWeight: '700',
  },

  // Security Box
  securityBox: {
    backgroundColor: '#DDFBE1',
    borderWidth: 1,
    borderColor: '#BECABD',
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
    fontFamily: Typography.fonts.mono,
    fontWeight: '700',
    color: Colors.primary,
  },
  securityText: {
    fontSize: 11,
    fontFamily: Typography.fonts.body,
    color: Colors.onSurfaceVariant,
    lineHeight: 16,
  },

  // Footer
  footer: {
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  footerText: {
    fontSize: 10,
    fontFamily: Typography.fonts.body,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
    lineHeight: 15,
  },

  // Desktop Split Layout Styles
  desktopContainer: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#F7F9F8',
    height: '100%',
    minHeight: '100vh' as any,
  },
  desktopLeftPanel: {
    flex: 55,
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#002511',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  desktopLeftImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
    opacity: 0.28,
  },
  desktopLeftOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 37, 17, 0.88)',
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
    backgroundColor: 'rgba(127, 218, 150, 0.15)',
    borderWidth: 1,
    borderColor: '#296338',
    borderRadius: Radius.full,
    paddingHorizontal: 12,
    paddingVertical: 5,
    alignSelf: 'flex-start',
  },
  telemetryTextDesktop: {
    color: '#9AF7B0',
    fontSize: 10,
    fontFamily: Typography.fonts.mono,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  desktopBrandBox: {
    gap: 8,
  },
  desktopLogoBox: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#D7F6DC',
    borderWidth: 2,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  desktopVersionBadge: {
    backgroundColor: 'rgba(127, 218, 150, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
    alignSelf: 'flex-start',
  },
  desktopVersionBadgeText: {
    color: '#7FDA96',
    fontSize: 10,
    fontFamily: Typography.fonts.mono,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  desktopBrandHeading: {
    fontSize: 38,
    fontFamily: Typography.fonts.heading,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -1,
  },
  desktopBrandSub: {
    fontSize: 15,
    fontFamily: Typography.fonts.body,
    fontWeight: '600',
    color: '#D1E8D5',
    lineHeight: 22,
    maxWidth: 580,
  },
  desktopBrandLoc: {
    fontSize: 12,
    fontFamily: Typography.fonts.mono,
    color: '#8BA992',
    letterSpacing: 0.3,
  },
  desktopHighlightsCol: {
    gap: 10,
    marginTop: Spacing.xs,
  },
  desktopHighlightCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(127, 218, 150, 0.25)',
    borderRadius: Radius.md,
    padding: 12,
  },
  highlightIconBox: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#D7F6DC',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  highlightTitle: {
    fontSize: 13,
    fontFamily: Typography.fonts.heading,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  highlightDesc: {
    fontSize: 11,
    fontFamily: Typography.fonts.body,
    color: '#B6D1BE',
    lineHeight: 16,
    marginTop: 2,
  },
  stampsRowDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: Spacing.xs,
  },
  stampPillDesktop: {
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  stampPillText: {
    color: '#D1E8D5',
    fontSize: 10,
    fontFamily: Typography.fonts.mono,
    fontWeight: '700',
    letterSpacing: 0.5,
  },

  // Desktop Right Column Console
  desktopRightPanel: {
    flex: 45,
    backgroundColor: '#F7F9F8',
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
    fontFamily: Typography.fonts.heading,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.5,
  },
  desktopConsoleSubtitle: {
    fontSize: 12,
    fontFamily: Typography.fonts.body,
    color: Colors.onSurfaceVariant,
    lineHeight: 17,
  },
});
