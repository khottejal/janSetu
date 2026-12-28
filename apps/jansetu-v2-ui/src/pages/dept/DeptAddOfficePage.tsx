import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { DeptStitchLayout } from "./DeptStitchLayout";

const ALL_CATEGORIES = [
  { id: "potholes", label: "Potholes & Road Patching", short: "Potholes" },
  { id: "drainage", label: "Drainage & Culvert Blockage", short: "Drainage & Culverts" },
  { id: "road-surface", label: "Road Surface / Resurfacing", short: "Road Surface" },
  { id: "streetlights", label: "Streetlight & Pole Maintenance", short: "Streetlights" },
  { id: "water", label: "Water Pipeline Leakage", short: "Water Pipeline" },
  { id: "footpath", label: "Footpath & Sidewalk Repair", short: "Footpath Repair" },
  { id: "sanitation", label: "Illegal Dumping / Sanitation", short: "Sanitation" },
  { id: "signage", label: "Traffic Signage & Speed Breakers", short: "Traffic Signage" },
];

export const DeptAddOfficePage: React.FC = () => {
  const navigate = useNavigate();
  const [areaType, setAreaType] = useState<"Urban" | "Rural" | "Both">("Both");
  const [villages, setVillages] = useState<string[]>([
    "Budhagaon",
    "Kupwad",
    "Miraj Rural",
    "Bamni",
  ]);
  const [villageInput, setVillageInput] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([
    "potholes",
    "drainage",
    "road-surface",
    "streetlights",
  ]);
  const [popoverOpen, setPopoverOpen] = useState(true);
  const [issueQuery, setIssueQuery] = useState("");
  const [otpSent, setOtpSent] = useState(false);

  const handleAddVillage = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && villageInput.trim()) {
      e.preventDefault();
      const val = villageInput.trim();
      if (!villages.includes(val)) {
        setVillages((prev) => [...prev, val]);
      }
      setVillageInput("");
    }
  };

  const toggleCategory = (id: string) => {
    setSelectedCategories((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const filteredCategories = ALL_CATEGORIES.filter((c) =>
    c.label.toLowerCase().includes(issueQuery.toLowerCase())
  );

  return (
    <DeptStitchLayout
      activeNav="add-office"
      breadcrumbParent="Offices & Heads"
      breadcrumbParentTo="/dept/offices"
      breadcrumbCurrent="Add New Office"
      districtPill="Maharashtra • Sangli District"
      searchPlaceholder="Search offices, heads, IDs..."
    >
      <main className="flex-1 px-4 sm:px-6 py-6 sm:py-8 min-w-0">
        <div className="max-w-[920px] mx-auto flex flex-col gap-5">
          {/* Page Header & Step Bar */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="font-headline-md text-headline-md text-on-surface">
                  Add New Office &amp; Issue Scope
                </h1>
                <p className="font-body-md text-body-md text-on-surface-variant mt-0.5">
                  Configure department jurisdiction, issue categories, and onboard the Office Head.
                </p>
              </div>
            </div>

            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl px-4 sm:px-5 py-3 flex items-center justify-between gap-2 overflow-x-auto">
              <div className="flex items-center gap-2 shrink-0">
                <span className="w-6 h-6 rounded-full bg-primary-container text-on-primary flex items-center justify-center font-label-md text-label-md">
                  1
                </span>
                <span className="font-label-lg text-label-lg text-on-surface">
                  1. Office Details
                </span>
              </div>
              <div className="h-px flex-1 bg-primary-container/40 min-w-[24px]" />
              <div className="flex items-center gap-2 shrink-0">
                <span className="w-6 h-6 rounded-full bg-primary-container text-on-primary flex items-center justify-center font-label-md text-label-md">
                  2
                </span>
                <span className="font-label-lg text-label-lg text-primary-container font-semibold">
                  2. Issue Categories
                </span>
              </div>
              <div className="h-px flex-1 bg-outline-variant min-w-[24px]" />
              <div className="flex items-center gap-2 shrink-0">
                <span className="w-6 h-6 rounded-full bg-surface-container-high text-on-surface-variant flex items-center justify-center font-label-md text-label-md">
                  3
                </span>
                <span className="font-label-lg text-label-lg text-on-surface-variant">
                  3. Office Head Details
                </span>
              </div>
              <div className="h-px flex-1 bg-outline-variant min-w-[24px]" />
              <div className="flex items-center gap-2 shrink-0">
                <span className="w-6 h-6 rounded-full bg-surface-container-high text-on-surface-variant flex items-center justify-center font-label-md text-label-md">
                  4
                </span>
                <span className="font-label-lg text-label-lg text-on-surface-variant">
                  4. Send Invite
                </span>
              </div>
            </div>
          </div>

          {/* Card 1: Department / Office Details */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6">
            <h2 className="font-headline-sm text-headline-sm text-on-surface mb-4">
              1. Department / Office Details
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-label-lg text-label-lg text-on-surface mb-1.5">
                  State
                </label>
                <select
                  defaultValue="Maharashtra"
                  className="w-full px-3 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed"
                >
                  <option>Maharashtra</option>
                  <option>Karnataka</option>
                  <option>Gujarat</option>
                </select>
              </div>
              <div>
                <label className="block font-label-lg text-label-lg text-on-surface mb-1.5">
                  District
                </label>
                <select
                  defaultValue="Sangli"
                  className="w-full px-3 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed"
                >
                  <option>Sangli</option>
                  <option>Kolhapur</option>
                  <option>Satara</option>
                  <option>Pune</option>
                </select>
              </div>
              <div>
                <label className="block font-label-lg text-label-lg text-on-surface mb-1.5">
                  Department Name
                </label>
                <input
                  type="text"
                  defaultValue="Public Works & Rural Roads"
                  className="w-full px-3 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed"
                />
              </div>
              <div>
                <label className="block font-label-lg text-label-lg text-on-surface mb-1.5">
                  Area Type
                </label>
                <div className="grid grid-cols-3 p-1 bg-surface-container-low border border-outline-variant rounded-lg">
                  {(["Urban", "Rural", "Both"] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setAreaType(type)}
                      className={`py-1.5 rounded-md font-label-lg text-label-lg transition-colors ${
                        areaType === type
                          ? "bg-primary-container text-on-primary"
                          : "text-on-surface-variant hover:text-on-surface"
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>
              <div className="md:col-span-2">
                <label className="block font-label-lg text-label-lg text-on-surface mb-1.5">
                  Villages / Jurisdiction
                </label>
                <div className="flex flex-wrap items-center gap-2 px-3 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg focus-within:border-primary-container focus-within:ring-2 focus-within:ring-primary-fixed">
                  {villages.map((v) => (
                    <span
                      key={v}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary-container text-on-secondary-fixed font-label-md text-label-md"
                    >
                      {v}
                      <button
                        type="button"
                        onClick={() => setVillages((prev) => prev.filter((item) => item !== v))}
                        className="hover:text-error leading-none"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                  <input
                    type="text"
                    value={villageInput}
                    onChange={(e) => setVillageInput(e.target.value)}
                    onKeyDown={handleAddVillage}
                    placeholder="+ Add village..."
                    className="flex-1 min-w-[140px] border-0 p-0 bg-transparent font-body-md text-body-md text-on-surface placeholder:text-outline focus:ring-0 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Card 2: Issue Categories Handled by This Office */}
          <section className="bg-surface-container-lowest border border-primary-container ring-4 ring-primary-fixed/60 rounded-xl p-5 sm:p-6 relative">
            <h2 className="font-headline-sm text-headline-sm text-on-surface mb-4">
              2. Issue Categories Handled by This Office
            </h2>

            <div
              onClick={() => setPopoverOpen((v) => !v)}
              className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-surface-container-lowest border border-primary-container rounded-lg cursor-pointer"
            >
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span className="px-2 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed-variant font-label-md text-label-md shrink-0 tabular-nums">
                  {selectedCategories.length} selected
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {selectedCategories.map((id) => {
                    const cat = ALL_CATEGORIES.find((c) => c.id === id);
                    if (!cat) return null;
                    return (
                      <span
                        key={id}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary-fixed/50 text-on-primary-fixed-variant font-label-md text-label-md"
                      >
                        {cat.short}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleCategory(id);
                          }}
                          className="hover:text-error leading-none"
                        >
                          ×
                        </button>
                      </span>
                    );
                  })}
                </div>
              </div>
              <span className="material-symbols-outlined text-on-surface-variant shrink-0">
                {popoverOpen ? "expand_less" : "expand_more"}
              </span>
            </div>

            {popoverOpen && (
              <div className="mt-2 bg-surface-container-lowest border border-outline-variant rounded-xl shadow-[0_12px_32px_-4px_rgba(15,23,42,0.08),0_4px_12px_-2px_rgba(15,23,42,0.04)] overflow-hidden">
                <div className="p-3 border-b border-outline-variant space-y-2.5">
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[18px]">
                      search
                    </span>
                    <input
                      type="text"
                      value={issueQuery}
                      onChange={(e) => setIssueQuery(e.target.value)}
                      placeholder="Search issue categories..."
                      className="w-full pl-9 pr-3 py-1.5 bg-surface-container-low border border-outline-variant rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed"
                    />
                  </div>
                  <div className="flex items-center justify-between px-1">
                    <span className="font-label-md text-label-md text-on-surface-variant">
                      Available Categories (8)
                    </span>
                    <div className="flex items-center gap-3 font-label-md text-label-md">
                      <button
                        type="button"
                        onClick={() => setSelectedCategories(ALL_CATEGORIES.map((c) => c.id))}
                        className="text-primary-container hover:underline"
                      >
                        Select all
                      </button>
                      <span className="text-outline-variant">|</span>
                      <button
                        type="button"
                        onClick={() => setSelectedCategories([])}
                        className="text-on-surface-variant hover:text-on-surface"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                </div>

                <div className="max-h-64 overflow-y-auto divide-y divide-surface-container">
                  {filteredCategories.map((cat) => (
                    <label
                      key={cat.id}
                      className="flex items-center gap-3 px-4 py-2.5 hover:bg-surface-container-low cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedCategories.includes(cat.id)}
                        onChange={() => toggleCategory(cat.id)}
                        className="w-4 h-4 rounded border-outline-variant text-primary-container focus:ring-primary-fixed"
                      />
                      <span className="font-body-md text-body-md text-on-surface">{cat.label}</span>
                    </label>
                  ))}
                </div>

                <div className="p-3 bg-surface-container-low border-t border-outline-variant">
                  <button
                    type="button"
                    onClick={() => setPopoverOpen(false)}
                    className="w-full py-2 px-4 rounded-lg bg-primary-container text-on-primary font-label-lg text-label-lg hover:bg-primary transition-colors"
                  >
                    Apply Selection
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Card 3: Office Head Details */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6">
            <h2 className="font-headline-sm text-headline-sm text-on-surface mb-4">
              3. Office Head Details
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-label-lg text-label-lg text-on-surface mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  defaultValue="Pravin Shinde"
                  className="w-full px-3 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed"
                />
              </div>
              <div>
                <label className="block font-label-lg text-label-lg text-on-surface mb-1.5">
                  Designation
                </label>
                <input
                  type="text"
                  defaultValue="Block Development Officer (BDO)"
                  className="w-full px-3 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed"
                />
              </div>
              <div>
                <label className="block font-label-lg text-label-lg text-on-surface mb-1.5">
                  Government Employee / AIS ID
                </label>
                <input
                  type="text"
                  defaultValue="MH-IAS-2019-0428"
                  className="w-full px-3 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg font-label-mono text-label-mono text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed"
                />
              </div>
              <div>
                <label className="block font-label-lg text-label-lg text-on-surface mb-1.5">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  defaultValue="+91 98220 45123"
                  className="w-full px-3 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block font-label-lg text-label-lg text-on-surface mb-1.5">
                  Official Email
                </label>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <input
                    type="email"
                    defaultValue="pravin.shinde@gov.in"
                    className="flex-1 min-w-0 px-3 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setOtpSent(true);
                      window.setTimeout(() => setOtpSent(false), 2500);
                    }}
                    className={`px-4 py-2 rounded-lg text-on-primary font-label-lg text-label-lg transition-colors shrink-0 ${
                      otpSent ? "bg-tertiary" : "bg-primary-container hover:bg-primary"
                    }`}
                  >
                    {otpSent ? "OTP Sent" : "Send OTP"}
                  </button>
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-1.5">
                  Must end in .gov.in or .nic.in
                </p>
              </div>
            </div>
          </section>

          {/* Info Banner */}
          <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-primary-fixed/40 border border-primary-fixed-dim text-on-primary-fixed-variant">
            <span
              className="material-symbols-outlined shrink-0"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              info
            </span>
            <p className="font-body-md text-body-md">
              Ward allocation and Field JE onboarding will be completed by the Office Head upon
              first login.
            </p>
          </div>

          {/* Footer Bar */}
          <div className="flex flex-wrap items-center justify-end gap-3 pt-2 pb-6">
            <button
              type="button"
              onClick={() => navigate("/dept/offices")}
              className="px-5 py-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface font-label-lg text-label-lg hover:bg-surface-container-low transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => navigate("/dept/offices/RD_SAN_MIR")}
              className="px-5 py-2.5 rounded-lg bg-primary-container text-on-primary font-label-lg text-label-lg hover:bg-primary transition-colors flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">send</span>
              <span>Create Office &amp; Send Invite</span>
            </button>
          </div>
        </div>
      </main>
    </DeptStitchLayout>
  );
};
