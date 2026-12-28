import React from "react";
import { useNavigate } from "react-router-dom";
import { OfficeStitchLayout } from "./OfficeStitchLayout";

export const OfficeTransfersPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <OfficeStitchLayout
      activeNav="transfers"
      breadcrumbParent="Office Head"
      breadcrumbCurrent="Blocked Dependencies"
      transfersLabel="Blocked Dependencies"
      transfersIcon="block"
    >
      {/* Main Workspace */}
      <main className="p-gutter-xl flex flex-col gap-gutter-xl">
        {/* Header & 2-Tab Bar */}
        <div className="flex flex-col gap-gutter-md">
          <div>
            <h1 className="font-headline text-headline-lg text-on-surface">
              Blocked Dependencies
            </h1>
            <p className="font-body text-body-md text-on-surface-variant mt-1">
              Track issues paused on another department and clear requests where other offices are
              waiting on you.
            </p>
          </div>

          <div className="border-b border-outline-variant flex items-center gap-6 lg:gap-gutter-xl overflow-x-auto">
            <button
              type="button"
              className="border-b-2 border-primary pb-3 font-label text-label-lg text-primary whitespace-nowrap"
            >
              Waiting on Others (2)
            </button>
            <button
              type="button"
              className="border-b-2 border-transparent pb-3 font-label text-label-lg text-on-surface-variant hover:text-on-surface inline-flex items-center gap-2 whitespace-nowrap"
            >
              <span>Blocking Others</span>
              <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-warning-container px-2 py-0.5 font-label text-label-sm text-on-warning-container tabular-nums">
                1
              </span>
            </button>
          </div>
        </div>

        {/* Summary Strip of 3 Cards */}
        <section
          aria-label="Dependency Summary"
          className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-lg items-stretch"
        >
          <article className="rounded-lg border border-outline-variant bg-surface-container-lowest p-gutter-lg flex items-center justify-between gap-4">
            <span className="font-label text-label-md text-on-surface-variant">
              Paused (Waiting)
            </span>
            <span className="font-headline text-headline-lg text-on-surface tabular-nums">
              2
            </span>
          </article>
          <article className="rounded-lg border border-outline-variant bg-surface-container-lowest p-gutter-lg flex items-center justify-between gap-4">
            <span className="font-label text-label-md text-on-surface-variant">
              Blocking Other Depts
            </span>
            <span className="font-headline text-headline-lg text-on-warning-container tabular-nums">
              1
            </span>
          </article>
          <article className="rounded-lg border border-outline-variant bg-surface-container-lowest p-gutter-lg flex items-center justify-between gap-4">
            <span className="font-label text-label-md text-on-surface-variant">
              Avg. Unblock Time
            </span>
            <span className="font-headline text-headline-lg text-on-surface tabular-nums">
              19h
            </span>
          </article>
        </section>

        {/* Waiting on Others Card List */}
        <section aria-label="Waiting on Others" className="flex flex-col gap-gutter-md">
          {/* Card 1 */}
          <article className="rounded-lg border border-outline-variant bg-surface-container-lowest p-4 sm:p-gutter-xl flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-lg lg:gap-gutter-xl">
            <div className="flex flex-col gap-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-mono-md text-primary">RD-SAN-0136</span>
                <span className="font-title text-title-lg text-on-surface">
                  • Pothole above Pipe Leak
                </span>
                <span className="rounded-full bg-warning-container px-2.5 py-0.5 font-label text-label-sm text-on-warning-container">
                  BLOCKED_DEPENDENCY
                </span>
                <span className="rounded-full bg-secondary-container px-2.5 py-0.5 font-label text-label-sm text-on-secondary-container tabular-nums">
                  SLA Paused • 18h
                </span>
              </div>
              <p className="font-body text-body-md text-on-surface-variant">
                Waiting on:{" "}
                <span className="font-label text-label-md text-on-surface">
                  Water Supply (WS_SAN_MIR)
                </span>{" "}
                • Linked Ticket:{" "}
                <span className="font-mono text-mono-sm text-on-surface">DEP-WS-0136</span> •
                Reason: Underground pipe leak preventing road resurfacing
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1 font-label text-label-sm">
                <span className="inline-flex items-center gap-1 rounded bg-success-container px-2 py-0.5 text-on-success-container">
                  Notified ✓
                </span>
                <span className="text-on-surface-variant" aria-hidden="true">
                  →
                </span>
                <span className="inline-flex items-center gap-1 rounded bg-success-container px-2 py-0.5 text-on-success-container">
                  Acknowledged ✓
                </span>
                <span className="text-on-surface-variant" aria-hidden="true">
                  →
                </span>
                <span className="inline-flex items-center gap-1 rounded bg-primary-container px-2 py-0.5 text-on-primary-container">
                  Repair In Progress (WS JE assigned)
                </span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                className="rounded border border-primary bg-surface-container-lowest px-4 py-2 font-label text-label-md text-primary hover:bg-primary-container/30"
              >
                Send Reminder (Ping)
              </button>
              <button
                type="button"
                onClick={() => navigate("/office/issues/RD-SAN-0136")}
                className="rounded border border-outline-variant bg-surface-container-lowest px-4 py-2 font-label text-label-md text-on-surface hover:bg-surface-container-low"
              >
                View Details
              </button>
            </div>
          </article>

          {/* Card 2 */}
          <article className="rounded-lg border border-outline-variant bg-surface-container-lowest p-4 sm:p-gutter-xl flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-lg lg:gap-gutter-xl">
            <div className="flex flex-col gap-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-mono-md text-primary">RD-SAN-0130</span>
                <span className="font-title text-title-lg text-on-surface">
                  • Culvert Slab Repair
                </span>
                <span className="rounded-full bg-warning-container px-2.5 py-0.5 font-label text-label-sm text-on-warning-container">
                  BLOCKED_DEPENDENCY
                </span>
                <span className="rounded-full bg-error-container px-2.5 py-0.5 font-label text-label-sm text-on-error-container tabular-nums">
                  No Response • Escalated in 6h
                </span>
              </div>
              <p className="font-body text-body-md text-on-surface-variant">
                Waiting on:{" "}
                <span className="font-label text-label-md text-on-surface">
                  PWD Division (PWD_SAN_DIV)
                </span>{" "}
                • Linked Ticket:{" "}
                <span className="font-mono text-mono-sm text-on-surface">DEP-PWD-0130</span> •
                Reason: Structural clearance required • Paused 1d 4h
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                className="rounded bg-warning px-4 py-2 font-label text-label-md text-on-warning hover:opacity-95"
              >
                Ping Office
              </button>
              <button
                type="button"
                className="rounded border border-error bg-surface-container-lowest px-4 py-2 font-label text-label-md text-error hover:bg-error-container/30"
              >
                Escalate to Dept Head
              </button>
            </div>
          </article>
        </section>
      </main>
    </OfficeStitchLayout>
  );
};
