import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { DeptStitchLayout } from "./DeptStitchLayout";

export const DeptDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [activeSubTab, setActiveSubTab] = useState<"overview" | "onboarding" | "sla">("overview");
  const [toast, setToast] = useState<string | null>(null);

  const triggerToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  };

  const subHeader = (
    <div className="bg-surface-container-lowest border-b border-outline-variant/60 px-4 sm:px-6 flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-4 sm:gap-6 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveSubTab("overview")}
          className={`py-3 border-b-2 font-label-lg text-label-lg whitespace-nowrap transition-colors ${
            activeSubTab === "overview"
              ? "border-primary-container text-primary-container"
              : "border-transparent text-on-surface-variant hover:text-on-surface"
          }`}
        >
          Overview
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab("onboarding")}
          className={`py-3 border-b-2 font-label-lg text-label-lg whitespace-nowrap transition-colors ${
            activeSubTab === "onboarding"
              ? "border-primary-container text-primary-container"
              : "border-transparent text-on-surface-variant hover:text-on-surface"
          }`}
        >
          Onboarding
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab("sla")}
          className={`py-3 border-b-2 font-label-lg text-label-lg whitespace-nowrap transition-colors ${
            activeSubTab === "sla"
              ? "border-primary-container text-primary-container"
              : "border-transparent text-on-surface-variant hover:text-on-surface"
          }`}
        >
          SLA Summary
        </button>
      </div>
      <div className="flex items-center gap-2 sm:gap-3 py-2">
        <button
          type="button"
          className="px-3 py-1.5 rounded-full bg-surface-container-low border border-outline-variant/60 text-on-surface-variant font-label-md text-label-md flex items-center gap-1.5 hover:bg-surface-container transition-colors whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-[15px]">calendar_today</span>
          <span>Last 30 Days</span>
        </button>
        <Link
          to="/dept/offices/new"
          className="px-3.5 py-1.5 rounded-lg bg-primary-container text-on-primary font-label-lg text-label-lg flex items-center gap-1.5 hover:bg-primary transition-colors shadow-[0_1px_2px_0_rgba(15,23,42,0.04)] whitespace-nowrap"
        >
          <span>+ Add New Office</span>
        </Link>
      </div>
    </div>
  );

  return (
    <DeptStitchLayout
      activeNav="dashboard"
      breadcrumbParent="Department"
      breadcrumbCurrent="Overview"
      districtPill="MH • Sangli District"
      searchPlaceholder="Search offices, heads, codes..."
      subHeader={subHeader}
    >
      <main className="p-4 sm:p-6 space-y-4 flex-1 min-w-0">
        {/* Top Row: 5 KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
          <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-xl p-4 shadow-[0_1px_2px_0_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between mb-2">
              <span className="font-label-md text-label-md text-on-surface-variant">
                Total Offices
              </span>
              <span className="material-symbols-outlined text-[18px] text-primary-container">
                corporate_fare
              </span>
            </div>
            <div className="font-headline-md text-headline-md text-on-surface tabular-nums">14</div>
            <div className="mt-1 font-body-sm text-body-sm text-tertiary">+2 this quarter</div>
          </div>

          <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-xl p-4 shadow-[0_1px_2px_0_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between mb-2">
              <span className="font-label-md text-label-md text-on-surface-variant">
                Active Heads
              </span>
              <span className="material-symbols-outlined text-[18px] text-tertiary">
                verified_user
              </span>
            </div>
            <div className="font-headline-md text-headline-md text-on-surface tabular-nums">13</div>
            <div className="mt-1 font-body-sm text-body-sm text-on-surface-variant">
              1 pending verification
            </div>
          </div>

          <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-xl p-4 shadow-[0_1px_2px_0_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between mb-2">
              <span className="font-label-md text-label-md text-on-surface-variant">
                Villages Covered
              </span>
              <span className="material-symbols-outlined text-[18px] text-primary-container">
                location_on
              </span>
            </div>
            <div className="font-headline-md text-headline-md text-on-surface tabular-nums">
              248
            </div>
            <div className="mt-1 font-body-sm text-body-sm text-tertiary">100% mapped</div>
          </div>

          <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-xl p-4 shadow-[0_1px_2px_0_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between mb-2">
              <span className="font-label-md text-label-md text-on-surface-variant">Avg SLA</span>
              <span className="material-symbols-outlined text-[18px] text-tertiary">speed</span>
            </div>
            <div className="font-headline-md text-headline-md text-on-surface tabular-nums">
              91.4%
            </div>
            <div className="mt-1 font-body-sm text-body-sm text-tertiary">+1.8% vs last month</div>
          </div>

          <div className="bg-error-container/15 border border-error/40 rounded-xl p-4 shadow-[0_1px_2px_0_rgba(15,23,42,0.04)] sm:col-span-2 xl:col-span-1">
            <div className="flex items-center justify-between mb-2">
              <span className="font-label-md text-label-md text-error">Escalated</span>
              <span className="material-symbols-outlined text-[18px] text-error">error</span>
            </div>
            <div className="font-headline-md text-headline-md text-error tabular-nums">3</div>
            <div className="mt-1 font-body-sm text-body-sm text-on-error-container">
              Requires immediate review
            </div>
          </div>
        </section>

        {/* Middle Row: 65% / 35% */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left (8 cols): Offices Under Department Table */}
          <div className="lg:col-span-8 bg-surface-container-lowest border border-outline-variant/60 rounded-xl shadow-[0_1px_2px_0_rgba(15,23,42,0.04)] flex flex-col min-w-0">
            <div className="px-4 sm:px-5 py-4 border-b border-outline-variant/50 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-headline-sm text-headline-sm text-on-surface">
                  Offices Under Department
                </h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  Sangli District Revenue &amp; Panchayat Offices
                </p>
              </div>
              <Link
                to="/dept/offices"
                className="font-label-lg text-label-lg text-primary-container hover:text-primary transition-colors whitespace-nowrap shrink-0"
              >
                See All →
              </Link>
            </div>
            <div className="overflow-x-auto flex-1">
              <table className="w-full min-w-[700px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant/50 bg-surface-container-low/50">
                    <th className="py-2.5 pl-5 pr-2 w-8">
                      <input
                        type="checkbox"
                        aria-label="Select all offices"
                        className="w-4 h-4 rounded border-outline-variant text-primary-container focus:ring-primary-fixed"
                      />
                    </th>
                    <th className="py-2.5 px-3 font-label-md text-label-md text-on-surface-variant">
                      Office Code
                    </th>
                    <th className="py-2.5 px-3 font-label-md text-label-md text-on-surface-variant">
                      Office Name
                    </th>
                    <th className="py-2.5 px-3 font-label-md text-label-md text-on-surface-variant">
                      Area Type
                    </th>
                    <th className="py-2.5 px-3 font-label-md text-label-md text-on-surface-variant">
                      Villages
                    </th>
                    <th className="py-2.5 px-3 font-label-md text-label-md text-on-surface-variant">
                      Office Head
                    </th>
                    <th className="py-2.5 px-3 font-label-md text-label-md text-on-surface-variant">
                      Status
                    </th>
                    <th className="py-2.5 pl-3 pr-5 text-right font-label-md text-label-md text-on-surface-variant">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/40">
                  <tr className="hover:bg-surface-container-low/50 transition-colors">
                    <td className="py-3 pl-5 pr-2">
                      <input
                        type="checkbox"
                        aria-label="Select Miraj Tehsil Office"
                        className="w-4 h-4 rounded border-outline-variant text-primary-container focus:ring-primary-fixed"
                      />
                    </td>
                    <td className="py-3 px-3 font-label-mono text-label-mono text-on-surface">
                      RD_SAN_MIR
                    </td>
                    <td className="py-3 px-3 font-label-lg text-label-lg text-on-surface">
                      Miraj Tehsil Office
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2.5 py-0.5 rounded-full bg-primary-fixed text-primary font-label-md text-label-md">
                        BOTH
                      </span>
                    </td>
                    <td className="py-3 px-3 font-body-md text-body-md text-on-surface tabular-nums">
                      38
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-secondary-fixed text-on-secondary-fixed font-label-md text-[11px] flex items-center justify-center shrink-0">
                          AK
                        </span>
                        <span className="font-body-md text-body-md text-on-surface">
                          Anil Kulkarni
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2.5 py-0.5 rounded-full bg-tertiary-fixed/50 text-tertiary font-label-md text-label-md">
                        Active
                      </span>
                    </td>
                    <td className="py-3 pl-3 pr-5 text-right">
                      <button
                        type="button"
                        onClick={() => navigate("/dept/offices/RD_SAN_MIR")}
                        className="px-2.5 py-1 rounded-lg border border-outline-variant/70 bg-surface-container-lowest hover:bg-surface-container-low font-label-md text-label-md text-on-surface transition-colors"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>

                  <tr className="hover:bg-surface-container-low/50 transition-colors">
                    <td className="py-3 pl-5 pr-2">
                      <input
                        type="checkbox"
                        aria-label="Select Walwa Block Office"
                        className="w-4 h-4 rounded border-outline-variant text-primary-container focus:ring-primary-fixed"
                      />
                    </td>
                    <td className="py-3 px-3 font-label-mono text-label-mono text-on-surface">
                      RD_SAN_WAL
                    </td>
                    <td className="py-3 px-3 font-label-lg text-label-lg text-on-surface">
                      Walwa Block Office
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2.5 py-0.5 rounded-full bg-tertiary-fixed/50 text-tertiary font-label-md text-label-md">
                        RURAL
                      </span>
                    </td>
                    <td className="py-3 px-3 font-body-md text-body-md text-on-surface tabular-nums">
                      54
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-primary-fixed text-primary font-label-md text-[11px] flex items-center justify-center shrink-0">
                          SP
                        </span>
                        <span className="font-body-md text-body-md text-on-surface">
                          Sunita Patil
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2.5 py-0.5 rounded-full bg-tertiary-fixed/50 text-tertiary font-label-md text-label-md">
                        Active
                      </span>
                    </td>
                    <td className="py-3 pl-3 pr-5 text-right">
                      <button
                        type="button"
                        onClick={() => navigate("/dept/offices/RD_SAN_WAL")}
                        className="px-2.5 py-1 rounded-lg border border-outline-variant/70 bg-surface-container-lowest hover:bg-surface-container-low font-label-md text-label-md text-on-surface transition-colors"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>

                  <tr className="hover:bg-surface-container-low/50 transition-colors">
                    <td className="py-3 pl-5 pr-2">
                      <input
                        type="checkbox"
                        aria-label="Select Kavathe Mahankal"
                        className="w-4 h-4 rounded border-outline-variant text-primary-container focus:ring-primary-fixed"
                      />
                    </td>
                    <td className="py-3 px-3 font-label-mono text-label-mono text-on-surface">
                      RD_SAN_KAV
                    </td>
                    <td className="py-3 px-3 font-label-lg text-label-lg text-on-surface">
                      Kavathe Mahankal
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label-md text-label-md">
                        URBAN
                      </span>
                    </td>
                    <td className="py-3 px-3 font-body-md text-body-md text-on-surface tabular-nums">
                      19
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-error-container text-on-error-container font-label-md text-[11px] flex items-center justify-center shrink-0">
                          VM
                        </span>
                        <span className="font-body-md text-body-md text-on-surface">
                          Vikram More
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2.5 py-0.5 rounded-full bg-error-container text-error font-label-md text-label-md">
                        Pending
                      </span>
                    </td>
                    <td className="py-3 pl-3 pr-5 text-right">
                      <button
                        type="button"
                        onClick={() => navigate("/dept/offices/RD_SAN_KAV")}
                        className="px-2.5 py-1 rounded-lg border border-outline-variant/70 bg-surface-container-lowest hover:bg-surface-container-low font-label-md text-label-md text-on-surface transition-colors"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Right (4 cols): Stacked Bento Cards */}
          <div className="lg:col-span-4 flex flex-col gap-4 min-w-0">
            <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-xl p-5 shadow-[0_1px_2px_0_rgba(15,23,42,0.04)]">
              <h2 className="font-headline-sm text-headline-sm text-on-surface mb-4">
                Area Type Distribution
              </h2>
              <div className="flex items-center gap-6">
                <div className="relative w-28 h-28 shrink-0">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                    <circle cx="18" cy="18" fill="none" r="14" stroke="#e0e3e5" strokeWidth="4.5" />
                    <circle
                      cx="18"
                      cy="18"
                      fill="none"
                      r="14"
                      stroke="#006243"
                      strokeDasharray="44 88"
                      strokeDashoffset="0"
                      strokeWidth="4.5"
                    />
                    <circle
                      cx="18"
                      cy="18"
                      fill="none"
                      r="14"
                      stroke="#2563eb"
                      strokeDasharray="25.1 88"
                      strokeDashoffset="-44"
                      strokeWidth="4.5"
                    />
                    <circle
                      cx="18"
                      cy="18"
                      fill="none"
                      r="14"
                      stroke="#565e74"
                      strokeDasharray="18.9 88"
                      strokeDashoffset="-69.1"
                      strokeWidth="4.5"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-headline-sm text-headline-sm text-on-surface tabular-nums">
                      14
                    </span>
                    <span className="font-label-md text-label-md text-on-surface-variant">
                      Total
                    </span>
                  </div>
                </div>
                <div className="flex-1 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 font-body-md text-body-md text-on-surface">
                      <span className="w-2.5 h-2.5 rounded-full bg-tertiary" />
                      <span>Rural</span>
                    </span>
                    <span className="font-label-mono text-label-mono text-on-surface tabular-nums">
                      7
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 font-body-md text-body-md text-on-surface">
                      <span className="w-2.5 h-2.5 rounded-full bg-primary-container" />
                      <span>Urban</span>
                    </span>
                    <span className="font-label-mono text-label-mono text-on-surface tabular-nums">
                      4
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 font-body-md text-body-md text-on-surface">
                      <span className="w-2.5 h-2.5 rounded-full bg-secondary" />
                      <span>Both</span>
                    </span>
                    <span className="font-label-mono text-label-mono text-on-surface tabular-nums">
                      3
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-xl p-5 shadow-[0_1px_2px_0_rgba(15,23,42,0.04)] flex-1 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h2 className="font-headline-sm text-headline-sm text-on-surface">
                    Onboarding Progress
                  </h2>
                  <span className="font-label-mono text-label-mono text-primary-container tabular-nums">
                    13/14 verified
                  </span>
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant mb-4">
                  1 office head pending KYC &amp; digital signature setup.
                </p>
                <div className="w-full h-2 rounded-full bg-surface-container-high overflow-hidden">
                  <div className="h-full bg-primary-container rounded-full" style={{ width: "92.8%" }} />
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-outline-variant/40 flex items-center justify-between gap-2">
                <span className="font-body-sm text-body-sm text-on-surface-variant">
                  Kavathe Mahankal
                </span>
                <button
                  type="button"
                  onClick={() => triggerToast("Reminder sent to Vikram More (RD_SAN_KAV)")}
                  className="font-label-md text-label-md text-primary-container hover:text-primary transition-colors whitespace-nowrap"
                >
                  Send Reminder →
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom Row: Recent Escalations & Alerts */}
        <section className="bg-surface-container-lowest border border-outline-variant/60 rounded-xl shadow-[0_1px_2px_0_rgba(15,23,42,0.04)]">
          <div className="px-4 sm:px-5 py-4 border-b border-outline-variant/50 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <h2 className="font-headline-sm text-headline-sm text-on-surface truncate">
                Recent Escalations &amp; Alerts
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-error-container text-error font-label-mono text-label-mono tabular-nums shrink-0">
                3
              </span>
            </div>
            <Link
              to="/dept/escalations"
              className="font-label-lg text-label-lg text-primary-container hover:text-primary transition-colors whitespace-nowrap shrink-0"
            >
              View All Escalations →
            </Link>
          </div>
          <div className="divide-y divide-outline-variant/40">
            <div className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-surface-container-low/50 transition-colors">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-2 h-2 rounded-full bg-error shrink-0" />
                <div className="min-w-0">
                  <div className="font-label-lg text-label-lg text-on-surface">
                    SLA Breach: Land Mutation Delay (&gt; 15 Days)
                  </div>
                  <div className="font-body-sm text-body-sm text-on-surface-variant">
                    RD_SAN_MIR • Miraj Tehsil Office • Ticket #JS-8841
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate("/dept/escalations")}
                className="px-3 py-1.5 rounded-lg border border-outline-variant/70 bg-surface-container-lowest hover:bg-surface-container-low font-label-md text-label-md text-on-surface transition-colors shrink-0"
              >
                Review
              </button>
            </div>

            <div className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-surface-container-low/50 transition-colors">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-2 h-2 rounded-full bg-error shrink-0" />
                <div className="min-w-0">
                  <div className="font-label-lg text-label-lg text-on-surface">
                    Pending Office Head Verification
                  </div>
                  <div className="font-body-sm text-body-sm text-on-surface-variant">
                    RD_SAN_KAV • Kavathe Mahankal • Assigned to Vikram More
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate("/dept/offices/RD_SAN_KAV")}
                className="px-3 py-1.5 rounded-lg border border-outline-variant/70 bg-surface-container-lowest hover:bg-surface-container-low font-label-md text-label-md text-on-surface transition-colors shrink-0"
              >
                Review
              </button>
            </div>

            <div className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-surface-container-low/50 transition-colors">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-2 h-2 rounded-full bg-error shrink-0" />
                <div className="min-w-0">
                  <div className="font-label-lg text-label-lg text-on-surface">
                    High Grievance Volume Spike (+34% WoW)
                  </div>
                  <div className="font-body-sm text-body-sm text-on-surface-variant">
                    RD_SAN_WAL • Walwa Block Office • Water Supply Category
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate("/dept/escalations")}
                className="px-3 py-1.5 rounded-lg border border-outline-variant/70 bg-surface-container-lowest hover:bg-surface-container-low font-label-md text-label-md text-on-surface transition-colors shrink-0"
              >
                Review
              </button>
            </div>
          </div>
        </section>
      </main>

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-lg bg-inverse-surface text-inverse-on-surface font-body-sm text-body-sm shadow-lg">
          <span className="material-symbols-outlined text-[18px] text-tertiary-fixed">
            check_circle
          </span>
          <span>{toast}</span>
        </div>
      )}
    </DeptStitchLayout>
  );
};
