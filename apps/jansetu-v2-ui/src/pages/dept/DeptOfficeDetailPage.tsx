import React, { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { DeptStitchLayout } from "./DeptStitchLayout";

const VILLAGES = [
  "Budhagaon",
  "Kupwad",
  "Miraj Rural",
  "Bamni",
  "Mhaishal",
  "Arag",
  "Bedag",
  "Kavlapur",
  "Malgaon",
  "Bolwad",
  "Tung",
  "Kasbe Digraj",
  "Mouje Digraj",
  "Savlaj",
  "Nandre",
  "Karnal",
  "Pundi",
  "Inam Dhamani",
];

export const DeptOfficeDetailPage: React.FC = () => {
  const { officeId } = useParams<{ officeId: string }>();
  const displayCode = officeId || "RD_SAN_MIR";
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2800);
  };

  return (
    <DeptStitchLayout
      activeNav="offices"
      breadcrumbParent="Offices & Heads"
      breadcrumbParentTo="/dept/offices"
      breadcrumbCurrent={displayCode}
      districtPill="Maharashtra • Sangli District"
      searchPlaceholder="Search offices, heads, IDs..."
      showFooter
    >
      <main className="flex-1 p-4 sm:p-6 max-w-[1200px] w-full mx-auto space-y-6 min-w-0">
        {/* Header Card */}
        <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="px-2.5 py-0.5 rounded bg-surface-container-low border border-outline-variant font-label-mono text-label-mono text-on-surface">
                {displayCode}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-fixed-variant font-label-md text-label-md">
                BOTH
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed-variant font-label-md text-label-md">
                <span
                  className="material-symbols-outlined text-[14px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  verified
                </span>
                VERIFIED
              </span>
            </div>
            <h1 className="font-headline-md text-headline-md text-on-surface">
              Miraj Block Panchayat Samiti
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => showToast("Invitation resent to pravin.shinde@gov.in")}
              className="px-3.5 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant font-label-lg text-label-lg text-on-surface hover:bg-surface-container-low transition-colors duration-150 inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px] text-on-surface-variant">
                mail
              </span>
              Resend Invite
            </button>
            <button
              type="button"
              onClick={() => showToast("Reassign Head modal opened")}
              className="px-3.5 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant font-label-lg text-label-lg text-on-surface hover:bg-surface-container-low transition-colors duration-150 inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px] text-on-surface-variant">
                swap_horiz
              </span>
              Reassign Head
            </button>
            <button
              type="button"
              onClick={() => showToast("Edit Office mode enabled")}
              className="px-4 py-2 rounded-lg bg-primary-container text-on-primary font-label-lg text-label-lg hover:bg-primary transition-colors duration-150 inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]">edit</span>
              Edit Office
            </button>
          </div>
        </section>

        {/* 4 KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5">
            <div className="flex items-center justify-between">
              <span className="font-label-md text-label-md text-on-surface-variant">
                Assigned Villages
              </span>
              <span className="material-symbols-outlined text-[18px] text-outline">
                holiday_village
              </span>
            </div>
            <div className="mt-2 font-headline-md text-headline-md text-on-surface tabular-nums">
              18
            </div>
          </div>

          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5">
            <div className="flex items-center justify-between">
              <span className="font-label-md text-label-md text-on-surface-variant">
                SLA Compliance
              </span>
              <span className="material-symbols-outlined text-[18px] text-tertiary">
                verified_user
              </span>
            </div>
            <div className="mt-2 font-headline-md text-headline-md text-tertiary tabular-nums">
              92.6%
            </div>
          </div>

          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5">
            <div className="flex items-center justify-between">
              <span className="font-label-md text-label-md text-on-surface-variant">
                Active Issues
              </span>
              <span className="material-symbols-outlined text-[18px] text-primary">
                pending_actions
              </span>
            </div>
            <div className="mt-2 font-headline-md text-headline-md text-on-surface tabular-nums">
              21
            </div>
          </div>

          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5">
            <div className="flex items-center justify-between">
              <span className="font-label-md text-label-md text-on-surface-variant">
                Escalations
              </span>
              <span className="material-symbols-outlined text-[18px] text-error">warning</span>
            </div>
            <div className="mt-2 font-headline-md text-headline-md text-error tabular-nums">1</div>
          </div>
        </section>

        {/* Main 8/4 Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-6 min-w-0">
            {/* Categories */}
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-headline-sm text-headline-sm text-on-surface">
                  Assigned Issue Categories (4)
                </h2>
                <Link
                  to="/dept/offices/new"
                  className="font-label-lg text-label-lg text-primary hover:underline"
                >
                  Edit Scope
                </Link>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="px-3 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant font-label-md text-label-md text-on-surface">
                  Potholes &amp; Road Patching
                </span>
                <span className="px-3 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant font-label-md text-label-md text-on-surface">
                  Drainage &amp; Culvert Blockage
                </span>
                <span className="px-3 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant font-label-md text-label-md text-on-surface">
                  Road Surface / Resurfacing
                </span>
                <span className="px-3 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant font-label-md text-label-md text-on-surface">
                  Streetlight &amp; Pole Maintenance
                </span>
              </div>
            </div>

            {/* Villages */}
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-headline-sm text-headline-sm text-on-surface">
                  Assigned Villages (18)
                </h2>
                <span className="font-label-md text-label-md text-on-surface-variant">
                  Miraj Taluka
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {VILLAGES.map((village) => (
                  <span
                    key={village}
                    className="px-2.5 py-1 rounded-md bg-surface-container-lowest border border-outline-variant font-body-sm text-body-sm text-on-surface"
                  >
                    {village}
                  </span>
                ))}
              </div>
            </div>

            {/* Recent Escalated Issues Table */}
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden">
              <div className="px-5 sm:px-6 py-4 border-b border-outline-variant flex items-center justify-between">
                <h2 className="font-headline-sm text-headline-sm text-on-surface">
                  Recent Escalated Issues
                </h2>
                <span className="font-label-md text-label-md text-on-surface-variant">
                  Office-level queue
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[660px] text-left border-collapse">
                  <thead>
                    <tr className="bg-surface-container-low border-b border-outline-variant">
                      <th className="px-6 py-3 font-label-md text-label-md text-on-surface-variant">
                        Issue ID
                      </th>
                      <th className="px-6 py-3 font-label-md text-label-md text-on-surface-variant">
                        Category
                      </th>
                      <th className="px-6 py-3 font-label-md text-label-md text-on-surface-variant">
                        Village
                      </th>
                      <th className="px-6 py-3 font-label-md text-label-md text-on-surface-variant">
                        Age / SLA
                      </th>
                      <th className="px-6 py-3 font-label-md text-label-md text-on-surface-variant">
                        Status
                      </th>
                      <th className="px-6 py-3 font-label-md text-label-md text-on-surface-variant text-right">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    <tr className="hover:bg-surface-container-low/60 transition-colors duration-150">
                      <td className="px-6 py-3.5 font-label-mono text-label-mono text-on-surface">
                        JS-MIR-4821
                      </td>
                      <td className="px-6 py-3.5 font-body-sm text-body-sm text-on-surface">
                        Drainage &amp; Culvert Blockage
                      </td>
                      <td className="px-6 py-3.5 font-body-sm text-body-sm text-on-surface-variant">
                        Budhagaon
                      </td>
                      <td className="px-6 py-3.5 font-label-mono text-label-mono text-error">
                        5d / 72h
                      </td>
                      <td className="px-6 py-3.5">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-error-container text-on-error-container font-label-md text-label-md">
                          Escalated
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <Link
                          to="/dept/escalations"
                          className="font-label-lg text-label-lg text-primary hover:underline"
                        >
                          Review
                        </Link>
                      </td>
                    </tr>
                    <tr className="hover:bg-surface-container-low/60 transition-colors duration-150">
                      <td className="px-6 py-3.5 font-label-mono text-label-mono text-on-surface">
                        JS-MIR-4790
                      </td>
                      <td className="px-6 py-3.5 font-body-sm text-body-sm text-on-surface">
                        Potholes &amp; Road Patching
                      </td>
                      <td className="px-6 py-3.5 font-body-sm text-body-sm text-on-surface-variant">
                        Mhaishal
                      </td>
                      <td className="px-6 py-3.5 font-label-mono text-label-mono text-on-surface-variant">
                        46h / 48h
                      </td>
                      <td className="px-6 py-3.5">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-fixed-variant font-label-md text-label-md">
                          In Progress
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <Link
                          to="/dept/escalations"
                          className="font-label-lg text-label-lg text-primary hover:underline"
                        >
                          Review
                        </Link>
                      </td>
                    </tr>
                    <tr className="hover:bg-surface-container-low/60 transition-colors duration-150">
                      <td className="px-6 py-3.5 font-label-mono text-label-mono text-on-surface">
                        JS-MIR-4764
                      </td>
                      <td className="px-6 py-3.5 font-body-sm text-body-sm text-on-surface">
                        Streetlight &amp; Pole Maintenance
                      </td>
                      <td className="px-6 py-3.5 font-body-sm text-body-sm text-on-surface-variant">
                        Arag
                      </td>
                      <td className="px-6 py-3.5 font-label-mono text-label-mono text-tertiary">
                        18h / 24h
                      </td>
                      <td className="px-6 py-3.5">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed-variant font-label-md text-label-md">
                          Resolved
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <Link
                          to="/dept/escalations"
                          className="font-label-lg text-label-lg text-primary hover:underline"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Card: Assigned Office Head */}
          <div className="lg:col-span-4 min-w-0">
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-headline-sm text-headline-sm text-on-surface">
                  Assigned Office Head
                </h2>
                <span className="px-2 py-0.5 rounded bg-surface-container-low border border-outline-variant font-label-mono text-label-mono text-on-surface-variant">
                  PRIMARY
                </span>
              </div>

              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-full bg-primary-fixed text-on-primary-fixed font-headline-sm text-headline-sm flex items-center justify-center border border-primary-fixed-dim shrink-0">
                  PS
                </div>
                <div className="min-w-0">
                  <div className="font-headline-sm text-headline-sm text-on-surface">
                    Pravin Shinde
                  </div>
                  <div className="font-body-sm text-body-sm text-on-surface-variant">
                    Block Development Officer (BDO)
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-outline-variant space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label-md text-label-md text-on-surface-variant">
                    Officer ID
                  </span>
                  <span className="font-label-mono text-label-mono text-on-surface bg-surface-container-low px-2 py-0.5 rounded border border-outline-variant">
                    MH-IAS-2019-0428
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label-md text-label-md text-on-surface-variant">Email</span>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-body-sm text-body-sm text-on-surface truncate">
                      pravin.shinde@gov.in
                    </span>
                    <span
                      className="material-symbols-outlined text-[16px] text-tertiary shrink-0"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                      title="Verified"
                    >
                      verified
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label-md text-label-md text-on-surface-variant">Phone</span>
                  <span className="font-label-mono text-label-mono text-on-surface">
                    +91 98220 45123
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label-md text-label-md text-on-surface-variant">
                    Last Login
                  </span>
                  <span className="font-body-sm text-body-sm text-on-surface-variant">
                    Today, 09:42 AM
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => showToast("Nudge notification sent to Pravin Shinde")}
                className="w-full py-2.5 px-4 rounded-lg bg-primary-container text-on-primary font-label-lg text-label-lg hover:bg-primary transition-colors duration-150 inline-flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]">notifications_active</span>
                Nudge Head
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
