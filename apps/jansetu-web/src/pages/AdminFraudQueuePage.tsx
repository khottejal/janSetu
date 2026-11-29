import React, { useCallback, useEffect, useMemo, useState } from "react";
import { MapContainer, Marker, TileLayer } from "react-leaflet";
import L from "leaflet";
import { extractApiError } from "../config/apiClient";
import { CIVIC_CATEGORIES, CATEGORY_LIST } from "../constants/categories";
import {
  createDepartmentHead,
  discardFakeIssue,
  dismissRedFlag,
  fetchAdminFraudConsole,
  fetchDepartmentHeads,
} from "../services/workforceApi";
import type {
  AuthUser,
  DepartmentCode,
  DepartmentHeadRecord,
  FraudQueueItem,
} from "../types/api";

const issuePinIcon = L.divIcon({
  className: "",
  html: `<div style="width:18px;height:18px;border-radius:9999px;background:#be123c;border:3px solid #ffffff;box-shadow:0 2px 8px rgba(15,23,42,0.45);"></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

const DISTRICTS = [
  { code: "SAN", name: "Sangli District" },
  { code: "KOL", name: "Kolhapur District" },
  { code: "MUM", name: "Mumbai District" },
  { code: "PUN", name: "Pune District" },
  { code: "SAT", name: "Satara District" },
];

const DISTRICT_NAME_MAP: Record<string, string> = Object.fromEntries(
  DISTRICTS.map((d) => [d.code, d.name])
);

const CleanThumb: React.FC<{ src?: string; alt: string; className?: string }> = ({
  src,
  alt,
  className = "w-full h-36 rounded-lg",
}) => {
  const [broken, setBroken] = useState(false);
  if (!src || broken) {
    return (
      <div
        className={`${className} bg-slate-100 border border-slate-200 flex items-center justify-center text-[11px] font-medium text-slate-400 shrink-0`}
      >
        No Photo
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

interface AdminFraudQueuePageProps {
  user: AuthUser | null;
  onOpenAdminLogin: () => void;
  onLogout: () => void;
  onApiError: (msg: string, code?: string, corrId?: string) => void;
  onDataChanged: () => void;
}

export const AdminFraudQueuePage: React.FC<AdminFraudQueuePageProps> = ({
  user,
  onOpenAdminLogin,
  onLogout,
  onApiError,
  onDataChanged,
}) => {
  const [tab, setTab] = useState<"queue" | "heads">("queue");
  const [queue, setQueue] = useState<FraudQueueItem[]>([]);
  const [heads, setHeads] = useState<DepartmentHeadRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  // Scoped filters for Flagged Verification
  const [districtFilter, setDistrictFilter] = useState<string>("ALL");
  const [deptFilter, setDeptFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Review state
  const [penalizeReporter, setPenalizeReporter] = useState(true);
  const [auditNotes, setAuditNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Department Head registration modal state
  const [headDistrictFilter, setHeadDistrictFilter] = useState<string>("ALL");
  const [headDeptFilter, setHeadDeptFilter] = useState<string>("ALL");
  const [showCreateHeadModal, setShowCreateHeadModal] = useState(false);
  const [newHeadDistrict, setNewHeadDistrict] = useState("SAN");
  const [newHeadDept, setNewHeadDept] = useState<DepartmentCode>("RD");
  const [newHeadName, setNewHeadName] = useState("");
  const [newHeadDesignation, setNewHeadDesignation] = useState("Department Head");
  const [newHeadEmail, setNewHeadEmail] = useState("head.rd.san@jansetu.gov.in");
  const [newHeadPassword, setNewHeadPassword] = useState("");

  const isAdmin = user?.role === "ADMIN";

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const loadConsole = useCallback(async () => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [consoleRes, headsRes] = await Promise.all([
        fetchAdminFraudConsole(),
        fetchDepartmentHeads(),
      ]);
      setQueue(consoleRes.queue || []);
      setHeads(headsRes || []);
    } catch (err) {
      const parsed = extractApiError(err);
      onApiError(parsed.message, parsed.code, parsed.correlationId);
    } finally {
      setLoading(false);
    }
  }, [isAdmin, onApiError]);

  useEffect(() => {
    loadConsole();
  }, [loadConsole]);

  const filteredQueue = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return queue.filter((item) => {
      if (districtFilter !== "ALL") {
        const distKw = (DISTRICT_NAME_MAP[districtFilter] || districtFilter)
          .replace(/\s*district$/i, "")
          .toLowerCase();
        const hay = `${item.districtName || ""} ${item.reportedAddress || ""}`.toLowerCase();
        if (!hay.includes(distKw)) return false;
      }
      if (deptFilter !== "ALL" && item.departmentCode !== deptFilter) {
        return false;
      }
      if (q) {
        const text = `${item.semanticIssueId} ${item.reportedAddress} ${item.category} ${item.officerName} ${item.districtName || ""}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [queue, districtFilter, deptFilter, searchQuery]);

  // Group flagged issues strictly by District -> Department so nothing is dumped in one mixed bucket
  const groupedQueue = useMemo(() => {
    const groups = new Map<
      string,
      {
        key: string;
        districtName: string;
        departmentCode: DepartmentCode;
        departmentName: string;
        items: FraudQueueItem[];
      }
    >();
    for (const item of filteredQueue) {
      const distName = item.districtName || "Unspecified District";
      const deptName =
        CIVIC_CATEGORIES[item.departmentCode]?.fullName || item.category || item.departmentCode;
      const key = `${distName}__${item.departmentCode}`;
      if (!groups.has(key)) {
        groups.set(key, {
          key,
          districtName: distName,
          departmentCode: item.departmentCode,
          departmentName: deptName,
          items: [],
        });
      }
      groups.get(key)!.items.push(item);
    }
    return Array.from(groups.values()).sort((a, b) =>
      a.districtName.localeCompare(b.districtName) || a.departmentName.localeCompare(b.departmentName)
    );
  }, [filteredQueue]);

  const selectedItem = useMemo(
    () => queue.find((q) => q.semanticIssueId === selectedId) || null,
    [queue, selectedId]
  );

  const filteredHeads = useMemo(() => {
    return heads.filter((h) => {
      if (headDistrictFilter !== "ALL" && h.districtCode !== headDistrictFilter) return false;
      if (headDeptFilter !== "ALL" && h.departmentCode !== headDeptFilter) return false;
      return true;
    });
  }, [heads, headDistrictFilter, headDeptFilter]);

  const distinctFlaggedDistricts = useMemo(() => {
    return new Set(queue.map((q) => q.districtName || "District")).size;
  }, [queue]);

  const handleConfirmDiscard = async () => {
    if (!selectedItem) return;
    setSubmitting(true);
    try {
      await discardFakeIssue({
        semanticIssueId: selectedItem.semanticIssueId,
        discardReason: selectedItem.reasonCode,
        auditNotes: auditNotes.trim() || "Verified invalid/fake by Central Admin. Closed everywhere.",
        penalizeReporter,
      });
      setSelectedId(null);
      setAuditNotes("");
      await loadConsole();
      onDataChanged();
      showToast(`Issue ${selectedItem.semanticIssueId} closed and removed from all views.`);
    } catch (err) {
      const parsed = extractApiError(err);
      onApiError(parsed.message, parsed.code, parsed.correlationId);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRejectFlag = async () => {
    if (!selectedItem) return;
    setSubmitting(true);
    try {
      await dismissRedFlag({
        semanticIssueId: selectedItem.semanticIssueId,
        auditNotes:
          auditNotes.trim() ||
          "Flag rejected by Central Admin. Issue returned to department queue.",
      });
      setSelectedId(null);
      setAuditNotes("");
      await loadConsole();
      onDataChanged();
      showToast(`Flag rejected. ${selectedItem.semanticIssueId} returned to department queue.`);
    } catch (err) {
      const parsed = extractApiError(err);
      onApiError(parsed.message, parsed.code, parsed.correlationId);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDistrictOrDeptChange = (dist: string, dept: DepartmentCode) => {
    setNewHeadDistrict(dist);
    setNewHeadDept(dept);
    setNewHeadEmail(`head.${dept.toLowerCase()}.${dist.toLowerCase()}@jansetu.gov.in`);
  };

  const handleCreateHeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHeadName.trim() || !newHeadEmail.trim() || !newHeadPassword.trim()) return;
    setSubmitting(true);
    try {
      await createDepartmentHead({
        name: newHeadName.trim(),
        email: newHeadEmail.trim(),
        password: newHeadPassword,
        designation: newHeadDesignation.trim() || "Department Head",
        districtCode: newHeadDistrict,
        departmentCode: newHeadDept,
      });
      setShowCreateHeadModal(false);
      setNewHeadName("");
      setNewHeadPassword("");
      setNewHeadDesignation("Department Head");
      await loadConsole();
      showToast("Department Head registered successfully.");
    } catch (err) {
      const parsed = extractApiError(err);
      onApiError(parsed.message, parsed.code, parsed.correlationId);
    } finally {
      setSubmitting(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl p-7 shadow-sm border border-slate-200 text-center space-y-4">
          <h1 className="font-heading text-xl font-semibold text-slate-900 tracking-tight">
            JanSetu Central Admin
          </h1>
          <p className="text-xs text-slate-500 leading-relaxed">
            Sign in with Central Admin credentials (email and password) to verify flagged issues and register District Department Heads.
          </p>
          <button
            type="button"
            onClick={onOpenAdminLogin}
            className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-medium text-sm transition-colors"
          >
            Sign In as Central Admin
          </button>
        </div>
      </div>
    );
  }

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
          <div className="flex flex-wrap items-center gap-3 min-w-0">
            <span className="font-heading text-lg font-bold tracking-tight text-white">
              JanSetu Central Admin
            </span>
            <span className="text-slate-600 hidden sm:inline">/</span>
            <span className="px-3 py-1 rounded-md bg-teal-600/25 border border-teal-400/30 text-teal-200 text-sm font-semibold">
              All Districts
            </span>
            <span className="text-base font-semibold text-white truncate">
              Governance &amp; Flag Verification
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-3 pr-4 border-r border-slate-700">
              <div className="w-9 h-9 rounded-full bg-slate-700 text-white text-sm font-semibold flex items-center justify-center">
                {(user?.name || "AD").slice(0, 2).toUpperCase()}
              </div>
              <div className="text-sm leading-tight">
                <div className="font-semibold text-white truncate max-w-[160px]">
                  {user?.name}
                </div>
                <div className="text-xs text-slate-300">Central Admin</div>
              </div>
            </div>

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
              { id: "queue", label: `Flagged Verification (${queue.length})` },
              { id: "heads", label: `Department Heads (${heads.length})` },
            ].map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTab(t.id as "queue" | "heads");
                    setSelectedId(null);
                  }}
                  className={`h-full border-b-2 text-sm font-semibold transition-colors ${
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

      <main className="flex-1 max-w-7xl w-full mx-auto px-5 py-6 space-y-5">
        {/* KPI Row — Scoped Strictly to Active Tab */}
        {!selectedItem && tab === "queue" && (
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white rounded-xl p-5 border border-slate-200 border-l-4 border-l-rose-600 shadow-sm">
              <div className="text-3xl font-bold text-rose-700">{queue.length}</div>
              <div className="text-xs font-semibold text-slate-700 mt-1">
                Flagged Issues Pending Verification
              </div>
            </div>
            <div className="bg-white rounded-xl p-5 border border-slate-200 border-l-4 border-l-slate-800 shadow-sm">
              <div className="text-3xl font-bold text-slate-900">
                {distinctFlaggedDistricts}
              </div>
              <div className="text-xs font-semibold text-slate-700 mt-1">
                Districts with Flagged Items
              </div>
            </div>
          </section>
        )}

        {!selectedItem && tab === "heads" && (
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white rounded-xl p-5 border border-slate-200 border-l-4 border-l-teal-700 shadow-sm">
              <div className="text-3xl font-bold text-teal-800">{heads.length}</div>
              <div className="text-xs font-semibold text-slate-700 mt-1">
                Registered Department Heads
              </div>
            </div>
            <div className="bg-white rounded-xl p-5 border border-slate-200 border-l-4 border-l-slate-800 shadow-sm">
              <div className="text-3xl font-bold text-slate-900">
                {new Set(heads.map((h) => h.districtCode)).size}
              </div>
              <div className="text-xs font-semibold text-slate-700 mt-1">
                Districts Covered
              </div>
            </div>
          </section>
        )}

        {/* DETAIL REVIEW VIEW FOR A FLAGGED ISSUE */}
        {selectedItem && (
          <section className="space-y-4">
            <div className="bg-white rounded-xl p-4 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId(null);
                    setAuditNotes("");
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-50"
                >
                  Back to Queue
                </button>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-semibold text-slate-500">
                      {selectedItem.semanticIssueId}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-medium">
                      Flagged: {selectedItem.reasonCode}
                    </span>
                  </div>
                  <h2 className="font-heading text-base font-semibold text-slate-900 mt-0.5">
                    {selectedItem.districtName || "District"} •{" "}
                    {CIVIC_CATEGORIES[selectedItem.departmentCode]?.fullName ||
                      selectedItem.category}
                  </h2>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left Column: Evidence + Live Map */}
              <div className="lg:col-span-6 space-y-4">
                <div className="bg-white rounded-xl p-5 border border-slate-200 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 block">
                        Citizen Report Photo
                      </span>
                      <CleanThumb
                        src={
                          selectedItem.citizenMedia?.url ||
                          selectedItem.citizenMedia?.thumbnail
                        }
                        alt="Citizen report"
                        className="w-full h-40 rounded-lg"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 block">
                        Officer On-Site Proof
                      </span>
                      <CleanThumb
                        src={selectedItem.onSiteProofUrl}
                        alt="Officer proof"
                        className="w-full h-40 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="bg-slate-50 rounded-lg p-3.5 border border-slate-100 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between text-slate-500">
                      <span>
                        Flagged by:{" "}
                        <strong className="text-slate-900">{selectedItem.officerName}</strong>
                      </span>
                      <span className="font-mono text-[11px]">
                        GPS offset: {selectedItem.geofenceDistanceMeters}m
                      </span>
                    </div>
                    <p className="text-slate-800 leading-relaxed">
                      {selectedItem.explanation || "No additional explanation provided."}
                    </p>
                  </div>
                </div>

                {/* Live Issue Location Map */}
                <div className="bg-white rounded-xl p-4 border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900">
                      Live Issue Location
                    </span>
                    <span className="font-mono text-[11px] text-slate-500">
                      {selectedItem.latitude.toFixed(5)}, {selectedItem.longitude.toFixed(5)}
                    </span>
                  </div>
                  <div className="w-full h-48 rounded-lg overflow-hidden border border-slate-200 relative z-0">
                    <MapContainer
                      key={selectedItem.semanticIssueId}
                      center={[selectedItem.latitude, selectedItem.longitude]}
                      zoom={16}
                      scrollWheelZoom={false}
                      className="w-full h-full"
                    >
                      <TileLayer
                        attribution="&copy; OpenStreetMap"
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      />
                      <Marker
                        position={[selectedItem.latitude, selectedItem.longitude]}
                        icon={issuePinIcon}
                      />
                    </MapContainer>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="truncate">{selectedItem.reportedAddress}</span>
                    <a
                      href={`https://www.google.com/maps?q=${selectedItem.latitude},${selectedItem.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-teal-700 font-medium hover:underline shrink-0 ml-2"
                    >
                      Directions
                    </a>
                  </div>
                </div>
              </div>

              {/* Right Column: Admin Decision Panel */}
              <div className="lg:col-span-6 space-y-4">
                <div className="bg-white rounded-xl p-5 border border-slate-200 space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Central Admin Decision
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Confirming closes this issue and removes it from all maps and department queues. Rejecting sends it back to the department&apos;s active queue.
                    </p>
                  </div>

                  <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={penalizeReporter}
                      onChange={(e) => setPenalizeReporter(e.target.checked)}
                      className="rounded border-slate-300 text-rose-700"
                    />
                    <span>
                      Apply citizen reputation penalty (-15 points) if confirmed fake
                    </span>
                  </label>

                  <label className="block space-y-1.5 text-xs">
                    <span className="font-medium text-slate-600">
                      Admin Audit Note
                    </span>
                    <textarea
                      rows={4}
                      value={auditNotes}
                      onChange={(e) => setAuditNotes(e.target.value)}
                      placeholder="Document your verification findings..."
                      className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleConfirmDiscard}
                      className="py-2.5 px-4 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold transition-colors disabled:opacity-50"
                    >
                      {submitting ? "Processing..." : "Confirm & Close Everywhere"}
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleRejectFlag}
                      className="py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold transition-colors disabled:opacity-50"
                    >
                      {submitting ? "Processing..." : "Not Valid — Return to Dept"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* TAB 1: FLAGGED VERIFICATION (DISTRICT & DEPARTMENT GROUPED) */}
        {!selectedItem && tab === "queue" && (
          <section className="space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-heading text-base font-bold text-slate-900">
                  Flagged Issues by District &amp; Department
                </h2>
                <p className="text-xs font-medium text-slate-600 mt-0.5">
                  Filter or review each district and department section separately.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search ID, address, officer..."
                  className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-900 w-52 focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
                <select
                  value={districtFilter}
                  onChange={(e) => setDistrictFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800"
                >
                  <option value="ALL">District: All</option>
                  {DISTRICTS.map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.name}
                    </option>
                  ))}
                </select>
                <select
                  value={deptFilter}
                  onChange={(e) => setDeptFilter(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
                >
                  <option value="ALL">Department: All</option>
                  {CATEGORY_LIST.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.fullName}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={loadConsole}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-50"
                >
                  Refresh
                </button>
              </div>
            </div>

            {loading ? (
              <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-xs text-slate-500">
                Loading flagged verification queue...
              </div>
            ) : groupedQueue.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-xs text-slate-500">
                No flagged issues match the selected District / Department filters.
              </div>
            ) : (
              groupedQueue.map((group) => (
                <div
                  key={group.key}
                  className="bg-white rounded-xl border border-slate-200 overflow-hidden"
                >
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="px-2 py-0.5 rounded bg-slate-900 text-white text-[11px] font-semibold">
                        {group.districtName}
                      </span>
                      <span className="text-xs font-semibold text-slate-900">
                        {group.departmentName}
                      </span>
                    </div>
                    <span className="text-xs font-medium text-slate-500">
                      {group.items.length} flagged
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          <th className="py-2.5 px-4">Issue ID</th>
                          <th className="py-2.5 px-4">Location</th>
                          <th className="py-2.5 px-4">Flag Reason</th>
                          <th className="py-2.5 px-4">Flagged By</th>
                          <th className="py-2.5 px-4 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {group.items.map((item) => (
                          <tr key={item.semanticIssueId} className="hover:bg-slate-50/80">
                            <td className="py-3 px-4 font-mono font-medium text-slate-700 whitespace-nowrap">
                              {item.semanticIssueId}
                            </td>
                            <td className="py-3 px-4 text-slate-700 max-w-xs truncate">
                              {item.reportedAddress}
                            </td>
                            <td className="py-3 px-4">
                              <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-medium">
                                {item.reasonCode}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-slate-600">
                              {item.officerName}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <button
                                type="button"
                                onClick={() => setSelectedId(item.semanticIssueId)}
                                className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 font-medium hover:bg-slate-100"
                              >
                                Review
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))
            )}
          </section>
        )}

        {/* TAB 2: DEPARTMENT HEADS MANAGEMENT */}
        {!selectedItem && tab === "heads" && (
          <section className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-heading text-base font-bold text-slate-900">
                  District Department Heads ({filteredHeads.length})
                </h2>
                <p className="text-xs font-medium text-slate-600 mt-0.5">
                  Register one Department Head per District and Department. They can then create Lead Officers inside their own portal.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={headDistrictFilter}
                  onChange={(e) => setHeadDistrictFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800"
                >
                  <option value="ALL">District: All</option>
                  {DISTRICTS.map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.name}
                    </option>
                  ))}
                </select>
                <select
                  value={headDeptFilter}
                  onChange={(e) => setHeadDeptFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800"
                >
                  <option value="ALL">Department: All</option>
                  {CATEGORY_LIST.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.fullName}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setShowCreateHeadModal(true)}
                  className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold shadow-xs transition-colors"
                >
                  Register Department Head
                </button>
              </div>
            </div>

            {filteredHeads.length === 0 ? (
              <div className="p-12 text-center text-sm font-medium text-slate-600">
                No Department Heads registered for this filter yet. Click &ldquo;Register Department Head&rdquo; to create one.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-700">
                      <th className="py-3 px-5">District</th>
                      <th className="py-3 px-5">Department</th>
                      <th className="py-3 px-5">Department Head</th>
                      <th className="py-3 px-5">Official Email</th>
                      <th className="py-3 px-5">Designation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/80 text-sm">
                    {filteredHeads.map((h) => (
                      <tr key={h.officerId} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3.5 px-5 font-semibold text-slate-900">
                          {DISTRICT_NAME_MAP[h.districtCode] || h.districtCode}
                        </td>
                        <td className="py-3.5 px-5 font-medium text-slate-800">
                          {CIVIC_CATEGORIES[h.departmentCode]?.fullName || h.departmentCode}
                        </td>
                        <td className="py-3.5 px-5 font-semibold text-slate-900">{h.name}</td>
                        <td className="py-3.5 px-5 font-mono text-xs font-medium text-slate-700">{h.email}</td>
                        <td className="py-3.5 px-5 text-slate-700">{h.designation}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </main>

      {/* REGISTER DEPARTMENT HEAD MODAL */}
      {showCreateHeadModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateHeadSubmit}
            className="w-full max-w-md bg-white rounded-2xl p-5 shadow-xl border border-slate-200 space-y-4"
          >
            <div>
              <h3 className="font-heading text-base font-semibold text-slate-900">
                Register Department Head
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Assigns a District + Department Head who can log in and manage Lead Officers.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1 text-xs">
                <span className="font-medium text-slate-600">District</span>
                <select
                  value={newHeadDistrict}
                  onChange={(e) => handleDistrictOrDeptChange(e.target.value, newHeadDept)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium bg-white"
                >
                  {DISTRICTS.map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1 text-xs">
                <span className="font-medium text-slate-600">Department</span>
                <select
                  value={newHeadDept}
                  onChange={(e) =>
                    handleDistrictOrDeptChange(newHeadDistrict, e.target.value as DepartmentCode)
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium bg-white"
                >
                  {CATEGORY_LIST.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.fullName}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="font-medium text-slate-600">Full Name</span>
              <input
                type="text"
                value={newHeadName}
                onChange={(e) => setNewHeadName(e.target.value)}
                placeholder="e.g. Rajesh Deshmukh"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                required
              />
            </label>

            <label className="block space-y-1 text-xs">
              <span className="font-medium text-slate-600">Designation</span>
              <input
                type="text"
                value={newHeadDesignation}
                onChange={(e) => setNewHeadDesignation(e.target.value)}
                placeholder="Executive Engineer / Department Head"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                required
              />
            </label>

            <label className="block space-y-1 text-xs">
              <span className="font-medium text-slate-600">Official Email</span>
              <input
                type="email"
                value={newHeadEmail}
                onChange={(e) => setNewHeadEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-mono"
                required
              />
            </label>

            <label className="block space-y-1 text-xs">
              <span className="font-medium text-slate-600">Access Password</span>
              <input
                type="password"
                value={newHeadPassword}
                onChange={(e) => setNewHeadPassword(e.target.value)}
                placeholder="Min 6 characters"
                minLength={6}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                required
              />
            </label>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowCreateHeadModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium disabled:opacity-50"
              >
                {submitting ? "Registering..." : "Register Head"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
