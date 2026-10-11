// expo/src/components/LotGpsMapCard.tsx
// Visor Cartográfico Agronómico y Catastral GPS del Lote (Online Satelital + Offline Catastral)
// Andean Botanical Precision - Minimalismo Puro - Cero Emojis - Cero Em-Dashes

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View,
  Pressable,
  StyleSheet,
  Platform,
} from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Radius, Fonts } from '../theme/tokens';
import { Icon } from '../theme/icons';
import { Card, GpsAccuracyChip, CalligraphRNText as Text } from './ui';
import { GpsPermissionModal } from './modals/GpsPermissionModal';
import { LocationPickerModal } from './modals/LocationPickerModal';
import { useToast } from '../context/ToastContext';
import {
  ANDARAPA_CENTER,
  enforceRn04Altitude,
  isAltitudeWithinRn04,
  estimateAndarapaAltitude,
  acquireCurrentGpsPosition,
  calculateGeodesicDistanceMeters,
  formatGeodesicDistance,
  type GpsCoordinates,
} from '../services/locationService';

export interface LotGpsMapCardProps {
  lotCode: string;
  parcelName: string;
  sectorName?: string;
  latitude?: number;
  longitude?: number;
  altitudeMsnm?: number;
  areaM2?: number;
  treeCount?: number;
  variety?: string;
  isOnline?: boolean;
  testID?: string;
}

type LayerType = 'satellite' | 'terrain' | 'offline';

export function LotGpsMapCard({
  lotCode,
  parcelName,
  latitude,
  longitude,
  altitudeMsnm,
  areaM2 = 5000,
  treeCount = 150,
  isOnline = true,
  testID = 'producer-lot-gps-map-card',
}: LotGpsMapCardProps) {
  const { colors } = useTheme();
  const toast = useToast();

  // Coordenadas oficiales del lote con respaldo al centro de Andarapa
  const lotLat = useMemo(
    () =>
      typeof latitude === 'number' && !isNaN(latitude) && latitude !== 0
        ? Number(latitude.toFixed(6))
        : ANDARAPA_CENTER.latitude,
    [latitude]
  );

  const lotLng = useMemo(
    () =>
      typeof longitude === 'number' && !isNaN(longitude) && longitude !== 0
        ? Number(longitude.toFixed(6))
        : ANDARAPA_CENTER.longitude,
    [longitude]
  );

  const lotAlt = useMemo(
    () =>
      enforceRn04Altitude(
        typeof altitudeMsnm === 'number' && !isNaN(altitudeMsnm) && altitudeMsnm > 0
          ? altitudeMsnm
          : estimateAndarapaAltitude(lotLat, lotLng)
      ),
    [altitudeMsnm, lotLat, lotLng]
  );

  const [focusedLat, setFocusedLat] = useState<number>(lotLat);
  const [focusedLng, setFocusedLng] = useState<number>(lotLng);
  const [focusedAlt, setFocusedAlt] = useState<number>(lotAlt);

  const [userGps, setUserGps] = useState<GpsCoordinates | null>(null);
  const [isAcquiringGps, setIsAcquiringGps] = useState(false);

  // Capa especializada por defecto: Satelital Agronómica cuando está en línea, Catastral Offline sin red
  const [activeLayer, setActiveLayer] = useState<LayerType>(
    isOnline && Platform.OS === 'web' ? 'satellite' : 'offline'
  );
  const [tileLoadError, setTileLoadError] = useState(false);

  const [gpsPermissionVisible, setGpsPermissionVisible] = useState(false);
  const [fullMapModalVisible, setFullMapModalVisible] = useState(false);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    setFocusedLat(lotLat);
    setFocusedLng(lotLng);
    setFocusedAlt(lotAlt);
  }, [lotLat, lotLng, lotAlt]);

  useEffect(() => {
    if (!isOnline) {
      setActiveLayer('offline');
    } else if (Platform.OS === 'web' && !tileLoadError && activeLayer === 'offline') {
      setActiveLayer('satellite');
    }
  }, [isOnline, tileLoadError]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;

    const handleMessage = (event: MessageEvent) => {
      try {
        const data = event.data;
        if (!data || typeof data !== 'object') return;

        if (data.type === 'LOT_MAP_OFFLINE_FALLBACK') {
          setTileLoadError(true);
          setActiveLayer('offline');
        } else if (data.type === 'LOT_MAP_INSPECT_COORDS') {
          const nextLat = Number(Number(data.lat).toFixed(6));
          const nextLng = Number(Number(data.lng).toFixed(6));
          setFocusedLat(nextLat);
          setFocusedLng(nextLng);
          setFocusedAlt(estimateAndarapaAltitude(nextLat, nextLng));
        }
      } catch {
        // Ignorar mensajes externos
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const isRn04Compliant = isAltitudeWithinRn04(focusedAlt);
  const areaHaLabel = `${((areaM2 || 5000) / 10000).toFixed(2)} ha`;

  const distanceToLotMeters = useMemo(() => {
    if (!userGps) return null;
    return calculateGeodesicDistanceMeters(
      userGps.latitude,
      userGps.longitude,
      lotLat,
      lotLng
    );
  }, [userGps, lotLat, lotLng]);

  const isInsideLotPerimeter =
    distanceToLotMeters !== null && distanceToLotMeters <= 120;

  // Alternar capa cartográfica (Satelital -> Terreno -> Catastro Offline)
  const handleCycleLayer = () => {
    if (!isOnline || Platform.OS !== 'web' || tileLoadError) {
      setActiveLayer('offline');
      return;
    }
    const nextLayer: LayerType =
      activeLayer === 'satellite'
        ? 'terrain'
        : activeLayer === 'terrain'
        ? 'offline'
        : 'satellite';
    setActiveLayer(nextLayer);

    if (
      (nextLayer === 'satellite' || nextLayer === 'terrain') &&
      iframeRef.current?.contentWindow
    ) {
      iframeRef.current.contentWindow.postMessage(
        { type: 'LOT_MAP_SET_LAYER', layer: nextLayer },
        '*'
      );
    }
  };

  const handleAcquireLiveGps = async () => {
    setIsAcquiringGps(true);
    const result = await acquireCurrentGpsPosition();
    setIsAcquiringGps(false);

    if (result.success && result.coords) {
      setUserGps(result.coords);
      setFocusedLat(result.coords.latitude);
      setFocusedLng(result.coords.longitude);
      setFocusedAlt(result.coords.altitudeMsnm);

      if (Platform.OS === 'web' && iframeRef.current?.contentWindow) {
        iframeRef.current.contentWindow.postMessage(
          {
            type: 'LOT_MAP_USER_GPS',
            lat: result.coords.latitude,
            lng: result.coords.longitude,
          },
          '*'
        );
      }

      const dist = calculateGeodesicDistanceMeters(
        result.coords.latitude,
        result.coords.longitude,
        lotLat,
        lotLng
      );
      toast.success(
        'Señal GPS verificada',
        dist <= 120
          ? `Dentro del perímetro de ${lotCode}`
          : `Distancia al lote: ${formatGeodesicDistance(dist)}`
      );
    } else if (result.permissionDenied) {
      setGpsPermissionVisible(true);
    } else {
      toast.warning(
        'Sensor GPS sin respuesta',
        'Mostrando coordenadas catastrales del lote.'
      );
    }
  };

  // Semilado del polígono catastral en grados según el área en m2
  const halfSideDeg = useMemo(() => {
    const sideMeters = Math.max(45, Math.min(220, Math.sqrt(areaM2 || 5000)));
    return Number(((sideMeters / 2) / 111320).toFixed(6));
  }, [areaM2]);

  // Visor Cartográfico Agronómico Especializado (Capas: Satelital Esri World Imagery + Terreno OSM + Polígono Catastral del Lote)
  const leafletSrcDoc = useMemo(() => {
    const surfaceBg = colors.surfaceSubtle;
    const primaryHex = colors.primary;
    const primaryDarkHex = colors.primaryDark;
    const onPrimaryHex = colors.onPrimary;
    const infoHex = colors.info;
    const initialMode = activeLayer === 'terrain' ? 'terrain' : 'satellite';

    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    * { box-sizing: border-box; }
    html, body, #map {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      background: ${surfaceBg};
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      overflow: hidden;
    }
    .cadastral-badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      background: ${primaryDarkHex};
      color: ${onPrimaryHex};
      font-size: 10.5px;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: 6px;
      border: 1.5px solid ${onPrimaryHex};
      box-shadow: 0 2px 8px rgba(0,0,0,0.38);
      white-space: nowrap;
      transform: translate(-50%, -50%);
    }
    .cadastral-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: ${onPrimaryHex};
    }
    .vertex-node {
      width: 8px;
      height: 8px;
      border-radius: 2px;
      background: ${onPrimaryHex};
      border: 2px solid ${primaryHex};
      box-shadow: 0 1px 3px rgba(0,0,0,0.35);
    }
    .user-gps-pin {
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: ${infoHex};
      border: 2.5px solid ${onPrimaryHex};
      box-shadow: 0 0 0 5px rgba(37, 99, 235, 0.25);
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" onerror="window.parent.postMessage({ type: 'LOT_MAP_OFFLINE_FALLBACK' }, '*')"></script>
  <script>
    var map;
    var satLayer;
    var terrainLayer;
    var userMarker;
    var connectionLine;
    var tileErrors = 0;

    function bootMap() {
      if (!window.L) {
        window.parent.postMessage({ type: 'LOT_MAP_OFFLINE_FALLBACK' }, '*');
        return;
      }
      try {
        var lat = ${lotLat};
        var lng = ${lotLng};
        var d = ${halfSideDeg};

        map = L.map('map', {
          center: [lat, lng],
          zoom: 17,
          zoomControl: true,
          attributionControl: false
        });

        // Capa 1: Satelital Agronómica de Alta Resolución (Esri World Imagery)
        satLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
          maxZoom: 19
        });

        // Capa 2: Topográfica / Terreno (OpenStreetMap)
        terrainLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19
        });

        function onTileError() {
          tileErrors += 1;
          if (tileErrors >= 6) {
            window.parent.postMessage({ type: 'LOT_MAP_OFFLINE_FALLBACK' }, '*');
          }
        }
        satLayer.on('tileerror', onTileError);
        terrainLayer.on('tileerror', onTileError);

        if ('${initialMode}' === 'terrain') {
          terrainLayer.addTo(map);
        } else {
          satLayer.addTo(map);
        }

        // Polígono Catastral Agronómico del Lote (orientado a terraza andina)
        var polyCoords = [
          [lat + d * 0.92, lng - d * 1.15],
          [lat + d * 1.08, lng + d * 1.05],
          [lat - d * 0.95, lng + d * 1.18],
          [lat - d * 1.05, lng - d * 0.98]
        ];

        L.polygon(polyCoords, {
          color: '${onPrimaryHex}',
          weight: 3.5,
          opacity: 0.75,
          fill: false
        }).addTo(map);

        L.polygon(polyCoords, {
          color: '${primaryHex}',
          weight: 2,
          fillColor: '${primaryHex}',
          fillOpacity: 0.28
        }).addTo(map);

        // Surcos internos de cultivo para referencia visual de parcela
        L.polyline([
          [lat + d * 0.35, lng - d * 1.02],
          [lat + d * 0.45, lng + d * 1.04]
        ], {
          color: '${onPrimaryHex}',
          weight: 1,
          opacity: 0.55,
          dashArray: '4, 4'
        }).addTo(map);

        L.polyline([
          [lat - d * 0.35, lng - d * 0.96],
          [lat - d * 0.28, lng + d * 1.08]
        ], {
          color: '${onPrimaryHex}',
          weight: 1,
          opacity: 0.55,
          dashArray: '4, 4'
        }).addTo(map);

        // Hitos de vértice catastral
        polyCoords.forEach(function(pt) {
          var vIcon = L.divIcon({
            html: '<div class="vertex-node"></div>',
            className: '',
            iconSize: [8, 8],
            iconAnchor: [4, 4]
          });
          L.marker(pt, { icon: vIcon, interactive: false }).addTo(map);
        });

        // Etiqueta central limpia del lote
        var centerBadge = L.divIcon({
          html: '<div class="cadastral-badge"><span class="cadastral-dot"></span>${lotCode} (${areaHaLabel})</div>',
          className: '',
          iconSize: [0, 0]
        });
        L.marker([lat, lng], { icon: centerBadge }).addTo(map);

        map.on('click', function(e) {
          window.parent.postMessage({
            type: 'LOT_MAP_INSPECT_COORDS',
            lat: e.latlng.lat,
            lng: e.latlng.lng
          }, '*');
        });
      } catch (err) {
        window.parent.postMessage({ type: 'LOT_MAP_OFFLINE_FALLBACK' }, '*');
      }
    }

    window.addEventListener('message', function(e) {
      if (!e.data || !map) return;
      if (e.data.type === 'LOT_MAP_SET_LAYER') {
        if (e.data.layer === 'terrain') {
          if (map.hasLayer(satLayer)) map.removeLayer(satLayer);
          if (!map.hasLayer(terrainLayer)) terrainLayer.addTo(map);
        } else if (e.data.layer === 'satellite') {
          if (map.hasLayer(terrainLayer)) map.removeLayer(terrainLayer);
          if (!map.hasLayer(satLayer)) satLayer.addTo(map);
        }
      } else if (e.data.type === 'LOT_MAP_USER_GPS') {
        var uPos = [e.data.lat, e.data.lng];
        var lotPos = [${lotLat}, ${lotLng}];
        var uIcon = L.divIcon({
          html: '<div class="user-gps-pin"></div>',
          className: '',
          iconSize: [16, 16],
          iconAnchor: [8, 8]
        });
        if (userMarker) {
          userMarker.setLatLng(uPos);
        } else {
          userMarker = L.marker(uPos, { icon: uIcon }).addTo(map);
        }
        if (connectionLine) {
          connectionLine.setLatLngs([lotPos, uPos]);
        } else {
          connectionLine = L.polyline([lotPos, uPos], {
            color: '${infoHex}',
            weight: 2,
            dashArray: '4, 4'
          }).addTo(map);
        }
        map.fitBounds(L.latLngBounds([lotPos, uPos]).pad(0.3));
      }
    });

    setTimeout(function() {
      if (!window.L) {
        window.parent.postMessage({ type: 'LOT_MAP_OFFLINE_FALLBACK' }, '*');
      }
    }, 2800);

    if (window.L) {
      bootMap();
    } else {
      window.onload = bootMap;
    }
  </script>
</body>
</html>`;
  }, [
    colors.surfaceSubtle,
    colors.primary,
    colors.primaryDark,
    colors.onPrimary,
    colors.info,
    lotLat,
    lotLng,
    halfSideDeg,
    lotCode,
    areaHaLabel,
    activeLayer,
  ]);

  const showWebMap =
    Platform.OS === 'web' &&
    isOnline &&
    !tileLoadError &&
    (activeLayer === 'satellite' || activeLayer === 'terrain');

  const layerLabel =
    !isOnline || tileLoadError || activeLayer === 'offline'
      ? 'Catastro Offline'
      : activeLayer === 'satellite'
      ? 'Capa Satelital'
      : 'Capa Terreno';

  return (
    <Card variant="default" padding="md" style={styles.card} testID={testID}>
      {/* 1. Cabecera Minimalista de 1 Línea (Idéntica a Ficha Técnica y Resumen de Cosecha) */}
      <View style={styles.headerRow}>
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
            <Icon name="map_pin" size={14} color={colors.primary} />
          </View>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Ubicación GPS
          </Text>
        </View>

        {/* Selector Compacto de Capa Cartográfica */}
        <Pressable
          onPress={handleCycleLayer}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityRole="button"
          accessibilityLabel={`Capa actual: ${layerLabel}. Tocar para cambiar capa del mapa`}
          style={({ pressed }) => [
            styles.layerTogglePill,
            {
              backgroundColor: colors.surfaceSubtle,
              borderColor: colors.border,
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <Icon
            name={
              layerLabel === 'Catastro Offline'
                ? 'compass'
                : layerLabel === 'Capa Satelital'
                ? 'globe'
                : 'map'
            }
            size={12}
            color={colors.primary}
          />
          <Text style={[styles.layerToggleText, { color: colors.text }]}>
            {layerLabel}
          </Text>
        </Pressable>
      </View>

      {/* 2. Visor Cartográfico del Lote (Satelital / Terreno Online o Plano Catastral Offline) */}
      <View
        style={[
          styles.mapViewport,
          {
            backgroundColor: colors.surfaceSubtle,
            borderColor: colors.border,
          },
        ]}
        testID="lot-gps-map-viewport"
      >
        {showWebMap ? (
          <iframe
            ref={iframeRef as any}
            srcDoc={leafletSrcDoc}
            style={{
              width: '100%',
              height: '100%',
              border: 'none',
            }}
            title={`Ubicación GPS de ${lotCode}`}
          />
        ) : (
          /* Plano Catastral Agronómico Vectorial (100% Offline, Limpio y Especializado) */
          <View
            style={[
              styles.cadastralCanvas,
              { backgroundColor: colors.surfaceSubtle },
            ]}
            testID="lot-gps-offline-radar"
          >
            {/* Curvas de nivel topográficas sutiles */}
            <View
              style={[
                styles.contourOuter,
                { borderColor: colors.border },
              ]}
              pointerEvents="none"
            />
            <View
              style={[
                styles.contourInner,
                { borderColor: colors.border },
              ]}
              pointerEvents="none"
            />

            {/* Ejes de retícula catastral */}
            <View
              style={[
                styles.gridAxisH,
                { backgroundColor: colors.border },
              ]}
              pointerEvents="none"
            />
            <View
              style={[
                styles.gridAxisV,
                { backgroundColor: colors.border },
              ]}
              pointerEvents="none"
            />

            {/* Indicador Norte (Esquina Superior Izquierda) */}
            <View
              style={[
                styles.cornerTagLeft,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Icon name="compass" size={11} color={colors.primary} />
              <Text style={[styles.cornerTagText, { color: colors.text }]}>
                N - WGS84
              </Text>
            </View>

            {/* Indicador de Superficie y Plantas (Esquina Superior Derecha) */}
            <View
              style={[
                styles.cornerTagRight,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.cornerTagText, { color: colors.textSecondary }]}>
                {areaHaLabel} - {treeCount} plantas
              </Text>
            </View>

            {/* Polígono Catastral del Lote (Geometría de Parcela Agrícola) */}
            <Pressable
              onPress={() => {
                setFocusedLat(lotLat);
                setFocusedLng(lotLng);
                setFocusedAlt(lotAlt);
              }}
              accessibilityRole="button"
              accessibilityLabel={`Polígono catastral del lote ${lotCode}`}
              style={[
                styles.parcelPolygonBox,
                {
                  backgroundColor: colors.primarySoft,
                  borderColor: colors.primary,
                },
              ]}
            >
              {/* Surcos agronómicos internos */}
              <View
                style={[
                  styles.plantingRowLineTop,
                  { borderColor: colors.primaryBorder },
                ]}
              />
              <View
                style={[
                  styles.plantingRowLineBottom,
                  { borderColor: colors.primaryBorder },
                ]}
              />

              {/* 4 Vértices catastrales (Hitos) */}
              <View
                style={[
                  styles.vertexDot,
                  styles.vertexTL,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.primary,
                  },
                ]}
              />
              <View
                style={[
                  styles.vertexDot,
                  styles.vertexTR,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.primary,
                  },
                ]}
              />
              <View
                style={[
                  styles.vertexDot,
                  styles.vertexBL,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.primary,
                  },
                ]}
              />
              <View
                style={[
                  styles.vertexDot,
                  styles.vertexBR,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.primary,
                  },
                ]}
              />

              {/* Etiqueta Central del Lote */}
              <View
                style={[
                  styles.parcelCenterBadge,
                  {
                    backgroundColor: colors.primaryDark,
                    borderColor: colors.onPrimary,
                  },
                ]}
              >
                <Icon name="map_pin" size={11} color={colors.onPrimary} />
                <Text
                  style={[
                    styles.parcelCenterBadgeText,
                    { color: colors.onPrimary },
                  ]}
                >
                  {lotCode}
                </Text>
              </View>
            </Pressable>

            {/* Punto GPS del Productor cuando ha sido verificado */}
            {userGps && (
              <View
                style={[
                  styles.userGpsBadgeOffline,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.info,
                  },
                ]}
              >
                <View
                  style={[
                    styles.userGpsDotOffline,
                    { backgroundColor: colors.info },
                  ]}
                />
                <Text style={[styles.userGpsTextOffline, { color: colors.info }]}>
                  Mi GPS activo
                </Text>
              </View>
            )}
          </View>
        )}
      </View>

      {/* 3. Tabla Simétrica de 3 Columnas: Latitud | Longitud | Altitud RN-04 */}
      <View
        style={[
          styles.geodeticGrid,
          {
            backgroundColor: colors.surfaceSubtle,
            borderColor: colors.border,
          },
        ]}
        testID="lot-gps-coordinates-grid"
      >
        <View
          style={[
            styles.geodeticCell,
            styles.geodeticCellBorderRight,
            { borderRightColor: colors.border },
          ]}
        >
          <Text style={[styles.geodeticLabel, { color: colors.textMuted }]}>
            Latitud WGS84
          </Text>
          <Text style={[styles.geodeticValue, { color: colors.text }]}>
            {focusedLat.toFixed(5)}°
          </Text>
        </View>

        <View
          style={[
            styles.geodeticCell,
            styles.geodeticCellBorderRight,
            { borderRightColor: colors.border },
          ]}
        >
          <Text style={[styles.geodeticLabel, { color: colors.textMuted }]}>
            Longitud WGS84
          </Text>
          <Text style={[styles.geodeticValue, { color: colors.text }]}>
            {focusedLng.toFixed(5)}°
          </Text>
        </View>

        <View style={styles.geodeticCell}>
          <Text style={[styles.geodeticLabel, { color: colors.textMuted }]}>
            Altitud RN-04
          </Text>
          <Text
            style={[
              styles.geodeticValue,
              { color: isRn04Compliant ? colors.primary : colors.danger },
            ]}
          >
            {focusedAlt.toLocaleString('es-PE')} msnm
          </Text>
        </View>
      </View>

      {/* 4. Telemetría en Vivo (visible únicamente al verificar GPS en campo) */}
      {(userGps || isAcquiringGps) && (
        <View
          style={[
            styles.liveGpsBanner,
            {
              backgroundColor: colors.surfaceSubtle,
              borderColor: colors.border,
            },
          ]}
          testID="lot-gps-live-telemetry"
        >
          <GpsAccuracyChip
            accuracyMeters={userGps?.accuracyMeters ?? null}
            isAcquiring={isAcquiringGps}
            onRefresh={handleAcquireLiveGps}
          />

          {userGps && distanceToLotMeters !== null && (
            <View style={styles.distanceBadgeWrap}>
              <Icon
                name={isInsideLotPerimeter ? 'check_circle' : 'navigation'}
                size={13}
                color={isInsideLotPerimeter ? colors.primary : colors.textSecondary}
              />
              <Text
                style={[
                  styles.distanceBadgeText,
                  {
                    color: isInsideLotPerimeter ? colors.primaryDark : colors.text,
                  },
                ]}
              >
                {isInsideLotPerimeter
                  ? 'En el perímetro del lote'
                  : `A ${formatGeodesicDistance(distanceToLotMeters)} del lote`}
              </Text>
            </View>
          )}
        </View>
      )}

      {/* 5. Acciones Simétricas 50% / 50%: Mi Ubicación GPS y Ampliar Mapa */}
      <View style={styles.actionsRow}>
        <Pressable
          testID="lot-gps-locate-me-btn"
          onPress={handleAcquireLiveGps}
          disabled={isAcquiringGps}
          accessibilityRole="button"
          accessibilityLabel="Verificar mi ubicación GPS actual en el lote"
          style={({ pressed }) => [
            styles.primaryBtn,
            {
              backgroundColor: colors.primary,
              borderColor: colors.primary,
              opacity: pressed || isAcquiringGps ? 0.85 : 1,
            },
          ]}
        >
          <Icon name="gps" size={14} color={colors.onPrimary} />
          <Text style={[styles.primaryBtnText, { color: colors.onPrimary }]}>
            {isAcquiringGps ? 'Sincronizando...' : 'Mi Ubicación GPS'}
          </Text>
        </Pressable>

        <Pressable
          testID="lot-gps-open-full-map-btn"
          onPress={() => setFullMapModalVisible(true)}
          accessibilityRole="button"
          accessibilityLabel="Abrir visor de mapa GPS interactivo completo"
          style={({ pressed }) => [
            styles.secondaryBtn,
            {
              backgroundColor: colors.surfaceSubtle,
              borderColor: colors.border,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <Icon name="map" size={14} color={colors.primary} />
          <Text style={[styles.secondaryBtnText, { color: colors.primary }]}>
            Ampliar Mapa
          </Text>
        </Pressable>
      </View>

      {/* Modal Contextual de Permisos GPS */}
      <GpsPermissionModal
        visible={gpsPermissionVisible}
        onClose={() => setGpsPermissionVisible(false)}
        onLocationAcquired={(coords) => {
          setUserGps(coords);
          setFocusedLat(coords.latitude);
          setFocusedLng(coords.longitude);
          setFocusedAlt(coords.altitudeMsnm);
        }}
      />

      {/* Visor Interactivo a Pantalla Completa */}
      <LocationPickerModal
        visible={fullMapModalVisible}
        onClose={() => setFullMapModalVisible(false)}
        initialLatitude={focusedLat}
        initialLongitude={focusedLng}
        initialAltitude={focusedAlt}
        title={`Mapa GPS · ${lotCode}`}
        onConfirm={(coords) => {
          setFocusedLat(coords.latitude);
          setFocusedLng(coords.longitude);
          setFocusedAlt(coords.altitudeMsnm);
          if (coords.accuracyMeters !== undefined) {
            setUserGps({
              latitude: coords.latitude,
              longitude: coords.longitude,
              altitudeMsnm: coords.altitudeMsnm,
              accuracyMeters: coords.accuracyMeters,
            });
          }
          toast.success(
            'Coordenadas verificadas',
            `${coords.latitude.toFixed(5)}°, ${coords.longitude.toFixed(5)}° (${coords.altitudeMsnm} m s.n.m.)`
          );
        }}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 0,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 8,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  headerIconBadge: {
    width: 26,
    height: 26,
    borderRadius: Radius.xs,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontFamily: Fonts.heading,
    fontSize: 14.5,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  layerTogglePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 4,
    paddingHorizontal: 9,
    borderRadius: Radius.full,
    borderWidth: 1,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  layerToggleText: {
    fontFamily: Fonts.body,
    fontSize: 11,
    fontWeight: '600',
  },
  mapViewport: {
    height: 196,
    borderRadius: Radius.md,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  cadastralCanvas: {
    flex: 1,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  contourOuter: {
    position: 'absolute',
    width: 270,
    height: 155,
    borderRadius: 999,
    borderWidth: 1,
    borderStyle: 'dashed',
    opacity: 0.45,
  },
  contourInner: {
    position: 'absolute',
    width: 190,
    height: 108,
    borderRadius: 999,
    borderWidth: 1,
    opacity: 0.5,
  },
  gridAxisH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    top: '50%',
    opacity: 0.45,
  },
  gridAxisV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    left: '50%',
    opacity: 0.45,
  },
  cornerTagLeft: {
    position: 'absolute',
    top: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 3,
    paddingHorizontal: 7,
    borderRadius: Radius.xs,
    borderWidth: 1,
    zIndex: 5,
  },
  cornerTagRight: {
    position: 'absolute',
    top: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 3,
    paddingHorizontal: 7,
    borderRadius: Radius.xs,
    borderWidth: 1,
    zIndex: 5,
  },
  cornerTagText: {
    fontFamily: Fonts.mono,
    fontSize: 10,
    fontWeight: '600',
  },
  parcelPolygonBox: {
    width: 136,
    height: 86,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    transform: [{ rotate: '-4deg' }],
    zIndex: 10,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  plantingRowLineTop: {
    position: 'absolute',
    left: 10,
    right: 10,
    top: '32%',
    borderTopWidth: 1,
    borderStyle: 'dashed',
  },
  plantingRowLineBottom: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: '32%',
    borderTopWidth: 1,
    borderStyle: 'dashed',
  },
  vertexDot: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 2,
    borderWidth: 2,
  },
  vertexTL: {
    top: -5,
    left: -5,
  },
  vertexTR: {
    top: -5,
    right: -5,
  },
  vertexBL: {
    bottom: -5,
    left: -5,
  },
  vertexBR: {
    bottom: -5,
    right: -5,
  },
  parcelCenterBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: Radius.xs,
    borderWidth: 1,
  },
  parcelCenterBadgeText: {
    fontFamily: Fonts.mono,
    fontSize: 10.5,
    fontWeight: '700',
  },
  userGpsBadgeOffline: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 3,
    paddingHorizontal: 7,
    borderRadius: Radius.xs,
    borderWidth: 1,
    zIndex: 12,
  },
  userGpsDotOffline: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  userGpsTextOffline: {
    fontFamily: Fonts.body,
    fontSize: 10,
    fontWeight: '700',
  },
  geodeticGrid: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderRadius: Radius.md,
    borderWidth: 1,
    marginTop: 10,
    overflow: 'hidden',
  },
  geodeticCell: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 10,
    justifyContent: 'center',
  },
  geodeticCellBorderRight: {
    borderRightWidth: 1,
  },
  geodeticLabel: {
    fontFamily: Fonts.body,
    fontSize: 10.5,
    fontWeight: '500',
    marginBottom: 2,
  },
  geodeticValue: {
    fontFamily: Fonts.mono,
    fontSize: 12.5,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  liveGpsBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  distanceBadgeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  distanceBadgeText: {
    fontFamily: Fonts.body,
    fontSize: 11.5,
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 38,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: Radius.sm,
    borderWidth: 1,
    gap: 6,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  primaryBtnText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    fontWeight: '700',
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 38,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: Radius.sm,
    borderWidth: 1,
    gap: 6,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  secondaryBtnText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    fontWeight: '600',
  },
});

export default LotGpsMapCard;
