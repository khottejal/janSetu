import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { extractApiError } from "../config/apiClient";
import {
  discardFakeIssue,
  dismissRedFlag,
  fetchAdminFraudConsole,
  saveSlaBenchmarks,
  updateSocialKillSwitch,
} from "../services/workforceApi";
import type {
  AuthUser,
  FraudQueueItem,
  JurisdictionDirectoryRow,
  KillSwitchState,
  SlaBenchmarkConfig,
} from "../types/api";
import { SemanticIdBadge } from "../components/common/StatusBadge";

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
  const navigate = useNavigate();

  const [tab, setTab] = useState<"QUEUE" | "DIRECTORY" | "SLA">("QUEUE");
  const [queue, setQueue] = useState<FraudQueueItem[]>([]);
  const [killSwitch, setKillSwitch] = useState<KillSwitchState | null>(null);
  const [directory, setDirectory] = useState<JurisdictionDirectoryRow[]>([]);
  const [benchmarks, setBenchmarks] = useState<SlaBenchmarkConfig[]>([]);
  const [loading, setLoading] = useState(true);

  const [crisisReason, setCrisisReason] = useState(
    "Monsoon red alert crisis protocol active."
  );
  const [penalizeMap, setPenalizeMap] = useState<Record<string, boolean>>({});
  const [auditNotesMap, setAuditNotesMap] = useState<Record<string, string>>(
    {}
  );
  const [dirSearch, setDirSearch] = useState("");
  const [actionBanner, setActionBanner] = useState<string | null>(null);

  const isAdmin = user?.role === "ADMIN";

  const loadConsole = useCallback(async () => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetchAdminFraudConsole();
      setQueue(res.queue);
      setKillSwitch(res.killSwitch);
      setDirectory(res.directory);
      setBenchmarks(res.slaBenchmarks);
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

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-surface-container-lowest rounded-3xl p-6 shadow-float text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-fraud-crimson text-white mx-auto flex items-center justify-center">
            <span className="material-symbols-outlined text-[28px]">
              admin_panel_settings
            </span>
          </div>
          <h1 className="font-heading text-xl font-bold text-primary">
            Platform Admin Console
          </h1>
          <p className="text-xs text-on-surface-variant">
            Restricted exclusively to Cognito `ADMIN` claims (`ankita.mehta@jansetu.in`).
          </p>
          <button
            type="button"
            onClick={onOpenAdminLogin}
            className="w-full min-h-[48px] rounded-xl bg-fraud-crimson hover:bg-fraud-crimson-dark text-white font-semibold text-sm"
          >
            Sign In as Platform Admin
          </button>
          <button
            type="button"
            onClick={() => navigate("/")}
            className="w-full min-h-[44px] rounded-xl bg-surface-container-low text-xs font-semibold text-primary"
          >
            Return to Explore Map
          </button>
        </div>
      </div>
    );
  }

  const handleToggleKillSwitch = async () => {
    if (!killSwitch) return;
    try {
      const next = await updateSocialKillSwitch({
        action: killSwitch.paused ? "RESUME" : "PAUSE",
        reason: crisisReason,
      });
      setKillSwitch(next);
      setActionBanner(
        next.paused
          ? "🛑 Tier-4 Social Media Auto-Tweets PAUSED (Disaster Relief Mode)."
          : "✅ Tier-4 Social Media Auto-Tweets RESUMED."
      );
    } catch (err) {
      const parsed = extractApiError(err);
      onApiError(parsed.message, parsed.code, parsed.correlationId);
    }
  };

  const handleDiscard = async (semanticIssueId: string) => {
    try {
      await discardFakeIssue({
        semanticIssueId,
        discardReason: "CONFIRMED_FAKE_REPORT",
        auditNotes:
          auditNotesMap[semanticIssueId] ||
          "Site photo confirms no municipal asset defect.",
        penalizeReporter: penalizeMap[semanticIssueId] ?? true,
      });
      setActionBanner(
        `🗑️ ${semanticIssueId} discarded & permanently purged from live map.`
      );
      await loadConsole();
      onDataChanged();
    } catch (err) {
      const parsed = extractApiError(err);
      onApiError(parsed.message, parsed.code, parsed.correlationId);
    }
  };

  const handleDismiss = async (semanticIssueId: string) => {
    try {
      await dismissRedFlag({
        semanticIssueId,
        auditNotes:
          auditNotesMap[semanticIssueId] ||
          "Defect confirmed valid. Disciplinary warning logged against officer.",
      });
      setActionBanner(
        `↩️ Red Flag dismissed for ${semanticIssueId}. Ticket reverted to WORK_IN_PROGRESS.`
      );
      await loadConsole();
      onDataChanged();
    } catch (err) {
      const parsed = extractApiError(err);
      onApiError(parsed.message, parsed.code, parsed.correlationId);
    }
  };

  const filteredDirectory = directory.filter((row) =>
    `${row.officeId} ${row.officeName} ${row.districtName} ${row.deptHandle} ${row.mlaHandle}`
      .toLowerCase()
      .includes(dirSearch.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-surface text-on-surface pb-16">
      <header className="sticky top-0 z-30 bg-surface-container-lowest border-b border-error/20 shadow-sm px-4 py-3">
        <div className="max-w-7xl mx-auto space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => navigate("/")}
                aria-label="Back to map"
                className="w-9 h-9 rounded-full bg-surface-container-low text-primary flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[20px]">
                  arrow_back
                </span>
              </button>
              <div>
                <h1 className="font-heading text-base font-bold text-primary">
                  Central Admin Fraud &amp; Governance Console
                </h1>
                <p className="text-[11px] text-on-surface-variant">
                  Operator: {user.name} (ADMIN) • Audit Logged
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="px-3 py-1.5 rounded-lg bg-surface-container-low text-xs font-semibold text-primary"
            >
              Logout
            </button>
          </div>

          {killSwitch && (
            <div
              className={`rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 ${
                killSwitch.paused
                  ? "bg-error-container text-on-error-container"
                  : "bg-secondary-container/50 text-on-secondary-fixed"
              }`}
            >
              <div className="text-xs">
                <div className="font-bold">
                  🚨 Tier-4 Social Media Auto-Escalation:{" "}
                  {killSwitch.paused
                    ? "PAUSED (Disaster Relief Mode)"
                    : "ACTIVE"}
                </div>
                <div className="text-[11px] font-mono">
                  District Hourly Rate Cap: {killSwitch.districtHourlyPostsUsed}{" "}
                  / {killSwitch.districtHourlyPostsCap} posts this hour
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={crisisReason}
                  onChange={(e) => setCrisisReason(e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-outline-variant bg-white text-on-surface text-xs w-56"
                  placeholder="Kill-switch reason..."
                />
                <button
                  type="button"
                  onClick={handleToggleKillSwitch}
                  className={`min-h-[40px] px-4 rounded-xl text-xs font-bold text-white ${
                    killSwitch.paused
                      ? "bg-secondary hover:bg-on-secondary-fixed-variant"
                      : "bg-fraud-crimson hover:bg-fraud-crimson-dark"
                  }`}
                >
                  {killSwitch.paused
                    ? "Resume Auto-Tweets"
                    : "Emergency Kill-Switch (Pause)"}
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 space-y-4">
        {actionBanner && (
          <div className="p-3 rounded-xl bg-primary text-on-primary text-xs font-semibold flex items-center justify-between">
            <span>{actionBanner}</span>
            <button
              type="button"
              onClick={() => setActionBanner(null)}
              className="underline text-secondary-fixed"
            >
              Close
            </button>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab("QUEUE")}
            className={`min-h-[44px] px-4 rounded-full text-xs font-semibold ${
              tab === "QUEUE"
                ? "bg-fraud-crimson text-white"
                : "bg-surface-container-lowest text-on-surface shadow-sm"
            }`}
          >
            🚩 Fraud Review Queue ({queue.length})
          </button>

          <button
            type="button"
            onClick={() => setTab("DIRECTORY")}
            className={`min-h-[44px] px-4 rounded-full text-xs font-semibold ${
              tab === "DIRECTORY"
                ? "bg-primary text-on-primary"
                : "bg-surface-container-lowest text-on-surface shadow-sm"
            }`}
          >
            🗺️ Jurisdiction &amp; Social Handles
          </button>

          <button
            type="button"
            onClick={() => setTab("SLA")}
            className={`min-h-[44px] px-4 rounded-full text-xs font-semibold ${
              tab === "SLA"
                ? "bg-primary text-on-primary"
                : "bg-surface-container-lowest text-on-surface shadow-sm"
            }`}
          >
            ⏱️ AI SLA &amp; Counter Config
          </button>
        </div>

        {tab === "QUEUE" && (
          <div className="space-y-4">
            {loading ? (
              <div className="h-52 rounded-xl bg-surface-container animate-pulse" />
            ) : queue.length === 0 ? (
              <div className="bg-surface-container-lowest rounded-xl p-8 text-center shadow-sm space-y-1.5">
                <h2 className="font-heading text-base font-bold text-on-surface">
                  Fraud Review Queue Clear
                </h2>
                <p className="text-xs text-on-surface-variant">
                  No pending red-flagged tickets awaiting moderation.
                </p>
              </div>
            ) : (
              queue.map((item) => (
                <article
                  key={item.semanticIssueId}
                  className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden"
                >
                  <div className="px-4 py-3 bg-error-container/50 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <SemanticIdBadge semanticId={item.semanticIssueId} />
                      <span className="px-2.5 py-0.5 rounded-full bg-fraud-crimson text-white text-[11px] font-bold">
                        {item.reasonCode}
                      </span>
                    </div>
                    <span className="text-xs text-on-surface-variant">
                      {item.reportedAddress}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-surface-container">
                    <div className="p-4 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-primary">
                          1. Citizen Intake Evidence
                        </span>
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-surface-container-low text-primary">
                          Credibility: {item.reporterCredibilityScore}
                        </span>
                      </div>
                      <img
                        src={item.citizenMedia.url}
                        alt="Citizen evidence"
                        className="w-full h-48 object-cover rounded-xl bg-surface-container"
                      />
                      <div className="text-[11px] font-mono text-on-surface-variant">
                        Reporter: {item.reporterMaskedId} • GPS:{" "}
                        {item.latitude.toFixed(5)}, {item.longitude.toFixed(5)}
                      </div>
                    </div>

                    <div className="p-4 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-fraud-crimson">
                          2. Officer On-Site Proof ({item.officerName})
                        </span>
                        <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-secondary-container text-on-secondary-container">
                          {item.geofenceDistanceMeters}m Verified
                        </span>
                      </div>
                      <img
                        src={item.onSiteProofUrl}
                        alt="Officer site proof"
                        className="w-full h-48 object-cover rounded-xl bg-surface-container"
                      />
                      <p className="text-xs text-on-surface bg-surface-container-low p-2.5 rounded-xl">
                        <strong>Officer Explanation:</strong> {item.explanation}
                      </p>
                    </div>
                  </div>

                  <div className="p-4 bg-surface-container-low flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
                      <label className="flex items-center gap-2 text-xs font-semibold text-on-surface cursor-pointer">
                        <input
                          type="checkbox"
                          checked={penalizeMap[item.semanticIssueId] ?? true}
                          onChange={(e) =>
                            setPenalizeMap((p) => ({
                              ...p,
                              [item.semanticIssueId]: e.target.checked,
                            }))
                          }
                          className="w-4 h-4 accent-fraud-crimson"
                        />
                        <span>Penalize reporter credibility (-25)</span>
                      </label>
                      <input
                        type="text"
                        value={auditNotesMap[item.semanticIssueId] || ""}
                        onChange={(e) =>
                          setAuditNotesMap((m) => ({
                            ...m,
                            [item.semanticIssueId]: e.target.value,
                          }))
                        }
                        placeholder="Admin audit notes..."
                        className="flex-1 min-w-[200px] min-h-[40px] px-3 rounded-lg border border-outline-variant bg-white text-xs"
                      />
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleDismiss(item.semanticIssueId)}
                        className="min-h-[44px] px-4 rounded-xl border border-outline-variant bg-white text-primary text-xs font-semibold"
                      >
                        ↩️ Dismiss Flag (Warn Officer)
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDiscard(item.semanticIssueId)}
                        className="min-h-[44px] px-4 rounded-xl bg-fraud-crimson hover:bg-fraud-crimson-dark text-white text-xs font-bold"
                      >
                        🗑️ Confirm Fake &amp; Discard (Purge Map)
                      </button>
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>
        )}

        {tab === "DIRECTORY" && (
          <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-base font-semibold text-on-surface">
                Urban &amp; Rural Jurisdiction Directory
              </h2>
              <input
                type="text"
                value={dirSearch}
                onChange={(e) => setDirSearch(e.target.value)}
                placeholder="Filter ward, block, @handle..."
                className="px-3 py-2 rounded-lg border border-outline-variant text-xs w-64"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-surface-container text-on-surface-variant">
                    <th className="py-2.5 pr-3">Office ID</th>
                    <th className="py-2.5 pr-3">Jurisdiction</th>
                    <th className="py-2.5 pr-3">Dual-Target Heads</th>
                    <th className="py-2.5">Tier-4 Social Handles</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-container-low">
                  {filteredDirectory.map((row) => (
                    <tr key={row.officeId}>
                      <td className="py-3 pr-3 font-mono font-bold text-primary">
                        {row.officeId}
                      </td>
                      <td className="py-3 pr-3">
                        <div className="font-semibold text-on-surface">
                          {row.officeName}
                        </div>
                        <div className="text-[11px] text-on-surface-variant">
                          {row.hierarchyType} • {row.districtName}
                        </div>
                      </td>
                      <td className="py-3 pr-3 text-[11px]">
                        <div>1. {row.deptHeadName}</div>
                        <div>2. {row.officeHeadName}</div>
                      </td>
                      <td className="py-3">
                        <div className="flex flex-wrap gap-1">
                          {[
                            row.deptHandle,
                            row.commissionerHandle,
                            row.mlaHandle,
                            row.corporatorHandle,
                            row.ministerHandle,
                          ].map((h) => (
                            <span
                              key={h}
                              className="px-1.5 py-0.5 rounded bg-surface-container-low text-secondary font-mono text-[10px]"
                            >
                              {h}
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "SLA" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-base font-semibold text-on-surface">
                  AI SLA Baseline Config
                </h2>
                <button
                  type="button"
                  onClick={async () => {
                    await saveSlaBenchmarks(benchmarks);
                    setActionBanner(
                      "✅ AI SLA benchmarks saved to DynamoDB CONFIG."
                    );
                  }}
                  className="px-3 py-1.5 rounded-lg bg-secondary text-on-secondary text-xs font-semibold"
                >
                  Save Config
                </button>
              </div>
              <div className="space-y-3">
                {benchmarks.map((b, idx) => (
                  <div
                    key={b.code}
                    className="p-3 rounded-xl bg-surface-container-low space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-on-surface">
                        {b.label}{" "}
                        <span className="font-mono text-on-surface-variant">
                          ({b.code})
                        </span>
                      </span>
                      <span className="font-mono font-bold text-secondary">
                        {b.hours} Hours
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={336}
                      value={b.hours}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setBenchmarks((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, hours: val } : row
                          )
                        );
                      }}
                      className="w-full accent-secondary"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm space-y-3">
              <h2 className="font-heading text-base font-semibold text-on-surface">
                Atomic DynamoDB Semantic Counters (Read-Only)
              </h2>
              <div className="space-y-2 text-xs font-mono">
                {[
                  { key: "COUNTER#MUM-KW-RD-2026", seq: 42 },
                  { key: "COUNTER#MUM-KW-DS-2026", seq: 12 },
                  { key: "COUNTER#MUM-NH48-RD-2026", seq: 4 },
                  { key: "COUNTER#MUM-L-WS-2026", seq: 19 },
                  { key: "COUNTER#SAT-PH-RD-2026", seq: 8 },
                ].map((c) => (
                  <div
                    key={c.key}
                    className="p-3 rounded-xl bg-surface-container-low flex items-center justify-between"
                  >
                    <span className="text-primary font-semibold">{c.key}</span>
                    <span className="px-2.5 py-0.5 rounded bg-primary text-on-primary font-bold">
                      SEQ: {String(c.seq).padStart(4, "0")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
