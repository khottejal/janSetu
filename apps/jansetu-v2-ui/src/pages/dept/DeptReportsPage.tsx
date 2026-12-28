import React from "react";
import { DeptStitchLayout } from "./DeptStitchLayout";

export const DeptReportsPage: React.FC = () => {
  const subHeader = (
    <div className="bg-surface-container-lowest border-b border-outline-variant px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-headline-md font-headline-md text-on-surface">
          Reports, Analytics &amp; SLA
        </h1>
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-outline-variant bg-surface-container-low text-label-md font-label-md text-on-surface hover:bg-surface-container transition-colors duration-150"
        >
          <span className="material-symbols-outlined text-[16px] text-on-surface-variant">
            calendar_today
          </span>
          <span>Last 30 Days</span>
          <span className="material-symbols-outlined text-[16px] text-on-surface-variant">
            expand_more
          </span>
        </button>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-label-lg font-label-lg text-on-surface hover:bg-surface-container-low transition-colors duration-150"
        >
          <span className="material-symbols-outlined text-[18px] text-on-surface-variant">
            table_view
          </span>
          <span>Export CSV</span>
        </button>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary-container text-on-primary text-label-lg font-label-lg hover:bg-primary transition-colors duration-150 shadow-sm"
        >
          <span className="material-symbols-outlined text-[18px]">download</span>
          <span>Download PDF</span>
        </button>
      </div>
    </div>
  );

  return (
    <DeptStitchLayout
      activeNav="reports"
      breadcrumbParent="Department"
      breadcrumbCurrent="Reports & SLA"
      districtPill="Maharashtra • Sangli District"
      searchPlaceholder="Search offices, reports..."
      subHeader={subHeader}
      showFooter
    >
      <main className="p-4 sm:p-6 space-y-4 max-w-[1440px] w-full mx-auto min-w-0 flex-1">
        {/* Top Row: 4 Equal KPI Cards */}
        <section
          aria-label="Key Performance Indicators"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <span className="text-label-md font-label-md text-on-surface-variant">
                Avg Resolution
              </span>
              <span className="w-8 h-8 rounded-lg bg-surface-container-low flex items-center justify-center text-primary-container">
                <span className="material-symbols-outlined text-[18px]">schedule</span>
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-headline-lg font-headline-lg text-on-surface tabular-nums">
                18.4 hrs
              </span>
              <span className="px-2 py-0.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed-variant text-label-md font-label-md">
                -1.2 hrs
              </span>
            </div>
          </div>

          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <span className="text-label-md font-label-md text-on-surface-variant">
                On-Time SLA
              </span>
              <span className="w-8 h-8 rounded-lg bg-surface-container-low flex items-center justify-center text-primary-container">
                <span className="material-symbols-outlined text-[18px]">verified</span>
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-headline-lg font-headline-lg text-on-surface tabular-nums">
                91.4%
              </span>
              <span className="px-2 py-0.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed-variant text-label-md font-label-md">
                +2.8%
              </span>
            </div>
          </div>

          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <span className="text-label-md font-label-md text-on-surface-variant">
                Total Closed
              </span>
              <span className="w-8 h-8 rounded-lg bg-surface-container-low flex items-center justify-center text-primary-container">
                <span className="material-symbols-outlined text-[18px]">task_alt</span>
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-headline-lg font-headline-lg text-on-surface tabular-nums">
                412
              </span>
              <span className="px-2 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed-variant text-label-md font-label-md">
                30d
              </span>
            </div>
          </div>

          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <span className="text-label-md font-label-md text-on-surface-variant">
                AI-Verified
              </span>
              <span className="w-8 h-8 rounded-lg bg-surface-container-low flex items-center justify-center text-primary-container">
                <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-headline-lg font-headline-lg text-on-surface tabular-nums">
                86%
              </span>
              <span className="px-2 py-0.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed-variant text-label-md font-label-md">
                +4.1%
              </span>
            </div>
          </div>
        </section>

        {/* Middle Row: 60% / 40% Split */}
        <section aria-label="Analytics Charts" className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left 60% Card: SLA Compliance Trend (6 Months) */}
          <div className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6 flex flex-col justify-between min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-headline-sm font-headline-sm text-on-surface">
                  SLA Compliance Trend (6 Months)
                </h2>
                <p className="text-body-sm font-body-sm text-on-surface-variant">
                  Monthly on-time resolution rate across all 14 offices
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-primary-fixed text-on-primary-fixed-variant text-label-md font-label-md shrink-0">
                Target: 90%
              </span>
            </div>

            <div className="w-full pt-2 overflow-x-auto">
              <svg
                aria-label="SLA Compliance Trend 6 Months Line Chart"
                className="w-full min-w-[360px] h-52 overflow-visible"
                role="img"
                viewBox="0 0 600 220"
              >
                <defs>
                  <linearGradient id="slaAreaGradient" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#2563eb" stopOpacity="0.18" />
                    <stop offset="100%" stopColor="#2563eb" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                <line stroke="#e0e3e5" strokeWidth="1" x1="40" x2="580" y1="20" y2="20" />
                <line stroke="#e0e3e5" strokeWidth="1" x1="40" x2="580" y1="65" y2="65" />
                <line stroke="#e0e3e5" strokeWidth="1" x1="40" x2="580" y1="110" y2="110" />
                <line stroke="#e0e3e5" strokeWidth="1" x1="40" x2="580" y1="155" y2="155" />
                <line stroke="#c3c6d7" strokeWidth="1" x1="40" x2="580" y1="185" y2="185" />
                <text
                  className="fill-on-surface-variant text-[11px] font-label-mono"
                  textAnchor="end"
                  x="30"
                  y="24"
                >
                  100%
                </text>
                <text
                  className="fill-on-surface-variant text-[11px] font-label-mono"
                  textAnchor="end"
                  x="30"
                  y="69"
                >
                  90%
                </text>
                <text
                  className="fill-on-surface-variant text-[11px] font-label-mono"
                  textAnchor="end"
                  x="30"
                  y="114"
                >
                  80%
                </text>
                <text
                  className="fill-on-surface-variant text-[11px] font-label-mono"
                  textAnchor="end"
                  x="30"
                  y="159"
                >
                  70%
                </text>
                <path
                  d="M 60 118 L 160 102 L 260 94 L 360 76 L 460 66 L 560 58 L 560 185 L 60 185 Z"
                  fill="url(#slaAreaGradient)"
                />
                <path
                  d="M 60 118 L 160 102 L 260 94 L 360 76 L 460 66 L 560 58"
                  fill="none"
                  stroke="#2563eb"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.5"
                />
                <circle cx="60" cy="118" fill="#ffffff" r="4" stroke="#2563eb" strokeWidth="2.5" />
                <circle cx="160" cy="102" fill="#ffffff" r="4" stroke="#2563eb" strokeWidth="2.5" />
                <circle cx="260" cy="94" fill="#ffffff" r="4" stroke="#2563eb" strokeWidth="2.5" />
                <circle cx="360" cy="76" fill="#ffffff" r="4" stroke="#2563eb" strokeWidth="2.5" />
                <circle cx="460" cy="66" fill="#ffffff" r="4" stroke="#2563eb" strokeWidth="2.5" />
                <circle cx="560" cy="58" fill="#2563eb" r="4.5" stroke="#ffffff" strokeWidth="2" />
                <text
                  className="fill-on-surface-variant text-[12px] font-label-md"
                  textAnchor="middle"
                  x="60"
                  y="206"
                >
                  Oct
                </text>
                <text
                  className="fill-on-surface-variant text-[12px] font-label-md"
                  textAnchor="middle"
                  x="160"
                  y="206"
                >
                  Nov
                </text>
                <text
                  className="fill-on-surface-variant text-[12px] font-label-md"
                  textAnchor="middle"
                  x="260"
                  y="206"
                >
                  Dec
                </text>
                <text
                  className="fill-on-surface-variant text-[12px] font-label-md"
                  textAnchor="middle"
                  x="360"
                  y="206"
                >
                  Jan
                </text>
                <text
                  className="fill-on-surface-variant text-[12px] font-label-md"
                  textAnchor="middle"
                  x="460"
                  y="206"
                >
                  Feb
                </text>
                <text
                  className="fill-on-surface text-[12px] font-label-md"
                  textAnchor="middle"
                  x="560"
                  y="206"
                >
                  Mar
                </text>
              </svg>
            </div>
          </div>

          {/* Right 40% Card: Compliance by Area Type */}
          <div className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6 flex flex-col justify-between min-w-0">
            <div className="mb-4">
              <h2 className="text-headline-sm font-headline-sm text-on-surface">
                Compliance by Area Type
              </h2>
              <p className="text-body-sm font-body-sm text-on-surface-variant">
                SLA adherence segmented by jurisdiction
              </p>
            </div>
            <div className="flex-1 flex items-end justify-around gap-4 sm:gap-6 pt-4 pb-2 px-4 border-b border-outline-variant min-h-[180px]">
              <div className="flex flex-col items-center gap-2 w-20">
                <span className="text-label-mono font-label-mono text-on-surface tabular-nums">
                  94%
                </span>
                <div className="w-12 bg-surface-container-low rounded-t-lg h-36 flex items-end overflow-hidden">
                  <div className="w-full bg-primary-container rounded-t-lg" style={{ height: "94%" }} />
                </div>
              </div>
              <div className="flex flex-col items-center gap-2 w-20">
                <span className="text-label-mono font-label-mono text-on-surface tabular-nums">
                  89%
                </span>
                <div className="w-12 bg-surface-container-low rounded-t-lg h-36 flex items-end overflow-hidden">
                  <div className="w-full bg-primary-fixed-dim rounded-t-lg" style={{ height: "89%" }} />
                </div>
              </div>
              <div className="flex flex-col items-center gap-2 w-20">
                <span className="text-label-mono font-label-mono text-on-surface tabular-nums">
                  92%
                </span>
                <div className="w-12 bg-surface-container-low rounded-t-lg h-36 flex items-end overflow-hidden">
                  <div className="w-full bg-primary rounded-t-lg" style={{ height: "92%" }} />
                </div>
              </div>
            </div>
            <div className="flex items-center justify-around px-4 pt-3">
              <span className="text-label-md font-label-md text-on-surface-variant w-20 text-center">
                Urban
              </span>
              <span className="text-label-md font-label-md text-on-surface-variant w-20 text-center">
                Rural
              </span>
              <span className="text-label-md font-label-md text-on-surface-variant w-20 text-center">
                Both
              </span>
            </div>
          </div>
        </section>

        {/* Bottom Card: Office Performance Leaderboard */}
        <section
          aria-label="Office Performance Leaderboard"
          className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden"
        >
          <div className="px-5 sm:px-6 py-4 border-b border-outline-variant flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-headline-sm font-headline-sm text-on-surface">
                Office Performance Leaderboard
              </h2>
              <p className="text-body-sm font-body-sm text-on-surface-variant">
                Ranked by 30-day SLA compliance across Sangli District
              </p>
            </div>
            <span className="text-label-md font-label-md text-on-surface-variant">
              Showing top 4 offices
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left border-collapse">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-container-low">
                  <th className="px-6 py-3 text-label-md font-label-md text-on-surface-variant">
                    Office Code
                  </th>
                  <th className="px-6 py-3 text-label-md font-label-md text-on-surface-variant">
                    Name
                  </th>
                  <th className="px-6 py-3 text-label-md font-label-md text-on-surface-variant">
                    Office Head
                  </th>
                  <th className="px-6 py-3 text-label-md font-label-md text-on-surface-variant text-right">
                    Closed
                  </th>
                  <th className="px-6 py-3 text-label-md font-label-md text-on-surface-variant text-right">
                    Avg SLA
                  </th>
                  <th className="px-6 py-3 text-label-md font-label-md text-on-surface-variant w-56">
                    Compliance %
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                <tr className="hover:bg-surface-container-low transition-colors duration-150">
                  <td className="px-6 py-3.5 text-label-mono font-label-mono text-primary">
                    RD_SAN_MIR
                  </td>
                  <td className="px-6 py-3.5 text-body-md font-body-md text-on-surface font-medium">
                    Miraj Tehsil Office
                  </td>
                  <td className="px-6 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-full bg-primary-fixed text-on-primary-fixed-variant text-label-md font-label-md flex items-center justify-center shrink-0">
                        RK
                      </span>
                      <span className="text-body-md font-body-md text-on-surface">
                        Rajesh Kulkarni
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-3.5 text-body-md font-label-mono text-on-surface text-right tabular-nums">
                    128
                  </td>
                  <td className="px-6 py-3.5 text-body-md font-label-mono text-on-surface-variant text-right tabular-nums">
                    15.2 hrs
                  </td>
                  <td className="px-6 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-2 bg-surface-container rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary-container rounded-full"
                          style={{ width: "95.4%" }}
                        />
                      </div>
                      <span className="text-label-mono font-label-mono text-on-surface w-12 text-right tabular-nums">
                        95.4%
                      </span>
                    </div>
                  </td>
                </tr>

                <tr className="hover:bg-surface-container-low transition-colors duration-150">
                  <td className="px-6 py-3.5 text-label-mono font-label-mono text-primary">
                    RD_SAN_WAL
                  </td>
                  <td className="px-6 py-3.5 text-body-md font-body-md text-on-surface font-medium">
                    Walwa Block Office
                  </td>
                  <td className="px-6 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-full bg-secondary-fixed text-on-secondary-fixed text-label-md font-label-md flex items-center justify-center shrink-0">
                        SP
                      </span>
                      <span className="text-body-md font-body-md text-on-surface">Sneha Patil</span>
                    </div>
                  </td>
                  <td className="px-6 py-3.5 text-body-md font-label-mono text-on-surface text-right tabular-nums">
                    104
                  </td>
                  <td className="px-6 py-3.5 text-body-md font-label-mono text-on-surface-variant text-right tabular-nums">
                    17.8 hrs
                  </td>
                  <td className="px-6 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-2 bg-surface-container rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary-container rounded-full"
                          style={{ width: "92.8%" }}
                        />
                      </div>
                      <span className="text-label-mono font-label-mono text-on-surface w-12 text-right tabular-nums">
                        92.8%
                      </span>
                    </div>
                  </td>
                </tr>

                <tr className="hover:bg-surface-container-low transition-colors duration-150">
                  <td className="px-6 py-3.5 text-label-mono font-label-mono text-primary">
                    RD_SAN_KAV
                  </td>
                  <td className="px-6 py-3.5 text-body-md font-body-md text-on-surface font-medium">
                    Kavathe Mahankal
                  </td>
                  <td className="px-6 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-full bg-tertiary-fixed text-on-tertiary-fixed-variant text-label-md font-label-md flex items-center justify-center shrink-0">
                        AD
                      </span>
                      <span className="text-body-md font-body-md text-on-surface">
                        Amit Deshmukh
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-3.5 text-body-md font-label-mono text-on-surface text-right tabular-nums">
                    96
                  </td>
                  <td className="px-6 py-3.5 text-body-md font-label-mono text-on-surface-variant text-right tabular-nums">
                    19.4 hrs
                  </td>
                  <td className="px-6 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-2 bg-surface-container rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary-container rounded-full"
                          style={{ width: "90.1%" }}
                        />
                      </div>
                      <span className="text-label-mono font-label-mono text-on-surface w-12 text-right tabular-nums">
                        90.1%
                      </span>
                    </div>
                  </td>
                </tr>

                <tr className="hover:bg-surface-container-low transition-colors duration-150">
                  <td className="px-6 py-3.5 text-label-mono font-label-mono text-primary">
                    RD_SAN_JAT
                  </td>
                  <td className="px-6 py-3.5 text-body-md font-body-md text-on-surface font-medium">
                    Jat Tehsil Office
                  </td>
                  <td className="px-6 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-full bg-primary-fixed text-on-primary-fixed-variant text-label-md font-label-md flex items-center justify-center shrink-0">
                        MJ
                      </span>
                      <span className="text-body-md font-body-md text-on-surface">Meera Joshi</span>
                    </div>
                  </td>
                  <td className="px-6 py-3.5 text-body-md font-label-mono text-on-surface text-right tabular-nums">
                    84
                  </td>
                  <td className="px-6 py-3.5 text-body-md font-label-mono text-on-surface-variant text-right tabular-nums">
                    21.1 hrs
                  </td>
                  <td className="px-6 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-2 bg-surface-container rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary-container rounded-full"
                          style={{ width: "87.5%" }}
                        />
                      </div>
                      <span className="text-label-mono font-label-mono text-on-surface w-12 text-right tabular-nums">
                        87.5%
                      </span>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </DeptStitchLayout>
  );
};
