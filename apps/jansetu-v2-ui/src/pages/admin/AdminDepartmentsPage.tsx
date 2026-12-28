import { useState } from "react";
import { Link } from "react-router-dom";
import { AdminStitchLayout } from "./AdminStitchLayout";

interface DeptDirectoryRow {
  code: string;
  name: string;
  offices: string;
  coverage: "BOTH" | "URBAN" | "RURAL";
  headInitials: string;
  headName: string;
  sla: string;
  aiHandled: number;
  status: "ACTIVE" | "PENDING";
}

const ACTIVE_DEPTS: DeptDirectoryRow[] = [
  {
    code: "DEPT_PWD",
    name: "Public Works & Rural Roads",
    offices: "14 Offices",
    coverage: "BOTH",
    headInitials: "RD",
    headName: "Rajesh Deshmukh",
    sla: "92.4%",
    aiHandled: 342,
    status: "ACTIVE",
  },
  {
    code: "DEPT_WSS",
    name: "Water Supply & Sanitation",
    offices: "9 Offices",
    coverage: "BOTH",
    headInitials: "PK",
    headName: "Priya Kulkarni",
    sla: "89.1%",
    aiHandled: 285,
    status: "ACTIVE",
  },
  {
    code: "DEPT_ELE",
    name: "Urban Streetlights & Energy",
    offices: "7 Offices",
    coverage: "URBAN",
    headInitials: "AJ",
    headName: "Anjali Joshi",
    sla: "94.2%",
    aiHandled: 218,
    status: "ACTIVE",
  },
  {
    code: "DEPT_DRN",
    name: "Rural Drainage & Irrigation",
    offices: "6 Offices",
    coverage: "RURAL",
    headInitials: "SP",
    headName: "Sanjay Patil",
    sla: "87.5%",
    aiHandled: 194,
    status: "ACTIVE",
  },
  {
    code: "DEPT_HLT",
    name: "Health & Civic Hygiene",
    offices: "6 Offices",
    coverage: "BOTH",
    headInitials: "VS",
    headName: "Dr. Vikram Shinde",
    sla: "91.0%",
    aiHandled: 261,
    status: "ACTIVE",
  },
];

const PENDING_DEPTS: DeptDirectoryRow[] = [
  {
    code: "DEPT_TRN",
    name: "Transport & Signage",
    offices: "0 Offices",
    coverage: "URBAN",
    headInitials: "?",
    headName: "Pending Head",
    sla: "—",
    aiHandled: 0,
    status: "PENDING",
  },
];

const COVERAGE_BADGE: Record<DeptDirectoryRow["coverage"], string> = {
  BOTH: "bg-primary-fixed/50 text-on-primary-fixed-variant",
  URBAN: "bg-secondary-container text-on-secondary-fixed-variant",
  RURAL: "bg-surface-container-high text-on-surface-variant",
};

export function AdminDepartmentsPage() {
  const [activeTab, setActiveTab] = useState<"all" | "active" | "pending">("all");
  const [search, setSearch] = useState("");
  const [selectedCodes, setSelectedCodes] = useState<string[]>([]);
  const [resentCode, setResentCode] = useState<string | null>(null);

  const toggleSelect = (code: string) => {
    setSelectedCodes((prev) =>
      prev.includes(code) ? prev.filter((item) => item !== code) : [...prev, code]
    );
  };

  const toggleSelectAllActive = () => {
    const allActiveCodes = ACTIVE_DEPTS.map((d) => d.code);
    const allSelected = allActiveCodes.every((c) => selectedCodes.includes(c));
    if (allSelected) {
      setSelectedCodes((prev) => prev.filter((c) => !allActiveCodes.includes(c)));
    } else {
      setSelectedCodes((prev) => Array.from(new Set([...prev, ...allActiveCodes])));
    }
  };

  const matchesSearch = (row: DeptDirectoryRow) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return `${row.code} ${row.name} ${row.headName} ${row.coverage}`.toLowerCase().includes(q);
  };

  const visibleActive = ACTIVE_DEPTS.filter(matchesSearch);
  const visiblePending = PENDING_DEPTS.filter(matchesSearch);

  const handleResendOtp = (code: string) => {
    setResentCode(code);
    setTimeout(() => setResentCode(null), 2200);
  };

  return (
    <AdminStitchLayout
      activeKey="departments"
      showFooter
      breadcrumb={[
        { label: "Admin", to: "/admin/dashboard" },
        { label: "Departments" },
      ]}
      headerSearch={{
        placeholder: "Search departments, codes...",
        value: search,
        onChange: setSearch,
        widthClass: "w-64",
      }}
    >
      {/* Layered Toolbar: Underline Tabs */}
      <div className="bg-surface-container-lowest border-b border-outline-variant/60 px-4 sm:px-6 pt-3">
        <div className="flex items-center gap-4 sm:gap-6 overflow-x-auto max-w-full">
          {(
            [
              { id: "all", label: "All Departments (6)" },
              { id: "active", label: "Active (5)" },
              { id: "pending", label: "Pending Head OTP (1)" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`pb-3 border-b-2 font-label-lg text-label-lg transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? "border-primary-container text-primary-container"
                  : "border-transparent text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Filter Pill Row */}
      <div className="px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 bg-surface-container-lowest border border-outline-variant/70 text-on-surface font-label-md text-label-md px-2.5 py-1 rounded-full">
            State: Maharashtra
            <button
              type="button"
              className="text-on-surface-variant hover:text-on-surface leading-none"
            >
              ×
            </button>
          </span>
          <button
            type="button"
            className="inline-flex items-center gap-1 bg-surface-container-lowest border border-outline-variant/70 text-on-surface-variant hover:text-on-surface font-label-md text-label-md px-2.5 py-1 rounded-full transition-colors"
          >
            Area: All
            <span className="material-symbols-outlined" style={{ fontSize: 14 }}>
              expand_more
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSearch("")}
            className="text-on-surface-variant hover:text-primary-container font-label-md text-label-md px-2 py-1 transition-colors"
          >
            Clear filters
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            className="inline-flex items-center gap-1.5 bg-surface-container-lowest border border-outline-variant text-on-surface hover:bg-surface-container-low font-label-lg text-label-lg px-3.5 py-2 rounded-lg transition-colors whitespace-nowrap"
          >
            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
              download
            </span>
            Export CSV
          </button>
          <Link
            to="/admin/departments/new"
            className="inline-flex items-center gap-1.5 bg-primary-container text-on-primary hover:bg-primary font-label-lg text-label-lg px-4 py-2 rounded-lg transition-colors whitespace-nowrap"
          >
            <span>+ Add Department</span>
          </Link>
        </div>
      </div>

      {/* Grouped Tables */}
      <main className="px-4 sm:px-6 pb-8 flex-1 space-y-6">
        {(activeTab === "all" || activeTab === "active") && (
          <section className="space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 bg-tertiary-fixed/40 text-on-tertiary-fixed-variant font-label-md text-label-md px-2.5 py-1 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-tertiary" />
                ACTIVE • {visibleActive.length}
              </span>
            </div>
            <div className="bg-surface-container-lowest border border-outline-variant/70 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[920px] text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline-variant/60 bg-surface-container-low/50 text-on-surface-variant font-label-md text-label-md">
                      <th className="w-10 px-4 py-2.5">
                        <input
                          type="checkbox"
                          checked={ACTIVE_DEPTS.every((d) => selectedCodes.includes(d.code))}
                          onChange={toggleSelectAllActive}
                          className="rounded border-outline-variant text-primary-container focus:ring-primary-fixed"
                        />
                      </th>
                      <th className="px-4 py-2.5">Dept Code</th>
                      <th className="px-4 py-2.5">Department Name</th>
                      <th className="px-4 py-2.5">Offices</th>
                      <th className="px-4 py-2.5">Area Coverage</th>
                      <th className="px-4 py-2.5">Dept Head</th>
                      <th className="px-4 py-2.5">SLA %</th>
                      <th className="px-4 py-2.5">AI Auto-Handled</th>
                      <th className="px-4 py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/50 font-body-md text-body-md">
                    {visibleActive.map((row) => {
                      const checked = selectedCodes.includes(row.code);
                      return (
                        <tr
                          key={row.code}
                          className={`hover:bg-surface-container-low/50 transition-colors ${
                            checked ? "bg-primary-fixed/20" : ""
                          }`}
                        >
                          <td className="px-4 py-3">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleSelect(row.code)}
                              className="rounded border-outline-variant text-primary-container focus:ring-primary-fixed"
                            />
                          </td>
                          <td className="px-4 py-3 font-label-mono text-label-mono text-on-surface-variant whitespace-nowrap">
                            {row.code}
                          </td>
                          <td className="px-4 py-3 font-label-lg text-label-lg text-on-surface whitespace-nowrap">
                            {row.name}
                          </td>
                          <td className="px-4 py-3 text-on-surface-variant whitespace-nowrap">
                            {row.offices}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center font-label-md text-label-md px-2 py-0.5 rounded-full ${COVERAGE_BADGE[row.coverage]}`}
                            >
                              {row.coverage}
                            </span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <div className="flex items-center gap-2.5">
                              <div className="w-7 h-7 rounded-full bg-secondary-container text-on-secondary-fixed-variant flex items-center justify-center font-label-md text-label-md shrink-0">
                                {row.headInitials}
                              </div>
                              <span className="text-on-surface font-label-lg text-label-lg">
                                {row.headName}
                              </span>
                              <span className="inline-flex items-center gap-1 bg-tertiary-fixed/40 text-on-tertiary-fixed-variant font-label-md text-label-md px-2 py-0.5 rounded-full">
                                <span className="material-symbols-outlined" style={{ fontSize: 13 }}>
                                  verified
                                </span>
                                .gov.in
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3 font-label-mono text-label-mono text-tertiary whitespace-nowrap">
                            {row.sla}
                          </td>
                          <td className="px-4 py-3 font-label-mono text-label-mono text-on-surface whitespace-nowrap">
                            {row.aiHandled}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <Link
                              to={`/admin/departments/${row.code}`}
                              className="inline-block bg-surface-container-lowest border border-outline-variant text-on-surface hover:bg-surface-container-low font-label-md text-label-md px-3 py-1.5 rounded-lg transition-colors"
                            >
                              Inspect
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {(activeTab === "all" || activeTab === "pending") && (
          <section className="space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 bg-error-container/50 text-on-error-container font-label-md text-label-md px-2.5 py-1 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-error" />
                PENDING OTP • {visiblePending.length}
              </span>
            </div>
            <div className="bg-surface-container-lowest border border-outline-variant/70 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[920px] text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline-variant/60 bg-surface-container-low/50 text-on-surface-variant font-label-md text-label-md">
                      <th className="w-10 px-4 py-2.5">
                        <input
                          type="checkbox"
                          className="rounded border-outline-variant text-primary-container focus:ring-primary-fixed"
                        />
                      </th>
                      <th className="px-4 py-2.5">Dept Code</th>
                      <th className="px-4 py-2.5">Department Name</th>
                      <th className="px-4 py-2.5">Offices</th>
                      <th className="px-4 py-2.5">Area Coverage</th>
                      <th className="px-4 py-2.5">Dept Head</th>
                      <th className="px-4 py-2.5">SLA %</th>
                      <th className="px-4 py-2.5">AI Auto-Handled</th>
                      <th className="px-4 py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/50 font-body-md text-body-md">
                    {visiblePending.map((row) => {
                      const checked = selectedCodes.includes(row.code);
                      return (
                        <tr
                          key={row.code}
                          className={`hover:bg-surface-container-low/50 transition-colors ${
                            checked ? "bg-primary-fixed/20" : ""
                          }`}
                        >
                          <td className="px-4 py-3">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleSelect(row.code)}
                              className="rounded border-outline-variant text-primary-container focus:ring-primary-fixed"
                            />
                          </td>
                          <td className="px-4 py-3 font-label-mono text-label-mono text-on-surface-variant whitespace-nowrap">
                            {row.code}
                          </td>
                          <td className="px-4 py-3 font-label-lg text-label-lg text-on-surface whitespace-nowrap">
                            {row.name}
                          </td>
                          <td className="px-4 py-3 text-on-surface-variant whitespace-nowrap">
                            {row.offices}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center font-label-md text-label-md px-2 py-0.5 rounded-full ${COVERAGE_BADGE[row.coverage]}`}
                            >
                              {row.coverage}
                            </span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <div className="flex items-center gap-2.5">
                              <div className="w-7 h-7 rounded-full bg-surface-container-high text-on-surface-variant flex items-center justify-center font-label-md text-label-md shrink-0">
                                {row.headInitials}
                              </div>
                              <span className="text-on-surface-variant font-label-lg text-label-lg">
                                {row.headName}
                              </span>
                              <span className="inline-flex items-center gap-1 bg-error-container/50 text-on-error-container font-label-md text-label-md px-2 py-0.5 rounded-full">
                                Pending OTP
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3 font-label-mono text-label-mono text-on-surface-variant whitespace-nowrap">
                            {row.sla}
                          </td>
                          <td className="px-4 py-3 font-label-mono text-label-mono text-on-surface-variant whitespace-nowrap">
                            {row.aiHandled}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleResendOtp(row.code)}
                              className="bg-surface-container-lowest border border-outline-variant text-on-surface hover:bg-surface-container-low font-label-md text-label-md px-3 py-1.5 rounded-lg transition-colors"
                            >
                              {resentCode === row.code ? "OTP Sent ✓" : "Resend OTP"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}
      </main>
    </AdminStitchLayout>
  );
}
