import React from "react";
import { useNavigate } from "react-router-dom";
import { OfficeStitchLayout } from "./OfficeStitchLayout";

const BEFORE_THUMBNAIL =
  "https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=600&q=80";

export const OfficeTerritoryMapPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <OfficeStitchLayout
      activeNav="map"
      breadcrumbParent="Office Head"
      breadcrumbCurrent="Territory & Live Map"
    >
      {/* Top Filter Bar */}
      <div className="bg-surface-container-lowest border-b border-outline-variant px-4 sm:px-gutter-xl py-3 flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-full border border-outline-variant bg-surface-container-low px-3 py-1 font-label text-label-md text-on-surface">
            Covered Territory: Miraj (BOTH)
          </span>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 font-label text-label-sm text-on-primary"
          >
            <span className="inline-block h-2 w-2 rounded-full bg-on-primary" />
            Active Issues (12)
          </button>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-full bg-error px-3 py-1 font-label text-label-sm text-on-error"
          >
            <span className="inline-block h-2 w-2 rounded-full bg-on-error" />
            SLA Breaches (2)
          </button>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-full bg-success-container px-3 py-1 font-label text-label-sm text-on-success-container border border-success"
          >
            <span className="inline-block h-2 w-2 rounded-full bg-success" />
            Live Field JEs (4)
          </button>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-full bg-secondary-container px-3 py-1 font-label text-label-sm text-on-secondary-container"
          >
            Recently Closed
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <span
            className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            placeholder="Search issue ID, street, or JE..."
            aria-label="Search map"
            className="w-full rounded border border-outline-variant bg-surface-container-low pl-9 pr-3 py-1.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:bg-surface-container-lowest focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          />
        </div>
      </div>

      {/* Full-bleed Map Canvas + Floating Drawer */}
      <main className="relative flex-1 bg-surface-container-low overflow-hidden flex flex-col lg:block min-h-[420px] lg:min-h-[700px]">
        {/* Vector Map Canvas */}
        <div className="relative w-full h-[360px] sm:h-[480px] lg:h-full lg:min-h-[700px]">
          <svg
            viewBox="0 0 1192 700"
            preserveAspectRatio="xMidYMid slice"
            className="w-full h-full"
            role="img"
            aria-label="Territory map of Miraj Block, Kupwad, and Budhagaon with live Field JEs and clustered issue pins"
          >
            <rect width="1192" height="700" fill="#EEF2F7" />
            {/* Road Network */}
            <path
              d="M0 190 L1192 270 M0 460 L1192 410 M240 0 L320 700 M580 0 L540 700 M860 0 L910 700"
              stroke="#CBD5E1"
              strokeWidth="10"
              fill="none"
            />
            <path
              d="M0 190 L1192 270 M0 460 L1192 410 M240 0 L320 700 M580 0 L540 700"
              stroke="#FFFFFF"
              strokeWidth="3"
              fill="none"
            />
            {/* Territory Boundary Polygon */}
            <polygon
              points="150,90 760,75 840,540 210,590 120,340"
              fill="#DBEAFE"
              fillOpacity="0.35"
              stroke="#2563EB"
              strokeWidth="2.5"
              strokeDasharray="8 6"
            />
            <text
              x="180"
              y="125"
              fill="#1E40AF"
              fontFamily="Inter, sans-serif"
              fontSize="14"
              fontWeight="600"
            >
              Miraj Block / Kupwad / Budhagaon (RD_SAN_MIR)
            </text>

            {/* Clustered Issue Pins */}
            <circle cx="340" cy="240" r="18" fill="#2563EB" stroke="#FFFFFF" strokeWidth="3" />
            <text
              x="340"
              y="245"
              textAnchor="middle"
              fill="#FFFFFF"
              fontFamily="Inter, sans-serif"
              fontSize="13"
              fontWeight="700"
            >
              5
            </text>

            <circle cx="620" cy="310" r="18" fill="#D97706" stroke="#FFFFFF" strokeWidth="3" />
            <text
              x="620"
              y="315"
              textAnchor="middle"
              fill="#FFFFFF"
              fontFamily="Inter, sans-serif"
              fontSize="13"
              fontWeight="700"
            >
              3
            </text>

            <circle cx="480" cy="450" r="16" fill="#DC2626" stroke="#FFFFFF" strokeWidth="3" />
            <text
              x="480"
              y="455"
              textAnchor="middle"
              fill="#FFFFFF"
              fontFamily="Inter, sans-serif"
              fontSize="13"
              fontWeight="700"
            >
              2
            </text>

            {/* Selected Issue Pin RD-SAN-0142 */}
            <circle cx="545" cy="220" r="12" fill="#2563EB" stroke="#FFFFFF" strokeWidth="3" />

            {/* 4 Live Field JE Pins */}
            <circle cx="520" cy="240" r="9" fill="#16A34A" stroke="#FFFFFF" strokeWidth="2.5" />
            <circle cx="310" cy="380" r="9" fill="#16A34A" stroke="#FFFFFF" strokeWidth="2.5" />
            <circle cx="680" cy="420" r="9" fill="#16A34A" stroke="#FFFFFF" strokeWidth="2.5" />
            <circle cx="410" cy="175" r="9" fill="#16A34A" stroke="#FFFFFF" strokeWidth="2.5" />
          </svg>

          {/* Live JE Tooltip */}
          <div className="absolute left-4 bottom-4 lg:left-[38%] lg:top-[36%] lg:bottom-auto rounded-lg border border-success bg-surface-container-lowest px-3 py-1.5 shadow-sm flex items-center gap-2 max-w-[calc(100%-2rem)]">
            <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-success" />
            <span className="font-label text-label-sm text-on-surface truncate">
              Amit Kulkarni • 14m from RD-SAN-0142
            </span>
          </div>
        </div>

        {/* Right Floating White Drawer Card (stacks below map on mobile) */}
        <aside className="p-4 lg:p-0 lg:absolute lg:top-6 lg:right-6 lg:w-80">
          <div className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest p-gutter-lg shadow-md flex flex-col gap-gutter-md">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="font-mono text-mono-sm text-primary">RD-SAN-0142</span>
                <h2 className="font-title text-title-md text-on-surface">Deep Pothole</h2>
              </div>
              <span className="rounded-full bg-primary-container px-2.5 py-0.5 font-label text-label-sm text-on-primary-container shrink-0">
                WORK_ASSIGNED
              </span>
            </div>

            <img
              src={BEFORE_THUMBNAIL}
              alt="Road pothole thumbnail for RD-SAN-0142"
              className="h-32 w-full rounded border border-outline-variant object-cover"
            />

            <div className="grid grid-cols-2 gap-gutter-sm text-body-sm">
              <div>
                <p className="font-label text-label-sm text-on-surface-variant">SLA</p>
                <p className="font-title text-title-md text-on-surface tabular-nums">18h left</p>
              </div>
              <div>
                <p className="font-label text-label-sm text-on-surface-variant">Assigned JE</p>
                <p className="font-title text-title-md text-on-surface">Amit Kulkarni</p>
              </div>
              <div className="col-span-2">
                <p className="font-label text-label-sm text-on-surface-variant">Location</p>
                <p className="font-body text-body-sm text-on-surface">
                  Sangli-Miraj Rd, near Bypass
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => navigate("/office/issues/RD-SAN-0142")}
                className="w-full rounded bg-primary px-4 py-2 font-label text-label-md text-on-primary hover:opacity-95"
              >
                Open Full Details
              </button>
              <button
                type="button"
                onClick={() => navigate("/office/officers")}
                className="w-full rounded border border-outline-variant bg-surface-container-lowest px-4 py-2 font-label text-label-md text-on-surface hover:bg-surface-container-low"
              >
                Reassign JE
              </button>
            </div>
          </div>
        </aside>
      </main>
    </OfficeStitchLayout>
  );
};
