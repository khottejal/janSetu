import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CATEGORY_LIST } from "../constants/categories";
import { extractApiError } from "../config/apiClient";
import { haversineMeters } from "../hooks/useGeolocation";
import { useTranslator } from "../i18n/translations";
import { supportCivicIssue } from "../services/issueApi";
import { fetchActiveMapPins } from "../services/publicApi";
import { reverseGeocodeLocation } from "../services/geocodeApi";
import type {
  AuthUser,
  DepartmentCode,
  GeoJsonPinFeature,
  Locale,
} from "../types/api";
import { StitchHeader } from "../components/common/BrandHeader";
import { StatusBadge } from "../components/common/StatusBadge";
import { CivicMap } from "../components/map/CivicMap";

const PinThumbnail: React.FC<{
  src?: string;
  alt: string;
  className: string;
}> = ({ src, alt, className }) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`${className} flex items-center justify-center text-on-surface-variant/60`}
        aria-label={alt}
      >
        <span className="material-symbols-outlined text-[24px]">
          photo_camera
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

interface CitizenHomeMapPageProps {
  locale: Locale;
  onLocaleChange: (loc: Locale) => void;
  user: AuthUser | null;
  userLat: number;
  userLng: number;
  gpsAccuracy: number;
  isWeakSignal: boolean;
  onRecenterGps: () => void;
  onSimulateRegion: (lat: number, lng: number, acc?: number) => void;
  onOpenAuth: (reason?: string, tab?: "CITIZEN" | "OFFICER") => void;
  onOpenNewReport: () => void;
  onApiError: (msg: string, code?: string, corrId?: string) => void;
  refreshSignal: number;
  onPinsCountUpdate: (verifyCount: number) => void;
}

export const CitizenHomeMapPage: React.FC<CitizenHomeMapPageProps> = ({
  locale,
  onLocaleChange,
  user,
  userLat,
  userLng,
  gpsAccuracy,
  isWeakSignal,
  onRecenterGps,
  onOpenAuth,
  onOpenNewReport,
  onApiError,
  refreshSignal,
  onPinsCountUpdate,
}) => {
  const t = useTranslator(locale);
  const navigate = useNavigate();

  const [pins, setPins] = useState<GeoJsonPinFeature[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | DepartmentCode>(
    "ALL"
  );
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "OPEN" | "IN_PROGRESS" | "VERIFY_VOTE"
  >("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"MAP" | "LIST">("MAP");
  const [mapStyle, setMapStyle] = useState<"STREET" | "SATELLITE">("STREET");
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [nearbyRadiusKm, setNearbyRadiusKm] = useState<number>(10);

  const [previewPin, setPreviewPin] = useState<GeoJsonPinFeature | null>(null);
  const [focusCoords, setFocusCoords] = useState<[number, number] | null>(null);
  const [areaSubtitle, setAreaSubtitle] = useState("📍 Detecting your area...");
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(true);

  useEffect(() => {
    let active = true;
    reverseGeocodeLocation(userLat, userLng).then((place) => {
      if (!active || !place) return;
      const parts = [place.area, place.district || place.taluka].filter(Boolean);
      if (parts.length > 0) {
        setAreaSubtitle(`📍 ${parts.join(", ")}`);
      }
    });
    return () => {
      active = false;
    };
  }, [userLat, userLng]);

  const loadPins = useCallback(async () => {
    try {
      const latDelta = nearbyRadiusKm / 111;
      const cosLat = Math.max(0.2, Math.cos((userLat * Math.PI) / 180));
      const lngDelta = nearbyRadiusKm / (111 * cosLat);
      const col = await fetchActiveMapPins({
        minLat: userLat - latDelta,
        maxLat: userLat + latDelta,
        minLng: userLng - lngDelta,
        maxLng: userLng + lngDelta,
        zoom: 14,
        category: categoryFilter,
      });
      const activeOnly = col.features.filter(
        (f) =>
          f.properties.status !== "CLOSED" &&
          f.properties.status !== "DISCARDED"
      );
      setPins(activeOnly);
      onPinsCountUpdate(
        activeOnly.filter(
          (f) =>
            f.properties.status === "PENDING_CITIZEN_VOTE" &&
            haversineMeters(
              userLat,
              userLng,
              f.geometry.coordinates[1],
              f.geometry.coordinates[0]
            ) <=
              nearbyRadiusKm * 1000
        ).length
      );
      setPreviewPin((prev) =>
        prev
          ? activeOnly.find(
              (f) =>
                f.properties.semanticIssueId ===
                prev.properties.semanticIssueId
            ) ?? null
          : null
      );
    } catch (err) {
      const parsed = extractApiError(err);
      onApiError(parsed.message, parsed.code, parsed.correlationId);
    }
  }, [categoryFilter, nearbyRadiusKm, userLat, userLng, onApiError, onPinsCountUpdate]);

  useEffect(() => {
    loadPins();
  }, [loadPins, refreshSignal]);

  const filteredPins = useMemo(() => {
    const maxMeters = nearbyRadiusKm * 1000;
    return pins
      .filter((pin) => {
        const distMeters = haversineMeters(
          userLat,
          userLng,
          pin.geometry.coordinates[1],
          pin.geometry.coordinates[0]
        );
        if (distMeters > maxMeters) {
          return false;
        }
        const st = pin.properties.status;
        if (statusFilter === "OPEN" && st !== "REPORTED" && st !== "REOPENED") {
          return false;
        }
        if (
          statusFilter === "IN_PROGRESS" &&
          st !== "WORK_ASSIGNED" &&
          st !== "WORK_IN_PROGRESS" &&
          st !== "REDIRECTED"
        ) {
          return false;
        }
        if (statusFilter === "VERIFY_VOTE" && st !== "PENDING_CITIZEN_VOTE") {
          return false;
        }
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const hay = `${pin.properties.semanticIssueId} ${pin.properties.subcategory} ${pin.properties.reportedAddress} ${pin.properties.responsibleOffice}`.toLowerCase();
          return hay.includes(q);
        }
        return true;
      })
      .sort((a, b) => {
        const dA = haversineMeters(
          userLat,
          userLng,
          a.geometry.coordinates[1],
          a.geometry.coordinates[0]
        );
        const dB = haversineMeters(
          userLat,
          userLng,
          b.geometry.coordinates[1],
          b.geometry.coordinates[0]
        );
        return dA - dB;
      });
  }, [pins, statusFilter, searchQuery, userLat, userLng, nearbyRadiusKm]);

  useEffect(() => {
    if (categoryFilter === "ALL" && statusFilter === "ALL") return;
    setFilterDrawerOpen(true);
    if (filteredPins.length > 0) {
      const [lng, lat] = filteredPins[0].geometry.coordinates;
      setFocusCoords([lat, lng]);
    }
  }, [categoryFilter, statusFilter, filteredPins]);

  const handleQuickSupport = async (semanticId: string) => {
    if (!user) {
      onOpenAuth("Verify your +91 mobile number to +1 Support this issue.");
      return;
    }
    try {
      await supportCivicIssue(semanticId);
      await loadPins();
    } catch (err) {
      const parsed = extractApiError(err);
      onApiError(parsed.message, parsed.code, parsed.correlationId);
    }
  };

  const handleSelectPin = useCallback((pin: GeoJsonPinFeature) => {
    setPreviewPin(pin);
    const [lng, lat] = pin.geometry.coordinates;
    setFocusCoords([lat, lng]);
  }, []);

  const previewDist = previewPin
    ? Math.round(
        haversineMeters(
          userLat,
          userLng,
          previewPin.geometry.coordinates[1],
          previewPin.geometry.coordinates[0]
        )
      )
    : 0;

  return (
    <div className="bg-surface text-on-surface flex flex-col min-h-screen">
      {/* Exact Stitch Translucent Header */}
      <StitchHeader
        variant="tab"
        title={t("appName")}
        subtitle={areaSubtitle}
        locale={locale}
        onLocaleChange={onLocaleChange}
        user={user}
        onOpenAuth={() => onOpenAuth()}
      />

      {/* Main Map / List Viewport (between fixed h-16 header and h-20 bottom dock) */}
      <main className="relative w-full pt-16 pb-20 min-h-screen flex flex-col">
        <div className="relative w-full h-[calc(100vh-9rem)] min-h-[580px] overflow-hidden bg-surface-container-low">
          {viewMode === "MAP" ? (
            <CivicMap
              pins={filteredPins}
              selectedIssueId={previewPin?.properties.semanticIssueId ?? null}
              userLat={userLat}
              userLng={userLng}
              gpsAccuracy={gpsAccuracy}
              locale={locale}
              mapStyle={mapStyle}
              onToggleMapStyle={() =>
                setMapStyle((s) => (s === "STREET" ? "SATELLITE" : "STREET"))
              }
              showHeatmap={showHeatmap}
              onToggleHeatmap={() => setShowHeatmap((h) => !h)}
              onSelectPin={handleSelectPin}
              onRecenterGps={onRecenterGps}
              onOpenReport={onOpenNewReport}
              focusCoords={focusCoords}
              previewBottomOffsetClass={
                !previewPin
                  ? "bottom-6"
                  : previewPin.properties.redFlagBadge
                  ? "bottom-[296px]"
                  : "bottom-[236px]"
              }
            />
          ) : (
            <div className="h-full overflow-y-auto pt-36 pb-6 px-4 max-w-2xl mx-auto space-y-3">
              <div className="bg-surface-container-lowest rounded-xl px-4 py-3 shadow-sm flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-on-surface">
                    Nearby Issues ({filteredPins.length})
                  </div>
                  <div className="text-xs text-on-surface-variant">
                    Showing issues within {nearbyRadiusKm} km of your current location
                  </div>
                </div>
                <select
                  aria-label="Nearby radius"
                  value={nearbyRadiusKm}
                  onChange={(e) => setNearbyRadiusKm(Number(e.target.value))}
                  className="px-2.5 py-1.5 rounded-lg border border-outline-variant bg-white text-xs font-semibold text-on-surface"
                >
                  <option value={5}>Within 5 km</option>
                  <option value={10}>Within 10 km</option>
                  <option value={15}>Within 15 km</option>
                  <option value={20}>Within 20 km</option>
                </select>
              </div>
              {filteredPins.length === 0 ? (
                <div className="bg-surface-container-lowest rounded-xl p-8 text-center text-sm text-on-surface-variant shadow-sm">
                  No active issues found within {nearbyRadiusKm} km of your location.
                </div>
              ) : (
                filteredPins.map((pin) => {
                const dist = Math.round(
                  haversineMeters(
                    userLat,
                    userLng,
                    pin.geometry.coordinates[1],
                    pin.geometry.coordinates[0]
                  )
                );
                return (
                  <button
                    key={pin.properties.semanticIssueId}
                    type="button"
                    onClick={() =>
                      navigate(`/issue/${pin.properties.semanticIssueId}`)
                    }
                    className="w-full text-left bg-surface-container-lowest rounded-xl p-4 shadow-sm hover:shadow-md flex gap-4 items-start transition-shadow"
                  >
                    <PinThumbnail
                      src={pin.properties.thumbnailUrl}
                      alt={pin.properties.subcategory}
                      className="w-20 h-20 rounded-xl object-cover shrink-0 bg-surface-container"
                    />
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-on-surface-variant">
                          {pin.properties.semanticIssueId}
                        </span>
                        <StatusBadge status={pin.properties.status} compact />
                      </div>
                      <h3 className="font-heading text-base font-semibold text-on-surface truncate">
                        {pin.properties.subcategory}
                      </h3>
                      <p className="text-xs text-on-surface-variant truncate">
                        {pin.properties.reportedAddress}
                      </p>
                      <div className="flex items-center justify-between text-xs pt-1">
                        <span className="font-semibold text-secondary">
                          {pin.properties.supportCount} Citizens Supporting
                        </span>
                        <span className="font-mono text-on-surface-variant">
                          {dist < 1000
                            ? `${dist}m away`
                            : `${(dist / 1000).toFixed(1)} km`}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })
              )}
            </div>
          )}

          {/* Top Floating Search + Filter Chips Rail (Exact Stitch explore_map_home) */}
          <div className="absolute top-0 left-0 right-0 z-20 pointer-events-none px-4 pt-3 max-w-3xl mx-auto flex flex-col gap-2">
            <div className="pointer-events-auto flex items-center gap-2">
              <div className="flex-1 min-w-0 flex items-center gap-2 bg-surface-container-lowest/95 backdrop-blur-md rounded-xl px-3.5 h-12 shadow-lg">
                <span className="material-symbols-outlined text-on-surface-variant text-[20px] shrink-0">
                  search
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search locality, landmark, or ward..."
                  className="w-full min-w-0 bg-transparent text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none"
                />
                <span className="material-symbols-outlined text-on-surface-variant text-[18px] shrink-0">
                  mic
                </span>
              </div>

              <select
                aria-label="Filter by radius"
                value={nearbyRadiusKm}
                onChange={(e) => setNearbyRadiusKm(Number(e.target.value))}
                className="h-12 px-3 rounded-xl bg-surface-container-lowest/95 backdrop-blur-md text-on-surface text-xs font-semibold shadow-lg shrink-0 focus:outline-none"
              >
                <option value={5}>5 km</option>
                <option value={10}>10 km</option>
                <option value={15}>15 km</option>
              </select>

              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(
                    e.target.value as "ALL" | "OPEN" | "IN_PROGRESS" | "VERIFY_VOTE"
                  )
                }
                className="h-12 px-3 rounded-xl bg-surface-container-lowest/95 backdrop-blur-md text-on-surface text-xs font-semibold shadow-lg shrink-0 focus:outline-none"
              >
                <option value="ALL">All Status</option>
                <option value="OPEN">{t("filterOpen")}</option>
                <option value="IN_PROGRESS">{t("filterInProgress")}</option>
                <option value="VERIFY_VOTE">{t("filterVerifyVote")}</option>
              </select>

              <button
                type="button"
                onClick={() =>
                  setViewMode((m) => (m === "MAP" ? "LIST" : "MAP"))
                }
                className="h-12 px-4 rounded-xl bg-surface-container-lowest/95 backdrop-blur-md text-primary shadow-lg flex items-center gap-1.5 shrink-0 hover:bg-surface-container-low transition-colors"
              >
                <span className="material-symbols-outlined text-[20px]">
                  {viewMode === "MAP" ? "format_list_bulleted" : "map"}
                </span>
                <span className="text-xs font-semibold">
                  {viewMode === "MAP" ? "List" : "Map"}
                </span>
              </button>
            </div>

            {/* Category Filter Chips (Segregated from Status) */}
            <div className="pointer-events-auto flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter("ALL");
                  setFilterDrawerOpen(true);
                }}
                className={`shrink-0 h-9 px-4 rounded-full text-xs font-semibold shadow-sm transition-all ${
                  categoryFilter === "ALL"
                    ? "bg-primary text-on-primary"
                    : "bg-surface-container-lowest/95 text-on-surface hover:bg-surface-container-low"
                }`}
              >
                All Categories
              </button>

              {CATEGORY_LIST.map((cat) => (
                <button
                  key={cat.code}
                  type="button"
                  onClick={() =>
                    setCategoryFilter((prev) =>
                      prev === cat.code ? "ALL" : cat.code
                    )
                  }
                  className={`shrink-0 h-9 px-4 rounded-full text-xs font-semibold shadow-sm transition-all ${
                    categoryFilter === cat.code
                      ? "bg-primary text-on-primary"
                      : "bg-surface-container-lowest/95 text-on-surface hover:bg-surface-container-low"
                  }`}
                >
                  {t(cat.labelKey)}
                </button>
              ))}
            </div>

            {/* Weak GPS Signal Alert (FR-1.2.11) */}
            {isWeakSignal && (
              <div className="pointer-events-auto rounded-xl bg-tertiary-fixed/95 px-3.5 py-2 shadow-md flex items-center justify-between gap-2 text-xs text-on-tertiary-fixed font-semibold">
                <span>
                  ⚠️ {t("weakGpsPrefix")} (±{Math.round(gpsAccuracy)}m).{" "}
                  {t("weakGpsBody")}
                </span>
                <button
                  type="button"
                  onClick={() => setMapStyle("SATELLITE")}
                  className="px-2.5 py-1 rounded-lg bg-tertiary text-on-tertiary text-[11px] font-bold shrink-0"
                >
                  {t("switchSatellite")}
                </button>
              </div>
            )}
          </div>

          {/* Nearest Matching Issues Drawer when Category or Status Filter is active */}
          {viewMode === "MAP" &&
            !previewPin &&
            (categoryFilter !== "ALL" || statusFilter !== "ALL") && (
              <div className="absolute bottom-4 left-4 right-4 z-30 max-w-lg mx-auto bg-surface-container-lowest/95 backdrop-blur-md rounded-2xl shadow-xl border border-outline-variant/40 overflow-hidden">
                <div className="flex items-center justify-between px-4 py-2.5 border-b border-outline-variant/30">
                  <span className="text-xs font-bold text-on-surface">
                    Nearest Matching Issues ({filteredPins.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setFilterDrawerOpen((o) => !o)}
                    className="text-xs font-semibold text-secondary px-2 py-0.5 rounded-lg hover:bg-secondary-container/40"
                  >
                    {filterDrawerOpen ? "Hide" : "Show"}
                  </button>
                </div>
                {filterDrawerOpen && (
                  <div className="max-h-52 overflow-y-auto divide-y divide-outline-variant/25">
                    {filteredPins.length === 0 ? (
                      <div className="px-4 py-5 text-center text-xs text-on-surface-variant">
                        No issues found for this filter near your location.
                      </div>
                    ) : (
                      filteredPins.map((pin) => {
                        const dist = Math.round(
                          haversineMeters(
                            userLat,
                            userLng,
                            pin.geometry.coordinates[1],
                            pin.geometry.coordinates[0]
                          )
                        );
                        return (
                          <button
                            key={pin.properties.semanticIssueId}
                            type="button"
                            onClick={() => handleSelectPin(pin)}
                            className="w-full text-left px-4 py-2.5 hover:bg-surface-container-low flex items-center gap-3 transition-colors"
                          >
                            <PinThumbnail
                              src={pin.properties.thumbnailUrl}
                              alt={pin.properties.subcategory}
                              className="w-11 h-11 rounded-lg object-cover shrink-0 bg-surface-container"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-on-surface truncate">
                                  {pin.properties.subcategory}
                                </span>
                                <StatusBadge status={pin.properties.status} compact />
                              </div>
                              <p className="text-[11px] text-on-surface-variant truncate">
                                {pin.properties.reportedAddress}
                              </p>
                              <span className="text-[11px] font-mono text-secondary font-semibold">
                                {dist < 1000
                                  ? `${dist}m away`
                                  : `${(dist / 1000).toFixed(1)} km away`}
                              </span>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            )}

          {/* Dismissible Bottom Issue Preview Sheet (only when a pin is tapped) */}
          {viewMode === "MAP" && previewPin && (
            <div className="absolute bottom-4 left-4 right-4 z-30 max-w-lg mx-auto bg-surface-container-lowest rounded-xl shadow-xl p-4 transition-all">
              <div className="w-full flex items-center justify-between pb-2">
                <span className="w-6" />
                <span className="w-10 h-1 rounded-full bg-outline-variant" />
                <button
                  type="button"
                  aria-label="Close preview"
                  onClick={() => setPreviewPin(null)}
                  className="w-6 h-6 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container-low"
                >
                  <span className="material-symbols-outlined text-[16px]">close</span>
                </button>
              </div>

              <div className="flex items-start gap-4">
                <PinThumbnail
                  src={previewPin.properties.thumbnailUrl}
                  alt={previewPin.properties.subcategory}
                  className="w-20 h-20 rounded-xl object-cover shrink-0 bg-surface-container-low"
                />
                <div className="flex-1 min-w-0 flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="font-mono text-xs font-semibold text-on-surface-variant truncate">
                      {previewPin.properties.semanticIssueId}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {previewPin.properties.redFlagBadge && (
                        <button
                          type="button"
                          onClick={() =>
                            navigate(
                              `/issue/${previewPin.properties.semanticIssueId}`
                            )
                          }
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-error-container text-on-error-container border border-error/30 text-[11px] font-bold"
                        >
                          <span
                            className="material-symbols-outlined text-[13px]"
                            style={{ fontVariationSettings: "'FILL' 1" }}
                          >
                            flag
                          </span>
                          <span>Flagged</span>
                        </button>
                      )}
                      <StatusBadge
                        status={previewPin.properties.status}
                        compact
                      />
                    </div>
                  </div>

                  <h2 className="font-heading text-base font-semibold text-on-surface line-clamp-2 leading-snug">
                    {previewPin.properties.subcategory}
                  </h2>

                  <div className="flex items-center gap-1.5 text-on-surface-variant text-xs">
                    <span className="truncate">
                      {previewPin.properties.category}
                    </span>
                    <span>•</span>
                    <span className="shrink-0 font-mono">
                      {previewDist < 1000
                        ? `${previewDist}m away`
                        : `${(previewDist / 1000).toFixed(1)} km away`}
                    </span>
                  </div>
                </div>
              </div>

              {/* Conditional Red Flag Alert Strip (from Stitch explore_map_with_flag.html) */}
              {previewPin.properties.redFlagBadge && (
                <div className="mt-2.5 p-2.5 rounded-lg bg-error-container/40 border border-error/20 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-on-error-container">
                    <span className="material-symbols-outlined text-[18px] text-error">
                      verified_user
                    </span>
                    <div className="flex flex-col">
                      <span className="text-[11px] font-bold text-on-surface">
                        Officer Verification Pending
                      </span>
                      <span className="text-[11px] text-on-surface-variant leading-tight">
                        {previewPin.properties.responsibleOffice} flagged
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      navigate(`/issue/${previewPin.properties.semanticIssueId}`)
                    }
                    className="px-2.5 py-1 rounded bg-surface-container-lowest text-error text-[11px] font-bold shadow-sm"
                  >
                    Review
                  </button>
                </div>
              )}

              {/* Bottom Action Bar (Exact Stitch layout) */}
              <div className="flex items-center justify-between gap-2 mt-3 bg-surface-container-low rounded-lg px-2.5 py-2">
                <button
                  type="button"
                  onClick={() =>
                    handleQuickSupport(previewPin.properties.semanticIssueId)
                  }
                  className="flex items-center gap-1.5 px-3 h-9 rounded-lg bg-surface-container-lowest text-on-surface text-xs font-semibold shadow-sm hover:bg-secondary-container hover:text-on-secondary-container transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    arrow_upward
                  </span>
                  <span className="tabular-nums">
                    {previewPin.properties.supportCount} Citizens Supporting
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    navigate(`/issue/${previewPin.properties.semanticIssueId}`)
                  }
                  className="h-9 px-3.5 rounded-lg bg-primary text-on-primary text-xs font-semibold flex items-center gap-1 hover:bg-primary-container transition-colors shrink-0"
                >
                  <span>View Details</span>
                  <span className="material-symbols-outlined text-[16px]">
                    chevron_right
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
