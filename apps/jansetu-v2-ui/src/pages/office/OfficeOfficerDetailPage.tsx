import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { OfficeStitchLayout } from "./OfficeStitchLayout";

export const OfficeOfficerDetailPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <OfficeStitchLayout
      activeNav="officers"
      breadcrumbParent="Field Officers"
      breadcrumbParentTo="/office/officers"
      breadcrumbCurrent="Amit Kulkarni"
    >
      {/* Main Workspace */}
      <main className="p-gutter-xl flex flex-col gap-gutter-lg">
        {/* Top Profile Header Card */}
        <section className="rounded-lg border border-outline-variant bg-surface-container-lowest p-4 sm:p-gutter-xl flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-gutter-lg min-w-0">
            <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary-container font-headline text-headline-md text-on-primary-container">
              AK
            </span>
            <div className="flex flex-col gap-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-headline text-headline-md text-on-surface">
                  Amit Kulkarni
                </h1>
                <span className="inline-flex items-center rounded-full bg-primary-container px-2.5 py-0.5 font-label text-label-sm text-on-primary-container">
                  FIELD_JE
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-success-container px-2.5 py-0.5 font-label text-label-sm text-on-success-container">
                  <span className="inline-block h-2 w-2 rounded-full bg-success" />
                  Online • Tracking Active
                </span>
              </div>
              <p className="font-body text-body-sm text-on-surface-variant break-words">
                <span className="font-mono text-mono-sm text-on-surface">MH-SAN-JE-042</span> •
                Junior Engineer - Roads • +91 98XXXXXX45 • amit.kulkarni@maharashtra.gov.in
              </p>
            </div>
          </div>

          <div className="flex items-center gap-gutter-md shrink-0">
            <button
              type="button"
              onClick={() => navigate("/office/issues")}
              className="rounded bg-primary px-4 py-2 font-label text-label-lg text-on-primary hover:opacity-95"
            >
              Assign New Issue
            </button>
          </div>
        </section>

        {/* 3 KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-lg items-stretch">
          <article className="rounded-lg border border-outline-variant bg-surface-container-lowest p-gutter-lg flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface-variant">
              Assigned Active
            </span>
            <span className="font-headline text-headline-lg text-on-surface tabular-nums">
              5
            </span>
          </article>
          <article className="rounded-lg border border-outline-variant bg-surface-container-lowest p-gutter-lg flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface-variant">
              Closed (30d)
            </span>
            <span className="font-headline text-headline-lg text-on-surface tabular-nums">
              18
            </span>
          </article>
          <article className="rounded-lg border border-outline-variant bg-surface-container-lowest p-gutter-lg flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface-variant">
              Rejected Proofs
            </span>
            <span className="font-headline text-headline-lg text-error tabular-nums">1</span>
          </article>
        </section>

        {/* Assigned Issues */}
        <section className="grid grid-cols-12 gap-gutter-xl items-stretch">
          <div className="col-span-12 rounded-lg border border-outline-variant bg-surface-container-lowest flex flex-col overflow-hidden">
            <div className="border-b border-outline-variant px-4 sm:px-gutter-xl py-gutter-lg flex items-center justify-between gap-2">
              <h2 className="font-title text-title-lg text-on-surface">Assigned Issues</h2>
              <span className="font-label text-label-sm text-on-surface-variant">
                4 active shown
              </span>
            </div>
            <div className="divide-y divide-outline-variant">
              <div className="px-4 sm:px-gutter-xl py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-mono-md text-on-surface">RD-SAN-0142</p>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Pothole • Budhagaon CT
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="rounded-full bg-primary-container px-2.5 py-0.5 font-label text-label-sm text-on-primary-container">
                    WORK_ASSIGNED
                  </span>
                  <span className="font-body text-body-sm text-on-surface tabular-nums">
                    4h 15m
                  </span>
                  <Link
                    to="/office/issues/RD-SAN-0142"
                    className="font-label text-label-md text-primary hover:underline"
                  >
                    View
                  </Link>
                </div>
              </div>

              <div className="px-4 sm:px-gutter-xl py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-mono-md text-on-surface">RD-SAN-0139</p>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Culvert • Kupwad
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="rounded-full bg-ai-info-container px-2.5 py-0.5 font-label text-label-sm text-on-ai-info-container">
                    DLP_INSPECT
                  </span>
                  <span className="font-body text-body-sm text-on-surface tabular-nums">
                    1d 6h
                  </span>
                  <Link
                    to="/office/issues/RD-SAN-0139"
                    className="font-label text-label-md text-primary hover:underline"
                  >
                    View
                  </Link>
                </div>
              </div>

              <div className="px-4 sm:px-gutter-xl py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-mono-md text-on-surface">RD-SAN-0134</p>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Road Patch • Budhagaon CT
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="rounded-full bg-primary-container px-2.5 py-0.5 font-label text-label-sm text-on-primary-container">
                    IN_PROGRESS
                  </span>
                  <span className="font-body text-body-sm text-on-surface tabular-nums">
                    9h 20m
                  </span>
                  <Link
                    to="/office/issues/RD-SAN-0134"
                    className="font-label text-label-md text-primary hover:underline"
                  >
                    View
                  </Link>
                </div>
              </div>

              <div className="px-4 sm:px-gutter-xl py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-mono-md text-on-surface">RD-SAN-0129</p>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Resurfacing • Kupwad
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="rounded-full bg-secondary-container px-2.5 py-0.5 font-label text-label-sm text-on-secondary-container">
                    ACKNOWLEDGED
                  </span>
                  <span className="font-body text-body-sm text-on-surface tabular-nums">
                    2d 1h
                  </span>
                  <Link
                    to="/office/issues/RD-SAN-0129"
                    className="font-label text-label-md text-primary hover:underline"
                  >
                    View
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom Card: Recent AI Verification History */}
        <section className="rounded-lg border border-outline-variant bg-surface-container-lowest overflow-hidden">
          <div className="border-b border-outline-variant px-4 sm:px-gutter-xl py-gutter-lg">
            <h2 className="font-title text-title-lg text-on-surface">
              Recent AI Verification History
            </h2>
          </div>
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left">
              <thead className="border-b border-outline-variant bg-surface-container-low">
                <tr>
                  <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                    Issue ID
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                    Upload Timestamp
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                    GPS Distance
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                    Scene Match %
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                    Fix Confidence %
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                    Outcome
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                <tr className="hover:bg-surface-container-low">
                  <td className="px-4 py-3 font-mono text-mono-md text-on-surface whitespace-nowrap">
                    RD-SAN-0142
                  </td>
                  <td className="px-4 py-3 font-body text-body-md text-on-surface-variant tabular-nums whitespace-nowrap">
                    Oct 14, 04:18 PM
                  </td>
                  <td className="px-4 py-3 font-body text-body-md text-on-surface tabular-nums">
                    14m
                  </td>
                  <td className="px-4 py-3 font-body text-body-md text-on-surface tabular-nums">
                    92%
                  </td>
                  <td className="px-4 py-3 font-body text-body-md text-on-surface tabular-nums">
                    88%
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-success-container px-2.5 py-0.5 font-label text-label-sm text-on-success-container whitespace-nowrap">
                      AUTO-CLOSED
                    </span>
                  </td>
                </tr>
                <tr className="hover:bg-surface-container-low">
                  <td className="px-4 py-3 font-mono text-mono-md text-on-surface whitespace-nowrap">
                    RD-SAN-0138
                  </td>
                  <td className="px-4 py-3 font-body text-body-md text-on-surface-variant tabular-nums whitespace-nowrap">
                    Oct 13, 01:05 PM
                  </td>
                  <td className="px-4 py-3 font-body text-body-md text-error tabular-nums">
                    46m
                  </td>
                  <td className="px-4 py-3 font-body text-body-md text-error tabular-nums">
                    28%
                  </td>
                  <td className="px-4 py-3 font-body text-body-md text-on-surface-variant tabular-nums">
                    31%
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-error-container px-2.5 py-0.5 font-label text-label-sm text-on-error-container whitespace-nowrap">
                      REJECTED
                    </span>
                  </td>
                </tr>
                <tr className="hover:bg-surface-container-low">
                  <td className="px-4 py-3 font-mono text-mono-md text-on-surface whitespace-nowrap">
                    RD-SAN-0115
                  </td>
                  <td className="px-4 py-3 font-body text-body-md text-on-surface-variant tabular-nums whitespace-nowrap">
                    Oct 12, 06:42 PM
                  </td>
                  <td className="px-4 py-3 font-body text-body-md text-on-surface tabular-nums">
                    19m
                  </td>
                  <td className="px-4 py-3 font-body text-body-md text-on-surface tabular-nums">
                    78%
                  </td>
                  <td className="px-4 py-3 font-body text-body-md text-on-surface tabular-nums">
                    64%
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-ai-info-container px-2.5 py-0.5 font-label text-label-sm text-on-ai-info-container whitespace-nowrap">
                      PENDING VOTE
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </OfficeStitchLayout>
  );
};
