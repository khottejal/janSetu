import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { extractApiError } from "../config/apiClient";
import { CIVIC_CATEGORIES, RED_FLAG_REASONS } from "../constants/categories";
import { haversineMeters } from "../hooks/useGeolocation";
import {
  delegateWorkOrder,
  fetchTeamOfficers,
  fetchWorkforceInbox,
  markWorkOrderViewed,
  raiseRedFlag,
  submitGeofencedResolution,
} from "../services/workforceApi";
import type {
  AuthUser,
  DepartmentCode,
  DeptAnalyticsData,
  TeamOfficer,
  WorkOrderItem,
} from "../types/api";
import { SemanticIdBadge, SeverityBadge, StatusBadge } from "../components/common/StatusBadge";

const LazyDeptAnalytics = React.lazy(() =>
  import("../components/dashboard/DeptAnalytics").then((m) => ({
    default: m.DeptAnalytics,
  }))
);

interface OfficerPortalPageProps {
  user: AuthUser | null;
  userLat: number;
  userLng: number;
  gpsAccuracy: number;
  onSimulateOfficerGps: (lat: number, lng: number, acc?: number) => void;
  onOpenOfficerLogin: () => void;
  onLogout: () => void;
  onOpenLiveCameraProof: (
    onReady: (mediaTrackingId: string, previewUrl: string) => void
  ) => void;
  onApiError: (msg: string, code?: string, corrId?: string) => void;
  onDataChanged: () => void;
}

export const OfficerPortalPage: React.FC<OfficerPortalPageProps> = ({
  user,
  userLat,
  userLng,
  gpsAccuracy,
  onSimulateOfficerGps,
  onOpenOfficerLogin,
  onLogout,
  onOpenLiveCameraProof,
  onApiError,
  onDataChanged,
}) => {
  const navigate = useNavigate();

  const [items, setItems] = useState<WorkOrderItem[]>([]);
  const [analytics, setAnalytics] = useState<DeptAnalyticsData | null>(null);
  const [team, setTeam] = useState<TeamOfficer[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusTab, setStatusTab] = useState<
    "ALL" | "UNVIEWED" | "WORK_ASSIGNED" | "REOPENED" | "RED_FLAGGED"
  >("ALL");
  const [selectedTicket, setSelectedTicket] = useState<WorkOrderItem | null>(
    null
  );

  const [assigneeId, setAssigneeId] = useState("");
  const [directive, setDirective] = useState("");
  const [delegating, setDelegating] = useState(false);

  const [afterMediaId, setAfterMediaId] = useState<string | null>(null);
  const [afterPreview, setAfterPreview] = useState<string | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState("");
  const [resolving, setResolving] = useState(false);

  const [showRedFlagBox, setShowRedFlagBox] = useState(false);
  const [redFlagReason, setRedFlagReason] = useState<string>(
    RED_FLAG_REASONS[0].code
  );
  const [redFlagMediaId, setRedFlagMediaId] = useState<string | null>(null);
  const [redFlagPreview, setRedFlagPreview] = useState<string | null>(null);
  const [redFlagNote, setRedFlagNote] = useState("");
  const [flagging, setFlagging] = useState(false);

  const [crossDeptBlockedMsg, setCrossDeptBlockedMsg] = useState<string | null>(
    null
  );

  const isAuthorizedOfficer =
    user &&
    (user.role === "DEPT_HEAD" ||
      user.role === "OFFICE_HEAD" ||
      user.role === "FIELD_JE" ||
      user.role === "ADMIN");

  const loadPortalData = useCallback(async () => {
    if (!isAuthorizedOfficer) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [inboxRes, teamRes] = await Promise.all([
        fetchWorkforceInbox(),
        fetchTeamOfficers(),
      ]);
      setItems(inboxRes.items);
      setAnalytics(inboxRes.analytics);
      setTeam(teamRes);
      if (teamRes[0] && !assigneeId) {
        setAssigneeId(teamRes[0].officerId);
      }
      setSelectedTicket((prev) =>
        prev
          ? inboxRes.items.find(
              (x) => x.semanticIssueId === prev.semanticIssueId
            ) ?? inboxRes.items[0] ?? null
          : inboxRes.items[0] ?? null
      );
    } catch (err) {
      const parsed = extractApiError(err);
      onApiError(parsed.message, parsed.code, parsed.correlationId);
    } finally {
      setLoading(false);
    }
  }, [isAuthorizedOfficer, assigneeId, onApiError]);

  useEffect(() => {
    loadPortalData();
  }, [loadPortalData]);

  const handleSelectTicket = async (ticket: WorkOrderItem) => {
    setSelectedTicket(ticket);
    setAfterMediaId(null);
    setAfterPreview(null);
    setRedFlagMediaId(null);
    setRedFlagPreview(null);
    setShowRedFlagBox(false);
    if (!ticket.viewedAt) {
      const viewedTs = await markWorkOrderViewed(ticket.semanticIssueId).catch(
        () => new Date().toISOString()
      );
      setItems((prev) =>
        prev.map((t) =>
          t.semanticIssueId === ticket.semanticIssueId
            ? { ...t, viewedAt: viewedTs }
            : t
        )
      );
      setSelectedTicket((prev) =>
        prev ? { ...prev, viewedAt: viewedTs } : null
      );
    }
  };

  const filteredTickets = useMemo(() => {
    return items.filter((t) => {
      if (statusTab === "UNVIEWED") return !t.viewedAt;
      if (statusTab === "WORK_ASSIGNED") {
        return t.status === "WORK_ASSIGNED" || t.status === "WORK_IN_PROGRESS";
      }
      if (statusTab === "REOPENED") return t.status === "REOPENED";
      if (statusTab === "RED_FLAGGED") return t.status === "RED_FLAGGED";
      return true;
    });
  }, [items, statusTab]);

  if (!isAuthorizedOfficer) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-surface-container-lowest rounded-3xl p-6 shadow-float text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-primary text-on-primary mx-auto flex items-center justify-center">
            <span className="material-symbols-outlined text-[28px]">lock</span>
          </div>
          <h1 className="font-heading text-xl font-bold text-primary">
            Officer &amp; Head Command Portal
          </h1>
          <p className="text-xs text-on-surface-variant leading-relaxed">
            Strictly protected by Amazon Cognito RBAC (`DEPT_HEAD`, `OFFICE_HEAD`,
            or `FIELD_JE`).
          </p>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={onOpenOfficerLogin}
              className="min-h-[48px] rounded-xl bg-secondary hover:bg-on-secondary-fixed-variant text-on-secondary font-semibold text-sm"
            >
              Sign In with Official Officer Credentials
            </button>
            <button
              type="button"
              onClick={() => navigate("/")}
              className="min-h-[44px] rounded-xl bg-surface-container-low text-xs font-semibold text-primary"
            >
              Return to Explore Map
            </button>
          </div>
        </div>
      </div>
    );
  }

  const partitionLabel =
    user.role === "DEPT_HEAD"
      ? `DEPT#${user.departmentCode}#${user.districtCode}`
      : user.role === "OFFICE_HEAD"
      ? `OFFICE#${user.officeId}`
      : `JE#${user.officerId}`;

  const officerDistanceMeters = selectedTicket
    ? Math.round(
        haversineMeters(
          userLat,
          userLng,
          selectedTicket.latitude,
          selectedTicket.longitude
        ) * 10
      ) / 10
    : 9999;

  const isGeofenceUnlocked =
    Boolean(selectedTicket) &&
    gpsAccuracy <= 50 &&
    officerDistanceMeters <= 30;

  const handleTestCrossDeptIsolation = async () => {
    const otherDept: DepartmentCode =
      user.departmentCode === "RD" ? "WS" : "RD";
    try {
      await fetchWorkforceInbox({ requestedDepartmentCode: otherDept });
    } catch (err) {
      const parsed = extractApiError(err);
      setCrossDeptBlockedMsg(
        `403 ${parsed.code || "CROSS_DEPARTMENT_FORBIDDEN"}: ${parsed.message}`
      );
    }
  };

  const handleDelegate = async () => {
    if (!selectedTicket || !assigneeId) return;
    setDelegating(true);
    try {
      await delegateWorkOrder({
        semanticIssueId: selectedTicket.semanticIssueId,
        assigneeOfficerId: assigneeId,
        internalDirective:
          directive.trim() || "Deploy ground patch crew within SLA window.",
      });
      setDirective("");
      await loadPortalData();
      onDataChanged();
    } catch (err) {
      const parsed = extractApiError(err);
      onApiError(parsed.message, parsed.code, parsed.correlationId);
    } finally {
      setDelegating(false);
    }
  };

  const handleSubmitResolution = async () => {
    if (!selectedTicket || !afterMediaId) return;
    setResolving(true);
    try {
      await submitGeofencedResolution({
        semanticIssueId: selectedTicket.semanticIssueId,
        mediaTrackingId: afterMediaId,
        officerLatitude: userLat,
        officerLongitude: userLng,
        resolutionNotes:
          resolutionNotes.trim() ||
          "Physical repair completed and verified via live geofenced camera.",
      });
      setResolutionNotes("");
      setAfterMediaId(null);
      setAfterPreview(null);
      await loadPortalData();
      onDataChanged();
    } catch (err) {
      const parsed = extractApiError(err);
      onApiError(parsed.message, parsed.code, parsed.correlationId);
    } finally {
      setResolving(false);
    }
  };

  const handleRaiseRedFlag = async () => {
    if (!selectedTicket || !redFlagMediaId) return;
    setFlagging(true);
    try {
      await raiseRedFlag({
        semanticIssueId: selectedTicket.semanticIssueId,
        reasonCode: redFlagReason,
        explanation:
          redFlagNote.trim() ||
          "Site inspected physically; no municipal defect exists.",
        onSiteProofMediaTrackingId: redFlagMediaId,
        officerLatitude: userLat,
        officerLongitude: userLng,
      });
      setShowRedFlagBox(false);
      await loadPortalData();
      onDataChanged();
    } catch (err) {
      const parsed = extractApiError(err);
      onApiError(parsed.message, parsed.code, parsed.correlationId);
    } finally {
      setFlagging(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface pb-16">
      <header className="sticky top-0 z-30 bg-primary text-on-primary px-4 py-3 shadow-md">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate("/")}
              aria-label="Back to map"
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
            >
              <span className="material-symbols-outlined">arrow_back</span>
            </button>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-heading text-base font-bold">
                  {user.name}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-fixed font-mono text-[10px] font-bold">
                  {user.role} • {partitionLabel}
                </span>
              </div>
              <p className="text-xs text-primary-fixed">
                {user.designation} •{" "}
                {user.departmentCode
                  ? CIVIC_CATEGORIES[user.departmentCode].fullName
                  : "All Ward Departments"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {user.role === "DEPT_HEAD" && (
              <button
                type="button"
                onClick={handleTestCrossDeptIsolation}
                className="px-3 py-1.5 rounded-xl bg-primary-container hover:bg-white/15 border border-white/15 text-xs font-semibold"
              >
                Verify 403 Isolation
              </button>
            )}
            <button
              type="button"
              onClick={onLogout}
              className="px-3 py-1.5 rounded-xl bg-error text-on-error text-xs font-semibold"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 space-y-5">
        {crossDeptBlockedMsg && (
          <div className="rounded-xl bg-error-container p-3.5 flex items-center justify-between gap-2 text-xs font-bold text-on-error-container">
            <span>🔒 {crossDeptBlockedMsg}</span>
            <button
              type="button"
              onClick={() => setCrossDeptBlockedMsg(null)}
              className="underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {analytics && (
          <Suspense
            fallback={
              <div className="h-44 rounded-xl bg-surface-container animate-pulse" />
            }
          >
            <LazyDeptAnalytics
              analytics={analytics}
              departmentLabel={
                user.departmentCode
                  ? CIVIC_CATEGORIES[user.departmentCode].shortName
                  : "Ward"
              }
            />
          </Suspense>
        )}

        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Inbox */}
          <div className="lg:col-span-5 bg-surface-container-lowest rounded-xl shadow-sm p-4 space-y-3">
            <h2 className="font-heading text-base font-semibold text-on-surface">
              Work Order Inbox ({filteredTickets.length})
            </h2>

            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {(
                [
                  { id: "ALL", label: "All Active" },
                  { id: "UNVIEWED", label: "Unviewed ⚠️" },
                  { id: "WORK_ASSIGNED", label: "Assigned" },
                  { id: "REOPENED", label: "Reopened 🔴" },
                  { id: "RED_FLAGGED", label: "Red Flagged 🚩" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusTab(tab.id)}
                  className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold ${
                    statusTab === tab.id
                      ? "bg-primary text-on-primary"
                      : "bg-surface-container-low text-on-surface-variant"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="space-y-2 animate-pulse">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-24 rounded-xl bg-surface-container" />
                ))}
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
                {filteredTickets.map((ticket) => {
                  const selected =
                    selectedTicket?.semanticIssueId === ticket.semanticIssueId;
                  return (
                    <button
                      key={ticket.semanticIssueId}
                      type="button"
                      onClick={() => handleSelectTicket(ticket)}
                      className={`w-full text-left p-3 rounded-xl border transition-all space-y-1.5 ${
                        selected
                          ? "bg-surface-container-low border-secondary shadow-sm"
                          : "bg-surface-container-lowest border-outline-variant/40"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-primary">
                          {ticket.semanticIssueId}
                        </span>
                        <StatusBadge status={ticket.status} compact />
                      </div>
                      <div className="text-xs font-semibold text-on-surface truncate">
                        {ticket.subcategory}
                      </div>
                      <div className="text-[11px] text-on-surface-variant truncate">
                        {ticket.reportedAddress}
                      </div>
                      <div className="flex items-center justify-between text-[10px] pt-1">
                        {!ticket.viewedAt ? (
                          <span className="px-2 py-0.5 rounded bg-tertiary-fixed text-on-tertiary-fixed font-bold">
                            ⚠️ Unviewed — 24h auto-tweet timer active
                          </span>
                        ) : (
                          <span className="text-secondary font-semibold">
                            ✓ viewedAt logged
                          </span>
                        )}
                        <span className="font-mono text-on-surface-variant">
                          👍 {ticket.supportCount}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Ticket Inspector, Delegation & 30m Geofence */}
          <div className="lg:col-span-7 bg-surface-container-lowest rounded-xl shadow-sm p-4 sm:p-5 space-y-4">
            {!selectedTicket ? (
              <div className="h-64 flex items-center justify-center text-sm text-on-surface-variant">
                Select a ticket from the inbox.
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-surface-container">
                  <div className="flex items-center gap-2 flex-wrap">
                    <SemanticIdBadge
                      semanticId={selectedTicket.semanticIssueId}
                    />
                    <StatusBadge status={selectedTicket.status} />
                    <SeverityBadge severity={selectedTicket.severity} />
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-secondary-container text-on-secondary-container text-[11px] font-semibold">
                    ✓ viewedAt Recorded
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <img
                    src={selectedTicket.beforeMedia.url}
                    alt={selectedTicket.subcategory}
                    className="w-full h-44 object-cover rounded-xl bg-surface-container"
                  />
                  <div className="space-y-2 text-xs">
                    <h3 className="font-heading text-base font-bold text-on-surface">
                      {selectedTicket.subcategory}
                    </h3>
                    <p className="text-on-surface-variant">
                      {selectedTicket.reportedAddress}
                    </p>
                    <p className="font-mono text-[11px] text-on-surface-variant">
                      {selectedTicket.latitude.toFixed(6)},{" "}
                      {selectedTicket.longitude.toFixed(6)}
                    </p>
                    <p className="text-on-tertiary-fixed-variant font-bold">
                      ⏱️ AI SLA Target: {selectedTicket.aiEstimatedHours} Hours
                    </p>
                    {selectedTicket.delegatedToName && (
                      <p className="text-secondary font-bold">
                        Assigned: {selectedTicket.delegatedToName}
                      </p>
                    )}
                  </div>
                </div>

                {(user.role === "DEPT_HEAD" || user.role === "OFFICE_HEAD") && (
                  <div className="p-4 rounded-xl bg-surface-container-low space-y-2.5">
                    <h4 className="font-heading text-sm font-semibold text-primary">
                      Delegate Work Order to Field Junior Engineer
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <select
                        value={assigneeId}
                        onChange={(e) => setAssigneeId(e.target.value)}
                        className="min-h-[44px] px-3 rounded-lg border border-outline-variant bg-surface-container-lowest text-xs font-semibold"
                      >
                        {team.map((je) => (
                          <option key={je.officerId} value={je.officerId}>
                            {je.name} ({je.departmentCode} •{" "}
                            {je.activeAssignedCount} active)
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={directive}
                        onChange={(e) => setDirective(e.target.value)}
                        placeholder="Internal directive..."
                        className="min-h-[44px] px-3 rounded-lg border border-outline-variant bg-surface-container-lowest text-xs"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={delegating || !assigneeId}
                      onClick={handleDelegate}
                      className="min-h-[44px] px-4 rounded-lg bg-primary hover:bg-primary-container text-on-primary text-xs font-semibold"
                    >
                      {delegating ? "Assigning..." : "Assign Work Order"}
                    </button>
                  </div>
                )}

                {/* 30m Geofence Radar */}
                <div className="rounded-xl border border-outline-variant/60 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="font-heading text-sm font-semibold text-on-surface">
                        30m Haversine Geofence Radar
                      </h4>
                      <p className="text-[11px] text-on-surface-variant">
                        Live GPS Accuracy: ±{gpsAccuracy}m (≤50m required)
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onSimulateOfficerGps(
                            selectedTicket.latitude + 0.0001,
                            selectedTicket.longitude + 0.00005,
                            6.2
                          )
                        }
                        className="px-2.5 py-1 rounded-lg bg-secondary-container text-on-secondary-container text-[11px] font-bold"
                      >
                        Simulate On-Site (12m)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onSimulateOfficerGps(
                            selectedTicket.latitude + 0.0038,
                            selectedTicket.longitude + 0.001,
                            10.0
                          )
                        }
                        className="px-2.5 py-1 rounded-lg bg-error-container text-on-error-container text-[11px] font-bold"
                      >
                        Simulate Office (430m)
                      </button>
                    </div>
                  </div>

                  {!isGeofenceUnlocked ? (
                    <div className="p-3 rounded-xl bg-error-container text-on-error-container text-xs font-semibold">
                      🔒 403 GEOFENCE_DISTANCE_EXCEEDED: Move within 30m of
                      defect site (Current: {officerDistanceMeters}m, GPS ±
                      {gpsAccuracy}m).
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-secondary-container text-on-secondary-fixed text-xs font-semibold">
                      🟢 On-Site Verified ({officerDistanceMeters}m ≤ 30m • GPS ±
                      {gpsAccuracy}m) — Live Camera Unlocked!
                    </div>
                  )}

                  {afterPreview ? (
                    <img
                      src={afterPreview}
                      alt="After repair proof"
                      className="w-full h-32 object-cover rounded-xl border border-secondary"
                    />
                  ) : (
                    <button
                      type="button"
                      disabled={!isGeofenceUnlocked}
                      onClick={() =>
                        onOpenLiveCameraProof((trackingId, url) => {
                          setAfterMediaId(trackingId);
                          setAfterPreview(url);
                        })
                      }
                      className="w-full min-h-[48px] rounded-xl border-2 border-dashed border-secondary/50 bg-surface-container-low disabled:opacity-40 text-secondary font-semibold text-xs"
                    >
                      📷 Capture Live After Photo or 15s Video (Gallery Disabled)
                    </button>
                  )}

                  <textarea
                    rows={2}
                    disabled={!isGeofenceUnlocked}
                    value={resolutionNotes}
                    onChange={(e) => setResolutionNotes(e.target.value)}
                    placeholder="Resolution notes..."
                    className="w-full p-2.5 rounded-xl border border-outline-variant text-xs disabled:bg-surface-container"
                  />

                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      disabled={
                        !isGeofenceUnlocked || !afterMediaId || resolving
                      }
                      onClick={handleSubmitResolution}
                      className="flex-1 min-h-[48px] px-4 rounded-xl bg-secondary hover:bg-on-secondary-fixed-variant disabled:opacity-40 text-on-secondary text-xs font-semibold"
                    >
                      {resolving
                        ? "Submitting..."
                        : "Submit Resolution for Citizen Vote"}
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowRedFlagBox((v) => !v)}
                      className="min-h-[48px] px-4 rounded-xl bg-error-container text-on-error-container text-xs font-bold"
                    >
                      🚩 Raise Red Flag
                    </button>
                  </div>
                </div>

                {/* Stitch officer_red_flag_workflow Red Flag Panel */}
                {showRedFlagBox && (
                  <div className="rounded-2xl border-2 border-rose-200 bg-rose-50/40 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="font-heading text-sm font-bold text-primary-container">
                        Flag as Not Real? (Admin Fraud Queue)
                      </h4>
                      <span className="font-mono text-xs font-bold text-fraud-crimson bg-rose-50 px-2 py-1 rounded-lg border border-rose-100">
                        {officerDistanceMeters}m / 50m GPS
                      </span>
                    </div>

                    <select
                      value={redFlagReason}
                      onChange={(e) => setRedFlagReason(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-outline-variant bg-white text-xs font-medium"
                    >
                      {RED_FLAG_REASONS.map((r) => (
                        <option key={r.code} value={r.code}>
                          {r.label}
                        </option>
                      ))}
                    </select>

                    {redFlagPreview ? (
                      <img
                        src={redFlagPreview}
                        alt="Red flag site proof"
                        className="w-full h-28 object-cover rounded-xl border border-secondary"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenLiveCameraProof((trackingId, url) => {
                            setRedFlagMediaId(trackingId);
                            setRedFlagPreview(url);
                          })
                        }
                        className="w-full py-4 rounded-xl border-2 border-dashed border-rose-300 bg-white text-fraud-crimson text-xs font-bold"
                      >
                        📷 Take Live Site Photo (≤50m GPS Proof)
                      </button>
                    )}

                    <textarea
                      rows={2}
                      value={redFlagNote}
                      onChange={(e) => setRedFlagNote(e.target.value)}
                      placeholder="Officer note / remarks..."
                      className="w-full p-2.5 rounded-xl border border-outline-variant bg-white text-xs"
                    />

                    <button
                      type="button"
                      disabled={!redFlagMediaId || flagging}
                      onClick={handleRaiseRedFlag}
                      className="w-full min-h-[46px] rounded-xl bg-fraud-crimson hover:bg-fraud-crimson-dark disabled:opacity-40 text-white text-xs font-bold"
                    >
                      {flagging ? "Escalating..." : "🚩 Raise Red Flag"}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};
