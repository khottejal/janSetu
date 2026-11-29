import React, { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import { MapContainer, TileLayer, useMapEvents } from "react-leaflet";
import { CATEGORY_LIST, CIVIC_CATEGORIES } from "../../constants/categories";
import { extractApiError } from "../../config/apiClient";
import {
  MAX_VIDEO_SECONDS,
  useLiveCamera,
  type CapturedMediaItem,
} from "../../hooks/useLiveCamera";
import { uploadCameraMediaToS3 } from "../../services/mediaApi";
import { reverseGeocodeLocation } from "../../services/geocodeApi";
import {
  addIssueEvidence,
  createCivicIssue,
  previewIssueRouting,
  resolveJurisdiction,
  supportCivicIssue,
} from "../../services/issueApi";
import type {
  DepartmentCode,
  DuplicateCandidate,
  GisJurisdictionResponse,
  IssueDetail,
  Locale,
  MediaStatusResponse,
  RoutingPreviewResponse,
} from "../../types/api";
import { useTranslator } from "../../i18n/translations";
import { JanSetuLogoMark } from "../common/BrandHeader";

export type CaptureModalMode = "NEW_ISSUE" | "ADD_EVIDENCE" | "OFFICER_PROOF";

interface LiveCaptureModalProps {
  open: boolean;
  mode: CaptureModalMode;
  locale: Locale;
  initialLat: number;
  initialLng: number;
  gpsAccuracy: number;
  targetSemanticId?: string;
  onClose: () => void;
  onIssueCreated?: (issue: IssueDetail) => void;
  onEvidenceAdded?: (semanticId: string) => void;
  onMediaReadyForOfficer?: (
    media: MediaStatusResponse,
    previewUrl: string
  ) => void;
}

const DraggablePinListener: React.FC<{
  lat: number;
  lng: number;
  onMove: (lat: number, lng: number) => void;
}> = ({ lat, lng, onMove }) => {
  const map = useMapEvents({
    click(e) {
      onMove(e.latlng.lat, e.latlng.lng);
    },
  });

  useEffect(() => {
    const markerIcon = L.divIcon({
      html: `<div style="width:36px;height:36px;border-radius:9999px;background:#006a61;color:#fff;border:3px solid #fff;box-shadow:0 4px 14px rgba(0,106,97,0.45);display:flex;align-items:center;justify-content:center;"><span class="material-symbols-outlined" style="font-size:20px;font-variation-settings:'FILL' 1;">location_on</span></div>`,
      className: "jansetu-pin-icon",
      iconSize: [36, 36],
      iconAnchor: [18, 30],
    });
    const marker = L.marker([lat, lng], {
      draggable: true,
      icon: markerIcon,
    }).addTo(map);
    map.setView([lat, lng], map.getZoom(), { animate: true });
    marker.on("dragend", () => {
      const pos = marker.getLatLng();
      onMove(pos.lat, pos.lng);
    });
    return () => {
      map.removeLayer(marker);
    };
  }, [map, lat, lng, onMove]);

  return null;
};

export const LiveCaptureModal: React.FC<LiveCaptureModalProps> = ({
  open,
  mode,
  locale,
  initialLat,
  initialLng,
  gpsAccuracy,
  targetSemanticId,
  onClose,
  onIssueCreated,
  onEvidenceAdded,
  onMediaReadyForOfficer,
}) => {
  const t = useTranslator(locale);
  const {
    videoRef,
    cameraActive,
    cameraError,
    recording,
    elapsedSeconds,
    audioLevel,
    compressing,
    startCamera,
    stopCamera,
    capturePhotoFrame,
    captureEnvironmentFallbackFile,
    captureDemoSnapshot,
    startVideoRecording,
    stopVideoRecording,
  } = useLiveCamera();

  const envFallbackRef = useRef<HTMLInputElement | null>(null);
  const galleryTestRef = useRef<HTMLInputElement | null>(null);
  const hasManualPinRef = useRef(false);
  const allowGalleryTest = import.meta.env.VITE_ALLOW_GALLERY_TEST === "true";

  const [step, setStep] = useState<1 | 2 | 3 | 4>(
    mode === "NEW_ISSUE" ? 1 : 2
  );
  const [pinLat, setPinLat] = useState(initialLat);
  const [pinLng, setPinLng] = useState(initialLng);
  const [satView, setSatView] = useState(gpsAccuracy > 50);
  const [gisHint, setGisHint] = useState<GisJurisdictionResponse | null>(null);
  const [reportedAddress, setReportedAddress] = useState(
    "Near Navrang Cinema, MG Road, Andheri West, Mumbai"
  );

  const [captureKind, setCaptureKind] = useState<"IMAGE" | "VIDEO">("IMAGE");
  const [capturedItems, setCapturedItems] = useState<CapturedMediaItem[]>([]);
  const [uploadStage, setUploadStage] = useState<
    "IDLE" | "PRESIGNING" | "UPLOADING" | "PROCESSING"
  >("IDLE");
  const [analyzingAi, setAnalyzingAi] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [uploadedMedia, setUploadedMedia] =
    useState<MediaStatusResponse | null>(null);
  const [rejectionError, setRejectionError] = useState<string | null>(null);

  const [preview, setPreview] = useState<RoutingPreviewResponse | null>(null);
  const [overrideDept, setOverrideDept] = useState<DepartmentCode | null>(null);
  const [editSubcategory, setEditSubcategory] = useState("");
  const [editOfficeName, setEditOfficeName] = useState("");
  const [editSeverity, setEditSeverity] = useState<"CRITICAL" | "HIGH" | "MEDIUM" | "LOW">("HIGH");
  const [editArea, setEditArea] = useState("");
  const [editTaluka, setEditTaluka] = useState("");
  const [editDistrict, setEditDistrict] = useState("");
  const [editState, setEditState] = useState("");
  const [description, setDescription] = useState("");
  const [listeningVoice, setListeningVoice] = useState(false);
  const [duplicateAlert, setDuplicateAlert] =
    useState<DuplicateCandidate | null>(null);
  const [supportedDup, setSupportedDup] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [createdIssue, setCreatedIssue] = useState<IssueDetail | null>(null);

  useEffect(() => {
    if (!open) {
      stopCamera();
      return;
    }
    hasManualPinRef.current = false;
    setStep(mode === "NEW_ISSUE" ? 1 : 2);
    setPinLat(initialLat);
    setPinLng(initialLng);
    setCapturedItems([]);
    setUploadedMedia(null);
    setUploadStage("IDLE");
    setAnalyzingAi(false);
    setUploadPct(0);
    setPreview(null);
    setOverrideDept(null);
    setDescription("");
    setDuplicateAlert(null);
    setSupportedDup(false);
    setCreatedIssue(null);
    setRejectionError(null);
    setReportedAddress(`Detecting area (${initialLat.toFixed(4)}, ${initialLng.toFixed(4)})...`);
    // Only reset modal state when opened or mode changes; never reset on live GPS watch ticks
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode, stopCamera]);

  useEffect(() => {
    if (!open || hasManualPinRef.current || step !== 1) return;
    setPinLat(initialLat);
    setPinLng(initialLng);
  }, [open, step, initialLat, initialLng]);

  useEffect(() => {
    if (!open || step !== 1) return;
    let active = true;
    Promise.all([
      resolveJurisdiction({ latitude: pinLat, longitude: pinLng }).catch(() => null),
      reverseGeocodeLocation(pinLat, pinLng),
    ]).then(([res, place]) => {
      if (!active) return;
      if (place) {
        setEditArea(place.area || "");
        setEditTaluka(place.taluka || "");
        setEditDistrict(place.district || "");
        setEditState(place.state || "");
      }
      if (res) {
        const enriched: GisJurisdictionResponse = res.territoryMatched
          ? res
          : {
              ...res,
              district: {
                ...res.district,
                name: place?.district || res.district.name,
              },
              responsibleOffice: {
                ...res.responsibleOffice,
                name: place?.taluka
                  ? `${place.taluka} Local Civic Office`
                  : place?.district
                  ? `${place.district} Civic Authority`
                  : res.responsibleOffice.name,
              },
            };
        setGisHint(enriched);
        if (res.territoryMatched) {
          setReportedAddress(
            `${place?.area || res.roadAsset?.roadName || "Local Road"}, ${res.responsibleOffice.name}, ${res.district.name}`
          );
        } else {
          setReportedAddress(
            place?.displayAddress ||
              `${res.responsibleOffice.name}, ${res.district.name}`
          );
        }
      } else if (place) {
        setReportedAddress(place.displayAddress);
      }
    });
    return () => {
      active = false;
    };
  }, [open, step, pinLat, pinLng]);

  useEffect(() => {
    if (!open || step !== 2) {
      stopCamera();
      return;
    }
    startCamera(captureKind === "VIDEO");
    return () => stopCamera();
  }, [open, step, captureKind, startCamera, stopCamera]);

  const effectiveDept = overrideDept ?? preview?.departmentCode ?? "RD";
  const semanticParts = useMemo(() => {
    if (!createdIssue) return [];
    return createdIssue.semanticIssueId.split("-");
  }, [createdIssue]);

  if (!open) return null;

  const uploadAndAnalyzeItem = async (primary: CapturedMediaItem) => {
    setRejectionError(null);
    setUploadPct(0);
    setAnalyzingAi(true);

    try {
      const readyMedia = await uploadCameraMediaToS3({
        blob: primary.blob,
        mediaType: primary.mediaType,
        mimeType: primary.mimeType,
        durationSeconds: primary.durationSeconds,
        latitude: pinLat,
        longitude: pinLng,
        previewUrl: primary.previewUrl,
        onProgress: setUploadPct,
        onStageChange: setUploadStage,
      });
      setUploadedMedia(readyMedia);
      setUploadStage("PROCESSING");

      if (mode === "OFFICER_PROOF") {
        setUploadStage("IDLE");
        setAnalyzingAi(false);
        onMediaReadyForOfficer?.(readyMedia, primary.previewUrl);
        onClose();
        return;
      }

      if (mode === "ADD_EVIDENCE" && targetSemanticId) {
        setSubmitting(true);
        await addIssueEvidence(
          targetSemanticId,
          readyMedia.trackingId,
          description || "Corroborating live hardware camera proof."
        );
        setSubmitting(false);
        setUploadStage("IDLE");
        setAnalyzingAi(false);
        onEvidenceAdded?.(targetSemanticId);
        onClose();
        return;
      }

      const routing = await previewIssueRouting({
        mediaTrackingId: readyMedia.trackingId,
        latitude: pinLat,
        longitude: pinLng,
        reportedAddress,
        description,
      });
      setPreview(routing);
      setEditSubcategory(routing.subcategory || "");
      setEditOfficeName(routing.officeName || "");
      setEditSeverity(routing.severity || "HIGH");
      setDuplicateAlert(routing.duplicateCandidate);
      setUploadStage("IDLE");
      setAnalyzingAi(false);
      setStep(3);
    } catch (err) {
      setUploadStage("IDLE");
      setAnalyzingAi(false);
      setSubmitting(false);
      const parsed = extractApiError(err);
      setRejectionError(
        parsed.code === "NON_CIVIC_IMAGE_REJECTED"
          ? "Photo does not show an outdoor civic issue (selfie/food/screenshot blocked). Retake pointing at the street defect."
          : parsed.message
      );
    }
  };

  const handleCapturePhoto = async () => {
    setRejectionError(null);
    if (capturedItems.length >= 3) return;
    const item = cameraActive
      ? await capturePhotoFrame()
      : await captureDemoSnapshot(
          mode === "OFFICER_PROOF"
            ? "OFFICER AFTER PROOF"
            : "CITIZEN STREET DEFECT"
        );
    if (item) {
      setCapturedItems((prev) =>
        [...prev.filter((i) => i.mediaType === "IMAGE"), item].slice(0, 3)
      );
      if (mode === "NEW_ISSUE") {
        await uploadAndAnalyzeItem(item);
      }
    }
  };

  const handleVideoToggle = () => {
    setRejectionError(null);
    if (recording) {
      stopVideoRecording();
      return;
    }
    if (!cameraActive) {
      captureDemoSnapshot("15s VIDEO KEYFRAME PROOF").then((item) => {
        setCapturedItems([item]);
        if (mode === "NEW_ISSUE") {
          void uploadAndAnalyzeItem(item);
        }
      });
      return;
    }
    startVideoRecording((item) => {
      setCapturedItems([item]);
      if (mode === "NEW_ISSUE") {
        void uploadAndAnalyzeItem(item);
      }
    });
  };

  const handleEnvironmentInput = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const item = await captureEnvironmentFallbackFile(file);
      if (item.mediaType === "VIDEO") setCapturedItems([item]);
      else setCapturedItems((prev) => [...prev, item].slice(0, 3));
      if (mode === "NEW_ISSUE") {
        await uploadAndAnalyzeItem(item);
      }
    } catch (err) {
      setRejectionError(extractApiError(err).message);
    }
  };

  const handleProceedUploadAndPreview = async () => {
    const primary = capturedItems[0];
    if (!primary) return;
    await uploadAndAnalyzeItem(primary);
  };

  const handleVoiceNote = () => {
    const SpeechRec =
      (window as unknown as {
        SpeechRecognition?: new () => {
          lang: string;
          onresult: (e: {
            results: ArrayLike<ArrayLike<{ transcript: string }>>;
          }) => void;
          onerror: () => void;
          onend: () => void;
          start: () => void;
        };
        webkitSpeechRecognition?: new () => {
          lang: string;
          onresult: (e: {
            results: ArrayLike<ArrayLike<{ transcript: string }>>;
          }) => void;
          onerror: () => void;
          onend: () => void;
          start: () => void;
        };
      }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: never })
        .webkitSpeechRecognition;

    if (!SpeechRec) {
      setDescription(
        (prev) =>
          prev ||
          "Deep pothole filled with water near main bus stop, urgent two-wheeler hazard."
      );
      return;
    }
    const rec = new SpeechRec();
    rec.lang = locale === "hi" ? "hi-IN" : locale === "mr" ? "mr-IN" : "en-IN";
    setListeningVoice(true);
    rec.onresult = (e) => {
      const txt = e.results?.[0]?.[0]?.transcript;
      if (txt) setDescription((d) => `${d} ${txt}`.trim().slice(0, 500));
    };
    rec.onerror = () => setListeningVoice(false);
    rec.onend = () => setListeningVoice(false);
    rec.start();
  };

  const handleSupportExistingDuplicate = async () => {
    if (!duplicateAlert || !uploadedMedia) return;
    setSubmitting(true);
    setRejectionError(null);
    try {
      await supportCivicIssue(duplicateAlert.semanticIssueId).catch(
        () => undefined
      );
      setSupportedDup(true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAttachEvidenceToDuplicate = async () => {
    if (!duplicateAlert || !uploadedMedia) return;
    setSubmitting(true);
    try {
      await addIssueEvidence(
        duplicateAlert.semanticIssueId,
        uploadedMedia.trackingId,
        description || "Merged live duplicate camera evidence."
      );
      onEvidenceAdded?.(duplicateAlert.semanticIssueId);
      onClose();
    } catch (err) {
      setRejectionError(extractApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitFinalIssue = async (forceNewIssue = false) => {
    if (!uploadedMedia) return;
    setSubmitting(true);
    setRejectionError(null);
    const finalAddress =
      [editArea, editTaluka, editDistrict, editState].filter(Boolean).join(", ") ||
      reportedAddress;
    try {
      const created = await createCivicIssue({
        mediaTrackingId: uploadedMedia.trackingId,
        latitude: pinLat,
        longitude: pinLng,
        gpsAccuracyMeters: gpsAccuracy,
        reportedAddress: finalAddress,
        districtName: editDistrict.trim() || undefined,
        citizenCategoryOverride: overrideDept,
        forceNewIssue,
        description,
      });
      const finalized: IssueDetail = {
        ...created,
        subcategory: editSubcategory.trim() || created.subcategory,
        responsibleOffice: editOfficeName.trim() || created.responsibleOffice,
        severity: editSeverity || created.severity,
        districtName: editDistrict.trim() || created.districtName,
      };
      setCreatedIssue(finalized);
      setStep(4);
      onIssueCreated?.(finalized);
    } catch (err) {
      const parsed = extractApiError(err);
      if (
        parsed.statusCode === 409 &&
        parsed.data &&
        typeof parsed.data === "object"
      ) {
        const cand = (parsed.data as { duplicateCandidate?: DuplicateCandidate })
          .duplicateCandidate;
        if (cand) setDuplicateAlert(cand);
      } else {
        setRejectionError(parsed.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const videoDashOffset =
    188.5 -
    (188.5 * Math.min(elapsedSeconds, MAX_VIDEO_SECONDS)) / MAX_VIDEO_SECONDS;

  return (
    <div className="fixed inset-0 z-[60] bg-surface flex flex-col">
      {/* Exact Stitch mobile_stack Top Header */}
      <header className="w-full bg-surface/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] shrink-0">
        <div className="h-16 px-4 max-w-lg mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Go Back"
              onClick={() => {
                stopCamera();
                onClose();
              }}
              className="w-10 h-10 -ml-1 flex items-center justify-center rounded-full text-on-surface hover:bg-surface-container-low"
            >
              <span className="material-symbols-outlined">arrow_back</span>
            </button>
            <JanSetuLogoMark className="w-8 h-8" />
            <h1 className="font-heading text-[18px] font-bold text-primary">
              {mode === "OFFICER_PROOF"
                ? "Live Proof"
                : mode === "ADD_EVIDENCE"
                ? `Evidence • ${targetSemanticId}`
                : "Report Issue"}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-on-surface-variant hover:text-error hover:bg-error-container/30 transition-colors"
          >
            Cancel
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-lg mx-auto px-4 py-4 space-y-4">
          {mode === "NEW_ISSUE" && (
            <nav
              aria-label="Report Progress"
              className="w-full bg-surface-container-lowest rounded-2xl px-4 py-3 shadow-sm"
            >
              <ol className="grid grid-cols-4 gap-2 w-full text-xs">
                {[
                  { num: 1, label: "Location" },
                  { num: 2, label: "Photo" },
                  { num: 3, label: "Review" },
                  { num: 4, label: "Posted" },
                ].map((s) => {
                  const done = step > s.num;
                  const active = step === s.num;
                  return (
                    <li key={s.num} className="flex flex-col items-center gap-1.5 min-w-0">
                      <div className="w-full flex items-center">
                        <div
                          className={`h-1.5 w-full rounded-full transition-colors ${
                            done || active ? "bg-secondary" : "bg-surface-container-high"
                          }`}
                        />
                      </div>
                      <div className="flex items-center gap-1 min-w-0">
                        <span
                          className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                            done || active
                              ? "bg-secondary text-on-secondary"
                              : "bg-surface-container-high text-on-surface-variant"
                          }`}
                        >
                          {done ? "✓" : s.num}
                        </span>
                        <span
                          className={`truncate text-[11px] font-semibold ${
                            active
                              ? "text-secondary"
                              : done
                              ? "text-on-surface"
                              : "text-on-surface-variant"
                          }`}
                        >
                          {s.label}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </nav>
          )}

          {/* STEP 1: PIN CONFIRMATION */}
          {step === 1 && (
            <div className="space-y-3.5">
              {gpsAccuracy > 50 && (
                <div className="p-3 rounded-xl bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-between gap-2 text-xs font-semibold">
                  <span>
                    ⚠️ Weak GPS (±{Math.round(gpsAccuracy)}m). Switch to Satellite
                    &amp; align pin.
                  </span>
                  <button
                    type="button"
                    onClick={() => setSatView(true)}
                    className="px-2.5 py-1 rounded-lg bg-tertiary text-on-tertiary text-[11px] font-bold shrink-0"
                  >
                    Satellite
                  </button>
                </div>
              )}

              <div className="relative h-64 rounded-xl overflow-hidden shadow-sm border border-outline-variant/40">
                <MapContainer
                  center={[pinLat, pinLng]}
                  zoom={17}
                  zoomControl={false}
                  className="w-full h-full"
                >
                  {satView ? (
                    <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" />
                  ) : (
                    <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  )}
                  <DraggablePinListener
                    lat={pinLat}
                    lng={pinLng}
                    onMove={(la, ln) => {
                      hasManualPinRef.current = true;
                      setPinLat(la);
                      setPinLng(ln);
                    }}
                  />
                </MapContainer>

                <button
                  type="button"
                  onClick={() => setSatView((v) => !v)}
                  className="absolute top-3 right-3 z-20 px-3 py-1.5 rounded-lg bg-surface-container-lowest/95 shadow-md text-xs font-semibold text-primary flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[16px]">
                    {satView ? "map" : "satellite_alt"}
                  </span>
                  <span>{satView ? "Street" : "Satellite"}</span>
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 bg-surface-container-low rounded-xl px-4 py-3">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="material-symbols-outlined text-secondary text-[20px] shrink-0"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    location_on
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-on-surface truncate">
                      {reportedAddress}
                    </p>
                    <p className="font-mono text-[11px] text-on-surface-variant">
                      {pinLat.toFixed(6)}, {pinLng.toFixed(6)} •{" "}
                      {gisHint?.hierarchyType || "URBAN"}
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setStep(2)}
                className="w-full min-h-[48px] rounded-xl bg-secondary hover:bg-on-secondary-fixed-variant text-on-secondary font-semibold text-sm shadow-fab flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-[20px]">
                  add_a_photo
                </span>
                <span>{t("openLiveCamera")}</span>
              </button>
            </div>
          )}

          {/* STEP 2: FULL-PANEL ANALYZING SCREEN WHEN UPLOADING/ANALYZING */}
          {step === 2 && (uploadStage !== "IDLE" || analyzingAi) && (
            <div className="bg-surface-container-lowest rounded-2xl p-6 shadow-sm border border-outline-variant/40 space-y-5">
              {capturedItems[0] && (
                <div className="relative w-full h-44 rounded-xl overflow-hidden bg-surface-container">
                  <img
                    src={capturedItems[0].previewUrl}
                    alt="Uploaded evidence"
                    className="w-full h-full object-cover opacity-80"
                  />
                  <div className="absolute inset-0 bg-primary/45 backdrop-blur-[2px] flex flex-col items-center justify-center gap-3 text-white">
                    <div className="w-10 h-10 rounded-full border-[3px] border-white border-t-transparent animate-spin" />
                    <span className="text-sm font-semibold tracking-tight">
                      {uploadStage === "PRESIGNING"
                        ? "Preparing secure upload..."
                        : uploadStage === "UPLOADING"
                        ? `Uploading photo (${uploadPct}%)`
                        : "Analyzing issue & local office..."}
                    </span>
                  </div>
                </div>
              )}

              <div className="space-y-2.5 text-xs">
                {[
                  {
                    label: "Securing media evidence",
                    done: uploadStage === "PROCESSING",
                    active: uploadStage === "PRESIGNING" || uploadStage === "UPLOADING",
                  },
                  {
                    label: "Identifying issue category & severity",
                    done: false,
                    active: uploadStage === "PROCESSING",
                  },
                  {
                    label: "Matching local department & responsible office",
                    done: false,
                    active: uploadStage === "PROCESSING",
                  },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-surface-container-low"
                  >
                    <span
                      className={
                        row.done || row.active
                          ? "font-semibold text-on-surface"
                          : "text-on-surface-variant"
                      }
                    >
                      {row.label}
                    </span>
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${
                        row.done
                          ? "bg-secondary"
                          : row.active
                          ? "bg-secondary animate-pulse"
                          : "bg-outline-variant"
                      }`}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 2: HARDWARE CAMERA VIEWFINDER */}
          {step === 2 && uploadStage === "IDLE" && !analyzingAi && (
            <div className="rounded-2xl overflow-hidden bg-primary text-on-primary shadow-xl flex flex-col">
              <div className="relative h-80 bg-black flex items-center justify-center">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className={`w-full h-full object-cover ${
                    cameraActive ? "opacity-100" : "opacity-25"
                  }`}
                />
                <div className="pointer-events-none absolute inset-5">
                  <div className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-white/80 rounded-tl-md" />
                  <div className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-white/80 rounded-tr-md" />
                  <div className="absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 border-white/80 rounded-bl-md" />
                  <div className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-white/80 rounded-br-md" />
                </div>

                <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-full bg-black/70 font-mono text-[10px] text-secondary-fixed">
                    {pinLat.toFixed(4)}, {pinLng.toFixed(4)} • Hardware Lock
                  </span>
                  {captureKind === "VIDEO" && (
                    <span className="px-2.5 py-1 rounded-full bg-error font-mono text-[11px] font-bold tabular-nums">
                      00:{String(elapsedSeconds).padStart(2, "0")} / 00:15
                    </span>
                  )}
                </div>

                {captureKind === "VIDEO" && cameraActive && (
                  <div className="absolute bottom-3 left-4 flex items-center gap-1 bg-black/60 px-2.5 py-1 rounded-full">
                    <span className="material-symbols-outlined text-[14px] text-rose-400">
                      mic
                    </span>
                    {[0.3, 0.7, 1, 0.6, 0.9].map((mult, idx) => (
                      <span
                        key={idx}
                        className="w-1 bg-secondary-fixed rounded-full transition-all"
                        style={{
                          height: `${Math.max(
                            5,
                            Math.round(audioLevel * 18 * mult)
                          )}px`,
                        }}
                      />
                    ))}
                  </div>
                )}

                {!cameraActive && (
                  <div className="absolute inset-x-4 bg-primary/90 border border-white/15 rounded-xl p-4 text-center space-y-2.5">
                    <p className="text-xs text-primary-fixed">
                      {cameraError || "Initializing rear hardware camera..."}
                    </p>
                    <div className="flex flex-wrap justify-center gap-2">
                      <input
                        ref={envFallbackRef}
                        type="file"
                        accept={
                          captureKind === "VIDEO"
                            ? "video/*;capture=camcorder"
                            : "image/*;capture=camera"
                        }
                        capture="environment"
                        onChange={handleEnvironmentInput}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => envFallbackRef.current?.click()}
                        className="px-3.5 py-2 rounded-lg bg-secondary text-on-secondary text-xs font-semibold"
                      >
                        Open Device Camera
                      </button>
                      <button
                        type="button"
                        onClick={
                          captureKind === "VIDEO"
                            ? handleVideoToggle
                            : handleCapturePhoto
                        }
                        className="px-3.5 py-2 rounded-lg bg-primary-container text-white text-xs font-semibold"
                      >
                        Simulate Live Frame
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {allowGalleryTest && (
                <div className="px-4 pt-3 flex items-center justify-center">
                  <input
                    ref={galleryTestRef}
                    type="file"
                    accept="image/*,video/*"
                    onChange={handleEnvironmentInput}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => galleryTestRef.current?.click()}
                    className="px-3.5 py-1.5 rounded-lg bg-primary-container border border-white/15 text-primary-fixed text-xs font-semibold hover:bg-white/10"
                  >
                    Choose Photo from Device
                  </button>
                </div>
              )}

              {rejectionError && (
                <div className="m-3 p-3 rounded-xl bg-error-container text-on-error-container text-xs font-semibold">
                  {rejectionError}
                </div>
              )}

              <div className="p-4 bg-primary space-y-3">
                <div className="flex justify-center">
                  <div className="inline-flex bg-primary-container p-1 rounded-full">
                    <button
                      type="button"
                      onClick={() => {
                        setCaptureKind("IMAGE");
                        setCapturedItems([]);
                      }}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold ${
                        captureKind === "IMAGE"
                          ? "bg-white text-primary"
                          : "text-primary-fixed"
                      }`}
                    >
                      Photo (Max 3)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCaptureKind("VIDEO");
                        setCapturedItems([]);
                      }}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold ${
                        captureKind === "VIDEO"
                          ? "bg-error text-on-error"
                          : "text-primary-fixed"
                      }`}
                    >
                      Video (Max 15s)
                    </button>
                  </div>
                </div>

                {capturedItems.length > 0 && (
                  <div className="flex items-center gap-2 overflow-x-auto">
                    {capturedItems.map((item) => (
                      <div
                        key={item.id}
                        className="relative w-16 h-16 rounded-lg overflow-hidden border-2 border-secondary-fixed shrink-0"
                      >
                        <img
                          src={item.previewUrl}
                          alt="Captured proof"
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setCapturedItems((prev) =>
                              prev.filter((x) => x.id !== item.id)
                            )
                          }
                          className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/80 text-white text-xs flex items-center justify-center"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between">
                  {mode === "NEW_ISSUE" ? (
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="px-3 py-2 rounded-lg bg-primary-container text-xs font-semibold"
                    >
                      ← Pin
                    </button>
                  ) : (
                    <div className="w-12" />
                  )}

                  {captureKind === "IMAGE" ? (
                    <button
                      type="button"
                      disabled={compressing || capturedItems.length >= 3}
                      onClick={handleCapturePhoto}
                      aria-label="Capture photo"
                      className="w-16 h-16 rounded-full bg-white border-4 border-primary-fixed flex items-center justify-center active:scale-95"
                    >
                      <span className="w-12 h-12 rounded-full border-2 border-primary" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleVideoToggle}
                      aria-label="Record video"
                      className="relative w-16 h-16 flex items-center justify-center"
                    >
                      <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
                        <circle
                          cx="32"
                          cy="32"
                          r="30"
                          fill="none"
                          stroke="#123047"
                          strokeWidth="4"
                        />
                        <circle
                          cx="32"
                          cy="32"
                          r="30"
                          fill="none"
                          stroke="#ba1a1a"
                          strokeWidth="4"
                          strokeDasharray="188.5"
                          strokeDashoffset={videoDashOffset}
                        />
                      </svg>
                      <span
                        className={`absolute ${
                          recording
                            ? "w-6 h-6 rounded-md bg-error"
                            : "w-10 h-10 rounded-full bg-error"
                        }`}
                      />
                    </button>
                  )}

                  {mode !== "NEW_ISSUE" ? (
                    <button
                      type="button"
                      disabled={
                        capturedItems.length === 0 ||
                        uploadStage !== "IDLE" ||
                        submitting ||
                        recording
                      }
                      onClick={handleProceedUploadAndPreview}
                      className="min-h-[44px] px-4 rounded-xl bg-secondary hover:bg-on-secondary-fixed-variant disabled:opacity-40 text-on-secondary text-xs font-bold"
                    >
                      {mode === "OFFICER_PROOF" ? "Use Proof →" : "Attach →"}
                    </button>
                  ) : (
                    <span className="text-[11px] text-primary-fixed/80 font-medium px-2">
                      {uploadStage !== "IDLE" ? "Analyzing..." : "Auto-analyzes on capture"}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: EXACT STITCH AI ANALYSIS & SMART DUPLICATE DETECTION (report_issue_duplicate.png) */}
          {step === 3 && preview && (
            <div className="space-y-4">
              {/* Editable Location Breakdown (Area / Taluka / District / State) */}
              <div className="bg-surface-container-low rounded-xl px-4 py-3 space-y-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="material-symbols-outlined text-secondary text-[20px] shrink-0"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    location_on
                  </span>
                  <span className="text-xs font-semibold text-on-surface truncate">
                    Location Details (Editable)
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <label className="bg-surface-container-lowest rounded-lg px-2.5 py-1.5 block">
                    <span className="text-[10px] text-on-surface-variant block">Area / Road</span>
                    <input
                      type="text"
                      value={editArea}
                      onChange={(e) => setEditArea(e.target.value)}
                      placeholder="Area or street"
                      className="w-full bg-transparent font-semibold text-on-surface focus:outline-none"
                    />
                  </label>
                  <label className="bg-surface-container-lowest rounded-lg px-2.5 py-1.5 block">
                    <span className="text-[10px] text-on-surface-variant block">Taluka / Block</span>
                    <input
                      type="text"
                      value={editTaluka}
                      onChange={(e) => setEditTaluka(e.target.value)}
                      placeholder="Taluka / Block"
                      className="w-full bg-transparent font-semibold text-on-surface focus:outline-none"
                    />
                  </label>
                  <label className="bg-surface-container-lowest rounded-lg px-2.5 py-1.5 block">
                    <span className="text-[10px] text-on-surface-variant block">District</span>
                    <input
                      type="text"
                      value={editDistrict}
                      onChange={(e) => setEditDistrict(e.target.value)}
                      placeholder="District"
                      className="w-full bg-transparent font-semibold text-on-surface focus:outline-none"
                    />
                  </label>
                  <label className="bg-surface-container-lowest rounded-lg px-2.5 py-1.5 block">
                    <span className="text-[10px] text-on-surface-variant block">State</span>
                    <input
                      type="text"
                      value={editState}
                      onChange={(e) => setEditState(e.target.value)}
                      placeholder="State"
                      className="w-full bg-transparent font-semibold text-on-surface focus:outline-none"
                    />
                  </label>
                </div>
              </div>

              {/* Captured Image Card */}
              {capturedItems[0] && (
                <div className="relative w-full h-44 rounded-xl overflow-hidden shadow-sm bg-surface-container">
                  <img
                    src={capturedItems[0].previewUrl}
                    alt="Captured defect"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-primary/60 via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                    <span className="bg-primary/80 backdrop-blur-sm text-on-primary text-[11px] font-medium px-2.5 py-1 rounded-full">
                      {capturedItems.length}{" "}
                      {capturedItems[0].mediaType === "VIDEO"
                        ? "Live Video Attached"
                        : "Photo Attached"}
                    </span>
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="flex items-center gap-1.5 bg-surface-container-lowest/95 text-primary text-xs font-semibold px-3 py-1.5 rounded-lg shadow-sm"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        add_a_photo
                      </span>
                      <span>Add More</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Issue Details Review Card */}
              <section className="w-full bg-surface-container-lowest rounded-2xl p-4 shadow-sm border border-outline-variant/40 flex flex-col gap-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-heading text-base font-bold text-on-surface">
                    Issue Details
                  </h2>
                  <select
                    aria-label="Severity"
                    value={editSeverity}
                    onChange={(e) =>
                      setEditSeverity(
                        e.target.value as "CRITICAL" | "HIGH" | "MEDIUM" | "LOW"
                      )
                    }
                    className="bg-error-container text-on-error-container text-xs font-semibold px-3 py-1 rounded-full focus:outline-none"
                  >
                    <option value="CRITICAL">Critical</option>
                    <option value="HIGH">High Priority</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="LOW">Low</option>
                  </select>
                </div>

                <label className="bg-surface-container-low rounded-xl p-3 flex flex-col gap-1">
                  <span className="text-[11px] font-medium text-on-surface-variant">
                    Issue Title
                  </span>
                  <input
                    type="text"
                    value={editSubcategory}
                    onChange={(e) => setEditSubcategory(e.target.value)}
                    className="font-heading text-base font-semibold text-primary bg-surface-container-lowest border border-outline-variant/40 rounded-lg px-3 py-2 focus:outline-none focus:border-secondary"
                  />
                  {preview.aiRoutingReasoning && (
                    <span className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                      {preview.aiRoutingReasoning}
                    </span>
                  )}
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="bg-surface-container-low rounded-xl p-3 flex flex-col gap-1">
                    <span className="text-[11px] font-medium text-on-surface-variant">
                      Department
                    </span>
                    <select
                      id="issue-category-select"
                      value={effectiveDept}
                      onChange={(e) =>
                        setOverrideDept(e.target.value as DepartmentCode)
                      }
                      className="w-full bg-surface-container-lowest border border-outline-variant/40 text-on-surface text-xs font-semibold rounded-lg px-2.5 py-2 focus:outline-none focus:border-secondary"
                    >
                      {CATEGORY_LIST.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.fullName}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="bg-surface-container-low rounded-xl p-3 flex flex-col gap-1">
                    <span className="text-[11px] font-medium text-on-surface-variant">
                      Responsible Office
                    </span>
                    <input
                      type="text"
                      value={editOfficeName}
                      onChange={(e) => setEditOfficeName(e.target.value)}
                      placeholder="Local Municipal / Panchayat Office"
                      className="w-full bg-surface-container-lowest border border-outline-variant/40 text-on-surface text-xs font-semibold rounded-lg px-2.5 py-2 focus:outline-none focus:border-secondary"
                    />
                    <span className="text-[11px] text-secondary font-medium mt-0.5">
                      Target SLA: {CIVIC_CATEGORIES[effectiveDept].defaultHours || preview.aiEstimatedHours}h
                    </span>
                  </label>
                </div>
              </section>

              {/* Optional Voice / Note Bar */}
              <div className="flex items-center gap-2 bg-surface-container-lowest rounded-xl px-3 py-2 shadow-sm">
                <input
                  type="text"
                  maxLength={500}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional landmark or hazard note..."
                  className="flex-1 text-xs text-on-surface bg-transparent focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleVoiceNote}
                  aria-label="Voice note"
                  className={`w-9 h-9 rounded-full flex items-center justify-center ${
                    listeningVoice
                      ? "bg-error text-on-error animate-pulse"
                      : "bg-surface-container-low text-primary"
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">
                    mic
                  </span>
                </button>
              </div>

              {/* Exact Stitch Smart Duplicate Detection Card (report_issue_duplicate.png) */}
              {duplicateAlert && (
                <section className="w-full bg-surface-container-lowest rounded-xl overflow-hidden shadow-md flex flex-col">
                  <div className="bg-tertiary-fixed text-on-tertiary-fixed px-4 py-2.5 flex items-center gap-2">
                    <span
                      className="material-symbols-outlined text-[20px] shrink-0"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                    >
                      radar
                    </span>
                    <p className="text-xs font-semibold leading-snug">
                      An issue like this has already been reported nearby!
                    </p>
                  </div>

                  <div className="p-4 flex flex-col gap-3">
                    <div className="flex items-start gap-3">
                      <img
                        src={duplicateAlert.thumbnailUrl}
                        alt={duplicateAlert.semanticIssueId}
                        className="w-20 h-20 rounded-lg object-cover shrink-0 bg-surface-container"
                      />
                      <div className="flex flex-col gap-1 min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-secondary">
                            {duplicateAlert.semanticIssueId}
                          </span>
                          <span className="bg-error-container text-on-error-container text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0">
                            Status: {duplicateAlert.status}
                          </span>
                        </div>
                        <h3 className="font-heading text-sm font-semibold text-on-surface truncate">
                          {duplicateAlert.reportedAddress}
                        </h3>
                        <div className="flex items-center gap-3 text-on-surface-variant text-xs flex-wrap">
                          <span className="flex items-center gap-1">
                            <span className="material-symbols-outlined text-[15px]">
                              near_me
                            </span>
                            {duplicateAlert.distanceMeters}m from your pin
                          </span>
                          <span className="flex items-center gap-1">
                            <span className="material-symbols-outlined text-[15px]">
                              thumb_up
                            </span>
                            {duplicateAlert.supportCount + (supportedDup ? 1 : 0)}{" "}
                            Supporters
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <button
                        type="button"
                        disabled={submitting || supportedDup}
                        onClick={handleSupportExistingDuplicate}
                        className={`w-full min-h-[48px] rounded-lg font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-all ${
                          supportedDup
                            ? "bg-secondary-container text-on-secondary-container"
                            : "bg-secondary text-on-secondary"
                        }`}
                      >
                        <span className="material-symbols-outlined text-[20px]">
                          {supportedDup ? "check_circle" : "arrow_upward"}
                        </span>
                        <span>
                          {supportedDup
                            ? "Supported (+1 Added)"
                            : "+1 Support This Issue"}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={submitting}
                        onClick={handleAttachEvidenceToDuplicate}
                        className="w-full min-h-[48px] bg-surface-container-low text-primary font-semibold text-sm rounded-lg flex items-center justify-center gap-2"
                      >
                        <span className="material-symbols-outlined text-[20px]">
                          add_photo_alternate
                        </span>
                        <span>Add Supporting Evidence</span>
                      </button>
                    </div>

                    <div className="flex justify-center pt-1">
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleSubmitFinalIssue(true)}
                        className="text-xs font-semibold text-on-surface-variant underline underline-offset-4 py-1 hover:text-primary"
                      >
                        Report as a Different Issue
                      </button>
                    </div>
                  </div>
                </section>
              )}

              {rejectionError && (
                <div className="p-3 rounded-xl bg-error-container text-on-error-container text-xs font-semibold">
                  {rejectionError}
                </div>
              )}

              {!duplicateAlert && (
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      stopCamera();
                      onClose();
                    }}
                    className="w-1/3 min-h-[48px] rounded-xl bg-surface-container-high hover:bg-surface-container text-on-surface font-semibold text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleSubmitFinalIssue(false)}
                    className="flex-1 min-h-[48px] rounded-xl bg-secondary hover:bg-on-secondary-fixed-variant disabled:opacity-50 text-on-secondary font-semibold text-sm shadow-sm"
                  >
                    {submitting ? "Posting Issue..." : "Post Issue"}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* STEP 4: INSTANT CONFIRMATION TICKET PASS */}
          {step === 4 && createdIssue && (
            <div className="space-y-4">
              <div className="bg-secondary text-on-secondary rounded-2xl p-5 shadow-float space-y-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="px-3 py-1 rounded-full bg-white/15 font-semibold">
                    ✓ Issue Registered Live
                  </span>
                  <span className="font-mono">{createdIssue.hierarchyType}</span>
                </div>

                <div>
                  <span className="text-[11px] uppercase tracking-wider text-secondary-fixed">
                    Semantic Logical Issue ID
                  </span>
                  <div className="font-mono text-2xl font-bold tracking-wider mt-1 tabular-nums">
                    {createdIssue.semanticIssueId}
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {[
                      { label: "DIST", val: semanticParts[0] },
                      { label: "OFFICE", val: semanticParts[1] },
                      { label: "DEPT", val: semanticParts[2] },
                      { label: "YEAR", val: semanticParts[3] },
                      { label: "SEQ", val: semanticParts[4] },
                    ].map((seg) => (
                      <span
                        key={seg.label}
                        className="px-2 py-0.5 rounded bg-on-secondary-fixed-variant font-mono text-[10px]"
                      >
                        {seg.label}: <strong>{seg.val}</strong>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="bg-white/10 rounded-xl p-3.5 text-xs space-y-1.5">
                  <div className="font-bold">
                    Simultaneous Dual-Head Alert Dispatched:
                  </div>
                  {(
                    createdIssue.notificationsDispatchedTo || [
                      `Department Head (${createdIssue.category})`,
                      `Office Head (${createdIssue.responsibleOffice})`,
                    ]
                  ).map((target) => (
                    <div key={target} className="flex items-center gap-2">
                      <span>✓</span>
                      <span>{target}</span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between text-xs text-secondary-fixed">
                  <span>⏱️ AI SLA: {createdIssue.aiEstimatedHours} Hours</span>
                  <span>📱 SMS Confirmation Sent</span>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full min-h-[48px] rounded-xl bg-primary hover:bg-primary-container text-on-primary font-semibold text-sm"
              >
                {t("doneReturnMap")}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
