import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet.markercluster";
import "leaflet.heat";
import { Circle, MapContainer, TileLayer, useMap } from "react-leaflet";
import { CIVIC_CATEGORIES } from "../../constants/categories";
import type { GeoJsonPinFeature, Locale } from "../../types/api";
import { useTranslator } from "../../i18n/translations";

interface CivicMapProps {
  pins: GeoJsonPinFeature[];
  selectedIssueId: string | null;
  userLat: number;
  userLng: number;
  gpsAccuracy: number;
  locale: Locale;
  mapStyle: "STREET" | "SATELLITE";
  onToggleMapStyle: () => void;
  showHeatmap: boolean;
  onToggleHeatmap: () => void;
  onSelectPin: (pin: GeoJsonPinFeature) => void;
  onRecenterGps: () => void;
  onOpenReport: () => void;
  focusCoords?: [number, number] | null;
  previewBottomOffsetClass?: string;
}

function getStitchSymbolName(dept: string, status: string): string {
  if (status === "PENDING_CITIZEN_VOTE") return "how_to_vote";
  switch (dept) {
    case "RD":
      return "warning";
    case "WS":
      return "water_drop";
    case "DS":
      return "flood";
    case "EL":
      return "lightbulb";
    case "SW":
      return "delete";
    default:
      return "block";
  }
}

function buildStitchPinIcon(
  feature: GeoJsonPinFeature,
  isSelected: boolean
): L.DivIcon {
  const { status, departmentCode, redFlagBadge, flashingRed } =
    feature.properties;

  // Match Stitch explore_map_home.jpg circular markers + semantic colors
  let circleBg = "#ba1a1a"; // error (Open / Reopened)
  let iconColor = "#ffffff";
  if (status === "WORK_ASSIGNED" || status === "WORK_IN_PROGRESS" || status === "REDIRECTED") {
    circleBg = "#422805"; // Stitch tertiary-container
    iconColor = "#ffddba";
  } else if (status === "PENDING_CITIZEN_VOTE") {
    circleBg = "#006a61"; // Stitch secondary Civic Teal
    iconColor = "#ffffff";
  } else if (status === "RED_FLAGGED") {
    circleBg = "#9f1239";
    iconColor = "#ffffff";
  }

  const symbol = getStitchSymbolName(departmentCode, status);
  const scale = isSelected ? "scale(1.12)" : "scale(1)";

  const pulseHtml = flashingRed
    ? `<span class="pin-reopened-ring" style="position:absolute;inset:-6px;border-radius:9999px;border:3px solid #ba1a1a;background:rgba(186,26,26,0.2);"></span>`
    : "";

  const flagBadgeHtml = redFlagBadge
    ? `<span style="position:absolute;top:-5px;right:-5px;width:20px;height:20px;border-radius:9999px;background:#ffdad6;color:#93000a;border:2px solid #fff;font-size:11px;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,0.28);">🚩</span>`
    : "";

  const html = `
    <div style="position:relative;display:flex;flex-direction:column;align-items:center;transform:${scale};transition:transform 0.15s ease;">
      ${pulseHtml}
      <div style="position:relative;width:44px;height:44px;border-radius:9999px;background:${circleBg};color:${iconColor};border:2.5px solid #ffffff;box-shadow:0 8px 18px rgba(0,27,46,0.26);display:flex;align-items:center;justify-content:center;">
        <span class="material-symbols-outlined" style="font-size:21px;font-variation-settings:'FILL' 1;">${symbol}</span>
        ${flagBadgeHtml}
      </div>
      <div style="width:7px;height:7px;border-radius:9999px;background:${circleBg};margin-top:3px;box-shadow:0 1px 3px rgba(0,0,0,0.25);"></div>
    </div>
  `;

  return L.divIcon({
    html,
    className: "jansetu-pin-icon",
    iconSize: [44, 54],
    iconAnchor: [22, 50],
  });
}

const ClusterMarkersLayer: React.FC<{
  pins: GeoJsonPinFeature[];
  selectedIssueId: string | null;
  onSelectPin: (pin: GeoJsonPinFeature) => void;
}> = ({ pins, selectedIssueId, onSelectPin }) => {
  const map = useMap();

  useEffect(() => {
    const group = L.markerClusterGroup({
      maxClusterRadius: 48,
      disableClusteringAtZoom: 16,
      spiderfyOnMaxZoom: true,
      showCoverageOnHover: false,
      iconCreateFunction: (cluster) => {
        const count = cluster.getChildCount();
        // Exact Stitch cluster bubble: Deep Navy w-11 h-11 rounded-full bg-primary text-on-primary shadow-xl
        return L.divIcon({
          html: `<div style="width:44px;height:44px;border-radius:9999px;background:#001b2e;color:#ffffff;border:2px solid #ffffff;box-shadow:0 8px 18px rgba(0,27,46,0.32);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:15px;font-family:'Inter',sans-serif;">${count}</div>`,
          className: "jansetu-cluster-icon",
          iconSize: [44, 44],
        });
      },
    });

    pins.forEach((pin) => {
      if (
        pin.properties.status === "CLOSED" ||
        pin.properties.status === "DISCARDED"
      ) {
        return;
      }
      const [lng, lat] = pin.geometry.coordinates;
      const isSelected = pin.properties.semanticIssueId === selectedIssueId;
      const marker = L.marker([lat, lng], {
        icon: buildStitchPinIcon(pin, isSelected),
        title: `${CIVIC_CATEGORIES[pin.properties.departmentCode]?.shortName} • ${pin.properties.semanticIssueId}`,
      });
      marker.on("click", () => onSelectPin(pin));
      group.addLayer(marker);
    });

    map.addLayer(group);
    return () => {
      map.removeLayer(group);
    };
  }, [map, pins, selectedIssueId, onSelectPin]);

  return null;
};

const HeatmapLayer: React.FC<{ pins: GeoJsonPinFeature[]; visible: boolean }> = ({
  pins,
  visible,
}) => {
  const map = useMap();
  useEffect(() => {
    if (!visible || pins.length === 0) return;
    const points: Array<[number, number, number]> = pins.map((p) => {
      const [lng, lat] = p.geometry.coordinates;
      const weight =
        p.properties.severity === "CRITICAL"
          ? 1.0
          : p.properties.severity === "HIGH"
          ? 0.8
          : 0.55;
      return [lat, lng, weight];
    });
    const heat = (
      L as unknown as {
        heatLayer: (
          latlngs: Array<[number, number, number]>,
          options: Record<string, unknown>
        ) => L.Layer;
      }
    ).heatLayer(points, {
      radius: 32,
      blur: 22,
      maxZoom: 17,
      gradient: { 0.3: "#006a61", 0.65: "#f59e0b", 1.0: "#ba1a1a" },
    });
    heat.addTo(map);
    return () => {
      map.removeLayer(heat);
    };
  }, [map, pins, visible]);
  return null;
};

const MapController: React.FC<{
  focusCoords?: [number, number] | null;
  recenterSignal: number;
  userLat: number;
  userLng: number;
}> = ({ focusCoords, recenterSignal, userLat, userLng }) => {
  const map = useMap();
  const initialMount = useRef(true);

  useEffect(() => {
    if (focusCoords) {
      map.flyTo(focusCoords, 15, { duration: 0.7 });
    }
  }, [focusCoords, map]);

  useEffect(() => {
    if (initialMount.current) {
      initialMount.current = false;
      return;
    }
    map.flyTo([userLat, userLng], 15, { duration: 0.65 });
  }, [recenterSignal, map, userLat, userLng]);

  return null;
};

const UserGpsDot: React.FC<{ lat: number; lng: number; icon: L.DivIcon }> = ({
  lat,
  lng,
  icon,
}) => {
  const map = useMap();
  useEffect(() => {
    const marker = L.marker([lat, lng], {
      icon,
      interactive: false,
      zIndexOffset: 500,
    });
    marker.addTo(map);
    return () => {
      map.removeLayer(marker);
    };
  }, [map, lat, lng, icon]);
  return null;
};

export const CivicMap: React.FC<CivicMapProps> = ({
  pins,
  selectedIssueId,
  userLat,
  userLng,
  gpsAccuracy,
  locale,
  mapStyle,
  onToggleMapStyle,
  showHeatmap,
  onToggleHeatmap,
  onSelectPin,
  onRecenterGps,
  onOpenReport,
  focusCoords,
  previewBottomOffsetClass = "bottom-[236px]",
}) => {
  const t = useTranslator(locale);
  const [recenterSignal, setRecenterSignal] = useState(0);

  // Exact Stitch pulsing GPS dot (primary-fixed rings + primary core)
  const userDotIcon = L.divIcon({
    html: `<div style="position:relative;width:48px;height:48px;display:flex;align-items:center;justify-content:center;">
      <span class="pin-reopened-ring" style="position:absolute;inset:0;border-radius:9999px;background:rgba(205,229,255,0.65);"></span>
      <span style="position:absolute;width:36px;height:36px;border-radius:9999px;background:rgba(205,229,255,0.85);"></span>
      <span style="position:relative;width:16px;height:16px;border-radius:9999px;background:#001b2e;box-shadow:0 2px 8px rgba(0,27,46,0.45);"></span>
    </div>`,
    className: "jansetu-pin-icon",
    iconSize: [48, 48],
    iconAnchor: [24, 24],
  });

  return (
    <div className="relative w-full h-full">
      <MapContainer
        center={[userLat, userLng]}
        zoom={14}
        zoomControl={false}
        className="w-full h-full"
      >
        {mapStyle === "STREET" ? (
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
        ) : (
          <TileLayer
            attribution="Tiles &copy; Esri"
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          />
        )}

        <Circle
          center={[userLat, userLng]}
          radius={Math.max(15, gpsAccuracy)}
          pathOptions={{
            color: gpsAccuracy > 50 ? "#f59e0b" : "#001b2e",
            fillColor: gpsAccuracy > 50 ? "#ffddba" : "#cde5ff",
            fillOpacity: 0.2,
            weight: 1.5,
          }}
        />
        <UserGpsDot lat={userLat} lng={userLng} icon={userDotIcon} />

        <ClusterMarkersLayer
          pins={pins}
          selectedIssueId={selectedIssueId}
          onSelectPin={onSelectPin}
        />

        <HeatmapLayer pins={pins} visible={showHeatmap} />

        <MapController
          focusCoords={focusCoords}
          recenterSignal={recenterSignal}
          userLat={userLat}
          userLng={userLng}
        />
      </MapContainer>

      {/* Stitch Floating Right Action Stack (above the bottom preview card!) */}
      <div
        className={`absolute right-4 ${previewBottomOffsetClass} z-20 flex flex-col items-end gap-2 transition-all`}
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleHeatmap}
            title={t("heatmapLabel")}
            aria-label={t("heatmapLabel")}
            className={`w-10 h-10 rounded-full shadow-lg flex items-center justify-center transition-all active:scale-95 ${
              showHeatmap
                ? "bg-error text-on-error"
                : "bg-surface-container-lowest text-primary hover:bg-surface-container-low"
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">
              local_fire_department
            </span>
          </button>
          <button
            type="button"
            onClick={onToggleMapStyle}
            title={
              mapStyle === "STREET" ? t("switchSatellite") : t("streetView")
            }
            aria-label={
              mapStyle === "STREET" ? t("switchSatellite") : t("streetView")
            }
            className={`w-10 h-10 rounded-full shadow-lg flex items-center justify-center transition-all active:scale-95 ${
              mapStyle === "SATELLITE"
                ? "bg-primary text-on-primary"
                : "bg-surface-container-lowest text-primary hover:bg-surface-container-low"
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">
              {mapStyle === "STREET" ? "satellite_alt" : "map"}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              onRecenterGps();
              setRecenterSignal((c) => c + 1);
            }}
            aria-label="Center on my location"
            className="w-12 h-12 rounded-full bg-surface-container-lowest text-primary shadow-lg flex items-center justify-center hover:bg-surface-container-low active:scale-95 transition-all"
          >
            <span className="material-symbols-outlined text-[22px]">
              my_location
            </span>
          </button>
        </div>

        {/* Exact Stitch Civic Teal "Report an Issue" Pill CTA */}
        <button
          type="button"
          onClick={onOpenReport}
          className="h-12 px-4 rounded-full bg-secondary text-on-secondary shadow-xl flex items-center gap-1.5 hover:bg-on-secondary-fixed-variant active:scale-95 transition-all"
        >
          <span className="material-symbols-outlined text-[20px]">
            add_a_photo
          </span>
          <span className="text-sm font-semibold">Report an Issue</span>
        </button>
      </div>
    </div>
  );
};
