// expo/app/(auth)/login.tsx
// Pantalla de Inicio de Sesión con DNI y Selector Rápido de Roles

import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';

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
        {/* Banner de Estado de Red */}
        <View
          style={[
            styles.networkBadge,
            { backgroundColor: isOnline ? Colors.successLight : Colors.warningLight },
          ]}
        >
          <Text
            style={[
              styles.networkBadgeText,
              { color: isOnline ? Colors.online : Colors.offline },
            ]}
          >
            {isOnline
              ? '● Conectado a Servidor (Dual-Backend)'
              : '▲ Modo Campo Offline (0 ms Latencia)'}
          </Text>
        </View>

        {/* Encabezado */}
        <View style={styles.header}>
          <Text style={styles.appTitle}>🥑 AGRONEX</Text>
          <Text style={styles.appSubtitle}>
            Trazabilidad y Gestión Agrícola de Palto Hass
          </Text>
          <Text style={styles.appLocation}>Valle de Andarapa, Apurímac</Text>
        </View>

        {/* Formulario */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Acceso al Cuaderno de Campo</Text>

          {errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}

          <Text style={styles.label}>DNI del Productor o Administrador</Text>
          <TextInput
            style={styles.input}
            placeholder="Ej: 20000002"
            value={dni}
            onChangeText={setDni}
            keyboardType="numeric"
            maxLength={8}
            autoCapitalize="none"
          />

          <Text style={styles.label}>Contraseña o PIN</Text>
          <TextInput
            style={styles.input}
            placeholder="••••••••"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
          />

          <TouchableOpacity
            style={styles.submitBtn}
            onPress={() => handleLogin()}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={Colors.textInverse} />
            ) : (
              <Text style={styles.submitBtnText}>Ingresar al Sistema</Text>
            )}
          </TouchableOpacity>

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>Acceso Rápido de Prueba</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Botones de Selección Rápida de Rol */}
          <TouchableOpacity
            style={styles.demoBtnProductor}
            onPress={() => selectDemoRole('productor')}
            disabled={loading}
          >
            <Text style={styles.demoBtnText}>🧑‍🌾 Don Fortunato (Productor Huancas)</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.demoBtnAdmin}
            onPress={() => selectDemoRole('admin')}
            disabled={loading}
          >
            <Text style={styles.demoBtnText}>👨‍💼 Administrador / Tesis Andarapa</Text>
          </TouchableOpacity>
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
    padding: 24,
    justifyContent: 'center',
    minHeight: '100%',
  },
  networkBadge: {
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 20,
  },
  networkBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  appTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: Colors.primary,
    letterSpacing: 1,
  },
  appSubtitle: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
  appLocation: {
    fontSize: 13,
    color: Colors.earth,
    marginTop: 2,
    fontStyle: 'italic',
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 16,
    textAlign: 'center',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: 6,
    marginTop: 10,
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: Colors.borderDark,
    borderRadius: 10,
    paddingHorizontal: 14,
    fontSize: 16,
    color: Colors.text,
    backgroundColor: '#FAF9F6',
  },
  errorText: {
    color: Colors.danger,
    fontSize: 13,
    marginBottom: 10,
    textAlign: 'center',
    fontWeight: '600',
  },
  submitBtn: {
    backgroundColor: Colors.primary,
    height: 50,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  submitBtnText: {
    color: Colors.textInverse,
    fontSize: 16,
    fontWeight: '700',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  dividerText: {
    marginHorizontal: 10,
    fontSize: 12,
    color: Colors.textMuted,
  },
  demoBtnProductor: {
    backgroundColor: Colors.primaryMuted,
    borderWidth: 1,
    borderColor: Colors.primaryLight,
    height: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  demoBtnAdmin: {
    backgroundColor: Colors.earthMuted,
    borderWidth: 1,
    borderColor: Colors.earthLight,
    height: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  demoBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
});
