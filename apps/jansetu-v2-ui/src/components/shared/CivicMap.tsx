import React, { useEffect, useRef } from "react";
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from "react-leaflet";

export interface MapPin {
  id: string;
  label: string;
  sublabel?: string;
  lat: number;
  lng: number;
  color?: string;
  radius?: number;
}

const MapResizer: React.FC = () => {
  const map = useMap();

  useEffect(() => {
    const invalidate = () => {
      map.invalidateSize({ animate: false });
    };

    const rafId = window.requestAnimationFrame(invalidate);
    const timeoutId = window.setTimeout(invalidate, 250);
    window.addEventListener("resize", invalidate);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
      window.removeEventListener("resize", invalidate);
    };
  }, [map]);

  return null;
};

export const CivicMap: React.FC<{
  pins: MapPin[];
  center?: [number, number];
  zoom?: number;
  height?: string;
  className?: string;
}> = ({ pins, center = [19.1305, 72.839], zoom = 12, height, className = "" }) => {
  const wrapperRef = useRef<HTMLDivElement>(null);

  return (
    <div
      ref={wrapperRef}
      style={height ? { height } : undefined}
      className={`w-full rounded-xl overflow-hidden border border-line relative z-0 ${
        height ? "" : "h-[300px] sm:h-[380px] lg:h-[420px]"
      } ${className}`}
    >
      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom={false}
        style={{ height: "100%", width: "100%" }}
      >
        <MapResizer />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
        />
        {pins.map((pin) => (
          <CircleMarker
            key={pin.id}
            center={[pin.lat, pin.lng]}
            radius={pin.radius ?? 9}
            pathOptions={{
              color: "#ffffff",
              weight: 2,
              fillColor: pin.color ?? "#2563EB",
              fillOpacity: 0.9,
            }}
          >
            <Popup>
              <div className="text-xs">
                <div className="font-semibold text-slate-900">{pin.label}</div>
                {pin.sublabel && <div className="text-slate-600 mt-0.5">{pin.sublabel}</div>}
              </div>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
};
