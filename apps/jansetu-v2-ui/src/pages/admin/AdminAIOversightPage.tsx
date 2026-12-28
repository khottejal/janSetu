import { useState } from "react";
import { AdminStitchLayout } from "./AdminStitchLayout";

type ActionType = "AI FLAG" | "SOCIAL ESCALATION" | "AUTO-CLOSE" | "AUTO-ROUTE";

interface AuditRow {
  timestamp: string;
  type: ActionType;
  target: string;
  confidence: number;
  actionTaken: string;
  status: "COMPLETED" | "ESCALATED TO HEAD";
}

const AUDIT_ROWS: AuditRow[] = [
  {
    timestamp: "2025-03-14 14:32:08",
    type: "AI FLAG",
    target: "RD-SAN-0138 • RD_SAN_MIR",
    confidence: 96,
    actionTaken: "Flagged blurry after-photo & requested retake",
    status: "COMPLETED",
  },
  {
    timestamp: "2025-03-14 14:28:41",
    type: "SOCIAL ESCALATION",
    target: "PW-MIR-0892 • PWD_MIR_04",
    confidence: 94,
    actionTaken: "Detected X/Twitter complaint & routed to PWD Miraj",
    status: "COMPLETED",
  },
  {
    timestamp: "2025-03-14 14:19:15",
    type: "AUTO-CLOSE",
    target: "WS-KUP-0411 • WS_KUP_02",
    confidence: 98,
    actionTaken: "Verified geo-tagged repair photo & closed ticket",
    status: "COMPLETED",
  },
  {
    timestamp: "2025-03-14 14:11:03",
    type: "AUTO-ROUTE",
    target: "DR-WAL-0204 • DR_WAL_BLK",
    confidence: 91,
    actionTaken: "Auto-routed drainage complaint to Walwa Block",
    status: "COMPLETED",
  },
  {
    timestamp: "2025-03-14 13:54:29",
    type: "AI FLAG",
    target: "EL-SAN-0771 • EL_SAN_09",
    confidence: 72,
    actionTaken: "Detected GPS mismatch (>400m) on streetlight proof",
    status: "ESCALATED TO HEAD",
  },
  {
    timestamp: "2025-03-14 13:42:10",
    type: "AUTO-CLOSE",
    target: "RD-ISL-0519 • RD_ISL_01",
    confidence: 97,
    actionTaken: "Confirmed pothole resurfacing via before/after vision",
    status: "COMPLETED",
  },
  {
    timestamp: "2025-03-14 13:18:55",
    type: "SOCIAL ESCALATION",
    target: "SW-SAN-0302 • SW_SAN_03",
    confidence: 89,
    actionTaken: "Triaged viral Instagram reel on waste pileup to Ward 3",
    status: "ESCALATED TO HEAD",
  },
];

const TYPE_BADGE_CLASS: Record<ActionType, string> = {
  "AI FLAG": "bg-error-container/70 text-on-error-container",
  "SOCIAL ESCALATION": "bg-primary-fixed text-on-primary-fixed-variant",
  "AUTO-CLOSE": "bg-tertiary-fixed text-on-tertiary-fixed",
  "AUTO-ROUTE": "bg-secondary-container text-on-secondary-container",
};

const FILTER_TABS: Array<{ id: "ALL" | ActionType; label: string }> = [
  { id: "ALL", label: "All Autonomous Actions" },
  { id: "AI FLAG", label: "Proof Flags" },
  { id: "SOCIAL ESCALATION", label: "Social Media Escalations" },
  { id: "AUTO-CLOSE", label: "Auto-Closures" },
  { id: "AUTO-ROUTE", label: "Audit Log" },
];

export function AdminAIOversightPage() {
  const [filter, setFilter] = useState<"ALL" | ActionType>("ALL");
  const [search, setSearch] = useState("");

  const visibleRows = AUDIT_ROWS.filter((row) => {
    const matchesTab = filter === "ALL" || row.type === filter;
    const q = search.toLowerCase().trim();
    const matchesQuery =
      !q ||
      `${row.timestamp} ${row.type} ${row.target} ${row.actionTaken} ${row.status}`
        .toLowerCase()
        .includes(q);
    return matchesTab && matchesQuery;
  });

  return (
    <AdminStitchLayout
      activeKey="ai-oversight"
      aiLiveBadge
      showStatePill={false}
      breadcrumb={[
        { label: "Admin", to: "/admin/dashboard" },
        { label: "Agentic AI Monitor" },
      ]}
      statusPill={
        <div className="hidden sm:flex items-center gap-2 rounded-full bg-tertiary-fixed/50 border border-tertiary-fixed-dim px-3 py-1 shrink-0">
          <span className="h-1.5 w-1.5 rounded-full bg-tertiary" />
          <span className="font-label-md text-label-md text-on-tertiary-fixed-variant whitespace-nowrap">
            Autonomous Engine • v2.4 Active
          </span>
        </div>
      }
      headerSearch={{
        placeholder: "Search ticket ID, office...",
        value: search,
        onChange: setSearch,
        widthClass: "w-64",
      }}
    >
      <main className="flex-1 p-4 sm:p-6 space-y-6 max-w-[1440px] w-full mx-auto">
        {/* Subtle Top Banner */}
        <div className="flex items-center justify-between gap-4 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-tertiary" />
            <p className="font-body-md text-body-md text-on-surface-variant">
              All legacy manual admin tasks (flagging, social media escalations, proof verification)
              are now handled autonomously by Agentic AI. This dashboard is read-only oversight.
            </p>
          </div>
          <span className="hidden lg:inline-flex items-center gap-1.5 rounded-full bg-surface-container-low px-2.5 py-1 font-label-mono text-label-mono text-on-surface-variant shrink-0">
            <span className="material-symbols-outlined" style={{ fontSize: 14 }}>
              lock
            </span>
            READ-ONLY
          </span>
        </div>

        {/* 4 KPI Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
            <div className="flex items-center justify-between">
              <span className="font-label-md text-label-md text-on-surface-variant">
                AI Flags Handled (30d)
              </span>
              <span className="material-symbols-outlined text-primary-container" style={{ fontSize: 18 }}>
                flag
              </span>
            </div>
            <div className="mt-3 flex items-baseline justify-between gap-2">
              <span className="font-headline-lg text-headline-lg text-on-surface">38</span>
              <span className="rounded-full bg-tertiary-fixed/60 px-2 py-0.5 font-label-md text-label-md text-on-tertiary-fixed-variant">
                100% Auto
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
            <div className="flex items-center justify-between">
              <span className="font-label-md text-label-md text-on-surface-variant">
                Social Escalations Routed
              </span>
              <span className="material-symbols-outlined text-primary-container" style={{ fontSize: 18 }}>
                share
              </span>
            </div>
            <div className="mt-3 flex items-baseline justify-between gap-2">
              <span className="font-headline-lg text-headline-lg text-on-surface">19</span>
              <span className="rounded-full bg-primary-fixed px-2 py-0.5 font-label-md text-label-md text-on-primary-fixed-variant">
                Avg 1.4m
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
            <div className="flex items-center justify-between">
              <span className="font-label-md text-label-md text-on-surface-variant">
                Auto-Verified Closures
              </span>
              <span className="material-symbols-outlined text-tertiary" style={{ fontSize: 18 }}>
                verified
              </span>
            </div>
            <div className="mt-3 flex items-baseline justify-between gap-2">
              <span className="font-headline-lg text-headline-lg text-on-surface">86%</span>
              <span className="rounded-full bg-tertiary-fixed/60 px-2 py-0.5 font-label-md text-label-md text-on-tertiary-fixed-variant">
                +4.2% vs last mo
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
            <div className="flex items-center justify-between">
              <span className="font-label-md text-label-md text-on-surface-variant">
                Human Overrides Needed
              </span>
              <span className="material-symbols-outlined text-on-surface-variant" style={{ fontSize: 18 }}>
                supervisor_account
              </span>
            </div>
            <div className="mt-3 flex items-baseline justify-between gap-2">
              <span className="font-headline-lg text-headline-lg text-on-surface">
                2 <span className="font-body-lg text-body-lg text-on-surface-variant">(0.4%)</span>
              </span>
              <span className="rounded-full bg-surface-container-low px-2 py-0.5 font-label-md text-label-md text-on-surface-variant">
                Nominal
              </span>
            </div>
          </div>
        </section>

        {/* Filter Tabs + Live Audit Table */}
        <section className="rounded-xl border border-outline-variant bg-surface-container-lowest overflow-hidden">
          {/* Underline Filter Tabs */}
          <div className="flex items-center justify-between border-b border-outline-variant px-4 sm:px-6 pt-3 gap-4">
            <div className="flex items-center gap-4 sm:gap-6 overflow-x-auto max-w-full">
              {FILTER_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`border-b-2 pb-3 font-label-lg text-label-lg transition-colors whitespace-nowrap ${
                    filter === tab.id
                      ? "border-primary-container text-primary-container"
                      : "border-transparent text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="hidden md:flex items-center gap-2 pb-3 font-label-md text-label-md text-on-surface-variant shrink-0">
              <span className="h-2 w-2 rounded-full bg-tertiary" />
              Live Stream
            </div>
          </div>

          {/* Read-Only Live Audit Table */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left border-collapse">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-container-low/60">
                  <th className="px-6 py-3 font-label-md text-label-md text-on-surface-variant">
                    Timestamp
                  </th>
                  <th className="px-6 py-3 font-label-md text-label-md text-on-surface-variant">
                    Action Type
                  </th>
                  <th className="px-6 py-3 font-label-md text-label-md text-on-surface-variant">
                    Target Issue &amp; Office
                  </th>
                  <th className="px-6 py-3 font-label-md text-label-md text-on-surface-variant">
                    AI Confidence Score
                  </th>
                  <th className="px-6 py-3 font-label-md text-label-md text-on-surface-variant">
                    Autonomous Action Taken
                  </th>
                  <th className="px-6 py-3 font-label-md text-label-md text-on-surface-variant text-right">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {visibleRows.map((row) => (
                  <tr
                    key={`${row.timestamp}-${row.target}`}
                    className="hover:bg-surface-container-low/50 transition-colors"
                  >
                    <td className="whitespace-nowrap px-6 py-4 font-label-mono text-label-mono text-on-surface-variant">
                      {row.timestamp}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-label-mono text-label-mono ${TYPE_BADGE_CLASS[row.type]}`}
                      >
                        {row.type}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 font-label-mono text-label-mono text-on-surface">
                      {row.target}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <div className="flex items-center gap-2.5">
                        <span className="w-9 font-label-mono text-label-mono text-on-surface">
                          {row.confidence}%
                        </span>
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-surface-container-high">
                          <div
                            className={`h-full rounded-full ${
                              row.confidence >= 85 ? "bg-tertiary" : "bg-error"
                            }`}
                            style={{ width: `${row.confidence}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-body-md text-body-md text-on-surface">
                      {row.actionTaken}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-right">
                      {row.status === "COMPLETED" ? (
                        <span className="inline-flex items-center rounded-full bg-tertiary-fixed px-2.5 py-0.5 font-label-md text-label-md text-on-tertiary-fixed">
                          COMPLETED
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-error-container px-2.5 py-0.5 font-label-md text-label-md text-on-error-container">
                          ESCALATED TO HEAD
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </AdminStitchLayout>
  );
}
