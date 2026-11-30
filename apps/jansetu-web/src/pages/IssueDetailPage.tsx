import React, { useCallback, useEffect, useState } from "react";
import L from "leaflet";
import { MapContainer, TileLayer, useMap } from "react-leaflet";
import { useNavigate, useParams } from "react-router-dom";
import { extractApiError } from "../config/apiClient";
import { CIVIC_CATEGORIES, RED_FLAG_REASONS } from "../constants/categories";
import { haversineMeters } from "../hooks/useGeolocation";
import { fetchIssueDetails, supportCivicIssue } from "../services/issueApi";
import { raiseRedFlag } from "../services/workforceApi";
import type { AuthUser, IssueDetail, Locale } from "../types/api";
import { StitchHeader } from "../components/common/BrandHeader";
import { SeverityBadge, StatusBadge } from "../components/common/StatusBadge";

interface IssueDetailPageProps {
  locale: Locale;
  onLocaleChange: (loc: Locale) => void;
  user: AuthUser | null;
  userLat: number;
  userLng: number;
  onOpenAuth: (reason?: string, tab?: "CITIZEN" | "OFFICER") => void;
  onOpenAddEvidence: (semanticId: string) => void;
  onOpenOfficerProofCapture: (
    onReady: (mediaTrackingId: string, previewUrl: string) => void
  ) => void;
  onDataChanged: () => void;
  onApiError: (msg: string, code?: string, corrId?: string) => void;
}

const MiniMapPin: React.FC<{ lat: number; lng: number }> = ({ lat, lng }) => {
  const map = useMap();
  useEffect(() => {
    const icon = L.divIcon({
      html: `<div style="width:32px;height:32px;border-radius:9999px;background:#ba1a1a;color:#fff;border:2px solid #fff;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(0,0,0,0.3);"><span class="material-symbols-outlined" style="font-size:18px;font-variation-settings:'FILL' 1;">location_on</span></div>`,
      className: "jansetu-pin-icon",
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    });
    const m = L.marker([lat, lng], { icon, interactive: false }).addTo(map);
    return () => {
      map.removeLayer(m);
    };
  }, [map, lat, lng]);
  return null;
};

export const IssueDetailPage: React.FC<IssueDetailPageProps> = ({
  locale,
  onLocaleChange,
  user,
  userLat,
  userLng,
  onOpenAuth,
  onOpenAddEvidence,
  onOpenOfficerProofCapture,
  onDataChanged,
  onApiError,
}) => {
  const { semanticId = "MUM-KW-RD-2026-0042" } = useParams<{
    semanticId: string;
  }>();
  const navigate = useNavigate();

  const [issue, setIssue] = useState<IssueDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [supporting, setSupporting] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  // Stitch officer_red_flag_workflow.png State A Modal
  const [showRedFlagModal, setShowRedFlagModal] = useState(false);
  const [flagReason, setFlagReason] = useState<string>(RED_FLAG_REASONS[0].code);
  const [flagNote, setFlagNote] = useState("");
  const [flagMediaId, setFlagMediaId] = useState<string | null>(null);
  const [flagPreviewUrl, setFlagPreviewUrl] = useState<string | null>(null);
  const [flagSubmitting, setFlagSubmitting] = useState(false);

  const loadIssue = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchIssueDetails(semanticId);
      setIssue(data);
    } catch (err) {
      const parsed = extractApiError(err);
      onApiError(parsed.message, parsed.code, parsed.correlationId);
    } finally {
      setLoading(false);
    }
  }, [semanticId, onApiError]);

  useEffect(() => {
    loadIssue();
  }, [loadIssue]);

  const isAssignedDeptOfficer =
    Boolean(user) &&
    user?.role !== "CITIZEN" &&
    (user?.role === "ADMIN" ||
      user?.role === "OFFICE_HEAD" ||
      user?.departmentCode === issue?.departmentCode);

  const handleSupport = async () => {
    if (!issue) return;
    if (!user) {
      onOpenAuth("Verify your +91 mobile number to +1 Support this issue.");
      return;
    }
    setSupporting(true);
    try {
      const res = await supportCivicIssue(issue.semanticIssueId);
      setIssue((prev) =>
        prev
          ? {
              ...prev,
              supportCount: res.updatedSupportCount,
              hasCurrentUserSupported: true,
              severity: res.isPriorityBumped ? "CRITICAL" : prev.severity,
            }
          : prev
      );
      onDataChanged();
    } catch (err) {
      const parsed = extractApiError(err);
      onApiError(parsed.message, parsed.code, parsed.correlationId);
    } finally {
      setSupporting(false);
    }
  };

  const handleShare = () => {
    const shareUrl = `${window.location.origin}/issue/${semanticId}`;
    navigator.clipboard?.writeText(shareUrl).catch(() => undefined);
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 1800);
  };

  const handleFlagButtonClick = () => {
    if (!user || user.role === "CITIZEN") {
      onOpenAuth(
        "Officer credentials required: only verified assigned-department officers can raise a Red Flag (FR-4.4.1).",
        "OFFICER"
      );
      return;
    }
    if (!isAssignedDeptOfficer) {
      onApiError(
        "Cross-department red flagging is blocked for this issue.",
        "CROSS_DEPARTMENT_FORBIDDEN"
      );
      return;
    }
    setShowRedFlagModal(true);
  };

  const handleSubmitRedFlag = async () => {
    if (!issue || !flagMediaId) return;
    setFlagSubmitting(true);
    try {
      await raiseRedFlag({
        semanticIssueId: issue.semanticIssueId,
        reasonCode: flagReason,
        explanation:
          flagNote.trim() ||
          "Inspected physical site; no municipal asset defect exists.",
        onSiteProofMediaTrackingId: flagMediaId,
        officerLatitude: userLat,
        officerLongitude: userLng,
      });
      await loadIssue();
      setShowRedFlagModal(false);
      onDataChanged();
    } catch (err) {
      const parsed = extractApiError(err);
      onApiError(parsed.message, parsed.code, parsed.correlationId);
    } finally {
      setFlagSubmitting(false);
    }
  };

  const officerDistance = issue
    ? Math.round(haversineMeters(userLat, userLng, issue.latitude, issue.longitude))
    : 0;

  const lifecycleSteps = issue
    ? [
        {
          label: "Reported",
          detail: `${new Date(issue.createdAt).toLocaleDateString()} · Citizen live camera`,
          done: true,
        },
        {
          label: "AI Analysed",
          detail: `Confidence ${Math.round(issue.aiConfidenceScore * 100)}% · AI Target ${issue.aiEstimatedHours}h`,
          done: true,
        },
        {
          label: `Routed to ${issue.responsibleOffice}`,
          detail: `${issue.hierarchyType} · ${issue.resolutionSource}`,
          done: true,
        },
        {
          label: issue.viewedAt ? "Viewed by Heads" : "Acknowledged (Pending)",
          detail: issue.viewedAt
            ? "24h unviewed escalation timer cleared"
            : "Awaiting Department / Office Head sign-off",
          done: Boolean(issue.viewedAt),
          active: !issue.viewedAt && issue.status === "REPORTED",
        },
        {
          label: "Work Assigned / In Progress",
          detail: issue.delegatedToName
            ? `Delegated to ${issue.delegatedToName}`
            : "Pending JE assignment",
          done:
            issue.status === "WORK_IN_PROGRESS" ||
            issue.status === "PENDING_CITIZEN_VOTE" ||
            issue.status === "CLOSED",
          active: issue.status === "WORK_ASSIGNED" || issue.status === "WORK_IN_PROGRESS",
        },
        {
          label: "Resolution Submitted",
          detail: issue.afterMedia
            ? `Geofenced ${issue.afterMedia.geofenceDistanceMeters ?? 1.2}m proof uploaded`
            : "Awaiting ≤30m geofenced After media",
          done: Boolean(issue.afterMedia),
        },
        {
          label: "Citizen Verification (>30% Vote)",
          detail: issue.voting
            ? `${issue.voting.currentApprovalRate}% approval (${issue.voting.votesYes} Yes / ${issue.voting.votesNo} No)`
            : "48h Democratic ballot opens after repair",
          done: issue.status === "CLOSED",
          active: issue.status === "PENDING_CITIZEN_VOTE",
        },
        {
          label: "Resolved & Closed",
          detail: "Removed permanently from active map",
          done: issue.status === "CLOSED",
        },
      ]
    : [];

  const completedSteps = lifecycleSteps.filter((s) => s.done).length;

  return (
    <div className="bg-surface text-on-surface min-h-screen flex flex-col">
      {/* Stitch Stack Header (matching issue_details.jpg & officer_red_flag_workflow.png) */}
      <StitchHeader
        variant="stack"
        title="Issue Details"
        locale={locale}
        onLocaleChange={onLocaleChange}
        user={user}
        onBack={() => navigate("/")}
        onOpenAuth={() => onOpenAuth()}
        rightSlot={
          issue && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleShare}
                title="Copy tracking URL"
                className="w-8 h-8 rounded-full bg-surface-container-lowest border border-outline-variant/50 flex items-center justify-center text-on-surface-variant hover:text-primary"
              >
                <span className="material-symbols-outlined text-[17px]">
                  {copiedShare ? "check" : "share"}
                </span>
              </button>

              {issue.status === "RED_FLAGGED" ? (
                <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-fraud-crimson text-white shadow-sm text-xs font-bold animate-pulse">
                  <span>🚩</span>
                  <span>Flagged</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleFlagButtonClick}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container-low border border-error/20 hover:bg-error-container/50 text-xs font-semibold text-on-surface-variant"
                >
                  <span className="material-symbols-outlined text-[15px] text-error/75">
                    flag
                  </span>
                  <span className="text-[11px]">Flag</span>
                </button>
              )}
            </div>
          )
        }
      />

      <main className="w-full max-w-2xl mx-auto px-4 pt-20 pb-28 space-y-4">
        {loading || !issue ? (
          <div className="space-y-4 animate-pulse">
            <div className="h-56 rounded-xl bg-surface-container" />
            <div className="h-32 rounded-xl bg-surface-container" />
            <div className="h-44 rounded-xl bg-surface-container" />
          </div>
        ) : (
          <>
            {/* Top Complaint Photograph / Video & Status Overlay (Stitch issue_details.jpg) */}
            <div className="relative w-full h-56 sm:h-64 rounded-xl overflow-hidden shadow-md bg-surface-container">
              {issue.beforeMedia.type === "VIDEO" ? (
                <video
                  src={issue.beforeMedia.url}
                  poster={issue.beforeMedia.thumbnail}
                  controls
                  className="w-full h-full object-cover"
                />
              ) : (
                <img
                  src={issue.beforeMedia.url}
                  alt={issue.subcategory}
                  className="w-full h-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-primary/85 via-primary/20 to-transparent pointer-events-none" />

              <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
                <StatusBadge status={issue.status} />
                <SeverityBadge severity={issue.severity} />
              </div>

              <div className="absolute bottom-3 left-3 right-3">
                <span className="font-mono text-[11px] font-semibold text-primary-fixed uppercase tracking-wider">
                  {issue.semanticIssueId} · Reported{" "}
                  {new Date(issue.createdAt).toLocaleDateString()}
                </span>
                <h2 className="font-heading text-xl font-bold text-on-primary line-clamp-2 leading-tight mt-0.5">
                  {issue.subcategory} — {issue.reportedAddress}
                </h2>
              </div>
            </div>

            {/* State B Crimson Red Flag Banner (Stitch officer_red_flag_workflow.png) */}
            {issue.status === "RED_FLAGGED" && (
              <div className="rounded-xl bg-gradient-to-r from-fraud-crimson to-fraud-crimson-dark p-3.5 text-white shadow-sm flex items-center gap-3">
                <span className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[18px]">
                    warning
                  </span>
                </span>
                <div className="text-xs leading-snug">
                  <p className="font-bold">
                    🚩 Marked as Suspected Fake by Department — Under Admin Review
                  </p>
                  {issue.redFlag && (
                    <p className="text-rose-100 mt-0.5">
                      {issue.redFlag.flaggedByOfficerName}: {issue.redFlag.explanation}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* DLP Recurrence & Tier-4 X Escalation Badges */}
            {issue.dlpFlagged && (
              <div className="rounded-xl bg-tertiary-fixed px-3.5 py-2.5 text-on-tertiary-fixed text-xs font-semibold flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px]">
                  replay
                </span>
                <span>
                  Reopened Recurring Defect (Previous repair{" "}
                  <strong className="font-mono">{issue.previousClosedId}</strong> — DLP Flagged)
                </span>
              </div>
            )}

            {issue.socialMediaPostUrl && (
              <a
                href={issue.socialMediaPostUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-colors"
              >
                <span>Tier-4 Publicly Escalated on X / Twitter</span>
                <span className="text-primary-fixed font-bold">View Post</span>
              </a>
            )}

            {/* Category & Routed Department Tags */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1.5 rounded-lg bg-surface-container-high text-on-surface text-xs font-semibold">
                {CIVIC_CATEGORIES[issue.departmentCode].fullName}
              </span>

              <span className="px-3 py-1.5 rounded-lg bg-secondary-container text-on-secondary-container text-xs font-semibold">
                {issue.responsibleOffice}
              </span>

              <span className="px-3 py-1.5 rounded-lg bg-tertiary-fixed text-on-tertiary-fixed text-xs font-semibold">
                Target SLA: {issue.aiEstimatedHours} Hours
              </span>
            </div>

            {/* Location Mini-Map Preview Card (Exact Stitch layout) */}
            <div className="w-full rounded-xl bg-surface-container-lowest shadow-card overflow-hidden flex flex-col">
              <div className="w-full h-36 relative">
                <MapContainer
                  center={[issue.latitude, issue.longitude]}
                  zoom={16}
                  zoomControl={false}
                  dragging={false}
                  scrollWheelZoom={false}
                  className="w-full h-full"
                >
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  <MiniMapPin lat={issue.latitude} lng={issue.longitude} />
                </MapContainer>
              </div>
              <div className="p-4 flex items-center justify-between gap-3 bg-surface-container-lowest">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-surface-container-low flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[20px] text-primary">
                      my_location
                    </span>
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="font-mono text-xs font-semibold text-on-surface truncate tabular-nums">
                      {issue.latitude.toFixed(4)}° N,{" "}
                      {issue.longitude.toFixed(4)}° E
                    </span>
                    <span className="text-xs text-on-surface-variant truncate">
                      {issue.reportedAddress}
                    </span>
                  </div>
                </div>
                <a
                  href={`https://maps.google.com/?q=${issue.latitude},${issue.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-2 rounded-lg bg-surface-container-low text-primary text-xs font-semibold shrink-0 hover:bg-surface-container transition-colors"
                >
                  Directions
                </a>
              </div>
            </div>

            {/* Prominent Community Participation Card (Exact Stitch layout) */}
            <div className="w-full rounded-xl bg-surface-container-lowest shadow-md p-4 flex flex-col gap-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-heading text-base font-semibold text-on-surface">
                    Community Support
                  </h3>
                  <p className="text-xs text-on-surface-variant">
                    Higher support prioritizes ward dispatch
                  </p>
                </div>
                <div className="w-10 h-10 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center">
                  <span
                    className="material-symbols-outlined text-[20px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    groups
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={supporting || issue.hasCurrentUserSupported}
                onClick={handleSupport}
                className={`w-full min-h-[48px] px-4 py-3 rounded-lg font-semibold text-sm shadow-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-all ${
                  issue.hasCurrentUserSupported
                    ? "bg-secondary-container text-on-secondary-container"
                    : "bg-secondary text-on-secondary hover:bg-on-secondary-fixed-variant"
                }`}
              >
                <span className="material-symbols-outlined text-[20px]">
                  thumb_up
                </span>
                <span>
                  {issue.hasCurrentUserSupported
                    ? `Supported (+1) • ${issue.supportCount}`
                    : "+1 Support This Issue"}
                </span>
              </button>

              <div className="grid grid-cols-3 gap-2">
                <div className="p-2.5 rounded-lg bg-surface-container-low flex flex-col items-center text-center">
                  <span className="font-heading text-lg font-bold text-primary tabular-nums">
                    {issue.supportCount}
                  </span>
                  <span className="text-[11px] font-medium text-on-surface-variant">
                    Unique Supporters
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-surface-container-low flex flex-col items-center text-center">
                  <span className="font-heading text-lg font-bold text-primary tabular-nums">
                    {issue.evidenceCount}
                  </span>
                  <span className="text-[11px] font-medium text-on-surface-variant">
                    Evidence Clips
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-surface-container-low flex flex-col items-center text-center">
                  <span className="font-heading text-lg font-bold text-primary tabular-nums">
                    {issue.mergedDuplicatesCount}
                  </span>
                  <span className="text-[11px] font-medium text-on-surface-variant">
                    Consolidated
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!user) {
                      onOpenAuth(
                        "Verify your +91 mobile number to attach live camera evidence."
                      );
                      return;
                    }
                    onOpenAddEvidence(issue.semanticIssueId);
                  }}
                  className="min-h-[44px] px-2 rounded-lg bg-surface-container-low text-primary text-xs font-semibold flex items-center justify-center gap-1 hover:bg-surface-container"
                >
                  <span className="material-symbols-outlined text-[16px]">
                    add_a_photo
                  </span>
                  <span>Evidence</span>
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  className="min-h-[44px] px-2 rounded-lg bg-surface-container-low text-primary text-xs font-semibold flex items-center justify-center gap-1 hover:bg-surface-container"
                >
                  <span className="material-symbols-outlined text-[16px]">
                    share
                  </span>
                  <span>{copiedShare ? "Copied" : "Share"}</span>
                </button>
                <button
                  type="button"
                  onClick={handleFlagButtonClick}
                  className="min-h-[44px] px-2 rounded-lg bg-surface-container-low text-error text-xs font-semibold flex items-center justify-center gap-1 hover:bg-error-container/50"
                >
                  <span className="material-symbols-outlined text-[16px] text-error">
                    flag
                  </span>
                  <span>Flag</span>
                </button>
              </div>
            </div>

            {/* Vertical 8-Step Resolution Timeline (Exact Stitch layout, Zero Citizen PII) */}
            <div className="w-full rounded-xl bg-surface-container-lowest shadow-sm p-4 flex flex-col gap-3.5">
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-base font-semibold text-on-surface">
                  Resolution Timeline
                </h3>
                <span className="px-2.5 py-1 rounded-full bg-surface-container-low text-on-surface-variant text-[11px] font-semibold">
                  Step {completedSteps} of {lifecycleSteps.length}
                </span>
              </div>

              <div className="flex flex-col">
                {lifecycleSteps.map((st, idx) => (
                  <div key={st.label} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      {st.done ? (
                        <div className="w-6 h-6 rounded-full bg-secondary text-on-secondary flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-[14px]">
                            check
                          </span>
                        </div>
                      ) : st.active ? (
                        <div className="w-6 h-6 rounded-full bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-center shrink-0">
                          <span className="w-2.5 h-2.5 rounded-full bg-on-tertiary-fixed animate-pulse" />
                        </div>
                      ) : (
                        <div className="w-6 h-6 rounded-full bg-surface-container text-on-surface-variant flex items-center justify-center shrink-0 text-[11px] font-semibold">
                          {idx + 1}
                        </div>
                      )}
                      {idx < lifecycleSteps.length - 1 && (
                        <div
                          className={`w-0.5 h-7 ${
                            st.done ? "bg-secondary" : "bg-surface-container-high"
                          }`}
                        />
                      )}
                    </div>
                    <div className="pb-2 min-w-0">
                      <div
                        className={`text-sm font-semibold ${
                          st.active
                            ? "text-on-tertiary-fixed"
                            : st.done
                            ? "text-on-surface"
                            : "text-on-surface-variant"
                        }`}
                      >
                        {st.label}
                      </div>
                      <div className="text-xs text-on-surface-variant">
                        {st.detail}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {Array.isArray(issue.timeline) && issue.timeline.length > 0 && (
                <div className="pt-3 mt-1 border-t border-outline-variant/25 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
                      Full Workflow Chain
                    </span>
                    <span className="text-[11px] font-medium text-on-surface-variant">
                      {issue.timeline.length} event{issue.timeline.length === 1 ? "" : "s"}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {issue.timeline.map((ev, i) => (
                      <div
                        key={`${ev.timestamp}-${i}`}
                        className="flex items-start gap-2.5 rounded-lg bg-surface-container-low/70 px-3 py-2 text-xs"
                      >
                        <span className="w-5 h-5 rounded-full bg-secondary/15 text-secondary font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                          {i + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-1">
                            <span className="font-semibold text-on-surface">
                              {ev.status.replace(/_/g, " ")}
                            </span>
                            <span className="text-[11px] text-on-surface-variant">
                              {new Date(ev.timestamp).toLocaleString()}
                            </span>
                          </div>
                          <div className="text-[11px] text-on-surface-variant">
                            {ev.actor}
                            {ev.note ? ` — ${ev.note}` : ""}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Compact Before / After Resolution Preview Card (Exact Stitch issue_details_with_flag + Vote CTA) */}
            <div className="w-full rounded-xl bg-surface-container-low p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[18px] text-secondary">
                    compare
                  </span>
                  <span className="font-semibold text-sm text-on-surface">
                    Before / After Resolution
                  </span>
                </div>
                <span className="text-[11px] font-medium text-on-surface-variant">
                  Citizen Verification
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="relative h-28 rounded-lg overflow-hidden bg-surface-container">
                  <img
                    src={issue.beforeMedia.thumbnail}
                    alt="Before repair"
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded bg-primary/80 text-on-primary text-[11px] font-semibold">
                    Before
                  </span>
                </div>

                {issue.afterMedia ? (
                  <div className="relative h-28 rounded-lg overflow-hidden bg-surface-container">
                    <img
                      src={issue.afterMedia.thumbnail}
                      alt="After repair"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded bg-secondary/90 text-on-secondary text-[11px] font-semibold">
                      After ({issue.afterMedia.geofenceDistanceMeters ?? 1.2}m)
                    </span>
                  </div>
                ) : (
                  <div className="relative h-28 rounded-lg overflow-hidden bg-surface-container flex flex-col items-center justify-center text-center p-2">
                    <span className="material-symbols-outlined text-[24px] text-on-surface-variant mb-1">
                      hourglass_empty
                    </span>
                    <span className="text-[11px] font-medium text-on-surface-variant">
                      Awaiting Repair Photo
                    </span>
                  </div>
                )}
              </div>

              {issue.status === "PENDING_CITIZEN_VOTE" && (
                <button
                  type="button"
                  onClick={() => navigate(`/vote/${issue.semanticIssueId}`)}
                  className="w-full min-h-[48px] rounded-lg bg-secondary hover:bg-on-secondary-fixed-variant text-on-secondary text-sm font-bold flex items-center justify-center gap-2 shadow-sm"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    how_to_vote
                  </span>
                  <span>Verify Repair &amp; Vote Now</span>
                </button>
              )}
            </div>
          </>
        )}
      </main>

      {/* Stitch officer_red_flag_workflow.png State A Modal */}
      {showRedFlagModal && issue && (
        <div className="fixed inset-0 z-[70] bg-primary/60 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4">
          <div className="w-full max-w-[400px] bg-surface-container-lowest rounded-t-3xl sm:rounded-3xl p-5 border-2 border-rose-200 shadow-2xl space-y-3.5">
            <div className="w-12 h-1 bg-outline-variant rounded-full mx-auto" />
            <div className="flex items-start justify-between">
              <div>
                <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide bg-rose-100 text-rose-800 mb-1">
                  Officer Red Flag Action
                </span>
                <h4 className="font-heading text-base font-bold text-primary-container">
                  Flag as Not Real?
                </h4>
              </div>
              <span className="text-xs font-mono font-bold text-fraud-crimson bg-rose-50 px-2 py-1 rounded-lg border border-rose-100">
                {officerDistance}m / 50m GPS
              </span>
            </div>

            <div className="p-2.5 rounded-xl bg-surface-container-low text-xs text-on-surface-variant flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-amber-600 shrink-0">
                warning
              </span>
              <span>
                <strong>Department officers only:</strong> Must be physically
                within 50m of spot to verify.
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                Reason for Red Flag
              </label>
              <select
                value={flagReason}
                onChange={(e) => setFlagReason(e.target.value)}
                className="w-full min-h-[44px] bg-surface border border-outline-variant rounded-xl px-3 text-xs font-medium text-primary-container"
              >
                {RED_FLAG_REASONS.map((r) => (
                  <option key={r.code} value={r.code}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-on-surface mb-1">
                <span>Mandatory Live Site Proof</span>
                <span className="text-[10px] text-error font-bold uppercase">
                  Required
                </span>
              </div>
              {flagPreviewUrl ? (
                <img
                  src={flagPreviewUrl}
                  alt="Officer site proof"
                  className="w-full h-28 object-cover rounded-xl border border-secondary"
                />
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    onOpenOfficerProofCapture((trackingId, previewUrl) => {
                      setFlagMediaId(trackingId);
                      setFlagPreviewUrl(previewUrl);
                    })
                  }
                  className="w-full border-2 border-dashed border-rose-300 bg-rose-50/40 rounded-xl p-3 flex flex-col items-center justify-center text-center hover:bg-rose-50"
                >
                  <span className="text-xl mb-1">📷</span>
                  <span className="font-bold text-fraud-crimson text-xs">
                    Take Live Site Photo
                  </span>
                  <span className="text-[10px] text-on-surface-variant mt-0.5">
                    Geo-tagged with live timestamp (Gallery disabled)
                  </span>
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                Officer Note / Remarks
              </label>
              <input
                type="text"
                value={flagNote}
                onChange={(e) => setFlagNote(e.target.value)}
                placeholder="e.g. Visited MG Rd at 11:20 AM, asphalt intact"
                className="w-full min-h-[44px] bg-surface border border-outline-variant rounded-xl px-3 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setShowRedFlagModal(false)}
                className="min-h-[44px] rounded-xl border border-outline-variant text-on-surface text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!flagMediaId || flagSubmitting}
                onClick={handleSubmitRedFlag}
                className="min-h-[44px] rounded-xl bg-fraud-crimson hover:bg-fraud-crimson-dark disabled:opacity-40 text-white font-bold text-xs flex items-center justify-center gap-1.5"
              >
                <span>🚩</span>
                <span>
                  {flagSubmitting ? "Submitting..." : "Raise Red Flag"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
