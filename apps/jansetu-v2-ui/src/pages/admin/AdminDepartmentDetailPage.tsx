import { useState } from "react";
import { useParams } from "react-router-dom";
import { AdminStitchLayout } from "./AdminStitchLayout";

interface OfficeRow {
  code: string;
  name: string;
  areaType: "BOTH" | "RURAL" | "URBAN";
  headName: string;
  headEmail: string;
  villages: number;
  sla: number;
  status: "Active" | "Pending OTP";
}

const OFFICES: OfficeRow[] = [
  {
    code: "RD_SAN_MIR",
    name: "Miraj Tehsil Office",
    areaType: "BOTH",
    headName: "Anil Kulkarni",
    headEmail: "anil.kulkarni@gov.in",
    villages: 28,
    sla: 94,
    status: "Active",
  },
  {
    code: "RD_SAN_WAL",
    name: "Walwa Block Office",
    areaType: "RURAL",
    headName: "Sunita Patil",
    headEmail: "sunita.patil@gov.in",
    villages: 34,
    sla: 91,
    status: "Active",
  },
  {
    code: "RD_SAN_KAV",
    name: "Kavathe Mahankal",
    areaType: "RURAL",
    headName: "Vikram More",
    headEmail: "vikram.more@gov.in",
    villages: 22,
    sla: 88,
    status: "Active",
  },
  {
    code: "RD_SAN_JAT",
    name: "Jat Tehsil Office",
    areaType: "URBAN",
    headName: "Rohan Kulkarni",
    headEmail: "rohan.kulkarni@gov.in",
    villages: 19,
    sla: 86,
    status: "Pending OTP",
  },
];

const AREA_BADGE: Record<OfficeRow["areaType"], string> = {
  BOTH: "bg-secondary-container text-on-secondary-container",
  RURAL: "bg-tertiary-fixed text-on-tertiary-fixed-variant",
  URBAN: "bg-primary-fixed text-on-primary-fixed-variant",
};

export function AdminDepartmentDetailPage() {
  const { deptId } = useParams<{ deptId: string }>();
  const [search, setSearch] = useState("");
  const activeCode = deptId || "DEPT_PWD";

  const filteredOffices = OFFICES.filter((office) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return `${office.code} ${office.name} ${office.headName} ${office.headEmail}`
      .toLowerCase()
      .includes(q);
  });

  return (
    <AdminStitchLayout
      activeKey="departments"
      breadcrumb={[
        { label: "Admin", to: "/admin/dashboard" },
        { label: "Departments", to: "/admin/departments" },
        { label: activeCode, mono: true },
      ]}
      headerSearch={{
        placeholder: "Search departments, offices...",
        value: search,
        onChange: setSearch,
        widthClass: "w-72",
      }}
    >
      <main className="p-4 sm:p-6 space-y-6 flex-1 max-w-[1440px] w-full mx-auto">
        {/* Hero Header Card */}
        <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="px-2.5 py-0.5 rounded bg-surface-container text-on-surface font-label-mono text-label-mono border border-outline-variant">
                {activeCode}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed-variant font-label-md text-label-md">
                <span className="w-1.5 h-1.5 rounded-full bg-tertiary" />
                ACTIVE
              </span>
            </div>
            <h1 className="font-headline-md text-headline-md text-on-surface">
              Public Works &amp; Rural Roads
            </h1>
            <p className="font-body-md text-body-md text-on-surface-variant break-words">
              Sangli District • Managed by Rajesh Deshmukh (
              <span className="text-on-surface">rajesh.deshmukh@gov.in</span>)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface hover:bg-surface-container-low transition-colors font-label-lg text-label-lg whitespace-nowrap"
            >
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                download
              </span>
              <span>Export Report</span>
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-container text-on-primary-container hover:bg-primary transition-colors font-label-lg text-label-lg whitespace-nowrap"
            >
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                manage_accounts
              </span>
              <span>Reassign Dept Head</span>
            </button>
          </div>
        </section>

        {/* 4 KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-on-surface-variant">
              <span className="font-label-md text-label-md">Offices Under Dept</span>
              <span className="material-symbols-outlined text-primary" style={{ fontSize: 20 }}>
                apartment
              </span>
            </div>
            <div className="mt-3 font-headline-lg text-headline-lg text-on-surface">14</div>
          </div>

          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-on-surface-variant">
              <span className="font-label-md text-label-md">Villages Covered</span>
              <span className="material-symbols-outlined text-primary" style={{ fontSize: 20 }}>
                location_on
              </span>
            </div>
            <div className="mt-3 font-headline-lg text-headline-lg text-on-surface">248</div>
          </div>

          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-on-surface-variant">
              <span className="font-label-md text-label-md">Avg SLA Compliance</span>
              <span className="material-symbols-outlined text-tertiary" style={{ fontSize: 20 }}>
                verified
              </span>
            </div>
            <div className="mt-3 font-headline-lg text-headline-lg text-on-surface">91.4%</div>
          </div>

          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-on-surface-variant">
              <span className="font-label-md text-label-md">AI-Handled Issues (30d)</span>
              <span className="material-symbols-outlined text-primary" style={{ fontSize: 20 }}>
                auto_awesome
              </span>
            </div>
            <div className="mt-3 font-headline-lg text-headline-lg text-on-surface">412</div>
          </div>
        </section>

        {/* 8 / 4 Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Offices Table */}
          <div className="lg:col-span-8 bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden min-w-0">
            <div className="px-4 sm:px-6 py-4 border-b border-outline-variant flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">
                Offices Under This Department (14)
              </h2>
              <span className="font-label-md text-label-md text-on-surface-variant">
                Read-only monitoring
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-low border-b border-outline-variant text-on-surface-variant font-label-md text-label-md">
                    <th className="py-3 px-4">Office Code</th>
                    <th className="py-3 px-4">Office Name</th>
                    <th className="py-3 px-4">Area Type</th>
                    <th className="py-3 px-4">Office Head</th>
                    <th className="py-3 px-4 text-right">Villages</th>
                    <th className="py-3 px-4">SLA %</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant font-body-sm text-body-sm">
                  {filteredOffices.map((office) => (
                    <tr
                      key={office.code}
                      className="hover:bg-surface-container-low transition-colors"
                    >
                      <td className="py-3.5 px-4 font-label-mono text-label-mono text-on-surface whitespace-nowrap">
                        {office.code}
                      </td>
                      <td className="py-3.5 px-4 font-label-lg text-label-lg text-on-surface whitespace-nowrap">
                        {office.name}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full font-label-md text-label-md ${AREA_BADGE[office.areaType]}`}
                        >
                          {office.areaType}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="text-on-surface font-label-lg text-label-lg">
                          {office.headName}
                        </div>
                        <div className="text-on-surface-variant font-body-sm text-body-sm">
                          {office.headEmail}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right text-on-surface">
                        {office.villages}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-1.5 rounded-full bg-surface-container-highest overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                office.sla >= 90 ? "bg-tertiary" : "bg-primary-container"
                              }`}
                              style={{ width: `${office.sla}%` }}
                            />
                          </div>
                          <span className="font-label-mono text-label-mono text-on-surface">
                            {office.sla}%
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {office.status === "Active" ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed-variant font-label-md text-label-md">
                            Active
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full bg-error-container text-on-error-container font-label-md text-label-md">
                            Pending OTP
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right Column Cards */}
          <div className="lg:col-span-4 space-y-6 min-w-0">
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-headline-sm text-headline-sm text-on-surface">
                  Department Head
                </h2>
                <span className="material-symbols-outlined text-on-surface-variant" style={{ fontSize: 20 }}>
                  badge
                </span>
              </div>
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-full bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center font-headline-sm text-headline-sm shrink-0">
                  RD
                </div>
                <div className="min-w-0">
                  <div className="font-label-lg text-label-lg text-on-surface">
                    Rajesh Deshmukh
                  </div>
                  <div className="font-body-sm text-body-sm text-on-surface-variant">
                    Superintending Engineer / Dept Head
                  </div>
                </div>
              </div>
              <div className="pt-3 border-t border-outline-variant space-y-3 font-body-sm text-body-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-on-surface-variant">AIS ID</span>
                  <span className="font-label-mono text-label-mono text-on-surface">
                    MH-AIS-2016-0192
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-on-surface-variant shrink-0">Email</span>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-on-surface truncate">rajesh.deshmukh@gov.in</span>
                    <span className="px-2 py-0.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed-variant font-label-md text-label-md shrink-0">
                      Verified
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-on-surface-variant">Mobile</span>
                  <span className="font-label-mono text-label-mono text-on-surface">
                    +91 98230 11220
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-headline-sm text-headline-sm text-on-surface">
                  Agentic AI Activity
                </h2>
                <span className="material-symbols-outlined text-primary" style={{ fontSize: 20 }}>
                  smart_toy
                </span>
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-lg bg-surface-container-low">
                  <span className="font-body-md text-body-md text-on-surface-variant">
                    AI Flags caught
                  </span>
                  <span className="font-headline-sm text-headline-sm text-on-surface">12</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-surface-container-low">
                  <span className="font-body-md text-body-md text-on-surface-variant">
                    Social Escalations routed
                  </span>
                  <span className="font-headline-sm text-headline-sm text-on-surface">5</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-surface-container-low">
                  <span className="font-body-md text-body-md text-on-surface-variant">
                    Auto-verified
                  </span>
                  <span className="font-headline-sm text-headline-sm text-tertiary">88%</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </AdminStitchLayout>
  );
}
