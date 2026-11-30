import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MapContainer, Marker, TileLayer } from "react-leaflet";
import L from "leaflet";
import { extractApiError } from "../config/apiClient";
import { CATEGORY_LIST, CIVIC_CATEGORIES, ISSUE_STATUS_META, RED_FLAG_REASONS } from "../constants/categories";
import { haversineMeters } from "../hooks/useGeolocation";
import {
  createTeamOfficer,
  delegateWorkOrder,
  fetchTeamOfficers,
  fetchWorkforceInbox,
  markWorkOrderViewed,
  postWorkforceProgressUpdate,
  raiseRedFlag,
  submitGeofencedResolution,
} from "../services/workforceApi";

const issuePinIcon = L.divIcon({
  className: "",
  html: `<div style="width:18px;height:18px;border-radius:9999px;background:#0f766e;border:3px solid #ffffff;box-shadow:0 2px 8px rgba(15,23,42,0.45);"></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});
import type {
  AuthUser,
  DepartmentCode,
  IssueStatus,
  SeverityLevel,
  TeamOfficer,
  WorkOrderItem,
} from "../types/api";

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
  { key: "RESOLUTION_SUBMITTED", label: "Submitted" },
  { key: "PENDING_CITIZEN_VOTE", label: "Verification" },
  { key: "CLOSED", label: "Closed" },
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

const SEVERITY_PILL: Record<SeverityLevel, string> = {
  CRITICAL: "bg-rose-50 text-rose-700 border-rose-200",
  HIGH: "bg-orange-50 text-orange-700 border-orange-200",
  MEDIUM: "bg-amber-50 text-amber-700 border-amber-200",
  LOW: "bg-slate-100 text-slate-700 border-slate-200",
};

const STATUS_PILL: Record<IssueStatus, string> = {
  REPORTED: "bg-rose-50 text-rose-700 border-rose-200",
  REOPENED: "bg-rose-50 text-rose-700 border-rose-200",
  WORK_ASSIGNED: "bg-sky-50 text-sky-700 border-sky-200",
  WORK_IN_PROGRESS: "bg-indigo-50 text-indigo-700 border-indigo-200",
  REDIRECTED: "bg-slate-100 text-slate-700 border-slate-200",
  PENDING_CITIZEN_VOTE: "bg-teal-50 text-teal-700 border-teal-200",
  CLOSED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  RED_FLAGGED: "bg-red-50 text-red-700 border-red-200",
  DISCARDED: "bg-slate-100 text-slate-500 border-slate-200",
};

const CleanThumb: React.FC<{ src?: string; alt: string; className?: string }> = ({
  src,
  alt,
  className = "w-14 h-10 rounded-lg",
}) => {
  const [broken, setBroken] = useState(false);
  if (!src || broken) {
    return (
      <div
        className={`${className} bg-slate-100 border border-slate-200 flex items-center justify-center text-[10px] font-medium text-slate-400 shrink-0`}
      >
        Photo
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      onError={() => setBroken(true)}
      className={`${className} object-cover bg-slate-100 border border-slate-200 shrink-0`}
    />
  );
};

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

  const [mainTab, setMainTab] = useState<"queue" | "flagged" | "completed" | "team">("queue");
  const [items, setItems] = useState<WorkOrderItem[]>([]);
  const [team, setTeam] = useState<TeamOfficer[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const [showCreateLeadModal, setShowCreateLeadModal] = useState(false);
  const [newLeadName, setNewLeadName] = useState("");
  const [newLeadEmail, setNewLeadEmail] = useState("");
  const [newLeadPassword, setNewLeadPassword] = useState("");
  const [newLeadDesignation, setNewLeadDesignation] = useState("Junior Engineer");

  const [searchQuery, setSearchQuery] = useState("");
  const districtFilter = DISTRICT_CODE_TO_NAME[user?.districtCode || "ALL"] || "ALL";
  const deptCode: DepartmentCode = user?.departmentCode ?? "RD";
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [priorityFilter, setPriorityFilter] = useState<string>("ALL");
  const [officerFilter, setOfficerFilter] = useState<string>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [flagSubTab, setFlagSubTab] = useState<"all" | "pending" | "reviewed">("all");

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<"updates" | "history">("updates");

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
      const filteredRoster = (roster || []).filter((member) => {
        if (member.role && member.role !== "FIELD_JE") return false;
        if (user?.role !== "ADMIN" && member.departmentCode !== deptCode) return false;
        const memberDist = (member as { districtCode?: string }).districtCode;
        if (
          user?.role !== "ADMIN" &&
          user?.districtCode &&
          user.districtCode !== "ALL" &&
          memberDist &&
          memberDist !== user.districtCode
        ) {
          return false;
        }
        return true;
      });
      setItems(inbox.items || []);
      setTeam(filteredRoster);
      if (filteredRoster.length > 0 && (!assigneeId || !filteredRoster.some((r) => r.officerId === assigneeId))) {
        setAssigneeId(filteredRoster[0].officerId);
      }
    } catch (err) {
      const parsed = extractApiError(err);
      onApiError(parsed.message, parsed.code, parsed.correlationId);
    } finally {
      setLoading(false);
    }
  }, [isStaff, assigneeId, deptCode, user?.role, user?.districtCode, onApiError]);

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
    if (user?.role === "FIELD_JE") {
      const leadName = (user.name || "").trim().toLowerCase();
      scoped = scoped.filter(
        (i) => (i.delegatedToName || "").trim().toLowerCase() === leadName
      );
    }
    return scoped;
  }, [items, districtFilter, user?.role, user?.name, deptCode]);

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
        assigneeOfficerId: officer?.officerId || assigneeId,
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
        `Completed. Notified Department Head, ${selectedIssue.delegatedToName || "Assigned Lead"} & citizen.`
      );
    } catch (err) {
      const parsed = extractApiError(err);
      onApiError(parsed.message, parsed.code, parsed.correlationId);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLeadName.trim() || !newLeadEmail.trim() || !newLeadPassword.trim()) return;
    setSubmitting(true);
    try {
      await createTeamOfficer({
        name: newLeadName.trim(),
        email: newLeadEmail.trim(),
        password: newLeadPassword,
        designation: newLeadDesignation.trim() || "Junior Engineer",
        districtCode: user?.districtCode || "SAN",
        departmentCode: deptCode,
      });
      setShowCreateLeadModal(false);
      setNewLeadName("");
      setNewLeadEmail("");
      setNewLeadPassword("");
      setNewLeadDesignation("Junior Engineer");
      await loadPortal();
      showToast("Lead Officer account created");
    } catch (err) {
      const parsed = extractApiError(err);
      onApiError(parsed.message, parsed.code, parsed.correlationId);
    } finally {
      setSubmitting(false);
    }
  };

  if (!isStaff) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl p-7 shadow-sm border border-slate-200 text-center space-y-4">
          <h1 className="font-heading text-xl font-semibold text-slate-900 tracking-tight">
            JanSetu Office Manager
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Sign in with your district and department account to review issues, assign lead officers, and post work updates.
          </p>
          <div className="flex flex-col gap-2.5 pt-1">
            <button
              type="button"
              onClick={onOpenOfficerLogin}
              className="w-full min-h-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-medium text-sm transition-colors"
            >
              Sign In as Officer
            </button>
            <button
              type="button"
              onClick={() => navigate("/")}
              className="w-full min-h-[42px] rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium text-sm transition-colors"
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
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col font-sans antialiased">
      {toast && (
        <div className="fixed top-4 right-4 z-50 px-4 py-2.5 rounded-lg bg-slate-900 text-white text-xs font-medium shadow-lg">
          {toast}
        </div>
      )}

      {/* Clean Enterprise Top Bar */}
      <header className="bg-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex flex-wrap items-center gap-3 min-w-0">
              <span className="font-heading text-lg font-bold tracking-tight text-white">
                JanSetu Office Manager
              </span>
              <span className="text-slate-600 hidden sm:inline">/</span>
              <span className="px-3 py-1 rounded-md bg-teal-600/25 border border-teal-400/30 text-teal-200 text-sm font-semibold">
                {districtFilter === "ALL" ? "All Districts" : districtFilter}
              </span>
              <span className="text-base font-semibold text-white truncate">
                {user?.role === "ADMIN"
                  ? "All Civic Departments"
                  : CIVIC_CATEGORIES[deptCode].fullName}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-3 pr-4 border-r border-slate-700">
              <div className="w-9 h-9 rounded-full bg-slate-700 text-white text-sm font-semibold flex items-center justify-center">
                {(user?.name || "OF").slice(0, 2).toUpperCase()}
              </div>
              <div className="text-sm leading-tight">
                <div className="font-semibold text-white truncate max-w-[160px]">
                  {user?.name}
                </div>
                <div className="text-xs text-slate-300">
                  {user?.designation || user?.role}
                </div>
              </div>
            </div>

            {user?.role === "ADMIN" && (
              <button
                type="button"
                onClick={() => navigate("/admin")}
                className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm font-medium text-slate-200 transition-colors"
              >
                Admin
              </button>
            )}

            <button
              type="button"
              onClick={onLogout}
              className="px-4 py-2 rounded-lg bg-white/10 hover:bg-rose-600 text-sm font-medium text-white transition-colors"
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* Clean Underline Tab Bar */}
        <div className="bg-white border-b border-slate-200 shadow-2xs">
          <div className="max-w-7xl mx-auto px-5 flex items-center gap-7 h-12">
            {[
              { id: "queue", label: "Issue Queue" },
              { id: "flagged", label: "Flagged Issues" },
              { id: "completed", label: "Completed" },
              ...(canAssignLead ? [{ id: "team", label: "Team Leads" }] : []),
            ].map((t) => {
              const active = mainTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setMainTab(t.id as "queue" | "flagged" | "completed" | "team");
                    setSelectedId(null);
                  }}
                  className={`h-full text-sm font-semibold border-b-2 transition-colors ${
                    active
                      ? "border-teal-700 text-slate-950"
                      : "border-transparent text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-5 py-6 space-y-5">
        {selectedIssue ? (
          /* DETAIL & LEAD TRACKING VIEW */
          <div className="space-y-5">
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
            >
              ← Back to Issue Queue
            </button>

            <div className="bg-white rounded-xl p-5 border border-slate-200 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="font-heading text-xl font-semibold text-slate-900 tracking-tight">
                    {selectedIssue.subcategory}
                  </h1>
                  <span className="font-mono text-xs font-medium text-slate-500">
                    {selectedIssue.semanticIssueId}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-md border text-[11px] font-semibold ${SEVERITY_PILL[selectedIssue.severity]}`}
                  >
                    {selectedIssue.severity}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowFlagModal(true)}
                  className="px-3.5 py-2 rounded-lg border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-50 transition-colors"
                >
                  Flag Issue
                </button>
                {canAssignLead && (
                  <button
                    type="button"
                    onClick={() => setShowAssignModal(true)}
                    className="px-3.5 py-2 rounded-lg border border-slate-200 text-slate-800 text-xs font-semibold hover:bg-slate-50 transition-colors"
                  >
                    Assign Lead
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowResolveModal(true)}
                  className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold transition-colors"
                >
                  Submit Resolution
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left Column */}
              <div className="lg:col-span-5 space-y-4">
                <div className="bg-white rounded-xl p-5 border border-slate-200 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <CleanThumb
                      src={selectedIssue.beforeMedia?.url || selectedIssue.beforeMedia?.thumbnail}
                      alt={selectedIssue.subcategory}
                      className="w-full h-40 rounded-lg"
                    />
                    <div className="space-y-2.5 text-xs">
                      <div>
                        <span className="text-[11px] font-medium text-slate-500 block">Location</span>
                        <span className="font-medium text-slate-900">
                          {selectedIssue.reportedAddress}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] font-medium text-slate-500 block">District &amp; Office</span>
                        <span className="font-medium text-slate-900">
                          {selectedIssue.districtName || "District"} • {selectedIssue.officeName}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] font-medium text-slate-500 block">Department</span>
                        <span className="font-medium text-slate-900">
                          {selectedIssue.category}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] font-medium text-slate-500 block">Reported On</span>
                        <span className="font-medium text-slate-900">
                          {new Date(selectedIssue.createdAt).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  {selectedIssue.description && (
                    <div className="bg-slate-50 rounded-lg p-3.5 text-xs space-y-1 border border-slate-100">
                      <span className="font-medium text-slate-500 block">Description</span>
                      <p className="text-slate-800 leading-relaxed">{selectedIssue.description}</p>
                    </div>
                  )}
                </div>

                {/* Live Issue Location Mini-Map */}
                <div className="bg-white rounded-xl p-4 border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900">Live Issue Location</span>
                    <span className="font-mono text-[11px] text-slate-500">
                      {selectedIssue.latitude.toFixed(5)}, {selectedIssue.longitude.toFixed(5)}
                    </span>
                  </div>
                  <div className="w-full h-44 rounded-lg overflow-hidden border border-slate-200 relative z-0">
                    <MapContainer
                      key={selectedIssue.semanticIssueId}
                      center={[selectedIssue.latitude, selectedIssue.longitude]}
                      zoom={16}
                      scrollWheelZoom={false}
                      className="w-full h-full"
                    >
                      <TileLayer
                        attribution="&copy; OpenStreetMap"
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      />
                      <Marker
                        position={[selectedIssue.latitude, selectedIssue.longitude]}
                        icon={issuePinIcon}
                      />
                    </MapContainer>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="truncate">{selectedIssue.reportedAddress}</span>
                    <a
                      href={`https://www.google.com/maps?q=${selectedIssue.latitude},${selectedIssue.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-teal-700 font-medium hover:underline shrink-0 ml-2"
                    >
                      Directions
                    </a>
                  </div>
                </div>

                {/* Assigned Lead Officer Card */}
                <div className="bg-white rounded-xl p-5 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900">Assigned Lead Officer</span>
                    {canAssignLead && (
                      <button
                        type="button"
                        onClick={() => setShowAssignModal(true)}
                        className="px-2.5 py-1 rounded-md border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-50"
                      >
                        {selectedIssue.delegatedToName ? "Reassign" : "Assign"}
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 border border-slate-100">
                    <div className="w-9 h-9 rounded-full bg-slate-200 text-slate-700 font-semibold text-xs flex items-center justify-center shrink-0">
                      {(selectedIssue.delegatedToName || "UN").slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 truncate">
                        {selectedIssue.delegatedToName || "Unassigned"}
                      </div>
                      <div className="text-xs text-slate-500">
                        {selectedIssue.delegatedToName
                          ? `${selectedIssue.category} Lead`
                          : "Department Head can assign a lead officer"}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column */}
              <div className="lg:col-span-7 space-y-4">
                <div className="bg-white rounded-xl p-5 border border-slate-200 space-y-4">
                  <h2 className="font-heading text-sm font-semibold text-slate-900">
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
                            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold ${
                              done
                                ? "bg-teal-700 text-white"
                                : active
                                ? "border-2 border-teal-700 bg-teal-50 text-teal-800"
                                : "bg-slate-100 text-slate-400"
                            }`}
                          >
                            {done ? "✓" : idx + 1}
                          </div>
                          <span
                            className={`text-[11px] leading-tight ${
                              active ? "font-semibold text-teal-800" : "text-slate-500"
                            }`}
                          >
                            {st.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-white rounded-xl p-5 border border-slate-200 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-4 border-b border-slate-100">
                      <button
                        type="button"
                        onClick={() => setDetailTab("updates")}
                        className={`pb-2 text-xs font-semibold border-b-2 transition-colors ${
                          detailTab === "updates"
                            ? "border-teal-700 text-teal-800"
                            : "border-transparent text-slate-500"
                        }`}
                      >
                        Progress Updates ({(selectedIssue.timeline || []).length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setDetailTab("history")}
                        className={`pb-2 text-xs font-semibold border-b-2 transition-colors ${
                          detailTab === "history"
                            ? "border-teal-700 text-teal-800"
                            : "border-transparent text-slate-500"
                        }`}
                      >
                        Activity History
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowUpdateBox((v) => !v)}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors"
                    >
                      Post Update
                    </button>
                  </div>

                  {showUpdateBox && (
                    <form
                      onSubmit={handlePostProgress}
                      className="p-3.5 rounded-lg bg-slate-50 space-y-3 border border-slate-200"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <select
                          value={updateStatusVal}
                          onChange={(e) => setUpdateStatusVal(e.target.value)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium"
                        >
                          <option value="WORK_ASSIGNED">Assigned</option>
                          <option value="WORK_IN_PROGRESS">In Progress</option>
                          <option value="REPORTED">Reported / Pending</option>
                        </select>
                        <input
                          type="text"
                          value={updateNote}
                          onChange={(e) => setUpdateNote(e.target.value)}
                          placeholder="Enter progress note (e.g., Repair team dispatched, material arranged)..."
                          className="sm:col-span-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                          required
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setShowUpdateBox(false)}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={submitting}
                          className="px-4 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-medium"
                        >
                          {submitting ? "Saving..." : "Save Update"}
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="space-y-2.5">
                    {(selectedIssue.timeline || [])
                      .slice()
                      .reverse()
                      .map((entry, i) => (
                        <div
                          key={`${entry.timestamp}-${i}`}
                          className="p-3.5 rounded-lg bg-slate-50 border border-slate-100"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-900">
                              {entry.status.replace(/_/g, " ")}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              {new Date(entry.timestamp).toLocaleString()} • {entry.actor}
                            </span>
                          </div>
                          {entry.note && (
                            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                              {entry.note}
                            </p>
                          )}
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : mainTab === "queue" ? (
          /* TAB 1: ISSUE QUEUE */
          <div className="space-y-5">
            {/* 5 KPI Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
              {[
                { label: "Total", value: counts.total, tone: "text-slate-900", accent: "border-l-slate-800" },
                { label: "Pending", value: counts.pending, tone: "text-amber-700", accent: "border-l-amber-600" },
                { label: "In Progress", value: counts.inProgress, tone: "text-teal-700", accent: "border-l-teal-700" },
                { label: "Resolved", value: counts.resolved, tone: "text-emerald-700", accent: "border-l-emerald-600" },
                { label: "Flagged", value: counts.flagged, tone: "text-rose-700", accent: "border-l-rose-600" },
              ].map((k) => (
                <div
                  key={k.label}
                  className={`bg-white rounded-xl px-5 py-4 border border-slate-200 border-l-4 ${k.accent} shadow-sm`}
                >
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                    {k.label}
                  </div>
                  <div className={`font-heading text-3xl font-bold tabular-nums mt-1 ${k.tone}`}>
                    {k.value}
                  </div>
                </div>
              ))}
            </div>

            {/* Queue Table Card */}
            <section className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-5 border-b border-slate-200 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-heading text-lg font-bold text-slate-900">
                    Issue Queue ({queueRows.length})
                  </h2>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search ID, title, or area..."
                      className="w-60 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-teal-700"
                    />
                    <select
                      aria-label="Priority Filter"
                      value={priorityFilter}
                      onChange={(e) => setPriorityFilter(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800"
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
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800"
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
                      className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-800 hover:bg-slate-50"
                    >
                      Refresh
                    </button>
                  </div>
                </div>

                {/* Status Filter Pills */}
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
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                        statusFilter === s.id
                          ? "bg-slate-900 text-white"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200/70"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {loading ? (
                <div className="p-10 text-center text-xs text-slate-500">
                  Loading department work orders...
                </div>
              ) : queueRows.length === 0 ? (
                <div className="p-12 text-center space-y-1">
                  <p className="text-sm font-semibold text-slate-800">
                    No issues in queue
                  </p>
                  <p className="text-xs text-slate-500">
                    Newly reported issues for this district and department will appear here.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-700">
                        <th className="py-3 px-4">Issue</th>
                        <th className="py-3 px-3">Priority</th>
                        <th className="py-3 px-3">Status</th>
                        <th className="py-3 px-3">Lead Officer</th>
                        <th className="py-3 px-3 hidden md:table-cell">Reported</th>
                        <th className="py-3 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/80 text-sm">
                      {queueRows.map((item) => (
                        <tr
                          key={item.semanticIssueId}
                          className="hover:bg-slate-50/80 transition-colors"
                        >
                          <td className="py-4 px-4">
                            <div className="flex items-center gap-3.5 min-w-0">
                              <CleanThumb
                                src={item.beforeMedia?.thumbnail}
                                alt={item.subcategory}
                              />
                              <div className="min-w-0">
                                <div className="font-mono text-xs font-medium text-slate-500">
                                  {item.semanticIssueId}
                                </div>
                                <div className="text-base font-semibold text-slate-900 truncate max-w-[280px]">
                                  {item.subcategory}
                                </div>
                                <div className="text-sm text-slate-600 truncate max-w-[300px]">
                                  {item.reportedAddress}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-3 whitespace-nowrap">
                            <span
                              className={`px-3 py-1 rounded-md border text-xs font-semibold ${SEVERITY_PILL[item.severity]}`}
                            >
                              {item.severity}
                            </span>
                          </td>
                          <td className="py-4 px-3 whitespace-nowrap">
                            <span
                              className={`px-3 py-1 rounded-md border text-xs font-semibold ${STATUS_PILL[item.status]}`}
                            >
                              {ISSUE_STATUS_META[item.status]?.label || item.status}
                            </span>
                          </td>
                          <td className="py-4 px-3 text-sm text-slate-800 font-medium whitespace-nowrap">
                            {item.delegatedToName || "Unassigned"}
                          </td>
                          <td className="py-4 px-3 text-sm text-slate-600 whitespace-nowrap hidden md:table-cell">
                            {new Date(item.createdAt).toLocaleDateString()}
                          </td>
                          <td className="py-4 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => openIssueDetail(item)}
                              className="px-4 py-2 rounded-lg border border-slate-300 text-slate-800 text-sm font-medium hover:bg-slate-100 transition-colors"
                            >
                              View Details
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        ) : mainTab === "flagged" ? (
          /* TAB 2: FLAGGED ISSUES */
          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-heading text-base font-semibold text-slate-900">
                  Flagged Issues ({flaggedRows.length})
                </h2>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by Issue ID or title..."
                  className="w-60 rounded-lg border border-slate-200 px-3 py-1.5 text-xs focus:outline-none focus:border-teal-700"
                />
              </div>
              <div className="flex items-center gap-1.5">
                {[
                  { id: "all", label: `All (${counts.flagged})` },
                  { id: "pending", label: "Pending Review" },
                  { id: "reviewed", label: "Reviewed" },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFlagSubTab(f.id as "all" | "pending" | "reviewed")}
                    className={`px-3 py-1 rounded-md text-xs font-medium ${
                      flagSubTab === f.id
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {flaggedRows.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-500">
                No flagged issues.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {flaggedRows.map((item) => (
                  <div
                    key={item.semanticIssueId}
                    className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-xs text-slate-500 mr-3">
                        {item.semanticIssueId}
                      </span>
                      <span className="text-sm font-semibold text-slate-900">
                        {item.subcategory}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="px-2.5 py-0.5 rounded-md border border-rose-200 bg-rose-50 text-rose-700 text-xs font-medium">
                        {item.redFlag?.reasonCode || "Flagged"}
                      </span>
                      <button
                        type="button"
                        onClick={() => openIssueDetail(item)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-100"
                      >
                        View Details
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        ) : mainTab === "completed" ? (
          /* TAB 3: COMPLETED ISSUES */
          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-heading text-base font-semibold text-slate-900">
                  Completed Issues ({completedRows.length})
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  {user?.role === "ADMIN" && (
                    <select
                      aria-label="Category Filter"
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
                    >
                      <option value="ALL">Department: All</option>
                      {CATEGORY_LIST.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.fullName}
                        </option>
                      ))}
                    </select>
                  )}
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by Issue ID or title..."
                    className="w-60 rounded-lg border border-slate-200 px-3 py-1.5 text-xs focus:outline-none focus:border-teal-700"
                  />
                </div>
              </div>
            </div>

            {completedRows.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-500">
                No completed issues yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {completedRows.map((item) => (
                  <div
                    key={item.semanticIssueId}
                    className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-xs text-slate-500 mr-3">
                        {item.semanticIssueId}
                      </span>
                      <span className="text-sm font-semibold text-slate-900">
                        {item.subcategory}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-slate-600">
                        {item.delegatedToName || "Department Engineer"}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-md border text-[11px] font-medium ${STATUS_PILL[item.status]}`}
                      >
                        {ISSUE_STATUS_META[item.status]?.label || item.status}
                      </span>
                      <button
                        type="button"
                        onClick={() => openIssueDetail(item)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-100"
                      >
                        View Details
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        ) : null}

        {/* TEAM LEADS TAB (Department Head / Admin only) */}
        {!selectedIssue && mainTab === "team" && canAssignLead && (
          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-heading text-sm font-semibold text-slate-900">
                  Department Lead Officers ({team.length})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Create Lead Officer credentials for {districtFilter === "ALL" ? "your district" : districtFilter} • {CIVIC_CATEGORIES[deptCode].fullName}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const distSlug = (user?.districtCode || "SAN").toLowerCase();
                  const deptSlug = deptCode.toLowerCase();
                  setNewLeadEmail(`lead.${deptSlug}.${distSlug}@jansetu.gov.in`);
                  setShowCreateLeadModal(true);
                }}
                className="px-3.5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-medium transition-colors"
              >
                Add Lead Officer
              </button>
            </div>

            {team.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-500">
                No Lead Officers added yet for this department.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="py-2.5 px-4">Officer Name</th>
                      <th className="py-2.5 px-4">Designation</th>
                      <th className="py-2.5 px-4">Role</th>
                      <th className="py-2.5 px-4">Department</th>
                      <th className="py-2.5 px-4 text-right">Active Assigned</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {team.map((member) => {
                      const liveAssignedCount = items.filter(
                        (it) =>
                          it.status !== "CLOSED" &&
                          it.status !== "DISCARDED" &&
                          ((it.delegatedToOfficerId && it.delegatedToOfficerId === member.officerId) ||
                            (it.delegatedToName &&
                              it.delegatedToName.trim().toLowerCase() === member.name.trim().toLowerCase()))
                      ).length;
                      return (
                        <tr key={member.officerId} className="hover:bg-slate-50/80">
                          <td className="py-3 px-4 font-semibold text-slate-900">{member.name}</td>
                          <td className="py-3 px-4 text-slate-600">{member.designation}</td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium text-[11px]">
                              {member.role === "FIELD_JE" ? "Lead Officer" : member.role}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-600">{member.departmentCode}</td>
                          <td className="py-3 px-4 text-right font-mono text-slate-700">
                            {liveAssignedCount}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </main>

      {/* ASSIGN LEAD OFFICER MODAL */}
      {showAssignModal && selectedIssue && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleAssignSubmit}
            className="w-full max-w-md bg-white rounded-2xl p-5 shadow-xl border border-slate-200 space-y-4"
          >
            <h3 className="font-heading text-base font-semibold text-slate-900">
              Assign Lead Officer • {selectedIssue.semanticIssueId}
            </h3>
            <label className="block space-y-1 text-xs">
              <span className="font-medium text-slate-600">Select Lead Officer</span>
              <select
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium"
              >
                {team.map((t) => (
                  <option key={t.officerId} value={t.officerId}>
                    {t.name} — {t.designation}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-medium text-slate-600">Directive / Note</span>
              <textarea
                rows={3}
                value={directiveText}
                onChange={(e) => setDirectiveText(e.target.value)}
                placeholder="Instructions for the assigned lead officer..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAssignModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-medium"
              >
                {submitting ? "Assigning..." : "Assign Lead"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* FLAG ISSUE MODAL */}
      {showFlagModal && selectedIssue && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleRaiseFlagSubmit}
            className="w-full max-w-md bg-white rounded-2xl p-5 shadow-xl border border-slate-200 space-y-4"
          >
            <h3 className="font-heading text-base font-semibold text-rose-700">
              Flag Issue • {selectedIssue.semanticIssueId}
            </h3>
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <span>
                Distance to pin:{" "}
                <strong className={distanceToSelected <= 50 ? "text-teal-700" : "text-rose-700"}>
                  {distanceToSelected}m
                </strong>{" "}
                (max 50m)
              </span>
              {distanceToSelected > 50 && (
                <button
                  type="button"
                  onClick={() =>
                    onSimulateOfficerGps(selectedIssue.latitude, selectedIssue.longitude, 5)
                  }
                  className="px-2.5 py-1 rounded-md bg-teal-50 text-teal-800 border border-teal-200 font-medium"
                >
                  Align GPS
                </button>
              )}
            </div>
            <label className="block space-y-1 text-xs">
              <span className="font-medium text-slate-600">Flag Reason</span>
              <select
                value={flagReason}
                onChange={(e) => setFlagReason(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-medium"
              >
                {RED_FLAG_REASONS.map((r) => (
                  <option key={r.code} value={r.code}>
                    {r.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-medium text-slate-600">Explanation</span>
              <textarea
                rows={3}
                value={flagExplanation}
                onChange={(e) => setFlagExplanation(e.target.value)}
                placeholder="On-site inspection notes..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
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
                  className="w-full py-2.5 rounded-xl border border-dashed border-slate-300 text-xs font-medium text-teal-700"
                >
                  Capture On-Site Proof Photo
                </button>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowFlagModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !flagMediaId}
                className="px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-medium disabled:opacity-50"
              >
                {submitting ? "Submitting..." : "Submit Flag"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SUBMIT RESOLUTION MODAL (30m Geofence) */}
      {showResolveModal && selectedIssue && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleResolveSubmit}
            className="w-full max-w-md bg-white rounded-2xl p-5 shadow-xl border border-slate-200 space-y-4"
          >
            <h3 className="font-heading text-base font-semibold text-slate-900">
              Submit Resolution • {selectedIssue.semanticIssueId}
            </h3>
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <span>
                Distance to pin:{" "}
                <strong className={distanceToSelected <= 30 ? "text-teal-700" : "text-rose-700"}>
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
                  className="px-2.5 py-1 rounded-md bg-teal-50 text-teal-800 border border-teal-200 font-medium"
                >
                  Align GPS
                </button>
              )}
            </div>
            <label className="block space-y-1 text-xs">
              <span className="font-medium text-slate-600">Resolution Notes</span>
              <textarea
                rows={3}
                value={resolveNotes}
                onChange={(e) => setResolveNotes(e.target.value)}
                placeholder="Describe repair work completed..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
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
                  className="w-full py-2.5 rounded-xl border border-dashed border-slate-300 text-xs font-medium text-teal-700"
                >
                  Capture After-Repair Proof Photo
                </button>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowResolveModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !resolveMediaId}
                className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-medium disabled:opacity-50"
              >
                {submitting ? "Submitting..." : "Submit Resolution"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ADD LEAD OFFICER MODAL */}
      {showCreateLeadModal && canAssignLead && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateLeadSubmit}
            className="w-full max-w-md bg-white rounded-2xl p-5 shadow-xl border border-slate-200 space-y-4"
          >
            <div>
              <h3 className="font-heading text-base font-semibold text-slate-900">
                Add Department Lead Officer
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {districtFilter === "ALL" ? "District" : districtFilter} • {CIVIC_CATEGORIES[deptCode].fullName}
              </p>
            </div>
            <label className="block space-y-1 text-xs">
              <span className="font-medium text-slate-600">Full Name</span>
              <input
                type="text"
                value={newLeadName}
                onChange={(e) => setNewLeadName(e.target.value)}
                placeholder="e.g. JE Amit Kulkarni"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                required
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-medium text-slate-600">Designation</span>
              <input
                type="text"
                value={newLeadDesignation}
                onChange={(e) => setNewLeadDesignation(e.target.value)}
                placeholder="Junior Engineer / Sub-Engineer"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                required
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-medium text-slate-600">Department Email</span>
              <input
                type="email"
                value={newLeadEmail}
                onChange={(e) => setNewLeadEmail(e.target.value)}
                placeholder="lead.rd.san@jansetu.gov.in"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-mono"
                required
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-medium text-slate-600">Generic / Access Password</span>
              <input
                type="password"
                value={newLeadPassword}
                onChange={(e) => setNewLeadPassword(e.target.value)}
                placeholder="Min 6 characters"
                minLength={6}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                required
              />
            </label>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowCreateLeadModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-medium disabled:opacity-50"
              >
                {submitting ? "Creating..." : "Create Lead Account"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
