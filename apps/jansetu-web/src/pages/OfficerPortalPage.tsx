import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { extractApiError } from "../config/apiClient";
import { CATEGORY_LIST, CIVIC_CATEGORIES, RED_FLAG_REASONS } from "../constants/categories";
import { haversineMeters } from "../hooks/useGeolocation";
import {
  delegateWorkOrder,
  fetchTeamOfficers,
  fetchWorkforceInbox,
  markWorkOrderViewed,
  postWorkforceProgressUpdate,
  raiseRedFlag,
  submitGeofencedResolution,
} from "../services/workforceApi";
import type {
  AuthUser,
  DepartmentCode,
  TeamOfficer,
  WorkOrderItem,
} from "../types/api";
import { SeverityBadge, StatusBadge } from "../components/common/StatusBadge";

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

const PROGRESSION_STEPS = [
  { key: "REPORTED", label: "Reported" },
  { key: "ACKNOWLEDGED", label: "Acknowledged" },
  { key: "WORK_ASSIGNED", label: "Assigned" },
  { key: "WORK_IN_PROGRESS", label: "In Progress" },
  { key: "RESOLUTION_SUBMITTED", label: "Resolution Submitted" },
  { key: "PENDING_CITIZEN_VOTE", label: "Citizen Verification" },
  { key: "CLOSED", label: "Resolved & Closed" },
];

const DISTRICT_CODE_TO_NAME: Record<string, string> = {
  SAN: "Sangli District",
  SGL: "Sangli District",
  KOL: "Kolhapur District",
  MUM: "Mumbai District",
  SAT: "Satara District",
  THN: "Thane District",
  PUN: "Pune District",
  ALL: "ALL",
};

function getProgressionIndex(item: WorkOrderItem): number {
  switch (item.status) {
    case "CLOSED":
      return 6;
    case "PENDING_CITIZEN_VOTE":
      return 5;
    case "WORK_IN_PROGRESS":
      return 3;
    case "WORK_ASSIGNED":
      return 2;
    case "REPORTED":
    case "REOPENED":
      return item.viewedAt ? 1 : 0;
    default:
      return 0;
  }
}

export const OfficerPortalPage: React.FC<OfficerPortalPageProps> = ({
  user,
  userLat,
  userLng,
  onSimulateOfficerGps,
  onOpenOfficerLogin,
  onLogout,
  onOpenLiveCameraProof,
  onApiError,
  onDataChanged,
}) => {
  const navigate = useNavigate();

  const [mainTab, setMainTab] = useState<"queue" | "flagged" | "completed">("queue");
  const [items, setItems] = useState<WorkOrderItem[]>([]);
  const [team, setTeam] = useState<TeamOfficer[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const districtFilter = DISTRICT_CODE_TO_NAME[user?.districtCode || "ALL"] || "ALL";
  const deptCode: DepartmentCode = user?.departmentCode ?? "RD";
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [priorityFilter, setPriorityFilter] = useState<string>("ALL");
  const [officerFilter, setOfficerFilter] = useState<string>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [flagSubTab, setFlagSubTab] = useState<"all" | "pending" | "reviewed">("all");

  // Detail View State
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<"updates" | "history">("updates");

  // Action Modals / Forms
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assigneeId, setAssigneeId] = useState("");
  const [directiveText, setDirectiveText] = useState("");

  const [showUpdateBox, setShowUpdateBox] = useState(false);
  const [updateStatusVal, setUpdateStatusVal] = useState("WORK_IN_PROGRESS");
  const [updateNote, setUpdateNote] = useState("");

  const [showFlagModal, setShowFlagModal] = useState(false);
  const [flagReason, setFlagReason] = useState<string>(RED_FLAG_REASONS[0].code);
  const [flagExplanation, setFlagExplanation] = useState("");
  const [flagMediaId, setFlagMediaId] = useState<string | null>(null);
  const [flagPreviewUrl, setFlagPreviewUrl] = useState<string | null>(null);

  const [showResolveModal, setShowResolveModal] = useState(false);
  const [resolveNotes, setResolveNotes] = useState("");
  const [resolveMediaId, setResolveMediaId] = useState<string | null>(null);
  const [resolvePreviewUrl, setResolvePreviewUrl] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);

  const isStaff = Boolean(user && user.role !== "CITIZEN");
  const canAssignLead =
    user?.role === "DEPT_HEAD" ||
    user?.role === "OFFICE_HEAD" ||
    user?.role === "ADMIN";

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const loadPortal = useCallback(async () => {
    if (!isStaff) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [inbox, roster] = await Promise.all([
        fetchWorkforceInbox({}),
        fetchTeamOfficers(),
      ]);
      setItems(inbox.items || []);
      setTeam(roster || []);
      if (roster.length > 0 && !assigneeId) {
        setAssigneeId(roster[0].officerId);
      }
    } catch (err) {
      const parsed = extractApiError(err);
      onApiError(parsed.message, parsed.code, parsed.correlationId);
    } finally {
      setLoading(false);
    }
  }, [isStaff, assigneeId, onApiError]);

  useEffect(() => {
    loadPortal();
  }, [loadPortal]);

  const districtScoped = useMemo(() => {
    let scoped = items;
    if (districtFilter !== "ALL") {
      const kw = districtFilter.replace(/\s*district$/i, "").trim().toLowerCase();
      scoped = scoped.filter(
        (i) =>
          (i.districtName || "").toLowerCase().includes(kw) ||
          (i.reportedAddress || "").toLowerCase().includes(kw)
      );
    }
    if (user?.role !== "ADMIN") {
      scoped = scoped.filter((i) => i.departmentCode === deptCode);
    }
    return scoped;
  }, [items, districtFilter, user?.role, deptCode]);

  const counts = useMemo(() => {
    const total = districtScoped.length;
    const pending = districtScoped.filter(
      (i) => i.status === "REPORTED" || i.status === "REOPENED"
    ).length;
    const assigned = districtScoped.filter((i) => i.status === "WORK_ASSIGNED").length;
    const inProgress = districtScoped.filter(
      (i) => i.status === "WORK_IN_PROGRESS" || i.status === "WORK_ASSIGNED"
    ).length;
    const resolved = districtScoped.filter(
      (i) => i.status === "PENDING_CITIZEN_VOTE" || i.status === "CLOSED"
    ).length;
    const flagged = districtScoped.filter((i) => i.status === "RED_FLAGGED").length;
    const reopened = districtScoped.filter((i) => i.status === "REOPENED").length;
    return { total, pending, assigned, inProgress, resolved, flagged, reopened };
  }, [districtScoped]);

  const queueRows = useMemo(() => {
    return districtScoped
      .filter((i) => i.status !== "RED_FLAGGED" && i.status !== "CLOSED")
      .filter((i) => {
        if (statusFilter === "PENDING") return i.status === "REPORTED" || i.status === "REOPENED";
        if (statusFilter === "ASSIGNED") return i.status === "WORK_ASSIGNED";
        if (statusFilter === "IN_PROGRESS") return i.status === "WORK_IN_PROGRESS";
        if (statusFilter === "REOPENED") return i.status === "REOPENED";
        return true;
      })
      .filter((i) => (priorityFilter === "ALL" ? true : i.severity === priorityFilter))
      .filter((i) =>
        officerFilter === "ALL"
          ? true
          : officerFilter === "UNASSIGNED"
          ? !i.delegatedToName
          : i.delegatedToName === officerFilter
      )
      .filter((i) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return `${i.semanticIssueId} ${i.subcategory} ${i.reportedAddress} ${i.districtName || ""}`
          .toLowerCase()
          .includes(q);
      });
  }, [districtScoped, statusFilter, priorityFilter, officerFilter, searchQuery]);

  const flaggedRows = useMemo(() => {
    return districtScoped
      .filter((i) => i.status === "RED_FLAGGED")
      .filter((i) => {
        if (flagSubTab === "pending") return Boolean(i.redFlag);
        if (flagSubTab === "reviewed") return !i.redFlag;
        return true;
      })
      .filter((i) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return `${i.semanticIssueId} ${i.subcategory} ${i.reportedAddress}`
          .toLowerCase()
          .includes(q);
      });
  }, [districtScoped, flagSubTab, searchQuery]);

  const completedRows = useMemo(() => {
    return districtScoped
      .filter((i) => i.status === "CLOSED" || i.status === "PENDING_CITIZEN_VOTE")
      .filter((i) => (categoryFilter === "ALL" ? true : i.departmentCode === categoryFilter))
      .filter((i) =>
        officerFilter === "ALL" ? true : i.delegatedToName === officerFilter
      )
      .filter((i) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return `${i.semanticIssueId} ${i.subcategory} ${i.reportedAddress}`
          .toLowerCase()
          .includes(q);
      });
  }, [districtScoped, categoryFilter, officerFilter, searchQuery]);

  const selectedIssue = useMemo(
    () => items.find((i) => i.semanticIssueId === selectedId) ?? null,
    [items, selectedId]
  );

  const openIssueDetail = async (item: WorkOrderItem) => {
    setSelectedId(item.semanticIssueId);
    setShowUpdateBox(false);
    if (!item.viewedAt) {
      try {
        await markWorkOrderViewed(item.semanticIssueId);
        await loadPortal();
      } catch {
        // non-blocking
      }
    }
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIssue) return;
    setSubmitting(true);
    try {
      const officer = team.find((t) => t.officerId === assigneeId);
      await delegateWorkOrder({
        semanticIssueId: selectedIssue.semanticIssueId,
        assigneeOfficerId: officer?.name || assigneeId,
        internalDirective: directiveText || "Assigned for inspection and resolution.",
      });
      setShowAssignModal(false);
      setDirectiveText("");
      await loadPortal();
      onDataChanged();
      showToast(`Assigned to ${officer?.name || assigneeId}`);
    } catch (err) {
      const parsed = extractApiError(err);
      onApiError(parsed.message, parsed.code, parsed.correlationId);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePostProgress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIssue || !updateNote.trim()) return;
    setSubmitting(true);
    try {
      await postWorkforceProgressUpdate({
        semanticIssueId: selectedIssue.semanticIssueId,
        status: updateStatusVal,
        note: updateNote.trim(),
        actorName: user?.name || selectedIssue.delegatedToName || "Lead Officer",
      });
      setUpdateNote("");
      setShowUpdateBox(false);
      await loadPortal();
      onDataChanged();
      showToast("Progress update posted");
    } catch (err) {
      const parsed = extractApiError(err);
      onApiError(parsed.message, parsed.code, parsed.correlationId);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRaiseFlagSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIssue || !flagMediaId) return;
    setSubmitting(true);
    try {
      await raiseRedFlag({
        semanticIssueId: selectedIssue.semanticIssueId,
        reasonCode: flagReason,
        explanation: flagExplanation || "Flagged on site.",
        onSiteProofMediaTrackingId: flagMediaId,
        officerLatitude: userLat,
        officerLongitude: userLng,
      });
      setShowFlagModal(false);
      setFlagExplanation("");
      setFlagMediaId(null);
      setFlagPreviewUrl(null);
      await loadPortal();
      onDataChanged();
      showToast("Issue flagged for review");
    } catch (err) {
      const parsed = extractApiError(err);
      onApiError(parsed.message, parsed.code, parsed.correlationId);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIssue || !resolveMediaId) return;
    setSubmitting(true);
    try {
      await submitGeofencedResolution({
        semanticIssueId: selectedIssue.semanticIssueId,
        mediaTrackingId: resolveMediaId,
        officerLatitude: userLat,
        officerLongitude: userLng,
        resolutionNotes: resolveNotes || "Work completed and verified on site.",
      });
      setShowResolveModal(false);
      setResolveNotes("");
      setResolveMediaId(null);
      setResolvePreviewUrl(null);
      await loadPortal();
      onDataChanged();
      showToast(
        `Completed! Notified Department Head, ${selectedIssue.delegatedToName || "Assigned Lead"} & citizen.`
      );
    } catch (err) {
      const parsed = extractApiError(err);
      onApiError(parsed.message, parsed.code, parsed.correlationId);
    } finally {
      setSubmitting(false);
    }
  };

  if (!isStaff) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-surface-container-lowest rounded-2xl p-6 shadow-sm border border-outline-variant/40 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-primary text-on-primary flex items-center justify-center mx-auto">
            <span className="material-symbols-outlined text-[24px]">account_balance</span>
          </div>
          <h1 className="font-heading text-xl font-bold text-primary">
            JanSetu | Office Manager
          </h1>
          <p className="text-sm text-on-surface-variant">
            Sign in with your department or office account to view district issues, assign lead officers, and post work updates.
          </p>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={onOpenOfficerLogin}
              className="w-full min-h-[46px] rounded-xl bg-primary text-on-primary font-semibold text-sm"
            >
              Sign In as Officer
            </button>
            <button
              type="button"
              onClick={() => navigate("/")}
              className="w-full min-h-[42px] rounded-xl bg-surface-container-low text-on-surface font-semibold text-sm"
            >
              Back to Map
            </button>
          </div>
        </div>
      </div>
    );
  }

  const distanceToSelected = selectedIssue
    ? Math.round(
        haversineMeters(
          userLat,
          userLng,
          selectedIssue.latitude,
          selectedIssue.longitude
        )
      )
    : 0;

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      {toast && (
        <div className="fixed top-4 right-4 z-50 px-4 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-semibold shadow-lg">
          {toast}
        </div>
      )}

      {/* Top Office Manager Bar */}
      <header className="bg-primary text-on-primary shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate("/")}
              aria-label="Back to Map"
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0"
            >
              <span className="material-symbols-outlined text-[20px]">arrow_back</span>
            </button>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-heading text-base sm:text-lg font-bold tracking-tight truncate">
                  JanSetu | Office Manager
                </span>
                <span className="px-2.5 py-0.5 rounded-md bg-secondary text-on-secondary text-xs font-bold">
                  {districtFilter === "ALL" ? "All Districts" : districtFilter}
                </span>
                <span className="px-2.5 py-0.5 rounded-md bg-white/15 text-secondary-fixed text-xs sm:text-sm font-bold truncate">
                  {user?.role === "ADMIN"
                    ? "All Civic Departments"
                    : CIVIC_CATEGORIES[deptCode].fullName}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">

            <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-white/15">
              <div className="w-8 h-8 rounded-full bg-secondary text-on-secondary text-xs font-bold flex items-center justify-center">
                {(user?.name || "OF").slice(0, 2).toUpperCase()}
              </div>
              <div className="text-xs leading-tight">
                <div className="font-semibold truncate max-w-[130px]">{user?.name}</div>
                <div className="text-[10px] text-primary-fixed/80">{user?.designation || user?.role}</div>
              </div>
            </div>

            {user?.role === "ADMIN" && (
              <button
                type="button"
                onClick={() => navigate("/admin")}
                className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold"
              >
                Admin
              </button>
            )}

            <button
              type="button"
              onClick={onLogout}
              className="px-2.5 py-1.5 rounded-lg bg-error text-on-error text-xs font-semibold"
            >
              Logout
            </button>
          </div>
        </div>

        {/* Sub-navigation Tabs */}
        <div className="bg-surface-container-lowest text-on-surface border-b border-outline-variant/40">
          <div className="max-w-7xl mx-auto px-4 flex items-center gap-2 h-12">
            {[
              { id: "queue", label: "Issue Queue", icon: "list_alt" },
              { id: "flagged", label: "Flagged Issues", icon: "flag" },
              { id: "completed", label: "Completed", icon: "check_circle" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setMainTab(t.id as "queue" | "flagged" | "completed");
                  setSelectedId(null);
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                  mainTab === t.id
                    ? "bg-secondary-container text-on-secondary-container"
                    : "text-on-surface-variant hover:bg-surface-container-low"
                }`}
              >
                <span className="material-symbols-outlined text-[17px]">{t.icon}</span>
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-5 space-y-5">
        {selectedIssue ? (
          /* DETAIL & LEAD TRACKING VIEW */
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary hover:underline"
            >
              <span className="material-symbols-outlined text-[16px]">arrow_back</span>
              <span>Back to Issue Queue</span>
            </button>

            <div className="bg-surface-container-lowest rounded-2xl p-4 sm:p-5 shadow-sm border border-outline-variant/40 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-heading text-xl font-bold text-on-surface">
                  {selectedIssue.subcategory}
                </h1>
                <span className="font-mono text-xs text-on-surface-variant">
                  {selectedIssue.semanticIssueId}
                </span>
                <SeverityBadge severity={selectedIssue.severity} />
                <StatusBadge status={selectedIssue.status} compact />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowFlagModal(true)}
                  className="px-3 py-2 rounded-lg border border-error/40 text-error text-xs font-semibold hover:bg-error-container/25 flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[16px]">flag</span>
                  <span>Flag Issue</span>
                </button>
                {canAssignLead && (
                  <button
                    type="button"
                    onClick={() => setShowAssignModal(true)}
                    className="px-3 py-2 rounded-lg border border-outline-variant text-on-surface text-xs font-semibold hover:bg-surface-container-low flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[16px]">person_add</span>
                    <span>Assign Officer</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowUpdateBox((v) => !v)}
                  className="px-3 py-2 rounded-lg border border-outline-variant text-on-surface text-xs font-semibold hover:bg-surface-container-low flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[16px]">edit_note</span>
                  <span>Update Status</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowResolveModal(true)}
                  className="px-3.5 py-2 rounded-lg bg-secondary text-on-secondary text-xs font-semibold hover:bg-on-secondary-fixed-variant flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[16px]">photo_camera</span>
                  <span>Submit Resolution</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left Column: Photo, Meta, Assigned Lead */}
              <div className="lg:col-span-5 space-y-4">
                <div className="bg-surface-container-lowest rounded-2xl p-4 shadow-sm border border-outline-variant/40 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <img
                      src={selectedIssue.beforeMedia?.url || selectedIssue.beforeMedia?.thumbnail}
                      alt={selectedIssue.subcategory}
                      className="w-full h-40 rounded-xl object-cover bg-surface-container"
                    />
                    <div className="space-y-2 text-xs">
                      <div>
                        <span className="text-[11px] text-on-surface-variant block">Location</span>
                        <span className="font-semibold text-on-surface">
                          {selectedIssue.reportedAddress}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] text-on-surface-variant block">District / Office</span>
                        <span className="font-semibold text-on-surface">
                          {selectedIssue.districtName || "District"} • {selectedIssue.officeName}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] text-on-surface-variant block">Department</span>
                        <span className="font-semibold text-on-surface">
                          {selectedIssue.category}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] text-on-surface-variant block">Reported On</span>
                        <span className="font-semibold text-on-surface">
                          {new Date(selectedIssue.createdAt).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  {selectedIssue.description && (
                    <div className="bg-surface-container-low rounded-xl p-3 text-xs space-y-1">
                      <span className="font-semibold text-on-surface-variant block">Description</span>
                      <p className="text-on-surface leading-relaxed">{selectedIssue.description}</p>
                    </div>
                  )}
                </div>

                {/* Assigned Lead Officer Card */}
                <div className="bg-surface-container-lowest rounded-2xl p-4 shadow-sm border border-outline-variant/40 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-on-surface">Assigned Lead Officer</span>
                    {canAssignLead && (
                      <button
                        type="button"
                        onClick={() => setShowAssignModal(true)}
                        className="px-2.5 py-1 rounded-lg border border-secondary/40 text-secondary text-xs font-semibold hover:bg-secondary-container/30"
                      >
                        {selectedIssue.delegatedToName ? "Reassign" : "Assign"}
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-surface-container-low">
                    <div className="w-10 h-10 rounded-full bg-secondary-container text-on-secondary-container font-bold text-xs flex items-center justify-center shrink-0">
                      {(selectedIssue.delegatedToName || "UN").slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-on-surface truncate">
                        {selectedIssue.delegatedToName || "Unassigned"}
                      </div>
                      <div className="text-[11px] text-on-surface-variant">
                        {selectedIssue.delegatedToName
                          ? `${selectedIssue.category} Lead`
                          : "Department Head can assign a lead officer"}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Status Progression + Lead Progress Updates */}
              <div className="lg:col-span-7 space-y-4">
                <div className="bg-surface-container-lowest rounded-2xl p-4 sm:p-5 shadow-sm border border-outline-variant/40 space-y-4">
                  <h2 className="font-heading text-sm font-bold text-on-surface">
                    Status Progression
                  </h2>
                  <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 text-center">
                    {PROGRESSION_STEPS.map((st, idx) => {
                      const currentIdx = getProgressionIndex(selectedIssue);
                      const done = idx < currentIdx;
                      const active = idx === currentIdx;
                      return (
                        <div key={st.key} className="flex flex-col items-center gap-1.5">
                          <div
                            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                              done
                                ? "bg-secondary text-on-secondary"
                                : active
                                ? "border-2 border-secondary bg-secondary-container text-secondary"
                                : "bg-surface-container-high text-on-surface-variant"
                            }`}
                          >
                            {done ? "✓" : idx + 1}
                          </div>
                          <span
                            className={`text-[10px] leading-tight ${
                              active ? "font-bold text-secondary" : "text-on-surface-variant"
                            }`}
                          >
                            {st.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-surface-container-lowest rounded-2xl p-4 sm:p-5 shadow-sm border border-outline-variant/40 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setDetailTab("updates")}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                          detailTab === "updates"
                            ? "bg-secondary-container text-on-secondary-container"
                            : "text-on-surface-variant"
                        }`}
                      >
                        Progress Updates ({(selectedIssue.timeline || []).length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setDetailTab("history")}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                          detailTab === "history"
                            ? "bg-secondary-container text-on-secondary-container"
                            : "text-on-surface-variant"
                        }`}
                      >
                        Activity History
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowUpdateBox((v) => !v)}
                      className="px-3 py-1.5 rounded-lg bg-secondary text-on-secondary text-xs font-semibold"
                    >
                      + Post Update
                    </button>
                  </div>

                  {showUpdateBox && (
                    <form
                      onSubmit={handlePostProgress}
                      className="p-3.5 rounded-xl bg-surface-container-low space-y-3 border border-outline-variant/40"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <select
                          value={updateStatusVal}
                          onChange={(e) => setUpdateStatusVal(e.target.value)}
                          className="rounded-lg border border-outline-variant bg-surface-container-lowest px-2.5 py-2 text-xs font-semibold"
                        >
                          <option value="WORK_ASSIGNED">Assigned</option>
                          <option value="WORK_IN_PROGRESS">In Progress</option>
                          <option value="REPORTED">Reported / Pending</option>
                        </select>
                        <input
                          type="text"
                          value={updateNote}
                          onChange={(e) => setUpdateNote(e.target.value)}
                          placeholder="Enter progress update (e.g., Repair team dispatched, material arranged)..."
                          className="sm:col-span-2 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-xs"
                          required
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setShowUpdateBox(false)}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold text-on-surface-variant"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={submitting}
                          className="px-4 py-1.5 rounded-lg bg-secondary text-on-secondary text-xs font-semibold"
                        >
                          {submitting ? "Posting..." : "Save Update"}
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="space-y-3">
                    {(selectedIssue.timeline || [])
                      .slice()
                      .reverse()
                      .map((entry, i) => (
                        <div
                          key={`${entry.timestamp}-${i}`}
                          className="flex gap-3 p-3 rounded-xl bg-surface-container-low"
                        >
                          <span className="w-2.5 h-2.5 rounded-full bg-secondary mt-1.5 shrink-0" />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-on-surface">
                                {entry.status.replace(/_/g, " ")}
                              </span>
                              <span className="text-[11px] text-on-surface-variant">
                                {new Date(entry.timestamp).toLocaleString()} • {entry.actor}
                              </span>
                            </div>
                            {entry.note && (
                              <p className="text-xs text-on-surface-variant mt-1">
                                {entry.note}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : mainTab === "queue" ? (
          /* TAB 1: ISSUE QUEUE */
          <div className="space-y-4">
            {/* 5 KPI Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[
                { label: "Total", value: counts.total, tone: "text-on-surface" },
                { label: "Pending", value: counts.pending, tone: "text-tertiary" },
                { label: "In Progress", value: counts.inProgress, tone: "text-secondary" },
                { label: "Resolved", value: counts.resolved, tone: "text-emerald-700" },
                { label: "Flagged", value: counts.flagged, tone: "text-error" },
              ].map((k) => (
                <div
                  key={k.label}
                  className="bg-surface-container-lowest rounded-xl p-3.5 shadow-sm border border-outline-variant/30"
                >
                  <div className={`font-heading text-2xl font-bold tabular-nums ${k.tone}`}>
                    {k.value}
                  </div>
                  <div className="text-xs text-on-surface-variant font-medium">{k.label}</div>
                </div>
              ))}
            </div>

            {/* Queue Card */}
            <section className="bg-surface-container-lowest rounded-2xl shadow-sm border border-outline-variant/40 overflow-hidden">
              <div className="p-4 border-b border-outline-variant/30 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-heading text-base font-bold text-on-surface">
                    Issue Queue ({queueRows.length})
                  </h2>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search by issue ID, title or location..."
                      className="w-60 rounded-lg border border-outline-variant px-3 py-1.5 text-xs focus:outline-none focus:border-secondary"
                    />
                    <select
                      aria-label="Priority Filter"
                      value={priorityFilter}
                      onChange={(e) => setPriorityFilter(e.target.value)}
                      className="rounded-lg border border-outline-variant px-2.5 py-1.5 text-xs font-semibold"
                    >
                      <option value="ALL">Priority: All</option>
                      <option value="CRITICAL">Critical</option>
                      <option value="HIGH">High</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="LOW">Low</option>
                    </select>
                    <select
                      aria-label="Officer Filter"
                      value={officerFilter}
                      onChange={(e) => setOfficerFilter(e.target.value)}
                      className="rounded-lg border border-outline-variant px-2.5 py-1.5 text-xs font-semibold"
                    >
                      <option value="ALL">Officer: All</option>
                      <option value="UNASSIGNED">Unassigned</option>
                      {team.map((t) => (
                        <option key={t.officerId} value={t.name}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={loadPortal}
                      className="px-2.5 py-1.5 rounded-lg border border-outline-variant text-xs font-semibold hover:bg-surface-container-low"
                    >
                      Refresh
                    </button>
                  </div>
                </div>

                {/* Status Sub-Tabs */}
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                  {[
                    { id: "ALL", label: `All (${counts.total - counts.flagged})` },
                    { id: "PENDING", label: `Pending (${counts.pending})` },
                    { id: "ASSIGNED", label: `Assigned (${counts.assigned})` },
                    { id: "IN_PROGRESS", label: "In Progress" },
                    { id: "REOPENED", label: `Reopened (${counts.reopened})` },
                  ].map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setStatusFilter(s.id)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap ${
                        statusFilter === s.id
                          ? "bg-secondary-container text-on-secondary-container"
                          : "bg-surface-container-low text-on-surface-variant"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {loading ? (
                <div className="p-8 text-center text-xs text-on-surface-variant">
                  Loading district work orders...
                </div>
              ) : queueRows.length === 0 ? (
                <div className="p-10 text-center space-y-1">
                  <p className="text-sm font-semibold text-on-surface">
                    No issues in queue
                  </p>
                  <p className="text-xs text-on-surface-variant">
                    Newly reported issues in your district will appear here automatically.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-outline-variant/25">
                  {queueRows.map((item) => (
                    <div
                      key={item.semanticIssueId}
                      className="px-4 py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 hover:bg-surface-container-low/50 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <img
                          src={item.beforeMedia?.thumbnail}
                          alt={item.subcategory}
                          className="w-16 h-12 rounded-lg object-cover bg-surface-container shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-mono text-[11px] text-on-surface-variant">
                            {item.semanticIssueId}
                          </div>
                          <div className="text-sm font-bold text-on-surface truncate">
                            {item.subcategory}
                          </div>
                          <div className="text-xs text-on-surface-variant truncate">
                            {item.reportedAddress}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <SeverityBadge severity={item.severity} />
                        <StatusBadge status={item.status} compact />
                        <span className="text-xs text-on-surface-variant min-w-[110px]">
                          {item.delegatedToName || "Unassigned"}
                        </span>
                        <span className="text-xs text-on-surface-variant hidden md:inline">
                          {new Date(item.createdAt).toLocaleDateString()}
                        </span>
                        <button
                          type="button"
                          onClick={() => openIssueDetail(item)}
                          className="px-3 py-1.5 rounded-lg border border-secondary/40 text-secondary text-xs font-semibold hover:bg-secondary-container/30"
                        >
                          View Details →
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : mainTab === "flagged" ? (
          /* TAB 2: FLAGGED ISSUES */
          <section className="bg-surface-container-lowest rounded-2xl shadow-sm border border-outline-variant/40 overflow-hidden">
            <div className="p-4 border-b border-outline-variant/30 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-heading text-base font-bold text-on-surface">
                  Flagged Issues ({flaggedRows.length})
                </h2>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by Issue ID or title..."
                  className="w-60 rounded-lg border border-outline-variant px-3 py-1.5 text-xs focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-2">
                {[
                  { id: "all", label: `All (${counts.flagged})` },
                  { id: "pending", label: "Pending Review" },
                  { id: "reviewed", label: "Reviewed" },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFlagSubTab(f.id as "all" | "pending" | "reviewed")}
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      flagSubTab === f.id
                        ? "bg-secondary text-on-secondary"
                        : "bg-surface-container-low text-on-surface-variant"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {flaggedRows.length === 0 ? (
              <div className="p-10 text-center text-xs text-on-surface-variant">
                No flagged issues.
              </div>
            ) : (
              <div className="divide-y divide-outline-variant/25">
                {flaggedRows.map((item) => (
                  <div
                    key={item.semanticIssueId}
                    className="px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-xs text-on-surface-variant mr-3">
                        {item.semanticIssueId}
                      </span>
                      <span className="text-sm font-bold text-on-surface">
                        {item.subcategory}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="px-2.5 py-0.5 rounded-full bg-error-container text-on-error-container text-xs font-semibold">
                        {item.redFlag?.reasonCode || "Flagged"}
                      </span>
                      <button
                        type="button"
                        onClick={() => openIssueDetail(item)}
                        className="px-3 py-1.5 rounded-lg border border-secondary/40 text-secondary text-xs font-semibold"
                      >
                        View Details →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        ) : (
          /* TAB 3: COMPLETED ISSUES */
          <section className="bg-surface-container-lowest rounded-2xl shadow-sm border border-outline-variant/40 overflow-hidden">
            <div className="p-4 border-b border-outline-variant/30 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-heading text-base font-bold text-on-surface">
                  Completed Issues ({completedRows.length})
                </h2>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by Issue ID or title..."
                  className="w-60 rounded-lg border border-outline-variant px-3 py-1.5 text-xs focus:outline-none"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Category Filter"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="rounded-lg border border-outline-variant px-2.5 py-1.5 text-xs font-semibold"
                >
                  <option value="ALL">Category: All</option>
                  {CATEGORY_LIST.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.fullName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {completedRows.length === 0 ? (
              <div className="p-10 text-center text-xs text-on-surface-variant">
                No completed issues yet.
              </div>
            ) : (
              <div className="divide-y divide-outline-variant/25">
                {completedRows.map((item) => (
                  <div
                    key={item.semanticIssueId}
                    className="px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-xs text-on-surface-variant mr-3">
                        {item.semanticIssueId}
                      </span>
                      <span className="text-sm font-bold text-on-surface">
                        {item.subcategory}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-on-surface-variant">
                        {item.delegatedToName || "Department Engineer"}
                      </span>
                      <StatusBadge status={item.status} compact />
                      <button
                        type="button"
                        onClick={() => openIssueDetail(item)}
                        className="px-3 py-1.5 rounded-lg border border-secondary/40 text-secondary text-xs font-semibold"
                      >
                        View Details →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {/* ASSIGN LEAD OFFICER MODAL */}
      {showAssignModal && selectedIssue && (
        <div className="fixed inset-0 z-50 bg-primary/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleAssignSubmit}
            className="w-full max-w-md bg-surface-container-lowest rounded-2xl p-5 shadow-xl space-y-4"
          >
            <h3 className="font-heading text-base font-bold text-on-surface">
              Assign Lead Officer • {selectedIssue.semanticIssueId}
            </h3>
            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-on-surface-variant">Select Lead Officer</span>
              <select
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                className="w-full rounded-xl border border-outline-variant px-3 py-2.5 text-sm font-semibold"
              >
                {team.map((t) => (
                  <option key={t.officerId} value={t.officerId}>
                    {t.name} — {t.designation}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-on-surface-variant">Directive / Note</span>
              <textarea
                rows={3}
                value={directiveText}
                onChange={(e) => setDirectiveText(e.target.value)}
                placeholder="Instructions for the assigned lead officer..."
                className="w-full rounded-xl border border-outline-variant px-3 py-2 text-xs"
              />
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAssignModal(false)}
                className="px-4 py-2 rounded-xl bg-surface-container-low text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-xl bg-secondary text-on-secondary text-xs font-semibold"
              >
                {submitting ? "Assigning..." : "Assign Lead"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* FLAG ISSUE MODAL */}
      {showFlagModal && selectedIssue && (
        <div className="fixed inset-0 z-50 bg-primary/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleRaiseFlagSubmit}
            className="w-full max-w-md bg-surface-container-lowest rounded-2xl p-5 shadow-xl space-y-4"
          >
            <h3 className="font-heading text-base font-bold text-error">
              Flag Issue • {selectedIssue.semanticIssueId}
            </h3>
            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-on-surface-variant">Flag Reason</span>
              <select
                value={flagReason}
                onChange={(e) => setFlagReason(e.target.value)}
                className="w-full rounded-xl border border-outline-variant px-3 py-2.5 text-xs font-semibold"
              >
                {RED_FLAG_REASONS.map((r) => (
                  <option key={r.code} value={r.code}>
                    {r.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-on-surface-variant">Explanation</span>
              <textarea
                rows={3}
                value={flagExplanation}
                onChange={(e) => setFlagExplanation(e.target.value)}
                placeholder="On-site inspection notes..."
                className="w-full rounded-xl border border-outline-variant px-3 py-2 text-xs"
                required
              />
            </label>
            <div>
              {flagPreviewUrl ? (
                <img
                  src={flagPreviewUrl}
                  alt="On-site proof"
                  className="w-full h-32 rounded-xl object-cover"
                />
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    onOpenLiveCameraProof((id, url) => {
                      setFlagMediaId(id);
                      setFlagPreviewUrl(url);
                    })
                  }
                  className="w-full py-2.5 rounded-xl border border-dashed border-outline-variant text-xs font-semibold text-secondary"
                >
                  Capture On-Site Proof Photo
                </button>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowFlagModal(false)}
                className="px-4 py-2 rounded-xl bg-surface-container-low text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !flagMediaId}
                className="px-4 py-2 rounded-xl bg-error text-on-error text-xs font-semibold disabled:opacity-50"
              >
                {submitting ? "Submitting..." : "Submit Flag"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SUBMIT RESOLUTION MODAL (30m Geofence) */}
      {showResolveModal && selectedIssue && (
        <div className="fixed inset-0 z-50 bg-primary/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleResolveSubmit}
            className="w-full max-w-md bg-surface-container-lowest rounded-2xl p-5 shadow-xl space-y-4"
          >
            <h3 className="font-heading text-base font-bold text-primary">
              Submit Resolution • {selectedIssue.semanticIssueId}
            </h3>
            <div className="flex items-center justify-between p-3 rounded-xl bg-surface-container-low text-xs">
              <span>
                Distance to pin:{" "}
                <strong className={distanceToSelected <= 30 ? "text-secondary" : "text-error"}>
                  {distanceToSelected}m
                </strong>{" "}
                (max 30m)
              </span>
              {distanceToSelected > 30 && (
                <button
                  type="button"
                  onClick={() =>
                    onSimulateOfficerGps(selectedIssue.latitude, selectedIssue.longitude, 5)
                  }
                  className="px-2.5 py-1 rounded-lg bg-secondary-container text-on-secondary-container font-semibold"
                >
                  Align GPS
                </button>
              )}
            </div>
            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-on-surface-variant">Resolution Notes</span>
              <textarea
                rows={3}
                value={resolveNotes}
                onChange={(e) => setResolveNotes(e.target.value)}
                placeholder="Describe repair work completed..."
                className="w-full rounded-xl border border-outline-variant px-3 py-2 text-xs"
                required
              />
            </label>
            <div>
              {resolvePreviewUrl ? (
                <img
                  src={resolvePreviewUrl}
                  alt="After repair proof"
                  className="w-full h-32 rounded-xl object-cover"
                />
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    onOpenLiveCameraProof((id, url) => {
                      setResolveMediaId(id);
                      setResolvePreviewUrl(url);
                    })
                  }
                  className="w-full py-2.5 rounded-xl border border-dashed border-outline-variant text-xs font-semibold text-secondary"
                >
                  Capture After-Repair Proof Photo
                </button>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowResolveModal(false)}
                className="px-4 py-2 rounded-xl bg-surface-container-low text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !resolveMediaId}
                className="px-4 py-2 rounded-xl bg-secondary text-on-secondary text-xs font-semibold disabled:opacity-50"
              >
                {submitting ? "Submitting..." : "Submit Resolution"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
