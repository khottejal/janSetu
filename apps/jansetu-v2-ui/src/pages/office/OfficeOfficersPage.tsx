import React from "react";
import { useNavigate } from "react-router-dom";
import { OfficeStitchLayout } from "./OfficeStitchLayout";

export const OfficeOfficersPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <OfficeStitchLayout
      activeNav="officers"
      breadcrumbParent="Office Head"
      breadcrumbCurrent="Field Officers"
    >
      {/* Main Workspace */}
      <main className="p-gutter-xl flex flex-col gap-gutter-lg">
        {/* Page Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-headline text-headline-lg text-on-surface tabular-nums">
              Field Officers (8)
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              Manage Junior Engineers (FIELD_JE) under Miraj Block Panchayat Samiti (RD_SAN_MIR)
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate("/office/officers/new")}
            className="inline-flex items-center gap-2 rounded bg-primary px-4 py-2 font-label text-label-lg text-on-primary hover:opacity-95 shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              add
            </span>
            <span>Add Field JE</span>
          </button>
        </div>

        {/* 3 Compact Summary Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-lg items-stretch">
          <article className="rounded-lg border border-outline-variant bg-surface-container-lowest p-gutter-lg flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface-variant">
              Total Field JEs
            </span>
            <span className="font-headline text-headline-lg text-on-surface tabular-nums">
              8
            </span>
          </article>
          <article className="rounded-lg border border-outline-variant bg-surface-container-lowest p-gutter-lg flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface-variant">
              Online / Active Tracking
            </span>
            <span className="font-headline text-headline-lg text-on-success-container tabular-nums">
              5
            </span>
          </article>
          <article className="rounded-lg border border-outline-variant bg-surface-container-lowest p-gutter-lg flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface-variant">
              Total Active Caseload
            </span>
            <span className="font-headline text-headline-lg text-on-surface tabular-nums">
              24
            </span>
          </article>
        </section>

        {/* Search + Filter Bar */}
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
              placeholder="Search by officer name or employee ID..."
              aria-label="Search officers"
              className="w-full rounded border border-outline-variant bg-surface-container-low pl-9 pr-3 py-1.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:bg-surface-container-lowest focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>
          <select
            aria-label="Tracking Status"
            className="w-full sm:w-auto rounded border border-outline-variant bg-surface-container-lowest px-3 py-1.5 font-body text-body-md text-on-surface focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <option>Tracking Status: All</option>
            <option>Online</option>
            <option>Offline</option>
          </select>
          <select
            aria-label="Assigned Area"
            className="w-full sm:w-auto rounded border border-outline-variant bg-surface-container-lowest px-3 py-1.5 font-body text-body-md text-on-surface focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <option>Assigned Area: All</option>
            <option>Budhagaon CT</option>
            <option>Kupwad</option>
            <option>Miraj Rural</option>
            <option>Bedag</option>
          </select>
        </div>

        {/* Officers Data Table */}
        <div className="w-full overflow-x-auto rounded-lg border border-outline-variant bg-surface-container-lowest">
          <table className="w-full min-w-[960px] border-collapse text-left">
            <thead className="border-b border-outline-variant bg-surface-container-low">
              <tr>
                <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                  Officer
                </th>
                <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                  Employee ID
                </th>
                <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                  Designation
                </th>
                <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                  Mobile
                </th>
                <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                  Assigned Scope
                </th>
                <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                  Active Issues
                </th>
                <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                  AI Pass Rate
                </th>
                <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                  Live Tracking
                </th>
                <th scope="col" className="px-4 py-3 text-right font-label text-label-md text-on-surface-variant">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {/* Row 1 */}
              <tr className="hover:bg-surface-container-low">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-container font-label text-label-md text-on-primary-container">
                      AK
                    </span>
                    <div>
                      <div className="font-title text-title-md text-on-surface">Amit Kulkarni</div>
                      <div className="font-body text-body-sm text-on-surface-variant">
                        amit.kulkarni@maharashtra.gov.in
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 font-mono text-mono-sm text-on-surface whitespace-nowrap">
                  MH-SAN-JE-042
                </td>
                <td className="px-4 py-3 font-body text-body-md text-on-surface">
                  Junior Engineer - Roads
                </td>
                <td className="px-4 py-3 font-body text-body-md text-on-surface-variant tabular-nums whitespace-nowrap">
                  +91 98XXXXXX45
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    <span className="rounded-full bg-primary-container px-2 py-0.5 font-label text-label-sm text-on-primary-container">
                      Budhagaon CT
                    </span>
                    <span className="rounded-full bg-secondary-container px-2 py-0.5 font-label text-label-sm text-on-secondary-container">
                      Kupwad
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 font-title text-title-md text-on-surface tabular-nums">
                  5
                </td>
                <td className="px-4 py-3 font-label text-label-md text-on-success-container tabular-nums">
                  94%
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-success-container px-2.5 py-0.5 font-label text-label-sm text-on-success-container">
                    <span className="inline-block h-2 w-2 rounded-full bg-success" />
                    On
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => navigate("/office/officers/MH-SAN-JE-042")}
                      className="rounded border border-outline-variant bg-surface-container-lowest px-2.5 py-1 font-label text-label-sm text-on-surface hover:bg-surface-container-low"
                    >
                      View
                    </button>
                  </div>
                </td>
              </tr>

              {/* Row 2 */}
              <tr className="hover:bg-surface-container-low">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary-container font-label text-label-md text-on-secondary-container">
                      AP
                    </span>
                    <div>
                      <div className="font-title text-title-md text-on-surface">A. Patil</div>
                      <div className="font-body text-body-sm text-on-surface-variant">
                        a.patil@maharashtra.gov.in
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 font-mono text-mono-sm text-on-surface whitespace-nowrap">
                  JE-MIR-04
                </td>
                <td className="px-4 py-3 font-body text-body-md text-on-surface">
                  Junior Engineer - Roads
                </td>
                <td className="px-4 py-3 font-body text-body-md text-on-surface-variant tabular-nums whitespace-nowrap">
                  +91 97XXXXXX12
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    <span className="rounded-full bg-primary-container px-2 py-0.5 font-label text-label-sm text-on-primary-container">
                      Kupwad
                    </span>
                    <span className="rounded-full bg-secondary-container px-2 py-0.5 font-label text-label-sm text-on-secondary-container">
                      Bedag
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 font-title text-title-md text-on-surface tabular-nums">
                  4
                </td>
                <td className="px-4 py-3 font-label text-label-md text-on-success-container tabular-nums">
                  92%
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-success-container px-2.5 py-0.5 font-label text-label-sm text-on-success-container">
                    <span className="inline-block h-2 w-2 rounded-full bg-success" />
                    On
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => navigate("/office/officers/JE-MIR-04")}
                      className="rounded border border-outline-variant bg-surface-container-lowest px-2.5 py-1 font-label text-label-sm text-on-surface hover:bg-surface-container-low"
                    >
                      View
                    </button>
                  </div>
                </td>
              </tr>

              {/* Row 3 */}
              <tr className="hover:bg-surface-container-low">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-warning-container font-label text-label-md text-on-warning-container">
                      RD
                    </span>
                    <div>
                      <div className="font-title text-title-md text-on-surface">R. Deshmukh</div>
                      <div className="font-body text-body-sm text-on-surface-variant">
                        r.deshmukh@maharashtra.gov.in
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 font-mono text-mono-sm text-on-surface whitespace-nowrap">
                  JE-MIR-07
                </td>
                <td className="px-4 py-3 font-body text-body-md text-on-surface">
                  Junior Engineer - Culverts
                </td>
                <td className="px-4 py-3 font-body text-body-md text-on-surface-variant tabular-nums whitespace-nowrap">
                  +91 99XXXXXX88
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    <span className="rounded-full bg-primary-container px-2 py-0.5 font-label text-label-sm text-on-primary-container">
                      Wanlesswadi
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 font-title text-title-md text-on-surface tabular-nums">
                  6
                </td>
                <td className="px-4 py-3 font-label text-label-md text-on-warning-container tabular-nums">
                  86%
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-success-container px-2.5 py-0.5 font-label text-label-sm text-on-success-container">
                    <span className="inline-block h-2 w-2 rounded-full bg-success" />
                    On
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => navigate("/office/officers/JE-MIR-07")}
                      className="rounded border border-outline-variant bg-surface-container-lowest px-2.5 py-1 font-label text-label-sm text-on-surface hover:bg-surface-container-low"
                    >
                      View
                    </button>
                  </div>
                </td>
              </tr>

              {/* Row 4 */}
              <tr className="hover:bg-surface-container-low">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary-container font-label text-label-md text-on-secondary-container">
                      VJ
                    </span>
                    <div>
                      <div className="font-title text-title-md text-on-surface">V. Jadhav</div>
                      <div className="font-body text-body-sm text-on-surface-variant">
                        v.jadhav@maharashtra.gov.in
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 font-mono text-mono-sm text-on-surface whitespace-nowrap">
                  JE-MIR-12
                </td>
                <td className="px-4 py-3 font-body text-body-md text-on-surface">
                  Junior Engineer - Roads
                </td>
                <td className="px-4 py-3 font-body text-body-md text-on-surface-variant tabular-nums whitespace-nowrap">
                  +91 94XXXXXX31
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    <span className="rounded-full bg-primary-container px-2 py-0.5 font-label text-label-sm text-on-primary-container">
                      Bedag
                    </span>
                    <span className="rounded-full bg-secondary-container px-2 py-0.5 font-label text-label-sm text-on-secondary-container">
                      Miraj Rural
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 font-title text-title-md text-on-surface tabular-nums">
                  3
                </td>
                <td className="px-4 py-3 font-label text-label-md text-on-success-container tabular-nums">
                  95%
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-success-container px-2.5 py-0.5 font-label text-label-sm text-on-success-container">
                    <span className="inline-block h-2 w-2 rounded-full bg-success" />
                    On
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => navigate("/office/officers/JE-MIR-12")}
                      className="rounded border border-outline-variant bg-surface-container-lowest px-2.5 py-1 font-label text-label-sm text-on-surface hover:bg-surface-container-low"
                    >
                      View
                    </button>
                  </div>
                </td>
              </tr>

              {/* Row 5 */}
              <tr className="hover:bg-surface-container-low">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary-container font-label text-label-md text-on-secondary-container">
                      RP
                    </span>
                    <div>
                      <div className="font-title text-title-md text-on-surface">R. Pawar</div>
                      <div className="font-body text-body-sm text-on-surface-variant">
                        r.pawar@maharashtra.gov.in
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 font-mono text-mono-sm text-on-surface whitespace-nowrap">
                  JE-MIR-15
                </td>
                <td className="px-4 py-3 font-body text-body-md text-on-surface">
                  Junior Engineer - Drainage
                </td>
                <td className="px-4 py-3 font-body text-body-md text-on-surface-variant tabular-nums whitespace-nowrap">
                  +91 96XXXXXX09
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    <span className="rounded-full bg-primary-container px-2 py-0.5 font-label text-label-sm text-on-primary-container">
                      Miraj Rural
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 font-title text-title-md text-on-surface tabular-nums">
                  4
                </td>
                <td className="px-4 py-3 font-label text-label-md text-on-warning-container tabular-nums">
                  83%
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary-container px-2.5 py-0.5 font-label text-label-sm text-on-secondary-container">
                    <span className="inline-block h-2 w-2 rounded-full bg-outline" />
                    Off
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => navigate("/office/officers/JE-MIR-15")}
                      className="rounded border border-outline-variant bg-surface-container-lowest px-2.5 py-1 font-label text-label-sm text-on-surface hover:bg-surface-container-low"
                    >
                      View
                    </button>
                  </div>
                </td>
              </tr>

              {/* Row 6 */}
              <tr className="hover:bg-surface-container-low">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary-container font-label text-label-md text-on-secondary-container">
                      SM
                    </span>
                    <div>
                      <div className="font-title text-title-md text-on-surface">S. Mane</div>
                      <div className="font-body text-body-sm text-on-surface-variant">
                        s.mane@maharashtra.gov.in
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 font-mono text-mono-sm text-on-surface whitespace-nowrap">
                  JE-MIR-19
                </td>
                <td className="px-4 py-3 font-body text-body-md text-on-surface">
                  Junior Engineer - Roads
                </td>
                <td className="px-4 py-3 font-body text-body-md text-on-surface-variant tabular-nums whitespace-nowrap">
                  +91 95XXXXXX67
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    <span className="rounded-full bg-primary-container px-2 py-0.5 font-label text-label-sm text-on-primary-container">
                      Budhagaon CT
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 font-title text-title-md text-on-surface tabular-nums">
                  2
                </td>
                <td className="px-4 py-3 font-label text-label-md text-on-success-container tabular-nums">
                  96%
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary-container px-2.5 py-0.5 font-label text-label-sm text-on-secondary-container">
                    <span className="inline-block h-2 w-2 rounded-full bg-outline" />
                    Off
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => navigate("/office/officers/JE-MIR-19")}
                      className="rounded border border-outline-variant bg-surface-container-lowest px-2.5 py-1 font-label text-label-sm text-on-surface hover:bg-surface-container-low"
                    >
                      View
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </main>
    </OfficeStitchLayout>
  );
};
