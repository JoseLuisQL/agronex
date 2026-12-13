// expo/src/components/modals/LocationPickerModal.tsx
// Selector Interactivo de Ubicación con Mapa para Parcelas y Lotes
// Refactorizado con tokens semánticos de overlay (colors.overlay) y ModalFooter
// Andean Clarity System • Cero Emojis • Cero Em-Dashes
// Cumplimiento de Norma Técnica Agronómica RN-04 (2,000 a 3,800 m s.n.m.)

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  Platform,
  ScrollView,
  TextInput,
} from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { NeutralPalette } from '../../theme/colors';
import { Radius, Spacing, Fonts } from '../../theme/tokens';
import { Icon } from '../../theme/icons';
import {
  Modal,
  ModalFooter,
  Button,
  CalligraphRNText as Text,
} from '../ui';
import {
  ANDARAPA_CENTER,
  ANDARAPA_SECTORS,
  estimateAndarapaAltitude,
  enforceRn04Altitude,
  isAltitudeWithinRn04,
  acquireCurrentGpsPosition,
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
  title = 'Mapa GPS',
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
          const estimatedAlt = estimateAndarapaAltitude(lat, lng);
          setCurrentAlt(estimatedAlt);
        }
      } catch {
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
    const resolvedAlt =
      alt !== undefined ? enforceRn04Altitude(alt) : estimateAndarapaAltitude(fixedLat, fixedLng);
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
  const rn04AccessibilityStatus = isAltValid
    ? 'RN-04 Válida (2,000 - 3,800 msnm)'
    : 'Fuera de Rango Andarapa';

  // Plantilla HTML de Leaflet con Esri World Imagery + OpenStreetMap
  const leafletHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      background: ${isDark ? colors.background : colors.surfaceSubtle};
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      overflow: hidden;
    }
    #map { width: 100%; height: 100%; }
    .leaflet-control-zoom {
      border: 1px solid rgba(255,255,255,0.22) !important;
      border-radius: 10px !important;
      overflow: hidden;
      box-shadow: 0 4px 12px rgba(0,0,0,0.25) !important;
    }
    .leaflet-control-zoom a {
      background: rgba(15, 22, 17, 0.86) !important;
      color: ${NeutralPalette[50]} !important;
      width: 30px !important;
      height: 30px !important;
      line-height: 30px !important;
      border-bottom: 1px solid rgba(255,255,255,0.12) !important;
    }
    .leaflet-control-layers {
      border: 1px solid rgba(255,255,255,0.22) !important;
      border-radius: 10px !important;
      background: rgba(15, 22, 17, 0.88) !important;
      color: ${NeutralPalette[50]} !important;
      box-shadow: 0 4px 12px rgba(0,0,0,0.25) !important;
      font-size: 11px !important;
      padding: 4px 8px !important;
    }
    .custom-marker {
      width: 24px;
      height: 24px;
      border-radius: 50%;
      background: ${colors.primary};
      border: 3px solid ${NeutralPalette[50]};
      box-shadow: 0 4px 12px rgba(0,0,0,0.45);
      position: relative;
    }
    .custom-marker::after {
      content: '';
      position: absolute;
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: ${NeutralPalette[50]};
      top: 6px;
      left: 6px;
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    var map;
    var marker;
    var parcelPoly;
    var d = 0.00042;

    function buildPoly(lat, lng) {
      return [
        [lat + d * 0.92, lng - d * 1.15],
        [lat + d * 1.08, lng + d * 1.05],
        [lat - d * 0.95, lng + d * 1.18],
        [lat - d * 1.05, lng - d * 0.98]
      ];
    }

    function initMap() {
      var initialLat = ${currentLat};
      var initialLng = ${currentLng};

      try {
        map = L.map('map', {
          center: [initialLat, initialLng],
          zoom: 16,
          zoomControl: true,
          attributionControl: false
        });

        var satLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
          maxZoom: 19
        });
        var osmLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19
        });
        satLayer.addTo(map);
        L.control.layers({ 'Satelital': satLayer, 'Terreno': osmLayer }, null, { position: 'topright' }).addTo(map);

        parcelPoly = L.polygon(buildPoly(initialLat, initialLng), {
          color: '${colors.success}',
          weight: 2,
          fillColor: '${colors.primary}',
          fillOpacity: 0.28
        }).addTo(map);

        var customIcon = L.divIcon({
          html: '<div class="custom-marker"></div>',
          className: '',
          iconSize: [24, 24],
          iconAnchor: [12, 12]
        });

        marker = L.marker([initialLat, initialLng], {
          draggable: true,
          icon: customIcon
        }).addTo(map);

        marker.on('drag', function(e) {
          var pos = e.latlng;
          parcelPoly.setLatLngs(buildPoly(pos.lat, pos.lng));
          window.parent.postMessage({ type: 'COORDS_UPDATE', lat: pos.lat, lng: pos.lng }, '*');
        });

        marker.on('dragend', function(e) {
          var pos = e.target.getLatLng();
          parcelPoly.setLatLngs(buildPoly(pos.lat, pos.lng));
          window.parent.postMessage({ type: 'COORDS_UPDATE', lat: pos.lat, lng: pos.lng }, '*');
        });

        map.on('click', function(e) {
          marker.setLatLng(e.latlng);
          parcelPoly.setLatLngs(buildPoly(e.latlng.lat, e.latlng.lng));
          window.parent.postMessage({ type: 'COORDS_UPDATE', lat: e.latlng.lat, lng: e.latlng.lng }, '*');
        });
      } catch (err) {
        renderOfflineFallback(initialLat, initialLng);
      }
    }

    function renderOfflineFallback(lat, lng) {
      var mapDiv = document.getElementById('map');
      mapDiv.style.background = '${colors.surfaceSunk}';
      mapDiv.style.display = 'flex';
      mapDiv.style.alignItems = 'center';
      mapDiv.style.justifyContent = 'center';
      mapDiv.style.cursor = 'crosshair';
      mapDiv.innerHTML = '<div style="color:${colors.textMuted};font-size:12px;text-align:center;">Catastro Offline Andarapa<br/><span style="color:${colors.success};font-size:14px;font-weight:700;">' + lat.toFixed(5) + ', ' + lng.toFixed(5) + '</span></div>';
      mapDiv.onclick = function(e) {
        var rect = mapDiv.getBoundingClientRect();
        var x = (e.clientX - rect.left) / rect.width - 0.5;
        var y = (e.clientY - rect.top) / rect.height - 0.5;
        var newLat = lat - y * 0.02;
        var newLng = lng + x * 0.02;
        window.parent.postMessage({ type: 'COORDS_UPDATE', lat: newLat, lng: newLng }, '*');
      };
    }

    window.addEventListener('message', function(e) {
      if (e.data && e.data.type === 'SET_CENTER' && map && marker) {
        var newCenter = [e.data.lat, e.data.lng];
        marker.setLatLng(newCenter);
        if (parcelPoly) parcelPoly.setLatLngs(buildPoly(e.data.lat, e.data.lng));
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
    <Modal visible={visible} onClose={onClose} size="lg" testID="map-picker-modal">
      <View style={styles.container}>
        {/* Cabecera Minimalista de 1 Línea */}
        <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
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
              <Icon name="map" size={16} color={colors.primary} />
            </View>
            <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>
              {title}
            </Text>
          </View>

          <View style={styles.headerRight}>
            <View
              style={[
                styles.rn04StatusPill,
                {
                  backgroundColor: isAltValid ? colors.successSoft : colors.dangerSoft,
                  borderColor: isAltValid ? colors.primaryBorder : colors.dangerBorder,
                },
              ]}
              accessibilityLabel={rn04AccessibilityStatus}
            >
              <Icon
                name={isAltValid ? 'verified' : 'alert'}
                size={12}
                color={isAltValid ? colors.success : colors.danger}
              />
              <Text
                style={[
                  styles.rn04StatusText,
                  { color: isAltValid ? colors.primaryDark : colors.danger },
                ]}
              >
                {isAltValid ? 'RN-04 OK' : 'Fuera RN-04'}
              </Text>
            </View>

            <Pressable
              onPress={onClose}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={({ pressed }) => [
                styles.closeBtn,
                {
                  backgroundColor: pressed ? colors.border : colors.surfaceSubtle,
                  borderColor: colors.border,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Cerrar mapa interactivo"
            >
              <Icon name="close" size={15} color={colors.textSecondary} />
            </Pressable>
          </View>
        </View>

        <View style={styles.bodyContent}>
          {/* Cinta de Sectores y GPS en Píldoras Redondeadas */}
          <View style={styles.sectorStripWrapper}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.sectorChipsRow}
            >
              <Pressable
                style={({ pressed }) => [
                  styles.gpsBtn,
                  {
                    backgroundColor: pressed ? colors.primaryBorder : colors.primarySoft,
                    borderColor: colors.primaryBorder,
                  },
                ]}
                onPress={handleAcquireCurrentGps}
                disabled={isLocating}
                accessibilityRole="button"
                accessibilityLabel="Mi GPS Actual"
              >
                <Icon name="gps" size={12} color={colors.primary} />
                <Text style={[styles.gpsBtnText, { color: colors.primaryDark }]}>
                  {isLocating ? 'Ubicando...' : 'Mi GPS Actual'}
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
                        backgroundColor: isSelected ? colors.primarySoft : colors.surfaceSubtle,
                        borderColor: isSelected ? colors.primary : colors.border,
                      },
                    ]}
                    onPress={() => panMapTo(sec.latitude, sec.longitude, sec.altitudeMsnm)}
                    accessibilityRole="button"
                    accessibilityLabel={`Sector ${sec.name}`}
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
                      {sec.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Visor Cartográfico Redondeado */}
          <View
            style={[
              styles.mapFrame,
              {
                borderColor: colors.border,
                backgroundColor: colors.surfaceSubtle,
              },
            ]}
          >
            {Platform.OS === 'web' ? (
              <iframe
                ref={iframeRef as any}
                srcDoc={leafletHtml}
                style={{
                  width: '100%',
                  height: '100%',
                  border: 'none',
                  display: 'block',
                }}
                title="Visor Cartográfico Interactivo Andarapa"
              />
            ) : (
              <View
                style={[
                  styles.nativeMapFallback,
                  { backgroundColor: colors.surfaceSubtle },
                ]}
              >
                <Icon name="crosshair" size={28} color={colors.primary} />
                <Text style={[styles.nativeCoordsText, { color: colors.text }]}>
                  {currentLat.toFixed(5)}°, {currentLng.toFixed(5)}°
                </Text>
              </View>
            )}
          </View>

          {/* Telemetría Geodésica Simétrica (3 Columnas 1/3) */}
          <View
            style={[
              styles.telemetryCard,
              {
                backgroundColor: colors.surfaceSubtle,
                borderColor: colors.border,
              },
            ]}
            testID="marker-placed-coordinates"
          >
            <View style={styles.coordCell}>
              <Text style={[styles.coordLabel, { color: colors.textMuted }]} numberOfLines={1}>
                LATITUD WGS84
              </Text>
              <Text style={[styles.coordValue, { color: colors.text }]} numberOfLines={1}>
                {currentLat.toFixed(5)}°
              </Text>
            </View>

            <View style={[styles.coordDivider, { backgroundColor: colors.border }]} />

            <View style={styles.coordCell}>
              <Text style={[styles.coordLabel, { color: colors.textMuted }]} numberOfLines={1}>
                LONGITUD WGS84
              </Text>
              <Text style={[styles.coordValue, { color: colors.text }]} numberOfLines={1}>
                {currentLng.toFixed(5)}°
              </Text>
            </View>

            <View style={[styles.coordDivider, { backgroundColor: colors.border }]} />

            <View style={styles.coordCell}>
              <Text style={[styles.coordLabel, { color: colors.textMuted }]} numberOfLines={1}>
                ALTITUD RN-04
              </Text>
              <View style={styles.altitudeInlineRow}>
                <TextInput
                  style={[
                    styles.altitudeInlineInput,
                    {
                      color: isAltValid ? colors.primaryDark : colors.danger,
                      borderColor: isAltValid ? colors.border : colors.dangerBorder,
                      backgroundColor: colors.surface,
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
                  accessibilityLabel="Altitud en metros sobre el nivel del mar"
                />
                <Text style={[styles.unitText, { color: colors.textSecondary }]}>m</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Acciones Inferiores Simétricas */}
        <ModalFooter align="between">
          <View style={styles.footerBtnSlot}>
            <Button
              title="Cancelar"
              variant="outline"
              size="md"
              fullWidth
              onPress={onClose}
            />
          </View>
          <View style={styles.footerBtnSlot}>
            <Button
              title="Confirmar Ubicación"
              variant="primary"
              size="md"
              fullWidth
              iconName="check"
              onPress={handleConfirmLocation}
            />
          </View>
        </ModalFooter>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 560,
    maxHeight: '100%',
    display: 'flex',
    flexDirection: 'column',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
    minWidth: 0,
  },
  headerIconBadge: {
    width: 34,
    height: 34,
    borderRadius: Radius.md,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontFamily: Fonts.display,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
  },
  rn04StatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  rn04StatusText: {
    fontFamily: Fonts.mono,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: Radius.sm,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  bodyContent: {
    flex: 1,
    padding: Spacing.md,
    gap: Spacing.sm + 2,
  },
  sectorStripWrapper: {
    width: '100%',
  },
  sectorChipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 2,
  },
  gpsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 8,
    paddingHorizontal: 12,
    minHeight: 36,
    borderRadius: Radius.full,
    borderWidth: 1,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  gpsBtnText: {
    fontFamily: Fonts.body,
    fontSize: 11.5,
    fontWeight: '700',
  },
  sectorChip: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    minHeight: 36,
    borderRadius: Radius.full,
    borderWidth: 1,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  sectorChipText: {
    fontFamily: Fonts.body,
    fontSize: 11.5,
  },
  mapFrame: {
    flex: 1,
    borderRadius: Radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  nativeMapFallback: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.xs,
    padding: Spacing.lg,
  },
  nativeCoordsText: {
    fontFamily: Fonts.mono,
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  telemetryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.lg,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: Spacing.xs,
  },
  coordCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    minWidth: 0,
  },
  coordDivider: {
    width: 1,
    height: 28,
  },
  coordLabel: {
    fontFamily: Fonts.body,
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    marginBottom: 3,
  },
  coordValue: {
    fontFamily: Fonts.mono,
    fontSize: 12.5,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  altitudeInlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  altitudeInlineInput: {
    width: 62,
    height: 28,
    borderRadius: Radius.sm,
    borderWidth: 1,
    paddingHorizontal: 4,
    paddingVertical: 0,
    textAlign: 'center',
    fontFamily: Fonts.mono,
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  unitText: {
    fontFamily: Fonts.mono,
    fontSize: 11,
    fontWeight: '600',
  },
  footerBtnSlot: {
    flex: 1,
    minWidth: 0,
  },
});
