import React from "react";
import { OfficeStitchLayout } from "./OfficeStitchLayout";

export const OfficeSettingsPage: React.FC = () => {
  return (
    <OfficeStitchLayout
      activeNav="settings"
      breadcrumbParent="Office Head"
      breadcrumbCurrent="Office Settings"
    >
      {/* Main Single-Column Layout */}
      <main className="p-gutter-xl grid grid-cols-12 gap-gutter-xl items-start">
        {/* Read-Only Card */}
        <section className="col-span-12 max-w-[840px] rounded-lg border border-outline-variant bg-surface-container-lowest p-4 sm:p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-outline-variant pb-gutter-md">
            <h1 className="font-title text-title-lg text-on-surface">
              Office Identity &amp; Territory (Managed by Dept Head)
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-secondary-container px-2.5 py-0.5 font-label text-label-sm text-on-secondary-container shrink-0">
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                lock
              </span>
              Locked
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div>
              <p className="font-label text-label-sm text-on-surface-variant">Office ID</p>
              <p className="font-mono text-mono-md text-on-surface">RD_SAN_MIR</p>
            </div>
            <div>
              <p className="font-label text-label-sm text-on-surface-variant">Department</p>
              <p className="font-body text-body-md text-on-surface">Roads &amp; Bridges (RD)</p>
            </div>
            <div className="sm:col-span-2">
              <p className="font-label text-label-sm text-on-surface-variant">Office Name</p>
              <p className="font-body text-body-md text-on-surface">
                Miraj Block Panchayat Samiti - Roads Cell
              </p>
            </div>
            <div>
              <p className="font-label text-label-sm text-on-surface-variant">State</p>
              <p className="font-body text-body-md text-on-surface">Maharashtra (MH)</p>
            </div>
            <div>
              <p className="font-label text-label-sm text-on-surface-variant">District</p>
              <p className="font-body text-body-md text-on-surface">Sangli (SAN)</p>
            </div>
            <div>
              <p className="font-label text-label-sm text-on-surface-variant">Area Type</p>
              <p className="font-body text-body-md text-on-surface">BOTH</p>
            </div>
            <div>
              <p className="font-label text-label-sm text-on-surface-variant">
                Parent Dept Head
              </p>
              <p className="font-body text-body-md text-on-surface">
                Chief Engineer (RD_SAN_HQ)
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <p className="font-label text-label-sm text-on-surface-variant">
              Villages / Cities Covered
            </p>
            <div className="flex flex-wrap gap-1.5">
              <span className="rounded-full bg-primary-container px-2.5 py-0.5 font-label text-label-sm text-on-primary-container">
                Miraj
              </span>
              <span className="rounded-full bg-primary-container px-2.5 py-0.5 font-label text-label-sm text-on-primary-container">
                Budhagaon CT
              </span>
              <span className="rounded-full bg-primary-container px-2.5 py-0.5 font-label text-label-sm text-on-primary-container">
                Kupwad
              </span>
              <span className="rounded-full bg-primary-container px-2.5 py-0.5 font-label text-label-sm text-on-primary-container">
                Wanlesswadi
              </span>
              <span className="rounded-full bg-primary-container px-2.5 py-0.5 font-label text-label-sm text-on-primary-container">
                Bedag
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <p className="font-label text-label-sm text-on-surface-variant">Issues Solved</p>
            <div className="flex flex-wrap gap-1.5">
              <span className="rounded-full bg-secondary-container px-2.5 py-0.5 font-label text-label-sm text-on-secondary-container">
                Potholes
              </span>
              <span className="rounded-full bg-secondary-container px-2.5 py-0.5 font-label text-label-sm text-on-secondary-container">
                Culverts
              </span>
              <span className="rounded-full bg-secondary-container px-2.5 py-0.5 font-label text-label-sm text-on-secondary-container">
                Road Resurfacing
              </span>
            </div>
          </div>
        </section>
      </main>
    </OfficeStitchLayout>
  );
};
