// expo/app/(auth)/login.tsx
// Portal de Inicio de Sesión Profesional — AGRONEX (Andarapa, Apurímac)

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
} from 'react-native';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Typography, Shadows } from '../../src/theme/tokens';
import { Button, Badge, Card } from '../../src/components';

export default function LoginScreen() {
  const router = useRouter();
  const { login, isOnline } = useApp();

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

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.webWrapper}>
          {/* Badge de Red */}
          <View style={styles.networkRow}>
            {isOnline ? (
              <Badge size="sm" variant="online" iconName="cloud-done" label="Conectado a Servidor VPS" />
            ) : (
              <Badge size="sm" variant="offline" iconName="sync" label="Modo Campo Offline (0 ms Latencia)" />
            )}
            <Badge size="sm" variant="altitude" iconName="landscape" label="2,850 msnm" />
          </View>

          {/* Hero Branding */}
          <View style={styles.brandHero}>
            <View style={styles.logoBadge}>
              <MaterialIcons name="eco" size={36} color={Colors.primary} />
            </View>
            <Text style={styles.appTitle}>AGRONEX</Text>
            <Text style={styles.appTagline}>
              Sistema Integral de Trazabilidad y Gestión para Palto Hass
            </Text>
            <Text style={styles.appDistrict}>
              Distrito de Andarapa • Andahuaylas, Apurímac
            </Text>
          </View>

          {/* Selector Rápido de Demo */}
          <Card variant="highlight" style={styles.demoCard}>
            <Text style={styles.demoCardTitle}>ACCESO RÁPIDO PARA EVALUACIÓN</Text>
            <Text style={styles.demoCardSubtitle}>
              Selecciona un perfil para ingresar instantáneamente con datos de campo reales:
            </Text>

            <View style={styles.demoButtonsRow}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => selectDemoRole('productor')}
                style={[styles.demoPill, styles.demoPillProducer]}
              >
                <View style={styles.demoIconWrap}>
                  <MaterialIcons name="agriculture" size={24} color={Colors.primary} />
                </View>
                <View style={styles.demoPillTextCol}>
                  <Text style={styles.demoPillRole}>Productor Agrícola</Text>
                  <Text style={styles.demoPillName}>Don Fortunato Quispe</Text>
                  <Text style={styles.demoPillSub}>DNI: 20000002 • Huancas/Chuspi</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => selectDemoRole('admin')}
                style={[styles.demoPill, styles.demoPillAdmin]}
              >
                <View style={styles.demoIconWrap}>
                  <MaterialIcons name="admin-panel-settings" size={24} color={Colors.primaryDark} />
                </View>
                <View style={styles.demoPillTextCol}>
                  <Text style={styles.demoPillRole}>Administrador Técnico</Text>
                  <Text style={styles.demoPillName}>Ing. Administrador</Text>
                  <Text style={styles.demoPillSub}>DNI: 10000001 • Auditoría & SPSS</Text>
                </View>
              </TouchableOpacity>
            </View>
          </Card>

          {/* Formulario Manual de Credenciales */}
          <Card style={styles.formCard}>
            <Text style={styles.formTitle}>Ingreso con Credenciales</Text>

            {errorMsg ? (
              <View style={styles.errorContainer}>
                <MaterialIcons name="error-outline" size={18} color="#991B1B" style={{ marginRight: 6 }} />
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>NÚMERO DE DNI</Text>
              <TextInput
                style={styles.input}
                placeholder="Ingrese 8 dígitos de su DNI"
                placeholderTextColor={Colors.textMuted}
                keyboardType="numeric"
                maxLength={8}
                value={dni}
                onChangeText={(val) => {
                  setDni(val);
                  if (errorMsg) setErrorMsg(null);
                }}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>CONTRASEÑA</Text>
              <TextInput
                style={styles.input}
                placeholder="••••••••"
                placeholderTextColor={Colors.textMuted}
                secureTextEntry
                value={password}
                onChangeText={setPassword}
              />
            </View>

            <Button
              title="Iniciar Sesión"
              size="lg"
              fullWidth
              loading={loading}
              onPress={() => handleLogin()}
              style={{ marginTop: Spacing.sm }}
            />
          </Card>

          {/* Acceso Público de Trazabilidad */}
          <View style={styles.publicTraceBox}>
            <Text style={styles.publicTraceText}>¿Eres consumidor o comprador internacional?</Text>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => router.push('/trace/55555555-5555-4555-8555-555555555555')}
              style={styles.publicTraceLink}
            >
              <View style={styles.publicTraceRow}>
                <MaterialIcons name="qr-code-scanner" size={16} color={Colors.primary} style={{ marginRight: 4 }} />
                <Text style={styles.publicTraceLinkText}>
                  Ver Ficha Pública de Trazabilidad QR (LOTE-AND-001) →
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* Footer Científico */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>
              AGRONEX V2 • Investigación Aplicada para la Competitividad del Palto en Andarapa
            </Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    padding: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webWrapper: {
    width: '100%',
    maxWidth: 480,
  },
  networkRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  brandHero: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  logoBadge: {
    width: 64,
    height: 64,
    borderRadius: Radius.xl,
    backgroundColor: Colors.surface,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
    ...Shadows.card,
  },
  logoEmoji: {
    fontSize: 34,
  },
  appTitle: {
    ...Typography.hero,
    color: Colors.primary,
    letterSpacing: 1,
  },
  appTagline: {
    ...Typography.body,
    color: Colors.text,
    textAlign: 'center',
    marginTop: 4,
    fontWeight: '600',
  },
  appDistrict: {
    ...Typography.bodySmall,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 2,
  },
  demoCard: {
    marginBottom: Spacing.md,
  },
  demoCardTitle: {
    ...Typography.badge,
    color: Colors.primaryDark,
    marginBottom: 4,
  },
  demoCardSubtitle: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
  },
  demoButtonsRow: {
    gap: Spacing.sm,
  },
  demoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1.5,
  },
  demoPillProducer: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.primary,
  },
  demoPillAdmin: {
    backgroundColor: Colors.surfaceSubtle,
    borderColor: Colors.borderStrong,
  },
  demoIconWrap: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  demoPillIcon: {
    fontSize: 26,
    marginRight: Spacing.md,
  },
  demoPillTextCol: {
    flex: 1,
  },
  demoPillRole: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.primaryDark,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  demoPillName: {
    ...Typography.title3,
    color: Colors.text,
  },
  demoPillSub: {
    ...Typography.bodySmall,
    color: Colors.textMuted,
    fontSize: 11,
  },
  formCard: {
    marginBottom: Spacing.md,
  },
  formTitle: {
    ...Typography.title3,
    color: Colors.text,
    marginBottom: Spacing.md,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1,
    borderColor: Colors.danger,
    borderRadius: Radius.sm,
    padding: Spacing.sm,
    marginBottom: Spacing.md,
  },
  errorIcon: {
    fontSize: 16,
    marginRight: Spacing.xs,
  },
  errorText: {
    ...Typography.bodySmall,
    color: '#991B1B',
    flex: 1,
  },
  inputGroup: {
    marginBottom: Spacing.md,
  },
  inputLabel: {
    ...Typography.badge,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  input: {
    height: 52,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    ...Typography.body,
    color: Colors.text,
  },
  publicTraceBox: {
    alignItems: 'center',
    marginVertical: Spacing.md,
    padding: Spacing.sm,
  },
  publicTraceText: {
    ...Typography.bodySmall,
    color: Colors.textMuted,
  },
  publicTraceLink: {
    marginTop: 4,
    paddingVertical: 4,
  },
  publicTraceRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  publicTraceLinkText: {
    ...Typography.bodySmall,
    fontWeight: '700',
    color: Colors.primary,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: Spacing.md,
  },
  footerText: {
    fontSize: 11,
    color: Colors.textMuted,
    textAlign: 'center',
  },
});
