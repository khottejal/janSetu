import { useCallback, useEffect, useRef, useState } from "react";

export interface GpsPositionState {
  latitude: number;
  longitude: number;
  accuracy: number;
  loading: boolean;
  source: "DEVICE_GPS" | "DEMO_PIN";
  error: string | null;
}

/** Default center: Andheri West (Ward K-West, Mumbai) */
export const DEFAULT_DEMO_COORDS = {
  latitude: 19.119842,
  longitude: 72.846512,
  accuracy: 8.4,
};

/**
 * Computes great-circle distance in meters using the Haversine formula.
 * Used client-side for weak GPS checks and officer 30m geofence pre-checks.
 */
export function haversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function useGeolocation(autoWatch = true) {
  const [state, setState] = useState<GpsPositionState>({
    ...DEFAULT_DEMO_COORDS,
    loading: typeof navigator !== "undefined" && "geolocation" in navigator && autoWatch,
    source: "DEMO_PIN",
    error: null,
  });

  const simulatedLockRef = useRef(false);

  const handleSuccess = useCallback((pos: GeolocationPosition) => {
    if (simulatedLockRef.current) return;
    setState({
      latitude: pos.coords.latitude,
      longitude: pos.coords.longitude,
      accuracy: Math.round(pos.coords.accuracy * 10) / 10,
      loading: false,
      source: "DEVICE_GPS",
      error: null,
    });
  }, []);

  const handleError = useCallback((err: GeolocationPositionError) => {
    setState((prev) => ({
      ...prev,
      loading: false,
      error:
        err.code === err.PERMISSION_DENIED
          ? "Location permission denied. Using Ward K-West pin — drag pin or allow GPS."
          : "GPS signal unavailable. Using active map coordinates.",
    }));
  }, []);

  const refreshLocation = useCallback(() => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setState((prev) => ({
        ...prev,
        loading: false,
        error: "Geolocation is not supported in this browser.",
      }));
      return;
    }
    simulatedLockRef.current = false;
    setState((prev) => ({ ...prev, loading: true }));
    navigator.geolocation.getCurrentPosition(handleSuccess, handleError, {
      enableHighAccuracy: true,
      timeout: 8000,
      maximumAge: 3000,
    });
  }, [handleSuccess, handleError]);

  const setSimulatedLocation = useCallback(
    (latitude: number, longitude: number, accuracy = 8.4) => {
      simulatedLockRef.current = true;
      setState({
        latitude,
        longitude,
        accuracy,
        loading: false,
        source: "DEMO_PIN",
        error: null,
      });
    },
    []
  );

  useEffect(() => {
    if (!autoWatch || typeof navigator === "undefined" || !("geolocation" in navigator)) {
      return;
    }
    const watchId = navigator.geolocation.watchPosition(handleSuccess, handleError, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 5000,
    });
    return () => navigator.geolocation.clearWatch(watchId);
  }, [autoWatch, handleSuccess, handleError]);

  return {
    ...state,
    isWeakSignal: state.accuracy > 50,
    refreshLocation,
    setSimulatedLocation,
  };
}
