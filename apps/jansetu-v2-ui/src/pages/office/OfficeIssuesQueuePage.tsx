import React from "react";
import { useNavigate } from "react-router-dom";
import { OfficeStitchLayout } from "./OfficeStitchLayout";

export const OfficeIssuesQueuePage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <OfficeStitchLayout
      activeNav="issues"
      breadcrumbParent="Office Head"
      breadcrumbCurrent="Issues Queue"
    >
      {/* Main Workspace */}
      <main className="p-gutter-xl flex flex-col gap-gutter-lg">
        {/* Page Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-headline text-headline-lg text-on-surface tabular-nums">
            Issues Queue (24)
          </h1>
          <div className="flex items-center gap-gutter-md">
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

        {/* Horizontal Status Tabs */}
        <div className="border-b border-outline-variant flex items-center gap-6 lg:gap-gutter-xl overflow-x-auto">
          <button
            type="button"
            className="border-b-2 border-primary pb-3 font-label text-label-lg text-primary whitespace-nowrap"
          >
            All (24)
          </button>
          <button
            type="button"
            className="border-b-2 border-transparent pb-3 font-label text-label-lg text-on-surface-variant hover:text-on-surface whitespace-nowrap"
          >
            Reported (6)
          </button>
          <button
            type="button"
            className="border-b-2 border-transparent pb-3 font-label text-label-lg text-on-surface-variant hover:text-on-surface whitespace-nowrap"
          >
            Acknowledged (4)
          </button>
          <button
            type="button"
            className="border-b-2 border-transparent pb-3 font-label text-label-lg text-on-surface-variant hover:text-on-surface whitespace-nowrap"
          >
            Work Assigned (7)
          </button>
          <button
            type="button"
            className="border-b-2 border-transparent pb-3 font-label text-label-lg text-on-surface-variant hover:text-on-surface whitespace-nowrap"
          >
            Blocked Dependency (2)
          </button>
          <button
            type="button"
            className="border-b-2 border-transparent pb-3 font-label text-label-lg text-on-surface-variant hover:text-on-surface whitespace-nowrap"
          >
            AI Closed (3)
          </button>
          <button
            type="button"
            className="border-b-2 border-transparent pb-3 font-label text-label-lg text-on-surface-variant hover:text-on-surface whitespace-nowrap"
          >
            Reopened (2)
          </button>
        </div>

        {/* Filter Toolbar */}
        <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-gutter-md flex flex-wrap items-center gap-gutter-md">
          <div className="relative flex-1 min-w-[200px]">
            <span
              className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              placeholder="Search ID, title, landmark..."
              aria-label="Search issues"
              className="w-full rounded border border-outline-variant bg-surface-container-low pl-9 pr-3 py-1.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:bg-surface-container-lowest focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>
          <select
            aria-label="Village or City"
            className="w-full sm:w-auto rounded border border-outline-variant bg-surface-container-lowest px-3 py-1.5 font-body text-body-md text-on-surface focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <option>Village / City: All</option>
            <option>Budhagaon CT</option>
            <option>Kupwad</option>
            <option>Bedag</option>
            <option>Wanlesswadi</option>
          </select>
          <select
            aria-label="Category"
            className="w-full sm:w-auto rounded border border-outline-variant bg-surface-container-lowest px-3 py-1.5 font-body text-body-md text-on-surface focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <option>Category: All</option>
            <option>Pothole</option>
            <option>Culvert</option>
            <option>Drainage</option>
            <option>Road Patch</option>
          </select>
          <select
            aria-label="Execution Track"
            className="w-full sm:w-auto rounded border border-outline-variant bg-surface-container-lowest px-3 py-1.5 font-body text-body-md text-on-surface focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <option>Track: All</option>
            <option>Routine O&amp;M</option>
            <option>DLP Warranty</option>
            <option>Estimate</option>
          </select>
          <select
            aria-label="Assigned JE"
            className="w-full sm:w-auto rounded border border-outline-variant bg-surface-container-lowest px-3 py-1.5 font-body text-body-md text-on-surface focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <option>Assigned JE: All</option>
            <option>Amit Kulkarni</option>
            <option>A. Patil</option>
            <option>R. Deshmukh</option>
            <option>Unassigned</option>
          </select>
          <select
            aria-label="SLA Status"
            className="w-full sm:w-auto rounded border border-outline-variant bg-surface-container-lowest px-3 py-1.5 font-body text-body-md text-on-surface focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <option>SLA Status: All</option>
            <option>On Track</option>
            <option>At Risk (&lt;4h)</option>
            <option>Breached</option>
          </select>
        </div>

        {/* Data Table */}
        <div className="w-full overflow-x-auto rounded-lg border border-outline-variant bg-surface-container-lowest">
          <table className="w-full min-w-[980px] border-collapse text-left">
            <thead className="border-b border-outline-variant bg-surface-container-low">
              <tr>
                <th scope="col" className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select all issues"
                    className="h-4 w-4 rounded-sm border-outline-variant text-primary focus:ring-primary"
                  />
                </th>
                <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                  Issue ID
                </th>
                <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                  Title &amp; Location
                </th>
                <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                  Category
                </th>
                <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                  Track
                </th>
                <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                  Status
                </th>
                <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                  Assigned JE
                </th>
                <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                  SLA Countdown
                </th>
                <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                  Support
                </th>
                <th scope="col" className="px-4 py-3 text-right font-label text-label-md text-on-surface-variant">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {/* Row 1 */}
              <tr className="hover:bg-surface-container-low transition-colors duration-state-change">
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select RD-SAN-0142"
                    className="h-4 w-4 rounded-sm border-outline-variant text-primary focus:ring-primary"
                  />
                </td>
                <td className="px-4 py-3 font-mono text-mono-md text-on-surface tabular-nums whitespace-nowrap">
                  RD-SAN-0142
                </td>
                <td className="px-4 py-3">
                  <div className="font-title text-title-md text-on-surface">
                    Deep Pothole near Bus Stand
                  </div>
                  <div className="font-body text-body-sm text-on-surface-variant">
                    Budhagaon CT
                  </div>
                </td>
                <td className="px-4 py-3 font-body text-body-md text-on-surface">Pothole</td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center rounded bg-secondary-container px-2 py-0.5 font-label text-label-sm text-on-secondary-container">
                    Routine
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center rounded-full bg-primary-container px-2.5 py-0.5 font-label text-label-sm text-on-primary-container">
                    WORK_ASSIGNED
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-container font-label text-label-sm text-on-primary-container">
                      AK
                    </span>
                    <span className="font-body text-body-md text-on-surface whitespace-nowrap">
                      Amit Kulkarni
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 font-body text-body-md text-on-surface tabular-nums whitespace-nowrap">
                  4h 15m
                </td>
                <td className="px-4 py-3 font-label text-label-md text-on-surface-variant tabular-nums">
                  +14
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => navigate("/office/issues/RD-SAN-0142")}
                    className="rounded border border-outline-variant bg-surface-container-lowest px-3 py-1 font-label text-label-md text-on-surface hover:bg-surface-container-low"
                  >
                    Open
                  </button>
                </td>
              </tr>

              {/* Row 2 */}
              <tr className="hover:bg-surface-container-low transition-colors duration-state-change">
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select RD-SAN-0141"
                    className="h-4 w-4 rounded-sm border-outline-variant text-primary focus:ring-primary"
                  />
                </td>
                <td className="px-4 py-3 font-mono text-mono-md text-on-surface tabular-nums whitespace-nowrap">
                  RD-SAN-0141
                </td>
                <td className="px-4 py-3">
                  <div className="font-title text-title-md text-on-surface">
                    Shoulder Erosion at MIDC Gate
                  </div>
                  <div className="font-body text-body-sm text-on-surface-variant">Kupwad</div>
                </td>
                <td className="px-4 py-3 font-body text-body-md text-on-surface">Road Patch</td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center rounded bg-secondary-container px-2 py-0.5 font-label text-label-sm text-on-secondary-container">
                    Routine
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center rounded-full bg-primary-container px-2.5 py-0.5 font-label text-label-sm text-on-primary-container">
                    REPORTED
                  </span>
                </td>
                <td className="px-4 py-3 font-body text-body-md text-on-surface-variant">
                  Unassigned
                </td>
                <td className="px-4 py-3 font-body text-body-md text-on-surface tabular-nums whitespace-nowrap">
                  11h 40m
                </td>
                <td className="px-4 py-3 font-label text-label-md text-on-surface-variant tabular-nums">
                  +8
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => navigate("/office/issues/RD-SAN-0141")}
                    className="rounded border border-outline-variant bg-surface-container-lowest px-3 py-1 font-label text-label-md text-on-surface hover:bg-surface-container-low"
                  >
                    Open
                  </button>
                </td>
              </tr>

              {/* Row 3 */}
              <tr className="hover:bg-surface-container-low transition-colors duration-state-change">
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select RD-SAN-0139"
                    className="h-4 w-4 rounded-sm border-outline-variant text-primary focus:ring-primary"
                  />
                </td>
                <td className="px-4 py-3 font-mono text-mono-md text-on-surface tabular-nums whitespace-nowrap">
                  RD-SAN-0139
                </td>
                <td className="px-4 py-3">
                  <div className="font-title text-title-md text-on-surface">
                    Box Culvert Wing Wall Crack
                  </div>
                  <div className="font-body text-body-sm text-on-surface-variant">Kupwad</div>
                </td>
                <td className="px-4 py-3 font-body text-body-md text-on-surface">Culvert</td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center rounded bg-ai-info-container px-2 py-0.5 font-label text-label-sm text-on-ai-info-container">
                    DLP
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center rounded-full bg-primary-container px-2.5 py-0.5 font-label text-label-sm text-on-primary-container">
                    WORK_ASSIGNED
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary-container font-label text-label-sm text-on-secondary-container">
                      AP
                    </span>
                    <span className="font-body text-body-md text-on-surface whitespace-nowrap">
                      A. Patil
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 font-body text-body-md text-on-surface tabular-nums whitespace-nowrap">
                  1d 6h
                </td>
                <td className="px-4 py-3 font-label text-label-md text-on-surface-variant tabular-nums">
                  +5
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => navigate("/office/issues/RD-SAN-0139")}
                    className="rounded border border-outline-variant bg-surface-container-lowest px-3 py-1 font-label text-label-md text-on-surface hover:bg-surface-container-low"
                  >
                    Open
                  </button>
                </td>
              </tr>

              {/* Row 4 */}
              <tr className="hover:bg-surface-container-low transition-colors duration-state-change">
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select RD-SAN-0136"
                    className="h-4 w-4 rounded-sm border-outline-variant text-primary focus:ring-primary"
                  />
                </td>
                <td className="px-4 py-3 font-mono text-mono-md text-on-surface tabular-nums whitespace-nowrap">
                  RD-SAN-0136
                </td>
                <td className="px-4 py-3">
                  <div className="font-title text-title-md text-on-surface">
                    Storm Drain Slab Settlement
                  </div>
                  <div className="font-body text-body-sm text-on-surface-variant">Bedag</div>
                </td>
                <td className="px-4 py-3 font-body text-body-md text-on-surface">Drainage</td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center rounded bg-secondary-container px-2 py-0.5 font-label text-label-sm text-on-secondary-container">
                    Estimate
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center rounded-full bg-warning-container px-2.5 py-0.5 font-label text-label-sm text-on-warning-container">
                    BLOCKED_DEPENDENCY
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary-container font-label text-label-sm text-on-secondary-container">
                      VJ
                    </span>
                    <span className="font-body text-body-md text-on-surface whitespace-nowrap">
                      V. Jadhav
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 font-body text-body-md text-on-surface tabular-nums whitespace-nowrap">
                  14h 30m
                </td>
                <td className="px-4 py-3 font-label text-label-md text-on-surface-variant tabular-nums">
                  +11
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => navigate("/office/issues/RD-SAN-0136")}
                    className="rounded border border-outline-variant bg-surface-container-lowest px-3 py-1 font-label text-label-md text-on-surface hover:bg-surface-container-low"
                  >
                    Open
                  </button>
                </td>
              </tr>

              {/* Row 5 */}
              <tr className="hover:bg-surface-container-low transition-colors duration-state-change">
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select RD-SAN-0131"
                    className="h-4 w-4 rounded-sm border-outline-variant text-primary focus:ring-primary"
                  />
                </td>
                <td className="px-4 py-3 font-mono text-mono-md text-on-surface tabular-nums whitespace-nowrap">
                  RD-SAN-0131
                </td>
                <td className="px-4 py-3">
                  <div className="font-title text-title-md text-on-surface">
                    Pothole Cluster near Primary School
                  </div>
                  <div className="font-body text-body-sm text-on-surface-variant">
                    Wanlesswadi
                  </div>
                </td>
                <td className="px-4 py-3 font-body text-body-md text-on-surface">Pothole</td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center rounded bg-secondary-container px-2 py-0.5 font-label text-label-sm text-on-secondary-container">
                    Routine
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center rounded-full bg-error-container px-2.5 py-0.5 font-label text-label-sm text-on-error-container">
                    AI_REJECTED
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-warning-container font-label text-label-sm text-on-warning-container">
                      RD
                    </span>
                    <span className="font-body text-body-md text-on-surface whitespace-nowrap">
                      R. Deshmukh
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 font-label text-label-lg text-error tabular-nums whitespace-nowrap">
                  1h 50m
                </td>
                <td className="px-4 py-3 font-label text-label-md text-on-surface-variant tabular-nums">
                  +19
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => navigate("/office/issues/RD-SAN-0131")}
                    className="rounded border border-outline-variant bg-surface-container-lowest px-3 py-1 font-label text-label-md text-on-surface hover:bg-surface-container-low"
                  >
                    Open
                  </button>
                </td>
              </tr>

              {/* Row 6 */}
              <tr className="hover:bg-surface-container-low transition-colors duration-state-change">
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select RD-SAN-0128"
                    className="h-4 w-4 rounded-sm border-outline-variant text-primary focus:ring-primary"
                  />
                </td>
                <td className="px-4 py-3 font-mono text-mono-md text-on-surface tabular-nums whitespace-nowrap">
                  RD-SAN-0128
                </td>
                <td className="px-4 py-3">
                  <div className="font-title text-title-md text-on-surface">
                    Asphalt Rutting on Bypass Junction
                  </div>
                  <div className="font-body text-body-sm text-on-surface-variant">
                    Budhagaon CT
                  </div>
                </td>
                <td className="px-4 py-3 font-body text-body-md text-on-surface">
                  Resurfacing
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center rounded bg-secondary-container px-2 py-0.5 font-label text-label-sm text-on-secondary-container">
                    Routine
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center rounded-full bg-success-container px-2.5 py-0.5 font-label text-label-sm text-on-success-container">
                    AI_CLOSED
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-container font-label text-label-sm text-on-primary-container">
                      AK
                    </span>
                    <span className="font-body text-body-md text-on-surface whitespace-nowrap">
                      Amit Kulkarni
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 font-body text-body-md text-on-success-container whitespace-nowrap">
                  Closed
                </td>
                <td className="px-4 py-3 font-label text-label-md text-on-surface-variant tabular-nums">
                  +7
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => navigate("/office/issues/RD-SAN-0128")}
                    className="rounded border border-outline-variant bg-surface-container-lowest px-3 py-1 font-label text-label-md text-on-surface hover:bg-surface-container-low"
                  >
                    Open
                  </button>
                </td>
              </tr>

              {/* Row 7 */}
              <tr className="hover:bg-surface-container-low transition-colors duration-state-change">
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select RD-SAN-0121"
                    className="h-4 w-4 rounded-sm border-outline-variant text-primary focus:ring-primary"
                  />
                </td>
                <td className="px-4 py-3 font-mono text-mono-md text-on-surface tabular-nums whitespace-nowrap">
                  RD-SAN-0121
                </td>
                <td className="px-4 py-3">
                  <div className="font-title text-title-md text-on-surface">
                    Edge Break near Dairy Co-op
                  </div>
                  <div className="font-body text-body-sm text-on-surface-variant">Bedag</div>
                </td>
                <td className="px-4 py-3 font-body text-body-md text-on-surface">Pothole</td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center rounded bg-secondary-container px-2 py-0.5 font-label text-label-sm text-on-secondary-container">
                    Routine
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center rounded-full bg-warning-container px-2.5 py-0.5 font-label text-label-sm text-on-warning-container">
                    REOPENED
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary-container font-label text-label-sm text-on-secondary-container">
                      AP
                    </span>
                    <span className="font-body text-body-md text-on-surface whitespace-nowrap">
                      A. Patil
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 font-body text-body-md text-on-surface tabular-nums whitespace-nowrap">
                  6h 05m
                </td>
                <td className="px-4 py-3 font-label text-label-md text-on-surface-variant tabular-nums">
                  +22
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => navigate("/office/issues/RD-SAN-0121")}
                    className="rounded border border-outline-variant bg-surface-container-lowest px-3 py-1 font-label text-label-md text-on-surface hover:bg-surface-container-low"
                  >
                    Open
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Bottom Pagination Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
            Showing 1–7 of 24 issues
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled
              className="rounded border border-outline-variant bg-surface-container-lowest px-3 py-1.5 font-label text-label-md text-on-surface-variant opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              className="rounded bg-primary px-3 py-1.5 font-label text-label-md text-on-primary tabular-nums"
            >
              1
            </button>
            <button
              type="button"
              className="rounded border border-outline-variant bg-surface-container-lowest px-3 py-1.5 font-label text-label-md text-on-surface hover:bg-surface-container-low tabular-nums"
            >
              2
            </button>
            <button
              type="button"
              className="rounded border border-outline-variant bg-surface-container-lowest px-3 py-1.5 font-label text-label-md text-on-surface hover:bg-surface-container-low tabular-nums"
            >
              3
            </button>
            <button
              type="button"
              className="rounded border border-outline-variant bg-surface-container-lowest px-3 py-1.5 font-label text-label-md text-on-surface hover:bg-surface-container-low tabular-nums"
            >
              4
            </button>
            <button
              type="button"
              className="rounded border border-outline-variant bg-surface-container-lowest px-3 py-1.5 font-label text-label-md text-on-surface hover:bg-surface-container-low"
            >
              Next
            </button>
          </div>
        </div>
      </main>
    </OfficeStitchLayout>
  );
};
