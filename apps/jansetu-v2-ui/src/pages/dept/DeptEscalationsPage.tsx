import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { DeptStitchLayout } from "./DeptStitchLayout";

type EscalationTab = "all" | "critical" | "pending" | "resolved";

export const DeptEscalationsPage: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<EscalationTab>("all");
  const [criticalOpen, setCriticalOpen] = useState(true);
  const [warningOpen, setWarningOpen] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  };

  const subHeader = (
    <div className="bg-surface-container-lowest border-b border-outline-variant/70">
      <div className="px-4 sm:px-6 flex items-center gap-4 sm:gap-6 overflow-x-auto">
        {(
          [
            ["all", "All Open (3)"],
            ["critical", "Critical Breach (2)"],
            ["pending", "Pending Reply (1)"],
            ["resolved", "Resolved (19)"],
          ] as Array<[EscalationTab, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={`py-2.5 border-b-2 font-label-lg text-label-lg whitespace-nowrap transition-colors ${
              activeTab === key
                ? "border-primary-container text-primary-container font-medium"
                : "border-transparent text-on-surface-variant hover:text-on-surface"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="px-4 sm:px-6 py-2.5 bg-surface-container-low/50 border-t border-outline-variant/40 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-lowest border border-outline-variant/80 font-label-md text-label-md text-on-surface hover:bg-surface-container-low transition-colors"
          >
            <span className="text-on-surface-variant">Office:</span>
            <span className="font-medium">All</span>
            <span className="material-symbols-outlined text-[15px] text-on-surface-variant">
              expand_more
            </span>
          </button>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-fixed/50 border border-primary-container/30 font-label-md text-label-md text-primary-container hover:bg-primary-fixed/70 transition-colors"
          >
            <span>Severity: High</span>
            <span className="material-symbols-outlined text-[14px]">close</span>
          </button>
          <button
            type="button"
            className="font-label-md text-label-md text-on-surface-variant hover:text-primary-container transition-colors px-2 py-1"
          >
            Clear filters
          </button>
        </div>
        <div className="font-label-md text-label-md text-on-surface-variant tabular-nums">
          Showing 3 active escalations
        </div>
      </div>
    </div>
  );

  const showCritical = activeTab === "all" || activeTab === "critical";
  const showWarning = activeTab === "all" || activeTab === "pending";

  return (
    <DeptStitchLayout
      activeNav="escalations"
      breadcrumbParent="Department"
      breadcrumbCurrent="Escalations & SLA Alerts"
      districtPill="Maharashtra • Sangli District"
      searchPlaceholder="Search offices, heads, IDs..."
      subHeader={subHeader}
    >
      <main className="flex-1 p-4 sm:p-6 space-y-6 min-w-0">
        {/* Top Row: 3 KPI Cards */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-surface-container-lowest border border-outline-variant/70 rounded-xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_12px_rgba(15,23,42,0.03)] flex items-start justify-between">
            <div>
              <div className="font-label-md text-label-md text-on-surface-variant">
                Critical SLA Breaches
              </div>
              <div className="mt-1.5 font-headline-lg text-headline-lg text-on-surface tabular-nums">
                3
              </div>
              <div className="mt-1 flex items-center gap-1.5 font-body-sm text-body-sm text-error">
                <span className="w-1.5 h-1.5 rounded-full bg-error" />
                <span>Requires immediate action</span>
              </div>
            </div>
            <div className="w-9 h-9 rounded-lg bg-error-container/60 text-error flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]">error</span>
            </div>
          </div>

          <div className="bg-surface-container-lowest border border-outline-variant/70 rounded-xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_12px_rgba(15,23,42,0.03)] flex items-start justify-between">
            <div>
              <div className="font-label-md text-label-md text-on-surface-variant">
                Avg Response
              </div>
              <div className="mt-1.5 font-headline-lg text-headline-lg text-on-surface tabular-nums">
                2h 18m
              </div>
              <div className="mt-1 font-body-sm text-body-sm text-on-surface-variant">
                Target SLA: &lt; 4h 00m
              </div>
            </div>
            <div className="w-9 h-9 rounded-lg bg-primary-fixed/60 text-primary-container flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]">schedule</span>
            </div>
          </div>

          <div className="bg-surface-container-lowest border border-outline-variant/70 rounded-xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_12px_rgba(15,23,42,0.03)] flex items-start justify-between">
            <div>
              <div className="font-label-md text-label-md text-on-surface-variant">
                Resolved (30d)
              </div>
              <div className="mt-1.5 font-headline-lg text-headline-lg text-on-surface tabular-nums">
                19
              </div>
              <div className="mt-1 font-body-sm text-body-sm text-tertiary">
                94.2% within SLA window
              </div>
            </div>
            <div className="w-9 h-9 rounded-lg bg-tertiary-fixed/60 text-tertiary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]">check_circle</span>
            </div>
          </div>
        </section>

        {/* Grouped Escalation Rows */}
        <section className="space-y-5">
          {showCritical && (
            <div className="bg-surface-container-lowest border border-outline-variant/70 rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_12px_rgba(15,23,42,0.03)]">
              <button
                type="button"
                onClick={() => setCriticalOpen((v) => !v)}
                className="w-full px-4 py-3 bg-surface-container-low/60 border-b border-outline-variant/60 flex items-center justify-between text-left hover:bg-surface-container-low transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`material-symbols-outlined text-[18px] text-on-surface-variant transition-transform duration-150 ${
                      criticalOpen ? "" : "-rotate-90"
                    }`}
                  >
                    expand_more
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-error-container text-on-error-container font-label-md text-label-md font-semibold tracking-wide">
                    CRITICAL • 2
                  </span>
                </div>
                <span className="font-label-md text-label-md text-on-surface-variant tabular-nums">
                  2 items
                </span>
              </button>

              {criticalOpen && (
                <div className="divide-y divide-outline-variant/50">
                  {/* Row 1 */}
                  <div className="px-4 py-3.5 flex flex-wrap lg:flex-nowrap items-center justify-between gap-4 hover:bg-surface-container-low/40 transition-colors">
                    <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0 flex-1 w-full lg:w-auto">
                      <span className="font-label-mono text-label-mono text-on-surface-variant bg-surface-container-low px-2 py-1 rounded border border-outline-variant/60 shrink-0">
                        RD-SAN-0131
                      </span>
                      <div className="min-w-0">
                        <div className="font-body-md text-body-md font-medium text-on-surface">
                          SLA Breach: Land Mutation Delay (&gt; 15 Days)
                          <span className="text-on-surface-variant font-normal"> • Budhagaon</span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 font-body-sm text-body-sm text-on-surface-variant">
                          <span className="font-label-mono text-label-mono">RD_SAN_MIR</span>
                          <span>•</span>
                          <span>Miraj Tehsil Office</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 lg:w-56 shrink-0">
                      <div className="w-7 h-7 rounded-full bg-primary-fixed text-on-primary-fixed font-label-md text-label-md flex items-center justify-center font-semibold shrink-0">
                        AK
                      </div>
                      <div className="min-w-0">
                        <div className="font-label-md text-label-md text-on-surface truncate">
                          Anil Kulkarni
                        </div>
                        <div className="font-body-sm text-body-sm text-on-surface-variant truncate">
                          anil.kulkarni@gov.in
                        </div>
                      </div>
                    </div>

                    <div className="lg:w-32 shrink-0">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-error-container/70 text-on-error-container font-label-md text-label-md tabular-nums">
                        <span className="material-symbols-outlined text-[14px]">timer</span>
                        Overdue 4d 6h
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => navigate("/dept/offices/RD_SAN_MIR")}
                        className="px-3 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant/80 font-label-md text-label-md text-on-surface hover:bg-surface-container-low transition-colors"
                      >
                        View Office
                      </button>
                      <button
                        type="button"
                        onClick={() => showToast("Nudge sent to Anil Kulkarni (RD_SAN_MIR)")}
                        className="px-3 py-1.5 rounded-lg bg-primary-container text-on-primary font-label-md text-label-md hover:bg-primary transition-colors"
                      >
                        Nudge Head
                      </button>
                      <button
                        type="button"
                        onClick={() => showToast("RD-SAN-0131 marked as reviewed")}
                        className="px-2.5 py-1.5 rounded-lg font-label-md text-label-md text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors"
                      >
                        Mark Reviewed
                      </button>
                    </div>
                  </div>

                  {/* Row 2 */}
                  <div className="px-4 py-3.5 flex flex-wrap lg:flex-nowrap items-center justify-between gap-4 hover:bg-surface-container-low/40 transition-colors">
                    <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0 flex-1 w-full lg:w-auto">
                      <span className="font-label-mono text-label-mono text-on-surface-variant bg-surface-container-low px-2 py-1 rounded border border-outline-variant/60 shrink-0">
                        RD-SAN-0128
                      </span>
                      <div className="min-w-0">
                        <div className="font-body-md text-body-md font-medium text-on-surface">
                          Drainage &amp; Culvert Blockage
                          <span className="text-on-surface-variant font-normal">
                            {" "}
                            • Kavathe Mahankal
                          </span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 font-body-sm text-body-sm text-on-surface-variant">
                          <span className="font-label-mono text-label-mono">RD_SAN_KAV</span>
                          <span>•</span>
                          <span>Kavathe Mahankal</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 lg:w-56 shrink-0">
                      <div className="w-7 h-7 rounded-full bg-secondary-fixed text-on-secondary-fixed font-label-md text-label-md flex items-center justify-center font-semibold shrink-0">
                        VM
                      </div>
                      <div className="min-w-0">
                        <div className="font-label-md text-label-md text-on-surface truncate">
                          Vikram More
                        </div>
                        <div className="font-body-sm text-body-sm text-on-surface-variant truncate">
                          vikram.more@gov.in
                        </div>
                      </div>
                    </div>

                    <div className="lg:w-32 shrink-0">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-error-container/70 text-on-error-container font-label-md text-label-md tabular-nums">
                        <span className="material-symbols-outlined text-[14px]">timer</span>
                        Overdue 2d 14h
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => navigate("/dept/offices/RD_SAN_KAV")}
                        className="px-3 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant/80 font-label-md text-label-md text-on-surface hover:bg-surface-container-low transition-colors"
                      >
                        View Office
                      </button>
                      <button
                        type="button"
                        onClick={() => showToast("Nudge sent to Vikram More (RD_SAN_KAV)")}
                        className="px-3 py-1.5 rounded-lg bg-primary-container text-on-primary font-label-md text-label-md hover:bg-primary transition-colors"
                      >
                        Nudge Head
                      </button>
                      <button
                        type="button"
                        onClick={() => showToast("RD-SAN-0128 marked as reviewed")}
                        className="px-2.5 py-1.5 rounded-lg font-label-md text-label-md text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors"
                      >
                        Mark Reviewed
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {showWarning && (
            <div className="bg-surface-container-lowest border border-outline-variant/70 rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_12px_rgba(15,23,42,0.03)]">
              <button
                type="button"
                onClick={() => setWarningOpen((v) => !v)}
                className="w-full px-4 py-3 bg-surface-container-low/60 border-b border-outline-variant/60 flex items-center justify-between text-left hover:bg-surface-container-low transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`material-symbols-outlined text-[18px] text-on-surface-variant transition-transform duration-150 ${
                      warningOpen ? "" : "-rotate-90"
                    }`}
                  >
                    expand_more
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed font-label-md text-label-md font-semibold tracking-wide">
                    WARNING • 1
                  </span>
                </div>
                <span className="font-label-md text-label-md text-on-surface-variant tabular-nums">
                  1 item
                </span>
              </button>

              {warningOpen && (
                <div className="divide-y divide-outline-variant/50">
                  <div className="px-4 py-3.5 flex flex-wrap lg:flex-nowrap items-center justify-between gap-4 hover:bg-surface-container-low/40 transition-colors">
                    <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0 flex-1 w-full lg:w-auto">
                      <span className="font-label-mono text-label-mono text-on-surface-variant bg-surface-container-low px-2 py-1 rounded border border-outline-variant/60 shrink-0">
                        RD-SAN-0142
                      </span>
                      <div className="min-w-0">
                        <div className="font-body-md text-body-md font-medium text-on-surface">
                          High Grievance Volume Spike (+34% WoW)
                          <span className="text-on-surface-variant font-normal"> • Walwa</span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 font-body-sm text-body-sm text-on-surface-variant">
                          <span className="font-label-mono text-label-mono">RD_SAN_WAL</span>
                          <span>•</span>
                          <span>Walwa Block Office</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 lg:w-56 shrink-0">
                      <div className="w-7 h-7 rounded-full bg-tertiary-fixed text-on-tertiary-fixed font-label-md text-label-md flex items-center justify-center font-semibold shrink-0">
                        SP
                      </div>
                      <div className="min-w-0">
                        <div className="font-label-md text-label-md text-on-surface truncate">
                          Sunita Patil
                        </div>
                        <div className="font-body-sm text-body-sm text-on-surface-variant truncate">
                          sunita.patil@gov.in
                        </div>
                      </div>
                    </div>

                    <div className="lg:w-32 shrink-0">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-secondary-fixed/80 text-on-secondary-fixed font-label-md text-label-md tabular-nums">
                        <span className="material-symbols-outlined text-[14px]">hourglass_top</span>
                        Due in 3h
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => navigate("/dept/offices/RD_SAN_WAL")}
                        className="px-3 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant/80 font-label-md text-label-md text-on-surface hover:bg-surface-container-low transition-colors"
                      >
                        View Office
                      </button>
                      <button
                        type="button"
                        onClick={() => showToast("Nudge sent to Sunita Patil (RD_SAN_WAL)")}
                        className="px-3 py-1.5 rounded-lg bg-primary-container text-on-primary font-label-md text-label-md hover:bg-primary transition-colors"
                      >
                        Nudge Head
                      </button>
                      <button
                        type="button"
                        onClick={() => showToast("RD-SAN-0142 marked as reviewed")}
                        className="px-2.5 py-1.5 rounded-lg font-label-md text-label-md text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors"
                      >
                        Mark Reviewed
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === "resolved" && (
            <div className="bg-surface-container-lowest border border-outline-variant/70 rounded-xl p-10 text-center">
              <p className="font-body-md text-body-md text-on-surface-variant">
                19 escalated cases resolved within the past 30 days.
              </p>
            </div>
          )}
        </section>
      </main>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-2.5 rounded-lg bg-inverse-surface text-inverse-on-surface font-body-sm text-body-sm shadow-lg">
          <span className="material-symbols-outlined text-[16px] text-tertiary-fixed-dim">
            check_circle
          </span>
          <span>{toast}</span>
        </div>
      )}
    </DeptStitchLayout>
  );
};
