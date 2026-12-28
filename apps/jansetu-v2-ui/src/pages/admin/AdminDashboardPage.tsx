import { useState } from "react";
import { Link } from "react-router-dom";
import { AdminStitchLayout } from "./AdminStitchLayout";

interface DeptPerformanceRow {
  code: string;
  routeId: string;
  name: string;
  offices: number;
  headInitials: string;
  headName: string;
  headBgClass: string;
  sla: number;
  aiResolved: number;
}

const DEPARTMENTS: DeptPerformanceRow[] = [
  {
    code: "MH-PWD",
    routeId: "DEPT_PWD",
    name: "Public Works & Rural Roads",
    offices: 12,
    headInitials: "RD",
    headName: "Rajesh Deshmukh",
    headBgClass: "bg-primary-fixed text-on-primary-fixed-variant",
    sla: 92.4,
    aiResolved: 91,
  },
  {
    code: "MH-WSS",
    routeId: "DEPT_WSS",
    name: "Water Supply & Sanitation",
    offices: 9,
    headInitials: "PK",
    headName: "Priya Kulkarni",
    headBgClass: "bg-secondary-container text-on-secondary-fixed-variant",
    sla: 89.1,
    aiResolved: 95,
  },
  {
    code: "MH-REV",
    routeId: "DEPT_DRN",
    name: "Revenue & Land Records",
    offices: 8,
    headInitials: "SP",
    headName: "Sanjay Patil",
    headBgClass: "bg-tertiary-fixed text-on-tertiary-fixed-variant",
    sla: 87.5,
    aiResolved: 96,
  },
  {
    code: "MH-ENG",
    routeId: "DEPT_ELE",
    name: "Energy & Power Distribution",
    offices: 7,
    headInitials: "AJ",
    headName: "Anjali Joshi",
    headBgClass: "bg-primary-fixed text-on-primary-fixed-variant",
    sla: 94.2,
    aiResolved: 93,
  },
  {
    code: "MH-HLT",
    routeId: "DEPT_HLT",
    name: "Health & Civic Welfare",
    offices: 6,
    headInitials: "VS",
    headName: "Dr. Vikram Shinde",
    headBgClass: "bg-secondary-container text-on-secondary-fixed-variant",
    sla: 91.0,
    aiResolved: 94,
  },
];

const SLA_BARS = [
  { name: "Energy & Power Distribution", value: 94.2, barClass: "bg-primary-container" },
  { name: "Public Works & Rural Roads", value: 92.4, barClass: "bg-primary-container" },
  { name: "Health & Civic Welfare", value: 91.0, barClass: "bg-primary-container" },
  { name: "Water Supply & Sanitation", value: 89.1, barClass: "bg-primary-container/80" },
  { name: "Revenue & Land Records", value: 87.5, barClass: "bg-primary-container/75" },
];

export function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState<"overview" | "ai" | "sla">("overview");
  const [search, setSearch] = useState("");

  const filteredDepts = DEPARTMENTS.filter((dept) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return `${dept.code} ${dept.name} ${dept.headName}`.toLowerCase().includes(q);
  });

  return (
    <AdminStitchLayout
      activeKey="overview"
      aiLiveBadge
      profileLabel="System Admin • State Core"
      breadcrumb={[
        { label: "Admin", to: "/admin/dashboard" },
        { label: "Overview" },
      ]}
      headerSearch={{
        placeholder: "Search departments, offices, heads...",
        value: search,
        onChange: setSearch,
        widthClass: "w-72",
      }}
    >
      {/* Sub-toolbar */}
      <div className="bg-surface-container-lowest border-b border-outline-variant px-4 sm:px-6 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-4 sm:gap-6 overflow-x-auto max-w-full" role="tablist">
          {(
            [
              { id: "overview", label: "Executive Overview" },
              { id: "ai", label: "AI Automation" },
              { id: "sla", label: "SLA Summary" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-3 border-b-2 font-label-lg text-label-lg transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? "border-primary-container text-primary"
                  : "border-transparent text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3 py-2">
          <button
            type="button"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container-low border border-outline-variant text-on-surface-variant hover:text-on-surface font-label-md text-label-md transition-colors whitespace-nowrap"
          >
            <span className="material-symbols-outlined" style={{ fontSize: 15 }}>
              calendar_today
            </span>
            <span>Last 30 Days</span>
          </button>
          <Link
            to="/admin/departments/new"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-lg text-label-lg transition-colors shadow-sm whitespace-nowrap"
          >
            <span>+ Add Department</span>
          </Link>
        </div>
      </div>

      {/* Main Bento Grid Canvas */}
      <main className="p-4 sm:p-6 space-y-4 max-w-[1440px] w-full mx-auto">
        {/* Top Row: 5 KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="font-label-md text-label-md text-on-surface-variant">
                Total Departments
              </span>
              <span className="material-symbols-outlined text-outline" style={{ fontSize: 18 }}>
                domain
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-headline-lg text-headline-lg text-on-surface">6</span>
              <span className="font-body-sm text-body-sm text-on-surface-variant">Active</span>
            </div>
          </div>

          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="font-label-md text-label-md text-on-surface-variant">
                Total Offices
              </span>
              <span className="material-symbols-outlined text-outline" style={{ fontSize: 18 }}>
                apartment
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-headline-lg text-headline-lg text-on-surface">42</span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed-variant font-label-md text-label-md">
                +4 mo
              </span>
            </div>
          </div>

          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="font-label-md text-label-md text-on-surface-variant">
                Villages Covered
              </span>
              <span className="material-symbols-outlined text-outline" style={{ fontSize: 18 }}>
                location_on
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-headline-lg text-headline-lg text-on-surface">1,180</span>
              <span className="font-body-sm text-body-sm text-on-surface-variant">
                36 Districts
              </span>
            </div>
          </div>

          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="font-label-md text-label-md text-on-surface-variant">
                Avg State SLA
              </span>
              <span className="material-symbols-outlined text-outline" style={{ fontSize: 18 }}>
                verified
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-headline-lg text-headline-lg text-on-surface">90.8%</span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed-variant font-label-md text-label-md">
                On Target
              </span>
            </div>
          </div>

          <div className="bg-primary-fixed/40 border border-primary-fixed-dim rounded-xl p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="font-label-md text-label-md text-on-primary-fixed-variant">
                AI Auto-Handled (30d)
              </span>
              <span
                className="material-symbols-outlined text-primary-container"
                style={{ fontSize: 18, fontVariationSettings: "'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 20" }}
              >
                auto_awesome
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-headline-lg text-headline-lg text-on-primary-fixed">1,420</span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed-variant font-label-md text-label-md">
                94% auto
              </span>
            </div>
          </div>
        </section>

        {/* Middle Row: 65% / 35% Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left (65% -> 8 cols): Departments Performance Overview */}
          <div className="lg:col-span-8 bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden flex flex-col min-w-0">
            <div className="px-4 sm:px-5 py-4 border-b border-outline-variant flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-headline-sm text-headline-sm text-on-surface">
                  Departments Performance Overview
                </h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                  Real-time SLA compliance and autonomous AI resolution across Maharashtra state
                  departments
                </p>
              </div>
              <span className="font-label-md text-label-md text-on-surface-variant bg-surface-container-low px-2.5 py-1 rounded-full border border-outline-variant shrink-0">
                5 Core Departments
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant bg-surface-container-low/60">
                    <th className="py-2.5 px-4 font-label-md text-label-md text-on-surface-variant">
                      Dept Code
                    </th>
                    <th className="py-2.5 px-4 font-label-md text-label-md text-on-surface-variant">
                      Department Name
                    </th>
                    <th className="py-2.5 px-4 font-label-md text-label-md text-on-surface-variant">
                      Offices
                    </th>
                    <th className="py-2.5 px-4 font-label-md text-label-md text-on-surface-variant">
                      Dept Head
                    </th>
                    <th className="py-2.5 px-4 font-label-md text-label-md text-on-surface-variant">
                      SLA %
                    </th>
                    <th className="py-2.5 px-4 font-label-md text-label-md text-on-surface-variant">
                      AI-Resolved %
                    </th>
                    <th className="py-2.5 px-4 font-label-md text-label-md text-on-surface-variant text-right">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/60">
                  {filteredDepts.map((dept) => (
                    <tr
                      key={dept.code}
                      className="hover:bg-surface-container-low/60 transition-colors"
                    >
                      <td className="py-3 px-4 font-label-mono text-label-mono text-on-surface-variant whitespace-nowrap">
                        {dept.code}
                      </td>
                      <td className="py-3 px-4 font-body-md text-body-md text-on-surface font-medium whitespace-nowrap">
                        {dept.name}
                      </td>
                      <td className="py-3 px-4 font-body-md text-body-md text-on-surface">
                        {dept.offices}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-6 h-6 rounded-full flex items-center justify-center font-label-md text-label-md shrink-0 ${dept.headBgClass}`}
                          >
                            {dept.headInitials}
                          </span>
                          <span className="font-body-md text-body-md text-on-surface">
                            {dept.headName}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <div className="w-20 h-1.5 bg-surface-container-high rounded-full overflow-hidden">
                            <div
                              className="h-full bg-primary-container rounded-full"
                              style={{ width: `${dept.sla}%` }}
                            />
                          </div>
                          <span className="font-label-mono text-label-mono text-on-surface">
                            {dept.sla.toFixed(1)}%
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed-variant font-label-mono text-label-mono">
                          {dept.aiResolved}%
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <Link
                          to={`/admin/departments/${dept.routeId}`}
                          className="font-label-md text-label-md text-primary hover:underline"
                        >
                          View →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right (35% -> 4 cols): Agentic AI Live Summary */}
          <div className="lg:col-span-4 bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col justify-between min-w-0">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="material-symbols-outlined text-primary-container shrink-0"
                    style={{ fontSize: 18, fontVariationSettings: "'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 20" }}
                  >
                    smart_toy
                  </span>
                  <h2 className="font-headline-sm text-headline-sm text-on-surface truncate">
                    Agentic AI Live Summary
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed-variant font-label-md text-label-md shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-tertiary-container animate-pulse" />
                  Autonomous
                </span>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                Zero-touch verification, routing, and anomaly detection running continuously.
              </p>
              <div className="mt-5 space-y-3">
                <Link
                  to="/admin/ai-oversight"
                  className="p-3.5 rounded-lg bg-surface-container-low border border-outline-variant flex items-center justify-between gap-3 hover:border-outline transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-error-container/60 text-on-error-container flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                        gpp_maybe
                      </span>
                    </div>
                    <div className="min-w-0">
                      <div className="font-label-lg text-label-lg text-on-surface">
                        Fake/Low Proof Flagged by AI
                      </div>
                      <div className="font-body-sm text-body-sm text-on-surface-variant">
                        Auto-quarantined for audit
                      </div>
                    </div>
                  </div>
                  <span className="font-headline-md text-headline-md text-on-surface shrink-0">
                    38
                  </span>
                </Link>

                <Link
                  to="/admin/ai-oversight"
                  className="p-3.5 rounded-lg bg-surface-container-low border border-outline-variant flex items-center justify-between gap-3 hover:border-outline transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                        share
                      </span>
                    </div>
                    <div className="min-w-0">
                      <div className="font-label-lg text-label-lg text-on-surface">
                        Social Media Escalations Routed
                      </div>
                      <div className="font-body-sm text-body-sm text-on-surface-variant">
                        Dispatched to district nodes
                      </div>
                    </div>
                  </div>
                  <span className="font-headline-md text-headline-md text-on-surface shrink-0">
                    19
                  </span>
                </Link>

                <Link
                  to="/admin/ai-oversight"
                  className="p-3.5 rounded-lg bg-surface-container-low border border-outline-variant flex items-center justify-between gap-3 hover:border-outline transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-tertiary-fixed text-on-tertiary-fixed-variant flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                        task_alt
                      </span>
                    </div>
                    <div className="min-w-0">
                      <div className="font-label-lg text-label-lg text-on-surface">
                        Auto-Verified Closures
                      </div>
                      <div className="font-body-sm text-body-sm text-on-surface-variant">
                        Geo-tagged &amp; citizen confirmed
                      </div>
                    </div>
                  </div>
                  <span className="font-headline-md text-headline-md text-tertiary shrink-0">
                    86%
                  </span>
                </Link>
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-outline-variant flex items-center justify-between font-body-sm text-body-sm text-on-surface-variant">
              <span>Last autonomous cycle: 14s ago</span>
              <span className="font-label-mono text-label-mono text-tertiary">99.98% Uptime</span>
            </div>
          </div>
        </section>

        {/* Bottom Row: All Offices SLA Distribution */}
        <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-headline-sm text-headline-sm text-on-surface">
                All Offices SLA Distribution
              </h2>
              <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                Comparative SLA compliance across all 42 state offices grouped by department
              </p>
            </div>
            <div className="flex items-center gap-4 font-label-md text-label-md text-on-surface-variant">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-primary-container" />
                SLA Compliance %
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-surface-container-highest" />
                Target (90%)
              </span>
            </div>
          </div>
          <div className="space-y-3">
            {SLA_BARS.map((bar) => (
              <div
                key={bar.name}
                className="grid grid-cols-12 items-center gap-2 sm:gap-4"
              >
                <div className="col-span-5 sm:col-span-3 font-label-lg text-label-lg text-on-surface truncate">
                  {bar.name}
                </div>
                <div className="col-span-5 sm:col-span-8 h-6 bg-surface-container-low rounded-lg overflow-hidden relative flex items-center">
                  <div
                    className={`h-full ${bar.barClass} rounded-lg transition-all duration-500`}
                    style={{ width: `${bar.value}%` }}
                  />
                  <div
                    className="absolute top-0 bottom-0 border-l-2 border-dashed border-outline"
                    style={{ left: "90%" }}
                  />
                </div>
                <div className="col-span-2 sm:col-span-1 text-right font-label-mono text-label-mono text-on-surface">
                  {bar.value.toFixed(1)}%
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </AdminStitchLayout>
  );
}
