// expo/src/components/modals/LocationPickerModal.tsx
// Selector Interactivo de Ubicación con Mapa para Parcelas y Lotes
// Andean Botanical Precision • Cero Emojis • Cero Em-Dashes
// Visor Cartográfico Interactivo Leaflet/OSM en Web y Georreferenciado en Móvil
// Cumplimiento de Norma Técnica Agronómica RN-04 (2,000 a 3,800 m s.n.m.)

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  Pressable,
  TouchableWithoutFeedback,
  Platform,
  ScrollView,
  TextInput,
} from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Spacing, Typography, Shadows } from '../../theme/tokens';
import { Icon } from '../../theme/icons';
import { Badge, Button } from '../ui';
import {
  ANDARAPA_CENTER,
  ANDARAPA_SECTORS,
  estimateAndarapaAltitude,
  enforceRn04Altitude,
  isAltitudeWithinRn04,
  acquireCurrentGpsPosition,
  type GpsCoordinates,
} from '../../services/locationService';

export interface LocationPickerModalProps {
  visible: boolean;
  onClose: () => void;
  initialLatitude?: number;
  initialLongitude?: number;
  initialAltitude?: number;
  title?: string;
  onConfirm: (coords: {
    latitude: number;
    longitude: number;
    altitudeMsnm: number;
    accuracyMeters?: number;
  }) => void;
}

export function LocationPickerModal({
  visible,
  onClose,
  initialLatitude = ANDARAPA_CENTER.latitude,
  initialLongitude = ANDARAPA_CENTER.longitude,
  initialAltitude = ANDARAPA_CENTER.altitudeMsnm,
  title = 'Selector de Ubicación en Mapa (Andarapa)',
  onConfirm,
}: LocationPickerModalProps) {
  const { colors, isDark } = useTheme();

  const [currentLat, setCurrentLat] = useState<number>(initialLatitude);
  const [currentLng, setCurrentLng] = useState<number>(initialLongitude);
  const [currentAlt, setCurrentAlt] = useState<number>(
    enforceRn04Altitude(initialAltitude || ANDARAPA_CENTER.altitudeMsnm)
  );
  const [accuracyMeters, setAccuracyMeters] = useState<number | undefined>(undefined);
  const [isLocating, setIsLocating] = useState(false);

  // Referencia al iframe de Leaflet en Web
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  // Inicializar coordenadas al abrir el modal
  useEffect(() => {
    if (visible) {
      const lat = initialLatitude || ANDARAPA_CENTER.latitude;
      const lng = initialLongitude || ANDARAPA_CENTER.longitude;
      const alt = enforceRn04Altitude(initialAltitude || estimateAndarapaAltitude(lat, lng));
      setCurrentLat(Number(lat.toFixed(6)));
      setCurrentLng(Number(lng.toFixed(6)));
      setCurrentAlt(alt);
    }
  }, [visible, initialLatitude, initialLongitude, initialAltitude]);

  // Manejar mensajes de postMessage desde el visor Leaflet en Web
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;

    const handleWindowMessage = (event: MessageEvent) => {
      try {
        const data = event.data;
        if (data && data.type === 'COORDS_UPDATE') {
          const lat = Number(Number(data.lat).toFixed(6));
          const lng = Number(Number(data.lng).toFixed(6));
          setCurrentLat(lat);
          setCurrentLng(lng);
          // Sincronizar y enforzar límites altitudinales RN-04
          const estimatedAlt = estimateAndarapaAltitude(lat, lng);
          setCurrentAlt(estimatedAlt);
        }
      } catch (err) {
        // Ignorar mensajes ajenos al visor
      }
    };

    window.addEventListener('message', handleWindowMessage);
    return () => {
      window.removeEventListener('message', handleWindowMessage);
    };
  }, []);

  // Centrar el mapa en unas coordenadas específicas
  const panMapTo = (lat: number, lng: number, alt?: number) => {
    const fixedLat = Number(lat.toFixed(6));
    const fixedLng = Number(lng.toFixed(6));
    setCurrentLat(fixedLat);
    setCurrentLng(fixedLng);
    const resolvedAlt = alt !== undefined ? enforceRn04Altitude(alt) : estimateAndarapaAltitude(fixedLat, fixedLng);
    setCurrentAlt(resolvedAlt);

    if (Platform.OS === 'web' && iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        {
          type: 'SET_CENTER',
          lat: fixedLat,
          lng: fixedLng,
        },
        '*'
      );
    }
  };

  // Capturar la posición GPS actual del dispositivo
  const handleAcquireCurrentGps = async () => {
    setIsLocating(true);
    const result = await acquireCurrentGpsPosition();
    setIsLocating(false);

    if (result.success && result.coords) {
      setAccuracyMeters(result.coords.accuracyMeters);
      panMapTo(result.coords.latitude, result.coords.longitude, result.coords.altitudeMsnm);
    }
  };

  const handleConfirmLocation = () => {
    const finalAlt = enforceRn04Altitude(currentAlt);
    onConfirm({
      latitude: currentLat,
      longitude: currentLng,
      altitudeMsnm: finalAlt,
      accuracyMeters,
    });
    onClose();
  };

  const isAltValid = isAltitudeWithinRn04(currentAlt);

  // Plantilla HTML de Leaflet con OpenStreetMap para Web
  const leafletHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; width: 100%; height: 100%; background: ${isDark ? '#0C100D' : '#F8FAF8'}; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; overflow: hidden; }
    #map { width: 100%; height: 100%; }
    .custom-marker {
      width: 26px;
      height: 26px;
      border-radius: 50%;
      background: #1F6B43;
      border: 3px solid #FFFFFF;
      box-shadow: 0 4px 10px rgba(0,0,0,0.45);
      position: relative;
    }
    .custom-marker::after {
      content: '';
      position: absolute;
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #FFFFFF;
      top: 6px;
      left: 6px;
    }
    .marker-label {
      position: absolute;
      top: -30px;
      left: -40px;
      width: 106px;
      background: rgba(20, 26, 21, 0.9);
      color: #FFFFFF;
      font-size: 11px;
      font-weight: 600;
      padding: 3px 6px;
      border-radius: 4px;
      text-align: center;
      border: 1px solid #1F6B43;
      pointer-events: none;
      white-space: nowrap;
    }
    .terrain-tag {
      position: absolute;
      bottom: 12px;
      right: 12px;
      z-index: 1000;
      background: rgba(12, 16, 13, 0.85);
      color: #EDF3EE;
      font-size: 11px;
      font-weight: 500;
      padding: 4px 8px;
      border-radius: 4px;
      border: 1px solid rgba(255,255,255,0.15);
      pointer-events: none;
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <div class="terrain-tag">Valle de Andarapa • WGS84</div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    var map;
    var marker;

    function initMap() {
      var initialLat = ${currentLat};
      var initialLng = ${currentLng};

      try {
        map = L.map('map', {
          center: [initialLat, initialLng],
          zoom: 15,
          zoomControl: true,
          attributionControl: false
        });

        // Capa base satelital / callejera OpenStreetMap
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19
        }).addTo(map);

        // Icono del marcador de parcela
        var iconHtml = '<div class="custom-marker"><div class="marker-label">Parcela Hass</div></div>';
        var customIcon = L.divIcon({
          html: iconHtml,
          className: '',
          iconSize: [26, 26],
          iconAnchor: [13, 13]
        });

        marker = L.marker([initialLat, initialLng], {
          draggable: true,
          icon: customIcon
        }).addTo(map);

        // Sincronización al arrastrar el marcador
        marker.on('drag', function(e) {
          var pos = e.latlng;
          window.parent.postMessage({ type: 'COORDS_UPDATE', lat: pos.lat, lng: pos.lng }, '*');
        });

        marker.on('dragend', function(e) {
          var pos = e.target.getLatLng();
          window.parent.postMessage({ type: 'COORDS_UPDATE', lat: pos.lat, lng: pos.lng }, '*');
        });

        // Sincronización al hacer clic en el mapa
        map.on('click', function(e) {
          marker.setLatLng(e.latlng);
          window.parent.postMessage({ type: 'COORDS_UPDATE', lat: e.latlng.lat, lng: e.latlng.lng }, '*');
        });

      } catch (err) {
        // Fallback visual interactivo si Leaflet falla o está sin conexión
        renderOfflineFallback(initialLat, initialLng);
      }
    }

    function renderOfflineFallback(lat, lng) {
      var mapDiv = document.getElementById('map');
      mapDiv.style.background = '#1A211C';
      mapDiv.style.display = 'flex';
      mapDiv.style.alignItems = 'center';
      mapDiv.style.justifyContent = 'center';
      mapDiv.style.cursor = 'crosshair';
      mapDiv.innerHTML = '<div style="color:#A1ACA2;font-size:12px;text-align:center;">Cuadrícula Topográfica de Andarapa<br/><span style="color:#22C55E;font-size:14px;font-weight:700;">' + lat.toFixed(4) + ', ' + lng.toFixed(4) + '</span><br/>Haga clic para reposicionar el marcador</div>';
      mapDiv.onclick = function(e) {
        var rect = mapDiv.getBoundingClientRect();
        var x = (e.clientX - rect.left) / rect.width - 0.5;
        var y = (e.clientY - rect.top) / rect.height - 0.5;
        var newLat = lat - y * 0.02;
        var newLng = lng + x * 0.02;
        window.parent.postMessage({ type: 'COORDS_UPDATE', lat: newLat, lng: newLng }, '*');
      };
    }

    // Escuchar mensajes de cambio de centro desde React
    window.addEventListener('message', function(e) {
      if (e.data && e.data.type === 'SET_CENTER' && map && marker) {
        var newCenter = [e.data.lat, e.data.lng];
        marker.setLatLng(newCenter);
        map.panTo(newCenter, { animate: true });
      }
    });

    if (window.L) {
      initMap();
    } else {
      window.onload = initMap;
    }
  </script>
</body>
</html>`;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View
              style={[
                styles.modalCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
              testID="map-picker-modal"
            >
              {/* Header */}
              <View
                style={[
                  styles.modalHeader,
                  {
                    borderBottomColor: colors.border,
                    backgroundColor: colors.surfaceSubtle,
                  },
                ]}
              >
                <View style={styles.headerLeft}>
                  <View
                    style={[
                      styles.headerIconBadge,
                      {
                        backgroundColor: colors.primarySoft,
                        borderColor: colors.primaryBorder,
                      },
                    ]}
                  >
                    <Icon name="map" size={18} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.headerTitle, { color: colors.text }]}>{title}</Text>
                    <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
                      Toca el terreno o arrastra el marcador para fijar la parcela
                    </Text>
                  </View>
                </View>
                <Pressable
                  onPress={onClose}
                  style={({ pressed }) => [
                    styles.closeBtn,
                    {
                      backgroundColor: pressed ? colors.border : colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Cerrar mapa interactivo"
                >
                  <Icon name="close" size={16} color={colors.textSecondary} />
                </Pressable>
              </View>

              {/* Barra de Telemetría de Coordenadas en Vivo */}
              <View
                style={[
                  styles.telemetryBar,
                  {
                    backgroundColor: colors.surface,
                    borderBottomColor: colors.border,
                  },
                ]}
                testID="marker-placed-coordinates"
              >
                <View style={styles.telemetryRow}>
                  <View style={styles.coordBox}>
                    <Text style={[styles.coordLabel, { color: colors.textMuted }]}>LATITUD WGS84</Text>
                    <Text style={[styles.coordValue, { color: colors.text }]}>
                      {currentLat.toFixed(6)}
                    </Text>
                  </View>

                  <View style={styles.coordBox}>
                    <Text style={[styles.coordLabel, { color: colors.textMuted }]}>LONGITUD WGS84</Text>
                    <Text style={[styles.coordValue, { color: colors.text }]}>
                      {currentLng.toFixed(6)}
                    </Text>
                  </View>

                  <View style={styles.coordBox}>
                    <Text style={[styles.coordLabel, { color: colors.textMuted }]}>ALTITUD ESTIMADA</Text>
                    <Text
                      style={[
                        styles.coordValue,
                        { color: isAltValid ? colors.primaryDark : colors.danger },
                      ]}
                    >
                      {currentAlt} msnm
                    </Text>
                  </View>

                  <View style={styles.badgeWrapper}>
                    <Badge
                      size="sm"
                      variant={isAltValid ? 'success' : 'danger'}
                      iconName={isAltValid ? 'verified' : 'alert'}
                      label={
                        isAltValid
                          ? 'RN-04 Válida (2,000 - 3,800 msnm)'
                          : 'Fuera de Rango Andarapa'
                      }
                    />
                  </View>
                </View>

                {/* Accesos Rápidos de Sectores y Botón GPS */}
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.sectorChipsRow}
                >
                  <Pressable
                    style={[
                      styles.gpsBtn,
                      {
                        backgroundColor: colors.primarySoft,
                        borderColor: colors.primaryBorder,
                      },
                    ]}
                    onPress={handleAcquireCurrentGps}
                    disabled={isLocating}
                  >
                    <Icon name="gps" size={13} color={colors.primary} />
                    <Text style={[styles.gpsBtnText, { color: colors.primaryDark }]}>
                      {isLocating ? 'Capturando GPS...' : 'Mi GPS Actual'}
                    </Text>
                  </Pressable>

                  {ANDARAPA_SECTORS.map((sec) => {
                    const isSelected =
                      Math.abs(currentLat - sec.latitude) < 0.005 &&
                      Math.abs(currentLng - sec.longitude) < 0.005;
                    return (
                      <Pressable
                        key={sec.name}
                        style={[
                          styles.sectorChip,
                          {
                            backgroundColor: isSelected ? colors.surfaceSubtle : colors.surface,
                            borderColor: isSelected ? colors.primary : colors.border,
                          },
                        ]}
                        onPress={() => panMapTo(sec.latitude, sec.longitude, sec.altitudeMsnm)}
                      >
                        <Text
                          style={[
                            styles.sectorChipText,
                            {
                              color: isSelected ? colors.primaryDark : colors.textSecondary,
                              fontWeight: isSelected ? '700' : '500',
                            },
                          ]}
                        >
                          {sec.name} ({sec.altitudeMsnm}m)
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>

              {/* Visor Cartográfico Interactivo */}
              <View style={styles.mapContainer}>
                {Platform.OS === 'web' ? (
                  // Visor Web Leaflet en iframe aislado
                  <iframe
                    ref={iframeRef as any}
                    srcDoc={leafletHtml}
                    style={{
                      width: '100%',
                      height: '100%',
                      border: 'none',
                    }}
                    title="Visor Cartográfico Interactivo Andarapa"
                  />
                ) : (
                  // Visor Nativo Móvil Georreferenciado
                  <View
                    style={[
                      styles.nativeMapFallback,
                      { backgroundColor: isDark ? '#141A15' : '#F1F4F1' },
                    ]}
                  >
                    <View style={styles.crosshairCenter}>
                      <Icon name="crosshair" size={32} color={colors.primary} />
                    </View>
                    <Text style={[styles.nativeCoordsText, { color: colors.text }]}>
                      Coordenadas fijadas: {currentLat.toFixed(6)}, {currentLng.toFixed(6)}
                    </Text>
                    <Text style={[styles.nativeSubText, { color: colors.textSecondary }]}>
                      Toque los sectores superiores o use 'Mi GPS Actual' para reposicionar
                    </Text>
                  </View>
                )}
              </View>

              {/* Footer con Ajuste Fino de Altitud y Botones */}
              <View
                style={[
                  styles.modalFooter,
                  {
                    borderTopColor: colors.border,
                    backgroundColor: colors.surfaceSubtle,
                  },
                ]}
              >
                <View style={styles.altitudeAdjustment}>
                  <Text style={[styles.altitudeLabel, { color: colors.textSecondary }]}>
                    Altitud Oficial Parcela:
                  </Text>
                  <View style={styles.altitudeInputContainer}>
                    <TextInput
                      style={[
                        styles.altitudeInput,
                        {
                          backgroundColor: colors.surface,
                          borderColor: isAltValid ? colors.border : colors.danger,
                          color: colors.text,
                        },
                      ]}
                      value={String(currentAlt)}
                      onChangeText={(val) => {
                        const parsed = parseInt(val, 10);
                        if (!isNaN(parsed)) {
                          setCurrentAlt(parsed);
                        } else if (val === '') {
                          setCurrentAlt(0);
                        }
                      }}
                      keyboardType="numeric"
                    />
                    <Text style={[styles.unitText, { color: colors.textMuted }]}>m s.n.m.</Text>
                  </View>
                </View>

                <View style={styles.footerActions}>
                  <Button title="Cancelar" variant="outline" size="md" onPress={onClose} />
                  <Button
                    title="Confirmar Ubicación"
                    variant="primary"
                    size="md"
                    iconName="check"
                    onPress={handleConfirmLocation}
                  />
                </View>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(12, 16, 13, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.base,
  },
  modalCard: {
    width: '100%',
    maxWidth: 820,
    height: 640,
    borderRadius: Radius.lg,
    borderWidth: 1,
    ...Shadows.dialog,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
  headerIconBadge: {
    width: 36,
    height: 36,
    borderRadius: Radius.md,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    ...Typography.h3,
    fontWeight: '700',
  },
  headerSubtitle: {
    ...Typography.caption,
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: Spacing.sm,
  },
  telemetryBar: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
  },
  telemetryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.base,
    marginBottom: Spacing.sm,
  },
  coordBox: {
    minWidth: 130,
  },
  coordLabel: {
    ...Typography.caption,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  coordValue: {
    ...Typography.bodySm,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  badgeWrapper: {
    marginLeft: 'auto',
    justifyContent: 'center',
  },
  sectorChipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: 2,
  },
  gpsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 4,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  gpsBtnText: {
    ...Typography.caption,
    fontWeight: '700',
  },
  sectorChip: {
    paddingVertical: 4,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  sectorChipText: {
    ...Typography.caption,
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#141A15',
  },
  nativeMapFallback: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  crosshairCenter: {
    marginBottom: Spacing.md,
  },
  nativeCoordsText: {
    ...Typography.body,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  nativeSubText: {
    ...Typography.caption,
    marginTop: 4,
  },
  modalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
  },
  altitudeAdjustment: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  altitudeLabel: {
    ...Typography.bodySm,
    fontWeight: '600',
  },
  altitudeInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  altitudeInput: {
    width: 80,
    height: 34,
    borderRadius: Radius.sm,
    borderWidth: 1,
    paddingHorizontal: Spacing.sm,
    textAlign: 'center',
    ...Typography.bodySm,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  unitText: {
    ...Typography.caption,
    fontWeight: '600',
  },
  footerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
});
