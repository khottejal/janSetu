import { useRef, useState } from "react";
import { AdminStitchLayout } from "./AdminStitchLayout";

const DATE_RANGES = ["Last 30 Days", "Last 90 Days", "Quarter to Date", "Year to Date"];

const SLA_CHART_DATA = [
  { label: "PWD", value: 88.4, highlight: false },
  { label: "Water Supply", value: 94.2, highlight: true },
  { label: "Electricity", value: 91.5, highlight: false },
  { label: "Drainage", value: 87.9, highlight: false },
  { label: "Health", value: 92.8, highlight: false },
  { label: "Transport", value: 90.1, highlight: false },
];

const SUMMARY_ROWS = [
  {
    code: "MH-PWD-01",
    name: "Public Works Department (PWD)",
    offices: 9,
    villages: 412,
    open: 34,
    resolved: 268,
    sla: "88.4%",
    slaGood: false,
    aiPct: "92.5%",
  },
  {
    code: "MH-WTR-02",
    name: "Water Supply & Sanitation",
    offices: 8,
    villages: 520,
    open: 19,
    resolved: 312,
    sla: "94.2%",
    slaGood: true,
    aiPct: "96.1%",
  },
  {
    code: "MH-ELC-03",
    name: "Electricity & MSEDCL",
    offices: 7,
    villages: 388,
    open: 26,
    resolved: 254,
    sla: "91.5%",
    slaGood: true,
    aiPct: "94.8%",
  },
  {
    code: "MH-DRN-04",
    name: "Drainage & Stormwater",
    offices: 6,
    villages: 275,
    open: 28,
    resolved: 198,
    sla: "87.9%",
    slaGood: false,
    aiPct: "91.4%",
  },
  {
    code: "MH-HLT-05",
    name: "Public Health & Clinics",
    offices: 6,
    villages: 340,
    open: 14,
    resolved: 204,
    sla: "92.8%",
    slaGood: true,
    aiPct: "95.2%",
  },
  {
    code: "MH-TRN-06",
    name: "State Transport (MSRTC)",
    offices: 6,
    villages: 290,
    open: 18,
    resolved: 184,
    sla: "90.1%",
    slaGood: true,
    aiPct: "93.7%",
  },
];

const WHISPER_SHADOW = {
  boxShadow: "0 1px 2px 0 rgba(15, 23, 42, 0.03), 0 4px 12px -2px rgba(15, 23, 42, 0.04)",
};

export function AdminReportsSettingsPage() {
  const [rangeIndex, setRangeIndex] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  const showToast = (message: string) => {
    setToastMessage(message);
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  };

  const cycleDateRange = () => {
    const nextIdx = (rangeIndex + 1) % DATE_RANGES.length;
    setRangeIndex(nextIdx);
    showToast(`Updated report window: ${DATE_RANGES[nextIdx]}`);
  };

  return (
    <AdminStitchLayout
      activeKey="reports"
      showStatePill={false}
      showProfile={false}
      showFooter
      breadcrumb={[
        { label: "Admin", to: "/admin/dashboard" },
        { label: "Reports & Governance" },
      ]}
      headerRight={
        <div className="flex items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={cycleDateRange}
            className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-container-low border border-outline-variant text-on-surface font-label-lg text-label-lg hover:bg-surface-container transition-colors duration-150 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-on-surface-variant" style={{ fontSize: 16 }}>
              calendar_today
            </span>
            <span>{DATE_RANGES[rangeIndex]}</span>
            <span className="material-symbols-outlined text-on-surface-variant" style={{ fontSize: 16 }}>
              expand_more
            </span>
          </button>
          <button
            type="button"
            onClick={() => showToast("Exporting Maharashtra State SLA CSV...")}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface font-label-lg text-label-lg hover:bg-surface-container-low transition-colors duration-150 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-on-surface-variant" style={{ fontSize: 16 }}>
              download
            </span>
            <span className="hidden md:inline">Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => showToast("Generating State Report PDF (1,420 records)...")}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 rounded-lg bg-primary-container text-on-primary font-label-lg text-label-lg hover:bg-primary transition-colors duration-150 whitespace-nowrap"
            style={WHISPER_SHADOW}
          >
            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
              picture_as_pdf
            </span>
            <span className="hidden md:inline">Download State Report PDF</span>
            <span className="md:hidden">PDF</span>
          </button>
        </div>
      }
    >
      {/* Main Content Canvas */}
      <main className="flex-1 p-4 sm:p-6 space-y-4 max-w-[1440px] w-full mx-auto">
        {/* Page Title Row */}
        <div className="flex flex-wrap items-end justify-between gap-2 pb-1">
          <div>
            <h1 className="font-headline-md text-headline-md text-on-surface">
              Cross-Department Reports &amp; SLA Governance
            </h1>
            <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
              Statewide resolution telemetry, department SLA compliance, and autonomous AI handling
              across 6 Maharashtra departments.
            </p>
          </div>
          <span className="font-label-mono text-label-mono text-on-surface-variant bg-surface-container-lowest border border-outline-variant px-2.5 py-1 rounded-lg shrink-0">
            Synced 2m ago
          </span>
        </div>

        {/* Top Row: 4 KPI Cards */}
        <section
          aria-label="Key Performance Indicators"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <div
            className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col justify-between"
            style={WHISPER_SHADOW}
          >
            <div className="flex items-center justify-between">
              <span className="font-label-md text-label-md text-on-surface-variant">
                Total Resolved (30d)
              </span>
              <span className="w-7 h-7 rounded-lg bg-primary-fixed text-primary-container flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                  task_alt
                </span>
              </span>
            </div>
            <div className="mt-3 flex items-baseline justify-between gap-2">
              <span className="font-headline-lg text-headline-lg text-on-surface">1,420</span>
              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed-variant font-label-mono text-label-mono">
                +12.4%
              </span>
            </div>
          </div>

          <div
            className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col justify-between"
            style={WHISPER_SHADOW}
          >
            <div className="flex items-center justify-between">
              <span className="font-label-md text-label-md text-on-surface-variant">
                State Avg SLA
              </span>
              <span className="w-7 h-7 rounded-lg bg-primary-fixed text-primary-container flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                  speed
                </span>
              </span>
            </div>
            <div className="mt-3 flex items-baseline justify-between gap-2">
              <span className="font-headline-lg text-headline-lg text-on-surface">90.8%</span>
              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed-variant font-label-mono text-label-mono">
                +1.8%
              </span>
            </div>
          </div>

          <div
            className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col justify-between"
            style={WHISPER_SHADOW}
          >
            <div className="flex items-center justify-between">
              <span className="font-label-md text-label-md text-on-surface-variant">
                Fastest Dept
              </span>
              <span className="w-7 h-7 rounded-lg bg-tertiary-fixed text-on-tertiary-fixed-variant flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                  bolt
                </span>
              </span>
            </div>
            <div className="mt-3 flex items-baseline justify-between gap-2">
              <span className="font-headline-sm text-headline-sm text-on-surface truncate">
                Water Supply (94.2%)
              </span>
            </div>
          </div>

          <div
            className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col justify-between"
            style={WHISPER_SHADOW}
          >
            <div className="flex items-center justify-between">
              <span className="font-label-md text-label-md text-on-surface-variant">
                AI Automation Rate
              </span>
              <span className="w-7 h-7 rounded-lg bg-primary-fixed text-primary-container flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                  smart_toy
                </span>
              </span>
            </div>
            <div className="mt-3 flex items-baseline justify-between gap-2">
              <span className="font-headline-lg text-headline-lg text-on-surface">94.1%</span>
              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-primary-fixed text-primary font-label-mono text-label-mono">
                Autonomous
              </span>
            </div>
          </div>
        </section>

        {/* Middle Row: 2-Column Split (60% / 40%) */}
        <section
          aria-label="Analytics Charts"
          className="grid grid-cols-1 lg:grid-cols-12 gap-4"
        >
          {/* Left (60% -> 7 cols): SLA Compliance by Department */}
          <div
            className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6 flex flex-col justify-between min-w-0"
            style={WHISPER_SHADOW}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
              <div>
                <h2 className="font-headline-sm text-headline-sm text-on-surface">
                  SLA Compliance by Department
                </h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  Percentage of grievances resolved within statutory SLA window
                </p>
              </div>
              <span className="font-label-mono text-label-mono text-on-surface-variant">
                Target: 90.0%
              </span>
            </div>

            <div className="overflow-x-auto">
              <div className="min-w-[420px]">
                {/* Vertical Bar Chart */}
                <div className="relative h-56 flex items-end justify-between gap-4 pt-6 pb-2 border-b border-outline-variant px-2">
                  {/* Target Line */}
                  <div className="absolute inset-x-0 bottom-[82%] border-t border-dashed border-outline pointer-events-none flex justify-end">
                    <span className="text-[10px] font-label-mono text-on-surface-variant bg-surface-container-lowest px-1 -mt-2.5">
                      90% SLA
                    </span>
                  </div>
                  {SLA_CHART_DATA.map((bar) => (
                    <div key={bar.label} className="flex-1 flex flex-col items-center gap-2 group">
                      <span
                        className={`font-label-mono text-label-mono ${
                          bar.highlight
                            ? "text-primary font-semibold"
                            : "text-on-surface opacity-80 group-hover:opacity-100"
                        }`}
                      >
                        {bar.value.toFixed(1)}%
                      </span>
                      <div className="w-full max-w-[44px] bg-surface-container-low rounded-t-lg h-40 flex items-end overflow-hidden">
                        <div
                          className="w-full bg-primary-container rounded-t-lg transition-all duration-300 group-hover:bg-primary"
                          style={{ height: `${bar.value}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* X-Axis Labels */}
                <div className="flex items-center justify-between gap-4 pt-3 px-2 text-center">
                  {SLA_CHART_DATA.map((bar) => (
                    <span
                      key={bar.label}
                      className={`flex-1 font-label-md text-label-md ${
                        bar.highlight
                          ? "text-on-surface font-semibold"
                          : "text-on-surface-variant"
                      }`}
                    >
                      {bar.label}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right (40% -> 5 cols): AI vs Manual Resolution Share */}
          <div
            className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6 flex flex-col justify-between min-w-0"
            style={WHISPER_SHADOW}
          >
            <div>
              <h2 className="font-headline-sm text-headline-sm text-on-surface">
                AI vs Manual Resolution Share
              </h2>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Autonomous triage &amp; closure vs. department head override
              </p>
            </div>
            <div className="my-6 flex items-center justify-center">
              <div
                className="relative w-44 h-44 rounded-full flex items-center justify-center"
                style={{
                  background: "conic-gradient(#2563eb 0% 94%, #e0e3e5 94% 100%)",
                }}
              >
                <div className="w-32 h-32 rounded-full bg-surface-container-lowest flex flex-col items-center justify-center">
                  <span className="font-headline-lg text-headline-lg text-on-surface">94%</span>
                  <span className="font-label-md text-label-md text-on-surface-variant">
                    AI Automated
                  </span>
                </div>
              </div>
            </div>
            <div className="space-y-2.5 pt-2 border-t border-outline-variant">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-primary-container shrink-0" />
                  <span className="font-body-md text-body-md text-on-surface">
                    Agentic AI Automated
                  </span>
                </div>
                <span className="font-label-mono text-label-mono text-on-surface font-semibold">
                  94% (1,335)
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-surface-container-highest shrink-0" />
                  <span className="font-body-md text-body-md text-on-surface-variant">
                    Head Override
                  </span>
                </div>
                <span className="font-label-mono text-label-mono text-on-surface-variant">
                  6% (85)
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom Card: Department & Offices Summary Report */}
        <section
          aria-label="Department Summary Table"
          className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden"
          style={WHISPER_SHADOW}
        >
          <div className="px-4 sm:px-6 py-4 border-b border-outline-variant flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-headline-sm text-headline-sm text-on-surface">
                Department &amp; Offices Summary Report
              </h2>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Maharashtra State operational breakdown across 42 regional offices
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-surface-container-low border border-outline-variant font-label-mono text-label-mono text-on-surface-variant shrink-0">
              6 Departments
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low border-b border-outline-variant">
                  <th className="px-6 py-3 font-label-md text-label-md text-on-surface-variant">
                    Dept Code
                  </th>
                  <th className="px-6 py-3 font-label-md text-label-md text-on-surface-variant">
                    Department Name
                  </th>
                  <th className="px-6 py-3 font-label-md text-label-md text-on-surface-variant text-right">
                    Offices
                  </th>
                  <th className="px-6 py-3 font-label-md text-label-md text-on-surface-variant text-right">
                    Villages
                  </th>
                  <th className="px-6 py-3 font-label-md text-label-md text-on-surface-variant text-right">
                    Open Issues
                  </th>
                  <th className="px-6 py-3 font-label-md text-label-md text-on-surface-variant text-right">
                    Resolved (30d)
                  </th>
                  <th className="px-6 py-3 font-label-md text-label-md text-on-surface-variant text-right">
                    SLA %
                  </th>
                  <th className="px-6 py-3 font-label-md text-label-md text-on-surface-variant text-right">
                    AI Auto-Handled %
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {SUMMARY_ROWS.map((row) => (
                  <tr
                    key={row.code}
                    className="hover:bg-surface-container-low transition-colors duration-150"
                  >
                    <td className="px-6 py-3.5 font-label-mono text-label-mono text-on-surface-variant whitespace-nowrap">
                      {row.code}
                    </td>
                    <td className="px-6 py-3.5 font-label-lg text-label-lg text-on-surface whitespace-nowrap">
                      {row.name}
                    </td>
                    <td className="px-6 py-3.5 font-label-mono text-label-mono text-on-surface text-right">
                      {row.offices}
                    </td>
                    <td className="px-6 py-3.5 font-label-mono text-label-mono text-on-surface text-right">
                      {row.villages}
                    </td>
                    <td className="px-6 py-3.5 font-label-mono text-label-mono text-on-surface text-right">
                      {row.open}
                    </td>
                    <td className="px-6 py-3.5 font-label-mono text-label-mono text-on-surface text-right">
                      {row.resolved}
                    </td>
                    <td className="px-6 py-3.5 text-right whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-full font-label-mono text-label-mono ${
                          row.slaGood
                            ? "bg-tertiary-fixed text-on-tertiary-fixed-variant"
                            : "bg-surface-container-low text-on-surface"
                        }`}
                      >
                        {row.sla}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 font-label-mono text-label-mono text-primary text-right whitespace-nowrap">
                      {row.aiPct}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Toast Notification */}
      {toastMessage && (
        <div
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-inverse-surface text-inverse-on-surface font-body-sm text-body-sm"
          style={WHISPER_SHADOW}
        >
          <span
            className="material-symbols-outlined text-tertiary-fixed-dim"
            style={{ fontSize: 18 }}
          >
            check_circle
          </span>
          <span>{toastMessage}</span>
        </div>
      )}
    </AdminStitchLayout>
  );
}
