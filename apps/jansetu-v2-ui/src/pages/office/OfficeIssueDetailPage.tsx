import React from "react";
import { useNavigate } from "react-router-dom";
import { OfficeStitchLayout } from "./OfficeStitchLayout";

const BEFORE_IMAGE =
  "https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=600&q=80";
const AFTER_IMAGE =
  "https://images.unsplash.com/photo-1590496793929-36417d3117de?w=600&q=80";

export const OfficeIssueDetailPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <OfficeStitchLayout
      activeNav="issues"
      breadcrumbParent="Issues"
      breadcrumbParentTo="/office/issues"
      breadcrumbCurrent="RD-SAN-0142"
      breadcrumbCurrentMono
    >
      {/* Main 2-Column Layout (65% / 35%) */}
      <main className="p-gutter-xl grid grid-cols-12 gap-gutter-xl items-start">
        {/* Left Column (8 cols on lg) */}
        <div className="col-span-12 lg:col-span-8 flex flex-col gap-gutter-lg min-w-0">
          {/* 1. Header Card */}
          <section className="rounded-lg border border-outline-variant bg-surface-container-lowest p-4 sm:p-gutter-xl flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="font-headline text-headline-md text-on-surface">
                RD-SAN-0142 • Deep Pothole near Bus Stand
              </h1>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full bg-primary-container px-2.5 py-0.5 font-label text-label-sm text-on-primary-container">
                  WORK_ASSIGNED
                </span>
                <span className="inline-flex items-center rounded-full bg-secondary-container px-2.5 py-0.5 font-label text-label-sm text-on-secondary-container">
                  Track A: Routine O&amp;M
                </span>
                <span className="inline-flex items-center rounded-full bg-error-container px-2.5 py-0.5 font-label text-label-sm text-on-error-container">
                  Priority: High
                </span>
              </div>
            </div>
            <p className="font-body text-body-md text-on-surface-variant">
              Budhagaon (CT), Miraj, Sangli • GPS:{" "}
              <span className="font-mono text-mono-sm tabular-nums">16.8742, 74.6191</span> •
              Reported 3 days ago • Category: Roads &amp; Potholes •{" "}
              <span className="font-label text-label-md text-primary">+14 Citizen Support</span>
            </p>
          </section>

          {/* 2. Before & After Evidence Card */}
          <section className="rounded-lg border border-outline-variant bg-surface-container-lowest p-4 sm:p-gutter-xl flex flex-col gap-gutter-md">
            <h2 className="font-title text-title-lg text-on-surface">
              Before &amp; After Evidence
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-lg">
              <figure className="relative overflow-hidden rounded border border-outline-variant">
                <img
                  src={BEFORE_IMAGE}
                  alt="Before photo showing deep pothole near Budhagaon Bus Stand"
                  className="h-56 w-full object-cover"
                />
                <figcaption className="absolute bottom-2 left-2 right-2 rounded bg-sidebar/90 px-3 py-1.5 font-label text-label-sm text-on-sidebar">
                  Before (Citizen Live) • Oct 12, 10:14 AM
                </figcaption>
              </figure>
              <figure className="relative overflow-hidden rounded border border-success">
                <img
                  src={AFTER_IMAGE}
                  alt="After photo showing repaired asphalt road patch"
                  className="h-56 w-full object-cover"
                />
                <figcaption className="absolute bottom-2 left-2 right-2 rounded bg-sidebar/90 px-3 py-1.5 font-label text-label-sm text-on-sidebar flex flex-wrap items-center justify-between gap-1">
                  <span>After (Field JE Live • 14m from pin)</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-success-container px-2 py-0.5 text-on-success-container">
                    ✓ Verified
                  </span>
                </figcaption>
              </figure>
            </div>
          </section>

          {/* 3. Resolution Timeline Card */}
          <section className="rounded-lg border border-outline-variant bg-surface-container-lowest p-4 sm:p-gutter-xl flex flex-col gap-gutter-lg">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-title text-title-lg text-on-surface">Resolution Timeline</h2>
              <span className="inline-flex items-center rounded-full bg-secondary-container px-3 py-1 font-label text-label-sm text-on-secondary-container tabular-nums">
                Step 3 of 8
              </span>
            </div>

            <ol className="flex flex-col">
              {/* Step 1: Completed */}
              <li className="relative flex gap-3.5 pb-5">
                <span className="absolute left-3 top-7 bottom-0 w-0.5 bg-success" aria-hidden="true" />
                <span className="relative z-10 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-success text-on-primary">
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    check
                  </span>
                </span>
                <div className="flex flex-col gap-0.5 pt-0.5">
                  <span className="font-title text-title-md text-on-surface">Reported</span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    12/1/2026 • Citizen live camera
                  </span>
                </div>
              </li>

              {/* Step 2: Completed */}
              <li className="relative flex gap-3.5 pb-5">
                <span className="absolute left-3 top-7 bottom-0 w-0.5 bg-success" aria-hidden="true" />
                <span className="relative z-10 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-success text-on-primary">
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    check
                  </span>
                </span>
                <div className="flex flex-col gap-0.5 pt-0.5">
                  <span className="font-title text-title-md text-on-surface">AI Analysed</span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    Confidence 92% • AI Target 12h
                  </span>
                </div>
              </li>

              {/* Step 3: Completed */}
              <li className="relative flex gap-3.5 pb-5">
                <span className="absolute left-3 top-7 bottom-0 w-0.5 bg-success" aria-hidden="true" />
                <span className="relative z-10 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-success text-on-primary">
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    check
                  </span>
                </span>
                <div className="flex flex-col gap-0.5 pt-0.5">
                  <span className="font-title text-title-md text-on-surface">
                    Routed to Bhilavadi Gram Panchayat Sanitation Office
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    RURAL • AI_GEO_FALLBACK
                  </span>
                </div>
              </li>

              {/* Step 4: Pending */}
              <li className="relative flex gap-3.5 pb-5">
                <span
                  className="absolute left-3 top-7 bottom-0 w-0.5 bg-outline-variant"
                  aria-hidden="true"
                />
                <span className="relative z-10 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary-container font-label text-label-sm text-on-surface-variant tabular-nums">
                  4
                </span>
                <div className="flex flex-col gap-0.5 pt-0.5">
                  <span className="font-title text-title-md text-on-surface-variant">
                    Acknowledged (Pending)
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    Awaiting Department / Office Head sign-off
                  </span>
                </div>
              </li>

              {/* Step 5: Current / Active */}
              <li className="relative flex gap-3.5 pb-5">
                <span
                  className="absolute left-3 top-7 bottom-0 w-0.5 bg-outline-variant"
                  aria-hidden="true"
                />
                <span className="relative z-10 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-warning-container">
                  <span className="h-2.5 w-2.5 rounded-full bg-on-surface" aria-hidden="true" />
                </span>
                <div className="flex flex-col gap-0.5 pt-0.5">
                  <span className="font-title text-title-md text-on-surface">
                    Work Assigned / In Progress
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    Pending JE assignment
                  </span>
                </div>
              </li>

              {/* Step 6: Upcoming */}
              <li className="relative flex gap-3.5 pb-5">
                <span
                  className="absolute left-3 top-7 bottom-0 w-0.5 bg-outline-variant"
                  aria-hidden="true"
                />
                <span className="relative z-10 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary-container font-label text-label-sm text-on-surface-variant tabular-nums">
                  6
                </span>
                <div className="flex flex-col gap-0.5 pt-0.5">
                  <span className="font-title text-title-md text-on-surface-variant">
                    Resolution Submitted
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    Awaiting ≤30m geofenced After media
                  </span>
                </div>
              </li>

              {/* Step 7: Upcoming */}
              <li className="relative flex gap-3.5 pb-5">
                <span
                  className="absolute left-3 top-7 bottom-0 w-0.5 bg-outline-variant"
                  aria-hidden="true"
                />
                <span className="relative z-10 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary-container font-label text-label-sm text-on-surface-variant tabular-nums">
                  7
                </span>
                <div className="flex flex-col gap-0.5 pt-0.5">
                  <span className="font-title text-title-md text-on-surface-variant">
                    Citizen Verification (&gt;30% Vote)
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    48h Democratic ballot opens after repair
                  </span>
                </div>
              </li>

              {/* Step 8: Upcoming */}
              <li className="relative flex gap-3.5">
                <span className="relative z-10 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary-container font-label text-label-sm text-on-surface-variant tabular-nums">
                  8
                </span>
                <div className="flex flex-col gap-0.5 pt-0.5">
                  <span className="font-title text-title-md text-on-surface-variant">
                    Resolved &amp; Closed
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    Removed permanently from active map
                  </span>
                </div>
              </li>
            </ol>
          </section>
        </div>

        {/* Right Column (4 cols on lg) */}
        <div className="col-span-12 lg:col-span-4 flex flex-col gap-gutter-lg min-w-0">
          {/* 1. Office Head Triage & Actions Card */}
          <section className="rounded-lg border border-outline-variant bg-surface-container-lowest p-4 sm:p-gutter-xl flex flex-col gap-gutter-md">
            <h2 className="font-title text-title-lg text-on-surface">
              Office Head Triage &amp; Actions
            </h2>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="assigned-je"
                className="font-label text-label-md text-on-surface-variant"
              >
                Assigned Junior Engineer
              </label>
              <select
                id="assigned-je"
                defaultValue="Amit Kulkarni (MH-SAN-JE-042) • 3 active"
                className="w-full rounded border border-outline-variant bg-surface-container-lowest px-3 py-2 font-body text-body-md text-on-surface focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <option>Amit Kulkarni (MH-SAN-JE-042) • 3 active</option>
                <option>A. Patil (JE-MIR-04) • 4 active</option>
                <option>R. Deshmukh (JE-MIR-07) • 6 active</option>
              </select>
            </div>

            <div className="flex flex-col gap-gutter-sm pt-1">
              <button
                type="button"
                className="w-full rounded bg-primary px-4 py-2 font-label text-label-lg text-on-primary hover:opacity-95"
              >
                Assign / Reassign Field JE
              </button>
              <button
                type="button"
                onClick={() => navigate("/office/transfers")}
                className="w-full rounded bg-warning px-4 py-2 font-label text-label-lg text-on-warning hover:opacity-95"
              >
                Transfer to Another Dept / Office
              </button>
              <button
                type="button"
                onClick={() => navigate("/office/transfers")}
                className="w-full rounded border border-outline-variant bg-surface-container-lowest px-4 py-2 font-label text-label-lg text-on-surface hover:bg-surface-container-low"
              >
                Mark BLOCKED_DEPENDENCY
              </button>
            </div>
          </section>

          {/* 2. Live JE Tracking Card */}
          <section className="rounded-lg border border-outline-variant bg-surface-container-lowest p-4 sm:p-gutter-xl flex flex-col gap-gutter-md">
            <h2 className="font-title text-title-lg text-on-surface">Live JE Tracking</h2>
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-container font-label text-label-lg text-on-primary-container">
                AK
              </span>
              <div className="min-w-0">
                <p className="font-title text-title-md text-on-surface">
                  Amit Kulkarni (MH-SAN-JE-042)
                </p>
                <p className="font-body text-body-sm text-on-success-container flex items-center gap-1.5">
                  <span
                    className="inline-block h-2 w-2 shrink-0 rounded-full bg-success"
                    aria-hidden="true"
                  />
                  <span>Last seen 2 mins ago • 14m from site</span>
                </p>
              </div>
            </div>
            {/* Mini-Map Thumbnail */}
            <div className="rounded border border-outline-variant bg-surface-container-low overflow-hidden">
              <svg
                viewBox="0 0 320 110"
                className="w-full h-28"
                role="img"
                aria-label="Mini-map showing Field JE 14m from site pin"
              >
                <rect width="320" height="110" fill="#F1F5F9" />
                <path
                  d="M0 40 L320 65 M80 0 L120 110 M210 0 L195 110"
                  stroke="#CBD5E1"
                  strokeWidth="6"
                  fill="none"
                />
                <path d="M0 40 L320 65" stroke="#FFFFFF" strokeWidth="2" fill="none" />
                <circle
                  cx="170"
                  cy="54"
                  r="24"
                  fill="#DBEAFE"
                  fillOpacity="0.6"
                  stroke="#2563EB"
                  strokeDasharray="4 3"
                />
                <circle cx="170" cy="54" r="6" fill="#2563EB" />
                <circle
                  cx="182"
                  cy="50"
                  r="6"
                  fill="#16A34A"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
              </svg>
            </div>
          </section>
        </div>
      </main>
    </OfficeStitchLayout>
  );
};
