import React from "react";
import { OfficeStitchLayout } from "./OfficeStitchLayout";

export const OfficeReportsPage: React.FC = () => {
  return (
    <OfficeStitchLayout
      activeNav="reports"
      breadcrumbParent="Office Head"
      breadcrumbCurrent="Reports & SLA"
      sidebarBorderClass="border-outline-variant"
      hideReviewsNav
    >
      {/* Main Workspace */}
      <main className="p-gutter-xl flex flex-col gap-gutter-xl">
        {/* Page Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-headline text-headline-lg text-on-surface">
              Reports &amp; SLA Compliance
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              30-day resolution turnaround, SLA adherence, and category performance for RD_SAN_MIR.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-md">
            <select
              aria-label="Reporting Period"
              defaultValue="Last 30 Days"
              className="rounded border border-outline-variant bg-surface-container-lowest px-3 py-2 font-body text-body-md text-on-surface focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <option>Last 30 Days</option>
              <option>Last 7 Days</option>
              <option>This Quarter</option>
            </select>
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded border border-outline-variant bg-surface-container-lowest px-4 py-2 font-label text-label-lg text-on-surface hover:bg-surface-container-low"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                download
              </span>
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* 4 KPI Cards */}
        <section
          aria-label="SLA Key Metrics"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch"
        >
          <article className="rounded-lg border border-outline-variant bg-surface-container-lowest p-gutter-lg flex flex-col justify-between gap-gutter-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-md text-on-surface-variant">
                Overall SLA Compliance
              </span>
              <span className="material-symbols-outlined text-[18px] text-success" aria-hidden="true">
                verified
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-headline text-headline-lg text-on-success-container tabular-nums">
                88.4%
              </span>
              <span className="font-label text-label-md text-on-success-container">
                +3.1% vs last mo
              </span>
            </div>
          </article>

          <article className="rounded-lg border border-outline-variant bg-surface-container-lowest p-gutter-lg flex flex-col justify-between gap-gutter-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-md text-on-surface-variant">
                Avg. Resolution Time
              </span>
              <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
                schedule
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-headline text-headline-lg text-on-surface tabular-nums">
                11h 20m
              </span>
              <span className="font-body text-body-sm text-on-surface-variant">
                Target: 24h
              </span>
            </div>
          </article>

          <article className="rounded-lg border border-outline-variant bg-surface-container-lowest p-gutter-lg flex flex-col justify-between gap-gutter-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-md text-on-surface-variant">
                Resolved Issues (30d)
              </span>
              <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
                task_alt
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-headline text-headline-lg text-on-surface tabular-nums">
                64
              </span>
              <span className="font-label text-label-md text-primary">57 within SLA</span>
            </div>
          </article>

          <article className="rounded-lg border border-error bg-error-container/30 p-gutter-lg flex flex-col justify-between gap-gutter-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-md text-on-error-container">
                SLA Breaches (30d)
              </span>
              <span className="material-symbols-outlined text-[18px] text-error" aria-hidden="true">
                warning
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-headline text-headline-lg text-on-error-container tabular-nums">
                7
              </span>
              <span className="font-label text-label-md text-on-error-container">
                2 currently active
              </span>
            </div>
          </article>
        </section>

        {/* 2-Column Breakdown */}
        <section className="grid grid-cols-12 gap-gutter-xl items-stretch">
          {/* Left: SLA Performance by Category */}
          <div className="col-span-12 lg:col-span-8 rounded-lg border border-outline-variant bg-surface-container-lowest flex flex-col overflow-hidden min-w-0">
            <div className="border-b border-outline-variant px-4 sm:px-gutter-xl py-gutter-lg flex items-center justify-between gap-2">
              <h2 className="font-title text-title-lg text-on-surface">
                SLA Performance by Issue Category
              </h2>
              <span className="font-label text-label-sm text-on-surface-variant whitespace-nowrap">
                Miraj Block • 30d
              </span>
            </div>
            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse text-left">
                <thead className="border-b border-outline-variant bg-surface-container-low">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                      Category
                    </th>
                    <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                      Total
                    </th>
                    <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                      Within SLA
                    </th>
                    <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                      Breached
                    </th>
                    <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                      Avg. Turnaround
                    </th>
                    <th scope="col" className="px-4 py-3 text-right font-label text-label-md text-on-surface-variant">
                      Compliance
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  <tr className="hover:bg-surface-container-low">
                    <td className="px-4 py-3 font-title text-title-md text-on-surface">
                      Potholes &amp; Patching
                    </td>
                    <td className="px-4 py-3 font-body text-body-md text-on-surface tabular-nums">
                      28
                    </td>
                    <td className="px-4 py-3 font-body text-body-md text-on-success-container tabular-nums">
                      26
                    </td>
                    <td className="px-4 py-3 font-body text-body-md text-error tabular-nums">
                      2
                    </td>
                    <td className="px-4 py-3 font-body text-body-md text-on-surface-variant tabular-nums whitespace-nowrap">
                      8h 40m
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="rounded-full bg-success-container px-2.5 py-0.5 font-label text-label-sm text-on-success-container tabular-nums">
                        92.8%
                      </span>
                    </td>
                  </tr>
                  <tr className="hover:bg-surface-container-low">
                    <td className="px-4 py-3 font-title text-title-md text-on-surface">
                      Culvert &amp; Bridge
                    </td>
                    <td className="px-4 py-3 font-body text-body-md text-on-surface tabular-nums">
                      12
                    </td>
                    <td className="px-4 py-3 font-body text-body-md text-on-success-container tabular-nums">
                      10
                    </td>
                    <td className="px-4 py-3 font-body text-body-md text-error tabular-nums">
                      2
                    </td>
                    <td className="px-4 py-3 font-body text-body-md text-on-surface-variant tabular-nums whitespace-nowrap">
                      18h 15m
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="rounded-full bg-warning-container px-2.5 py-0.5 font-label text-label-sm text-on-warning-container tabular-nums">
                        83.3%
                      </span>
                    </td>
                  </tr>
                  <tr className="hover:bg-surface-container-low">
                    <td className="px-4 py-3 font-title text-title-md text-on-surface">
                      Roadside Drainage
                    </td>
                    <td className="px-4 py-3 font-body text-body-md text-on-surface tabular-nums">
                      14
                    </td>
                    <td className="px-4 py-3 font-body text-body-md text-on-success-container tabular-nums">
                      12
                    </td>
                    <td className="px-4 py-3 font-body text-body-md text-error tabular-nums">
                      2
                    </td>
                    <td className="px-4 py-3 font-body text-body-md text-on-surface-variant tabular-nums whitespace-nowrap">
                      13h 05m
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="rounded-full bg-success-container px-2.5 py-0.5 font-label text-label-sm text-on-success-container tabular-nums">
                        85.7%
                      </span>
                    </td>
                  </tr>
                  <tr className="hover:bg-surface-container-low">
                    <td className="px-4 py-3 font-title text-title-md text-on-surface">
                      Road Resurfacing
                    </td>
                    <td className="px-4 py-3 font-body text-body-md text-on-surface tabular-nums">
                      10
                    </td>
                    <td className="px-4 py-3 font-body text-body-md text-on-success-container tabular-nums">
                      9
                    </td>
                    <td className="px-4 py-3 font-body text-body-md text-error tabular-nums">
                      1
                    </td>
                    <td className="px-4 py-3 font-body text-body-md text-on-surface-variant tabular-nums whitespace-nowrap">
                      21h 10m
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="rounded-full bg-success-container px-2.5 py-0.5 font-label text-label-sm text-on-success-container tabular-nums">
                        90.0%
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Right: Execution Track Breakdown */}
          <div className="col-span-12 lg:col-span-4 rounded-lg border border-outline-variant bg-surface-container-lowest p-4 sm:p-gutter-xl flex flex-col gap-gutter-lg min-w-0">
            <h2 className="font-title text-title-lg text-on-surface">Resolution by Track</h2>

            <div className="flex flex-col gap-gutter-lg">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-title text-title-md text-on-surface">
                    Track A: Routine O&amp;M
                  </span>
                  <span className="font-label text-label-md text-primary tabular-nums whitespace-nowrap">
                    41 (64%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-surface-container">
                  <div className="h-2 w-[64%] rounded-full bg-primary" />
                </div>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Avg. 9h 15m • 93% within 24h SLA
                </p>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-title text-title-md text-on-surface">
                    Track B: DLP Warranty
                  </span>
                  <span className="font-label text-label-md text-on-surface tabular-nums whitespace-nowrap">
                    15 (23%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-surface-container">
                  <div className="h-2 w-[23%] rounded-full bg-ai-info" />
                </div>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Avg. 16h 40m • Contractor rectified
                </p>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-title text-title-md text-on-surface">
                    Track C: Estimate / Tender
                  </span>
                  <span className="font-label text-label-md text-on-surface tabular-nums whitespace-nowrap">
                    8 (13%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-surface-container">
                  <div className="h-2 w-[13%] rounded-full bg-warning" />
                </div>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Avg. 3d 4h • BDO budget sanctioned
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
    </OfficeStitchLayout>
  );
};
