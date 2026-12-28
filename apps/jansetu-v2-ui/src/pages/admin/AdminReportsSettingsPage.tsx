import React, { useState } from "react";
import { ShieldAlert, Download, CheckCircle2, AlertTriangle } from "lucide-react";
import { PageHeader, StatusBadge } from "../../components/ui/Primitives";
import { DEPARTMENTS } from "../../data/mockData";

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export const AdminReportsSettingsPage: React.FC = () => {
  const [killSwitch, setKillSwitch] = useState(false);
  const [engagedAt, setEngagedAt] = useState<string | null>(null);
  const [exportSuccess, setExportSuccess] = useState<string | null>(null);

  const handleToggleKillSwitch = () => {
    setKillSwitch((prev) => {
      const next = !prev;
      setEngagedAt(next ? new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : null);
      return next;
    });
  };

  const handleExportCsv = () => {
    const headers = [
      "Department Code",
      "Department Name",
      "Department Head",
      "District",
      "Offices",
      "Active Issues",
      "Resolved (Dec)",
      "Avg Resolution (Hours)",
      "Budget Utilized (%)",
      "SLA Compliance (%)",
      "Escalations",
      "Status",
    ];
    const rows = DEPARTMENTS.map((d) =>
      [
        d.code,
        d.name,
        d.headName,
        d.district,
        d.officesCount,
        d.activeIssues,
        d.resolvedThisMonth,
        d.avgResolutionHours,
        d.budgetUtilizedPct,
        d.slaCompliance,
        d.escalationCount,
        d.status,
      ]
        .map(escapeCsvCell)
        .join(",")
    );

    const csv = [headers.map(escapeCsvCell).join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const filename = `jansetu-district-audit-pack-${new Date().toISOString().slice(0, 10)}.csv`;
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setExportSuccess(filename);
    window.setTimeout(() => setExportSuccess(null), 4000);
  };

  return (
    <div>
      <PageHeader
        title="Cross-Department Reports & Settings"
        subtitle="Global governance controls, social media auto-tweet kill-switch, and district exports."
        badge={<StatusBadge variant="indigo">Screen A7</StatusBadge>}
        actions={
          <button
            type="button"
            onClick={handleExportCsv}
            className="saas-btn-primary w-full sm:w-auto justify-center"
          >
            <Download className="w-4 h-4" />
            Export District Audit Pack
          </button>
        }
      />

      {exportSuccess && (
        <div className="mb-4 p-3.5 rounded-xl bg-success-soft border border-success-border flex items-center gap-2 text-xs sm:text-sm text-success-dark">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span className="truncate">Downloaded <span className="font-mono font-medium">{exportSuccess}</span></span>
        </div>
      )}

      {killSwitch && (
        <div className="mb-4 p-3.5 sm:p-4 rounded-xl bg-amber-50 border border-amber-300 flex items-start gap-2.5 text-xs sm:text-sm text-amber-900">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
          <div>
            <span className="font-semibold">Kill-Switch Engaged{engagedAt ? ` at ${engagedAt}` : ""}:</span>{" "}
            All automated Tier-4 X/Twitter escalation posts are paused across every department. Pending events are held safely in queue until resumed.
          </div>
        </div>
      )}

      <div
        className={`saas-card p-4 sm:p-6 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          killSwitch
            ? "border-success-border bg-success-soft/40"
            : "border-danger-border bg-danger-soft/40"
        }`}
      >
        <div className="flex items-start gap-3">
          {killSwitch ? (
            <CheckCircle2 className="w-5 h-5 text-success shrink-0 mt-0.5" />
          ) : (
            <ShieldAlert className="w-5 h-5 text-danger shrink-0 mt-0.5" />
          )}
          <div>
            <h3 className="text-sm font-semibold text-ink">Tier-4 Auto-Tweet Global Kill-Switch</h3>
            <p className="text-xs text-ink-variant mt-0.5">
              {killSwitch
                ? "Public X/Twitter auto-escalations are currently paused. Click resume to restore normal SLA broadcasting."
                : "Immediately pauses automated public X/Twitter escalation posts across all departments."}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleToggleKillSwitch}
          className={`${killSwitch ? "saas-btn-primary" : "saas-btn-danger"} w-full sm:w-auto justify-center whitespace-nowrap`}
        >
          {killSwitch ? (
            <>
              <CheckCircle2 className="w-4 h-4" /> Kill-Switch Active (Resume)
            </>
          ) : (
            "Engage Kill-Switch"
          )}
        </button>
      </div>

      <div className="saas-card overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-line">
          <h3 className="text-sm font-semibold text-ink">Department Comparative Summary</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left border-collapse text-sm">
            <thead>
              <tr className="bg-canvas text-[11px] uppercase tracking-wider text-ink-muted border-b border-line whitespace-nowrap">
                <th className="px-4 sm:px-5 py-3">Department</th>
                <th className="px-4 py-3 text-right">Resolved (Dec)</th>
                <th className="px-4 py-3 text-right">Avg Resolution</th>
                <th className="px-4 py-3 text-right">Budget Utilized</th>
                <th className="px-4 py-3 text-right">SLA %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-subtle">
              {DEPARTMENTS.map((d) => (
                <tr key={d.id} className="hover:bg-canvas">
                  <td className="px-4 sm:px-5 py-3 font-medium text-ink whitespace-nowrap">{d.name}</td>
                  <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">{d.resolvedThisMonth}</td>
                  <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">{d.avgResolutionHours}h</td>
                  <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">{d.budgetUtilizedPct}%</td>
                  <td className="px-4 py-3 text-right tabular-nums font-semibold whitespace-nowrap">{d.slaCompliance}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
