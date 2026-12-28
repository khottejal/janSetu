import React from "react";
import { useNavigate } from "react-router-dom";
import { OfficeStitchLayout } from "./OfficeStitchLayout";

export const OfficeDashboardPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <OfficeStitchLayout
      activeNav="dashboard"
      breadcrumbParent="Office Dashboard"
      breadcrumbCurrent="Overview"
      profileLabel="Pravin Shinde • BDO - Office Head"
      showHeaderSearch
    >
      {/* Main Operational Workspace */}
      <main className="p-gutter-xl flex flex-col gap-gutter-xl">
        {/* 1. Row of 4 KPI Cards */}
        <section
          aria-label="Key Performance Indicators"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch"
        >
          <article className="h-full rounded-lg border border-outline-variant bg-surface-container-lowest p-gutter-lg flex flex-col justify-between gap-gutter-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-md text-on-surface-variant">
                Open / Reported
              </span>
              <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
                assignment
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-headline text-headline-lg text-on-surface tabular-nums">
                12
              </span>
              <span className="font-label text-label-md text-primary">+2 today</span>
            </div>
          </article>

          <article className="h-full rounded-lg border border-outline-variant bg-surface-container-lowest p-gutter-lg flex flex-col justify-between gap-gutter-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-md text-on-surface-variant">
                In Progress
              </span>
              <span
                className="material-symbols-outlined text-[18px] text-on-surface-variant"
                aria-hidden="true"
              >
                construction
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-headline text-headline-lg text-on-surface tabular-nums">
                9
              </span>
              <span className="font-body text-body-sm text-on-surface-variant">On track</span>
            </div>
          </article>

          <article className="h-full rounded-lg border border-outline-variant bg-surface-container-lowest p-gutter-lg flex flex-col justify-between gap-gutter-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-md text-on-surface-variant">
                Pending Vote / Dispute
              </span>
              <span className="material-symbols-outlined text-[18px] text-ai-info" aria-hidden="true">
                how_to_vote
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-headline text-headline-lg text-on-surface tabular-nums">
                3
              </span>
              <span className="font-label text-label-md text-ai-info">Requires attention</span>
            </div>
          </article>

          <article className="h-full rounded-lg border border-error bg-error-container/40 p-gutter-lg flex flex-col justify-between gap-gutter-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-md text-on-error-container">
                SLA Breach Risk
              </span>
              <span className="material-symbols-outlined text-[18px] text-error" aria-hidden="true">
                warning
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-headline text-headline-lg text-on-error-container tabular-nums">
                2
              </span>
              <span className="font-label text-label-md text-on-error-container">
                Overdue / critical
              </span>
            </div>
          </article>
        </section>

        {/* 2. Priority Issues Requiring Triage */}
        <section className="grid grid-cols-12 gap-gutter-xl items-stretch">
          <div className="col-span-12 rounded-lg border border-outline-variant bg-surface-container-lowest flex flex-col overflow-hidden">
            <div className="flex items-center justify-between gap-4 border-b border-outline-variant px-4 sm:px-gutter-xl py-gutter-lg">
              <div>
                <h2 className="font-title text-title-lg text-on-surface">
                  Priority Issues Requiring Triage
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate("/office/issues")}
                className="inline-flex items-center gap-1.5 rounded border border-outline-variant bg-surface-container-lowest px-3 py-1.5 font-label text-label-md text-on-surface hover:bg-surface-container-low transition-colors duration-state-change shrink-0"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  filter_list
                </span>
                <span>Filter</span>
              </button>
            </div>

            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-left">
                <thead className="border-b border-outline-variant bg-surface-container-low">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                      Issue ID
                    </th>
                    <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                      Category
                    </th>
                    <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                      Village/City
                    </th>
                    <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                      Track
                    </th>
                    <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                      Status
                    </th>
                    <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                      SLA
                    </th>
                    <th scope="col" className="px-4 py-3 text-right font-label text-label-md text-on-surface-variant">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  <tr className="hover:bg-surface-container-low transition-colors duration-state-change">
                    <td className="px-4 py-3 font-mono text-mono-md text-on-surface tabular-nums whitespace-nowrap">
                      RD-SAN-0142
                    </td>
                    <td className="px-4 py-3 font-body text-body-md text-on-surface">Pothole</td>
                    <td className="px-4 py-3 font-body text-body-md text-on-surface-variant">
                      Budhagaon CT
                    </td>
                    <td className="px-4 py-3 font-body text-body-md text-on-surface-variant">
                      Routine
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center rounded-full bg-primary-container px-2.5 py-0.5 font-label text-label-sm text-on-primary-container">
                        REPORTED
                      </span>
                    </td>
                    <td className="px-4 py-3 font-body text-body-md text-on-surface tabular-nums whitespace-nowrap">
                      4h 15m
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => navigate("/office/issues/RD-SAN-0142")}
                        className="rounded border border-outline-variant bg-surface-container-lowest px-3 py-1.5 font-label text-label-md text-on-surface hover:bg-surface-container-low"
                      >
                        Acknowledge
                      </button>
                    </td>
                  </tr>

                  <tr className="hover:bg-surface-container-low transition-colors duration-state-change">
                    <td className="px-4 py-3 font-mono text-mono-md text-on-surface tabular-nums whitespace-nowrap">
                      RD-SAN-0139
                    </td>
                    <td className="px-4 py-3 font-body text-body-md text-on-surface">Culvert</td>
                    <td className="px-4 py-3 font-body text-body-md text-on-surface-variant">
                      Kupwad
                    </td>
                    <td className="px-4 py-3 font-body text-body-md text-on-surface-variant">
                      DLP
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center rounded-full bg-ai-info-container px-2.5 py-0.5 font-label text-label-sm text-on-ai-info-container">
                        WORK_ASSIGNED
                      </span>
                    </td>
                    <td className="px-4 py-3 font-body text-body-md text-on-surface tabular-nums whitespace-nowrap">
                      1d 6h
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => navigate("/office/issues/RD-SAN-0139")}
                        className="rounded bg-primary px-3 py-1.5 font-label text-label-md text-on-primary hover:opacity-95"
                      >
                        Assign JE
                      </button>
                    </td>
                  </tr>

                  <tr className="hover:bg-surface-container-low transition-colors duration-state-change">
                    <td className="px-4 py-3 font-mono text-mono-md text-on-surface tabular-nums whitespace-nowrap">
                      RD-SAN-0136
                    </td>
                    <td className="px-4 py-3 font-body text-body-md text-on-surface">Drainage</td>
                    <td className="px-4 py-3 font-body text-body-md text-on-surface-variant">
                      Miraj Rural
                    </td>
                    <td className="px-4 py-3 font-body text-body-md text-on-surface-variant">
                      Estimate
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center rounded-full bg-warning-container px-2.5 py-0.5 font-label text-label-sm text-on-warning-container">
                        BLOCKED_DEPENDENCY
                      </span>
                    </td>
                    <td className="px-4 py-3 font-body text-body-md text-on-surface tabular-nums whitespace-nowrap">
                      14h 30m
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => navigate("/office/issues/RD-SAN-0136")}
                        className="rounded border border-outline-variant bg-surface-container-lowest px-3 py-1.5 font-label text-label-md text-on-surface hover:bg-surface-container-low"
                      >
                        Acknowledge
                      </button>
                    </td>
                  </tr>

                  <tr className="hover:bg-surface-container-low transition-colors duration-state-change">
                    <td className="px-4 py-3 font-mono text-mono-md text-on-surface tabular-nums whitespace-nowrap">
                      RD-SAN-0131
                    </td>
                    <td className="px-4 py-3 font-body text-body-md text-on-surface">Pothole</td>
                    <td className="px-4 py-3 font-body text-body-md text-on-surface-variant">
                      Kupwad
                    </td>
                    <td className="px-4 py-3 font-body text-body-md text-on-surface-variant">
                      Routine
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center rounded-full bg-error-container px-2.5 py-0.5 font-label text-label-sm text-on-error-container">
                        AI_REJECTED
                      </span>
                    </td>
                    <td className="px-4 py-3 font-label text-label-lg text-error tabular-nums whitespace-nowrap">
                      1h 50m
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => navigate("/office/issues/RD-SAN-0131")}
                        className="rounded bg-primary px-3 py-1.5 font-label text-label-md text-on-primary hover:opacity-95"
                      >
                        Assign JE
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>
    </OfficeStitchLayout>
  );
};
