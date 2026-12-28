import React, { useState } from "react";
import { DeptStitchLayout } from "./DeptStitchLayout";

type SettingsTab = "profile" | "sla" | "notifications" | "security";

export const DeptSettingsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<SettingsTab>("profile");
  const [enforceDomain, setEnforceDomain] = useState(true);
  const [requireOtp, setRequireOtp] = useState(true);
  const [autoEscalate, setAutoEscalate] = useState(true);
  const [savedToast, setSavedToast] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 3000);
  };

  return (
    <DeptStitchLayout
      activeNav="settings"
      breadcrumbParent="Department"
      breadcrumbCurrent="Settings"
      districtPill="Maharashtra • Sangli District"
      searchPlaceholder="Search offices, policies..."
      showFooter
    >
      <main className="flex-1 bg-background p-4 sm:p-space-lg min-w-0">
        <div className="max-w-[960px] mx-auto">
          {/* Horizontal Underline Tabs */}
          <div className="border-b border-outline-variant/60 mb-6 overflow-x-auto">
            <nav aria-label="Settings Tabs" className="flex items-center gap-6">
              {(
                [
                  ["profile", "Profile & Jurisdiction"],
                  ["sla", "SLA Policies"],
                  ["notifications", "Notifications"],
                  ["security", "Security & Audit"],
                ] as Array<[SettingsTab, string]>
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  className={`pb-3 border-b-2 font-label-lg text-label-lg whitespace-nowrap transition-colors ${
                    activeTab === key
                      ? "border-primary-container text-primary-container"
                      : "border-transparent text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  {label}
                </button>
              ))}
            </nav>
          </div>

          {/* Centered White Form Card */}
          <section className="max-w-[680px] mx-auto bg-surface-container-lowest border border-outline-variant/70 rounded-xl p-5 sm:p-7">
            <form className="space-y-6" onSubmit={handleSave}>
              <div className="flex items-start gap-3 px-4 py-3 rounded-lg bg-primary-fixed/40 border border-primary-fixed-dim/50">
                <span className="material-symbols-outlined text-[18px] text-primary-container mt-0.5 shrink-0">
                  info
                </span>
                <p className="font-body-sm text-body-sm text-on-primary-fixed-variant">
                  Changes to domain &amp; OTP policies apply to all 14 offices under this
                  department.
                </p>
              </div>

              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-primary-fixed text-on-primary-fixed-variant font-headline-sm text-headline-sm flex items-center justify-center shrink-0">
                  RD
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    className="px-3.5 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface font-label-lg text-label-lg hover:bg-surface-container-low transition-colors"
                  >
                    Change photo
                  </button>
                  <span className="font-body-sm text-body-sm text-on-surface-variant">
                    JPG or PNG. Max 2MB.
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="firstName"
                    className="block font-label-md text-label-md text-on-surface-variant mb-1.5"
                  >
                    First Name
                  </label>
                  <input
                    id="firstName"
                    type="text"
                    defaultValue="Rajesh"
                    className="w-full px-3 py-2 bg-surface-container-lowest border border-outline-variant/80 rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed transition-all"
                  />
                </div>
                <div>
                  <label
                    htmlFor="lastName"
                    className="block font-label-md text-label-md text-on-surface-variant mb-1.5"
                  >
                    Last Name
                  </label>
                  <input
                    id="lastName"
                    type="text"
                    defaultValue="Deshmukh"
                    className="w-full px-3 py-2 bg-surface-container-lowest border border-outline-variant/80 rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed transition-all"
                  />
                </div>
                <div>
                  <label
                    htmlFor="designation"
                    className="block font-label-md text-label-md text-on-surface-variant mb-1.5"
                  >
                    Designation
                  </label>
                  <input
                    id="designation"
                    type="text"
                    defaultValue="Superintending Engineer / Dept Head"
                    className="w-full px-3 py-2 bg-surface-container-lowest border border-outline-variant/80 rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed transition-all"
                  />
                </div>
                <div>
                  <label
                    htmlFor="empId"
                    className="block font-label-md text-label-md text-on-surface-variant mb-1.5"
                  >
                    AIS / Emp ID
                  </label>
                  <input
                    id="empId"
                    type="text"
                    readOnly
                    defaultValue="MH-AIS-2016-0192"
                    className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant/60 rounded-lg font-label-mono text-label-mono text-on-surface focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="officialEmail"
                      className="block font-label-md text-label-md text-on-surface-variant"
                    >
                      Official Email
                    </label>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-tertiary-fixed/50 text-tertiary font-label-md text-label-md">
                      <span
                        className="material-symbols-outlined text-[13px]"
                        style={{ fontVariationSettings: "'FILL' 1" }}
                      >
                        verified
                      </span>
                      Verified
                    </span>
                  </div>
                  <input
                    id="officialEmail"
                    type="email"
                    defaultValue="rajesh.deshmukh@gov.in"
                    className="w-full px-3 py-2 bg-surface-container-lowest border border-outline-variant/80 rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed transition-all"
                  />
                </div>
                <div>
                  <label
                    htmlFor="mobile"
                    className="block font-label-md text-label-md text-on-surface-variant mb-1.5"
                  >
                    Mobile
                  </label>
                  <input
                    id="mobile"
                    type="tel"
                    defaultValue="+91 98230 11220"
                    className="w-full px-3 py-2 bg-surface-container-lowest border border-outline-variant/80 rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed transition-all"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="state"
                      className="block font-label-md text-label-md text-on-surface-variant mb-1.5"
                    >
                      State
                    </label>
                    <select
                      id="state"
                      defaultValue="Maharashtra"
                      className="w-full px-3 py-2 bg-surface-container-lowest border border-outline-variant/80 rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed transition-all"
                    >
                      <option>Maharashtra</option>
                      <option>Karnataka</option>
                      <option>Gujarat</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="district"
                      className="block font-label-md text-label-md text-on-surface-variant mb-1.5"
                    >
                      District
                    </label>
                    <select
                      id="district"
                      defaultValue="Sangli"
                      className="w-full px-3 py-2 bg-surface-container-lowest border border-outline-variant/80 rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed transition-all"
                    >
                      <option>Sangli</option>
                      <option>Pune</option>
                      <option>Kolhapur</option>
                      <option>Satara</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="departmentName"
                    className="block font-label-md text-label-md text-on-surface-variant mb-1.5"
                  >
                    Department Name
                  </label>
                  <input
                    id="departmentName"
                    type="text"
                    defaultValue="Public Works & Rural Roads"
                    className="w-full px-3 py-2 bg-surface-container-lowest border border-outline-variant/80 rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed transition-all"
                  />
                </div>
              </div>

              <hr className="border-outline-variant/60" />

              {/* Security Toggles */}
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-label-lg text-label-lg text-on-surface">
                      Enforce .gov.in/.nic.in
                    </p>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">
                      Restrict department portal access to verified government domains.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={enforceDomain}
                    onClick={() => setEnforceDomain((v) => !v)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-primary-fixed ${
                      enforceDomain ? "bg-primary-container" : "bg-outline-variant"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-on-primary shadow-sm ring-0 transition duration-150 mt-0.5 ml-0.5 ${
                        enforceDomain ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-label-lg text-label-lg text-on-surface">
                      Require OTP on first login
                    </p>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">
                      Mandate mobile OTP verification for newly onboarded office heads.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={requireOtp}
                    onClick={() => setRequireOtp((v) => !v)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-primary-fixed ${
                      requireOtp ? "bg-primary-container" : "bg-outline-variant"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-on-primary shadow-sm ring-0 transition duration-150 mt-0.5 ml-0.5 ${
                        requireOtp ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-label-lg text-label-lg text-on-surface">
                      Auto-escalate overdue &gt;24h
                    </p>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">
                      Automatically route SLA-breached grievances to the Department Head.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={autoEscalate}
                    onClick={() => setAutoEscalate((v) => !v)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-primary-fixed ${
                      autoEscalate ? "bg-primary-container" : "bg-outline-variant"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-on-primary shadow-sm ring-0 transition duration-150 mt-0.5 ml-0.5 ${
                        autoEscalate ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              </div>

              <div className="pt-2 flex items-center gap-4">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-primary-container text-on-primary font-label-lg text-label-lg hover:bg-primary transition-colors"
                >
                  Save Changes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEnforceDomain(true);
                    setRequireOtp(true);
                    setAutoEscalate(true);
                  }}
                  className="px-2 py-2 font-label-lg text-label-lg text-on-surface-variant hover:text-on-surface transition-colors"
                >
                  Discard
                </button>
              </div>
            </form>
          </section>
        </div>
      </main>

      {savedToast && (
        <div className="fixed bottom-6 right-6 flex items-center gap-2.5 px-4 py-3 rounded-lg bg-on-surface text-inverse-on-surface font-body-sm text-body-sm shadow-lg z-50">
          <span
            className="material-symbols-outlined text-[18px] text-tertiary-fixed-dim"
            style={{ fontVariationSettings: "'FILL' 1" }}
          >
            check_circle
          </span>
          <span>Department profile &amp; jurisdiction settings saved.</span>
        </div>
      )}
    </DeptStitchLayout>
  );
};
