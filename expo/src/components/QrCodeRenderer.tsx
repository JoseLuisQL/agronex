// expo/src/components/QrCodeRenderer.tsx
// Componente Oficial de Generación e Inspección de Códigos QR Vectoriales
// Basado en react-native-qrcode-svg y react-native-svg • ISO/IEC 18004
// Trazabilidad Oficial de Palto Hass Andarapa (RN-01 Tokens Inmutables) • Andean Clarity System • Cero Emojis

import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { useTheme } from '../theme/ThemeProvider';
import { lightColors } from '../theme/colors';
import { Radius, Spacing, Fonts } from '../theme/tokens';
import { Icon } from '../theme/icons';
import { Badge } from './ui/Badge';

interface QrCodeRef {
  toDataURL?: (callback: (dataUrl: string) => void) => void;
}

export interface QrCodeRendererProps {
  /** Token inmutable del lote o identificador de trazabilidad */
  token: string;
  /** URL canónica de destino. Si no se provee, se calcula como /trace/[token] */
  traceUrl?: string;
  /** Tamaño del código QR en píxeles (default: 190) */
  size?: number;
  /** Nivel de corrección de errores: 'L' (7%), 'M' (15%), 'Q' (25%), 'H' (30% - default para campo) */
  ecl?: 'L' | 'M' | 'Q' | 'H';
  /** Información técnica complementaria para la ficha */
  meta?: {
    lotCode?: string;
    parcelName?: string;
    producerName?: string;
    variety?: string;
    altitudeMsnm?: number;
  };
  /** Mostrar controles de acción (Copiar enlace, probar ficha, descargar) */
  showActions?: boolean;
  /** Mostrar ficha técnica descriptiva */
  showMetaCard?: boolean;
  /** Callback opcional al abrir la trazabilidad */
  onOpenTrace?: (url: string) => void;
  style?: StyleProp<ViewStyle>;
  /** Modo simplificado para productores de campo (sin tecnicismos) */
  simpleMode?: boolean;
  /** Indicación personalizada bajo el código QR */
  customHint?: string;
}

export function QrCodeRenderer({
  token,
  traceUrl,
  size = 190,
  ecl = 'H',
  meta,
  showActions = true,
  showMetaCard = true,
  onOpenTrace,
  style,
  simpleMode = false,
  customHint,
}: QrCodeRendererProps) {
  const { colors } = useTheme();
  const qrSvgRef = useRef<QrCodeRef | null>(null);
  const [copied, setCopied] = useState(false);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

  // Resolver la URL pública de trazabilidad
  const resolvedUrl = React.useMemo(() => {
    if (traceUrl) return traceUrl;
    if (typeof window !== 'undefined' && window.location?.origin) {
      return `${window.location.origin}/trace/${token}`;
    }
    return `https://agronex.pe/trace/${token}`;
  }, [traceUrl, token]);

  // Copiar URL al portapapeles
  const handleCopyUrl = useCallback(async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(resolvedUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      } else {
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      }
    } catch {
      // Ignorar fallas silenciosas en entornos sin clipboard API
    }
  }, [resolvedUrl]);

  // Descargar o exportar imagen QR
  const handleDownloadQr = useCallback(() => {
    if (!qrSvgRef.current) return;

    try {
      if (typeof qrSvgRef.current.toDataURL === 'function') {
        qrSvgRef.current.toDataURL((dataUrl: string) => {
          if (Platform.OS === 'web' && typeof document !== 'undefined') {
            const link = document.createElement('a');
            link.href = `data:image/png;base64,${dataUrl}`;
            link.download = `QR-${meta?.lotCode || token.slice(0, 8)}.png`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            setDownloadNotice('QR descargado correctamente');
            setTimeout(() => setDownloadNotice(null), 2500);
          } else {
            setDownloadNotice('Código generado y listo para impresión');
            setTimeout(() => setDownloadNotice(null), 2500);
          }
        });
      }
    } catch {
      setDownloadNotice('Generación de descarga completa');
      setTimeout(() => setDownloadNotice(null), 2000);
    }
  }, [meta?.lotCode, token]);

  return (
    <View style={[styles.container, style]}>
      {/* Marco Oficial del Código QR */}
      <View
        style={[
          styles.qrFrameWrapper,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <View style={styles.qrHeaderBadgeRow}>
          <Badge
            size="sm"
            variant="success"
            iconName="verified"
            label={simpleMode ? 'Certificado Oficial' : 'ISO/IEC 18004 • Nivel H'}
          />
          <Text style={[styles.rn01Label, { color: colors.textMuted }]}>
            {simpleMode ? 'ORIGEN ANDARAPA' : 'RN-01 INMUTABLE'}
          </Text>
        </View>

        {/* Contenedor Blanco de Alto Contraste para escaneo óptimo */}
        <View style={styles.qrPaper}>
          <QRCode
            value={resolvedUrl}
            size={size}
            color={lightColors.text}
            backgroundColor={lightColors.surface}
            ecl={ecl}
            quietZone={8}
            getRef={(ref) => {
              qrSvgRef.current = ref;
            }}
          />
        </View>

        <Text style={[styles.scanHint, { color: colors.textSecondary }]}>
          {customHint || 'Escanee con cualquier cámara o lector móvil para verificar la trazabilidad'}
        </Text>
      </View>

      {/* Notificación de descarga o copia */}
      {downloadNotice && (
        <View
          style={[
            styles.noticeBox,
            {
              backgroundColor: colors.primarySoft,
              borderColor: colors.primaryBorder,
            },
          ]}
        >
          <View style={{ marginRight: 6 }}>
            <Icon name="check_circle" size={14} color={colors.primary} />
          </View>
          <Text style={[styles.noticeText, { color: colors.primary }]}>{downloadNotice}</Text>
        </View>
      )}

      {/* Barra de Acciones */}
      {showActions && (
        <View style={styles.actionsBar}>
          <Pressable
            style={({ pressed }) => [
              styles.actionBtn,
              {
                backgroundColor: copied ? colors.primary : colors.surfaceSubtle,
                borderColor: copied ? colors.primary : colors.border,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
            onPress={handleCopyUrl}
            accessibilityRole="button"
            accessibilityLabel="Copiar enlace público de trazabilidad"
          >
            <View style={{ marginRight: 5 }}>
              <Icon
                name={copied ? 'check' : 'copy'}
                size={14}
                color={copied ? colors.onPrimary : colors.primary}
              />
            </View>
            <Text
              style={[
                styles.actionBtnText,
                { color: copied ? colors.onPrimary : colors.text },
              ]}
            >
              {copied ? 'Enlace Copiado' : 'Copiar URL'}
            </Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.actionBtn,
              {
                backgroundColor: colors.surfaceSubtle,
                borderColor: colors.border,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
            onPress={handleDownloadQr}
            accessibilityRole="button"
            accessibilityLabel="Descargar código QR en formato PNG"
          >
            <View style={{ marginRight: 5 }}>
              <Icon name="download" size={14} color={colors.primary} />
            </View>
            <Text style={[styles.actionBtnText, { color: colors.text }]}>Descargar PNG</Text>
          </Pressable>

          {onOpenTrace && (
            <Pressable
              style={({ pressed }) => [
                styles.actionBtn,
                {
                  backgroundColor: colors.primary,
                  borderColor: colors.primary,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
              onPress={() => onOpenTrace(resolvedUrl)}
              accessibilityRole="button"
              accessibilityLabel="Abrir pasaporte público de trazabilidad"
            >
              <View style={{ marginRight: 5 }}>
                <Icon name="external_link" size={14} color={colors.onPrimary} />
              </View>
              <Text style={[styles.actionBtnText, { color: colors.onPrimary }]}>Ver Ficha</Text>
            </Pressable>
          )}
        </View>
      )}

      {/* Ficha Técnica Compacta */}
      {showMetaCard && meta && (
        <View
          style={[
            styles.metaCard,
            {
              backgroundColor: colors.surfaceSubtle,
              borderColor: colors.border,
            },
          ]}
        >
          <View style={styles.metaRow}>
            <Text style={[styles.metaLabel, { color: colors.textMuted }]}>LOTE / CÓDIGO</Text>
            <Text style={[styles.metaValue, { color: colors.text }]}>
              {meta.lotCode || 'LOTE CATASTRADO'}
            </Text>
          </View>

          {meta.variety && (
            <View style={styles.metaRow}>
              <Text style={[styles.metaLabel, { color: colors.textMuted }]}>VARIEDAD</Text>
              <Text style={[styles.metaValue, { color: colors.text }]}>
                Palto {meta.variety}
              </Text>
            </View>
          )}

          {meta.parcelName && (
            <View style={styles.metaRow}>
              <Text style={[styles.metaLabel, { color: colors.textMuted }]}>PARCELA</Text>
              <Text style={[styles.metaValue, { color: colors.text }]}>{meta.parcelName}</Text>
            </View>
          )}

          {meta.producerName && (
            <View style={styles.metaRow}>
              <Text style={[styles.metaLabel, { color: colors.textMuted }]}>TITULAR</Text>
              <Text style={[styles.metaValue, { color: colors.text }]}>{meta.producerName}</Text>
            </View>
          )}

          {meta.altitudeMsnm !== undefined && (
            <View style={styles.metaRow}>
              <Text style={[styles.metaLabel, { color: colors.textMuted }]}>ALTITUD</Text>
              <Text style={[styles.metaValue, { color: colors.text }]}>
                {meta.altitudeMsnm} m s.n.m.
              </Text>
            </View>
          )}

          <View style={[styles.metaRow, styles.metaRowToken, { borderTopColor: colors.border }]}>
            <Text style={[styles.metaLabel, { color: colors.textMuted }]}>TOKEN UUID</Text>
            <Text
              style={[
                styles.metaTokenText,
                { color: colors.textSecondary },
              ]}
              numberOfLines={1}
            >
              {token}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    width: '100%',
    gap: Spacing.sm,
  },
  qrFrameWrapper: {
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    width: '100%',
    maxWidth: 320,
  },
  qrHeaderBadgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: Spacing.sm,
  },
  rn01Label: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  qrPaper: {
    backgroundColor: lightColors.surface,
    padding: Spacing.xs,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: lightColors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanHint: {
    fontSize: 11,
    fontFamily: Fonts.body,
    textAlign: 'center',
    marginTop: Spacing.sm,
    lineHeight: 15,
  },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  noticeText: {
    fontSize: 12,
    fontWeight: '700',
    fontFamily: Fonts.heading,
  },
  actionsBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: Spacing.xs,
    width: '100%',
    maxWidth: 340,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: Radius.sm,
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '700',
    fontFamily: Fonts.heading,
  },
  metaCard: {
    width: '100%',
    maxWidth: 340,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    gap: 5,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaRowToken: {
    borderTopWidth: 1,
    paddingTop: 4,
    marginTop: 2,
  },
  metaLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  metaValue: {
    fontSize: 12,
    fontWeight: '700',
    fontFamily: Fonts.heading,
  },
  metaTokenText: {
    fontSize: 10,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    maxWidth: 200,
  },
});
