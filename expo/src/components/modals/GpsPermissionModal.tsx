// expo/src/components/modals/GpsPermissionModal.tsx
// Modal Profesional de Solicitud de Permisos GPS con Contexto Agrícola Andino
// Refactorizado con FormModal (Andean Botanical Precision • Cero Emojis • Cero Em-Dashes)
// Conforme a VAL-GPS-001 y Regla Agronómica RN-04

import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Fonts } from '../../theme/tokens';
import { Icon } from '../../theme/icons';
import {
  FormModal,
  FormErrorSummary,
  CalligraphRNText as Text,
} from '../ui';
import {
  acquireCurrentGpsPosition,
  type GpsCoordinates,
} from '../../services/locationService';

export interface GpsPermissionModalProps {
  visible: boolean;
  onClose: () => void;
  onLocationAcquired: (coords: GpsCoordinates) => void;
}

export function GpsPermissionModal({
  visible,
  onClose,
  onLocationAcquired,
}: GpsPermissionModalProps) {
  const { colors } = useTheme();
  const [isAcquiring, setIsAcquiring] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleRequestPermissionAndLocate = async () => {
    setIsAcquiring(true);
    setErrorMessage(null);

    const result = await acquireCurrentGpsPosition();
    setIsAcquiring(false);

    if (result.success && result.coords) {
      onLocationAcquired(result.coords);
      onClose();
    } else {
      setErrorMessage(
        result.error ||
          'No se pudo conectar con el sensor satelital. Verifique los permisos de su dispositivo.'
      );
    }
  };

  return (
    <FormModal
      visible={visible}
      onClose={onClose}
      title="Permiso de Ubicación en Campo Andino"
      subtitle="Georreferenciación satelital WGS84 • valle de Andarapa"
      iconName="gps"
      size="sm"
      loading={isAcquiring}
      submitLabel={isAcquiring ? 'Capturando...' : 'Permitir y Capturar GPS'}
      submitIconName="gps"
      onSubmit={handleRequestPermissionAndLocate}
      testID="gps-permission-dialog"
    >
      {/* 3 Pilares Compactos */}
      <View style={styles.featuresList}>
        <View
          style={[
            styles.featureRow,
            {
              backgroundColor: colors.surfaceSubtle,
              borderColor: colors.border,
            },
          ]}
        >
          <Icon name="mountain" size={16} color={colors.primary} />
          <View style={styles.featureTextCol}>
            <Text style={[styles.featureTitle, { color: colors.text }]}>
              Cumplimiento de Norma RN-04
            </Text>
            <Text style={[styles.featureDesc, { color: colors.textSecondary }]}>
              Valida altitud entre 2,000 y 3,800 m s.n.m.
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.featureRow,
            {
              backgroundColor: colors.surfaceSubtle,
              borderColor: colors.border,
            },
          ]}
        >
          <Icon name="crosshair" size={16} color={colors.primary} />
          <View style={styles.featureTextCol}>
            <Text style={[styles.featureTitle, { color: colors.text }]}>
              Precisión Satelital WGS84
            </Text>
            <Text style={[styles.featureDesc, { color: colors.textSecondary }]}>
              Registra latitud, longitud y margen métrico (± m).
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.featureRow,
            {
              backgroundColor: colors.surfaceSubtle,
              borderColor: colors.border,
            },
          ]}
        >
          <Icon name="wifi" size={16} color={colors.primary} />
          <View style={styles.featureTextCol}>
            <Text style={[styles.featureTitle, { color: colors.text }]}>
              Recepción GNSS Offline
            </Text>
            <Text style={[styles.featureDesc, { color: colors.textSecondary }]}>
              Opera directamente en campo sin requerir internet.
            </Text>
          </View>
        </View>
      </View>

      {/* Mensaje de Error si aplica */}
      <FormErrorSummary errors={[errorMessage]} />
    </FormModal>
  );
}

const styles = StyleSheet.create({
  featuresList: {
    gap: 8,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: 10,
  },
  featureTextCol: {
    flex: 1,
    gap: 1,
  },
  featureTitle: {
    fontFamily: Fonts.heading,
    fontSize: 12,
    fontWeight: '700',
  },
  featureDesc: {
    fontFamily: Fonts.body,
    fontSize: 11,
  },
});
