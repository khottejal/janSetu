import React, { useState } from "react";
import { Link } from "react-router-dom";
import { DeptStitchLayout } from "./DeptStitchLayout";

type AreaFilter = "all" | "Urban" | "Rural" | "Both";

const OFFICES = [
  {
    code: "RD_SAN_MIR",
    name: "Miraj Block",
    type: "Both" as const,
    head: "Pravin Shinde",
    subtitle: "Pravin Shinde • 18 Villages",
    villages: "18",
    categories: "4",
    sla: "92.6%",
    slaTone: "text-tertiary",
    badgeCls: "bg-on-surface text-surface-container-lowest",
    pinCls: "bg-on-surface",
    top: "46%",
    left: "49%",
  },
  {
    code: "RD_SAN_HQ",
    name: "Sangli City HQ",
    type: "Urban" as const,
    head: "Sneha Kulkarni",
    subtitle: "Sneha Kulkarni • 14 Wards",
    villages: "14",
    categories: "6",
    sla: "96.2%",
    slaTone: "text-tertiary",
    badgeCls: "bg-primary-fixed text-primary-container",
    pinCls: "bg-primary-container",
    top: "38%",
    left: "38%",
  },
  {
    code: "RD_SAN_ISL",
    name: "Islampur",
    type: "Rural" as const,
    head: "Amol Patil",
    subtitle: "Amol Patil • 26 Villages",
    villages: "26",
    categories: "5",
    sla: "94.1%",
    slaTone: "text-tertiary",
    badgeCls: "bg-secondary-container text-on-secondary-container",
    pinCls: "bg-secondary",
    top: "31%",
    left: "29%",
  },
  {
    code: "RD_SAN_VIT",
    name: "Vita",
    type: "Rural" as const,
    head: "Vikram Mane",
    subtitle: "Vikram Mane • 22 Villages",
    villages: "22",
    categories: "4",
    sla: "89.8%",
    slaTone: "text-on-surface",
    badgeCls: "bg-secondary-container text-on-secondary-container",
    pinCls: "bg-secondary",
    top: "28%",
    left: "56%",
  },
  {
    code: "RD_SAN_KUP",
    name: "Kupwad",
    type: "Urban" as const,
    head: "Meera Joshi",
    subtitle: "Meera Joshi • 12 Wards",
    villages: "12",
    categories: "5",
    sla: "95.0%",
    slaTone: "text-tertiary",
    badgeCls: "bg-primary-fixed text-primary-container",
    pinCls: "bg-primary-container",
    top: "55%",
    left: "30%",
  },
  {
    code: "RD_SAN_TAS",
    name: "Tasgaon",
    type: "Rural" as const,
    head: "Rohan Sawant",
    subtitle: "Rohan Sawant • 24 Villages",
    villages: "24",
    categories: "4",
    sla: "91.4%",
    slaTone: "text-tertiary",
    badgeCls: "bg-secondary-container text-on-secondary-container",
    pinCls: "bg-secondary",
    top: "62%",
    left: "58%",
  },
  {
    code: "RD_SAN_JAT",
    name: "Jat",
    type: "Both" as const,
    head: "Nitin Chavan",
    subtitle: "Nitin Chavan • 31 Villages",
    villages: "31",
    categories: "3",
    sla: "84.2%",
    slaTone: "text-error",
    badgeCls: "bg-on-surface text-surface-container-lowest",
    pinCls: "bg-on-surface",
    top: "44%",
    left: "71%",
  },
];

export const DeptTerritoryMapPage: React.FC = () => {
  const [filter, setFilter] = useState<AreaFilter>("all");
  const [selectedCode, setSelectedCode] = useState<string>("RD_SAN_MIR");

  const visibleOffices =
    filter === "all" ? OFFICES : OFFICES.filter((office) => office.type === filter);
  const selectedOffice = OFFICES.find((o) => o.code === selectedCode) ?? OFFICES[0];

  return (
    <DeptStitchLayout
      activeNav="map"
      breadcrumbParent="Department"
      breadcrumbCurrent="Territory Coverage Map"
      districtPill="Maharashtra • Sangli District"
      searchPlaceholder="Search offices, heads, IDs..."
      fullHeight
    >
      <main className="flex-1 p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-0 bg-background lg:overflow-hidden">
        {/* Map Column (8 cols) */}
        <section className="lg:col-span-8 relative rounded-xl border border-outline-variant bg-surface-container-lowest overflow-hidden min-h-[420px] lg:min-h-0">
          <img
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuA3Fzf_1IVz-RrXDefyqUxGi-z4JtQ3ZsAySO1fPjkU6VgL9bZ0Z1BJTbj3upWYbUIecK9qQIPGl845QaZ2lds9IkO28cr8OZ3jp18BYAuQj3aVUGXXuT8VEsqPTortHX159XI2poaFaS31MjEgYMpcwas48tjBMTVdpn7bAH5sxsAuGiZo6V2eaEx0v4H919UIlDbJHlxmldbn_fyB1zlryK1o1cHMmESmO0xFOlLzaGwbDm2iK9bc_zUIyx2_vw"
            alt="Cartographic map of Sangli District, Maharashtra"
            className="w-full h-full object-cover opacity-90"
          />

          <svg
            className="absolute inset-0 w-full h-full pointer-events-none"
            fill="none"
            viewBox="0 0 900 700"
          >
            <path
              d="M160 190 L310 120 L520 140 L710 210 L760 390 L640 560 L410 590 L210 490 L130 330 Z"
              fill="#dbe1ff"
              fillOpacity="0.14"
              stroke="#2563eb"
              strokeDasharray="6 4"
              strokeWidth="2"
            />
            <path
              d="M140 310 Q 340 280, 480 350 T 740 320"
              fill="none"
              stroke="#94a3b8"
              strokeOpacity="0.45"
              strokeWidth="1.5"
            />
          </svg>

          {/* Filter Pills */}
          <div className="absolute top-3 left-3 sm:top-4 sm:left-4 flex flex-wrap items-center gap-1 sm:gap-2 bg-surface-container-lowest/95 backdrop-blur-sm p-1.5 rounded-full border border-outline-variant shadow-[0_4px_20px_-2px_rgba(15,23,42,0.08),0_1px_4px_-1px_rgba(15,23,42,0.04)] max-w-[calc(100%-1.5rem)]">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={`px-2.5 sm:px-3 py-1 rounded-full font-label-md text-label-md transition-colors ${
                filter === "all"
                  ? "bg-on-surface text-surface-container-lowest"
                  : "text-on-surface-variant hover:bg-surface-container-low"
              }`}
            >
              All (14)
            </button>
            <button
              type="button"
              onClick={() => setFilter("Urban")}
              className={`px-2.5 sm:px-3 py-1 rounded-full font-label-md text-label-md flex items-center gap-1.5 transition-colors ${
                filter === "Urban"
                  ? "bg-on-surface text-surface-container-lowest"
                  : "text-on-surface-variant hover:bg-surface-container-low"
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-primary-container" />
              Urban (4)
            </button>
            <button
              type="button"
              onClick={() => setFilter("Rural")}
              className={`px-2.5 sm:px-3 py-1 rounded-full font-label-md text-label-md flex items-center gap-1.5 transition-colors ${
                filter === "Rural"
                  ? "bg-on-surface text-surface-container-lowest"
                  : "text-on-surface-variant hover:bg-surface-container-low"
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-secondary" />
              Rural (7)
            </button>
            <button
              type="button"
              onClick={() => setFilter("Both")}
              className={`px-2.5 sm:px-3 py-1 rounded-full font-label-md text-label-md flex items-center gap-1.5 transition-colors ${
                filter === "Both"
                  ? "bg-on-surface text-surface-container-lowest"
                  : "text-on-surface-variant hover:bg-surface-container-low"
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-on-surface" />
              Both (3)
            </button>
          </div>

          {/* Pins */}
          {visibleOffices.map((office) => {
            const isSelected = office.code === selectedOffice.code;
            return (
              <button
                key={office.code}
                type="button"
                onClick={() => setSelectedCode(office.code)}
                style={{ top: office.top, left: office.left }}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group"
              >
                <span
                  className={`rounded-full border-2 border-surface-container-lowest shadow-[0_4px_20px_-2px_rgba(15,23,42,0.08)] ${
                    office.pinCls
                  } ${
                    isSelected
                      ? "w-5 h-5 ring-4 ring-primary-fixed"
                      : office.code === "RD_SAN_HQ"
                      ? "w-4 h-4"
                      : "w-3.5 h-3.5"
                  }`}
                />
                {!isSelected && (
                  <span className="mt-1 px-1.5 py-0.5 rounded bg-surface-container-lowest/90 border border-outline-variant font-label-mono text-label-mono text-on-surface-variant shadow-sm hidden sm:inline">
                    {office.name === "Sangli City HQ" ? "Sangli HQ" : office.name}
                  </span>
                )}
              </button>
            );
          })}

          {/* Floating Detail Card */}
          <div className="absolute bottom-3 left-3 right-14 sm:right-auto sm:bottom-auto sm:top-[22%] sm:left-[52%] sm:w-72 bg-surface-container-lowest rounded-xl border border-outline-variant p-4 shadow-[0_4px_20px_-2px_rgba(15,23,42,0.08),0_1px_4px_-1px_rgba(15,23,42,0.04)] z-10">
            <div className="flex items-start justify-between gap-2 mb-3">
              <div className="min-w-0">
                <div className="font-label-mono text-label-mono text-primary-container truncate">
                  {selectedOffice.code} • {selectedOffice.name}
                </div>
                <div className="font-headline-sm text-headline-sm text-on-surface mt-0.5">
                  {selectedOffice.head}
                </div>
                <div className="font-body-sm text-body-sm text-on-surface-variant">
                  Office Head
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-on-surface text-surface-container-lowest font-label-md text-label-md shrink-0">
                {selectedOffice.type}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 py-2.5 border-y border-outline-variant mb-3">
              <div>
                <div className="font-label-md text-label-md text-on-surface-variant">Villages</div>
                <div className="font-label-lg text-label-lg text-on-surface font-semibold tabular-nums">
                  {selectedOffice.villages}
                </div>
              </div>
              <div>
                <div className="font-label-md text-label-md text-on-surface-variant">Categories</div>
                <div className="font-label-lg text-label-lg text-on-surface font-semibold tabular-nums">
                  {selectedOffice.categories}
                </div>
              </div>
              <div>
                <div className="font-label-md text-label-md text-on-surface-variant">SLA</div>
                <div
                  className={`font-label-lg text-label-lg font-semibold tabular-nums ${selectedOffice.slaTone}`}
                >
                  {selectedOffice.sla}
                </div>
              </div>
            </div>
            <Link
              to={`/dept/offices/${selectedOffice.code}`}
              className="inline-flex items-center gap-1 font-label-lg text-label-lg text-primary-container hover:text-primary transition-colors"
            >
              <span>View Office</span>
              <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            </Link>
          </div>

          {/* Map Controls */}
          <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 flex flex-col gap-1 bg-surface-container-lowest border border-outline-variant rounded-lg p-1 shadow-[0_4px_20px_-2px_rgba(15,23,42,0.08)]">
            <button
              type="button"
              aria-label="Zoom in"
              className="p-1.5 rounded hover:bg-surface-container-low text-on-surface-variant"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
            </button>
            <button
              type="button"
              aria-label="Zoom out"
              className="p-1.5 rounded hover:bg-surface-container-low text-on-surface-variant"
            >
              <span className="material-symbols-outlined text-[18px]">remove</span>
            </button>
            <button
              type="button"
              aria-label="Center map"
              className="p-1.5 rounded hover:bg-surface-container-low text-on-surface-variant border-t border-outline-variant"
            >
              <span className="material-symbols-outlined text-[18px]">my_location</span>
            </button>
          </div>
        </section>

        {/* Right Coverage Panel (4 cols) */}
        <aside className="lg:col-span-4 bg-surface-container-lowest rounded-xl border border-outline-variant flex flex-col overflow-hidden min-h-0">
          <div className="p-5 border-b border-outline-variant shrink-0">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">
                Coverage Summary
              </h2>
              <span className="font-label-mono text-label-mono text-primary-container tabular-nums">
                95.4%
              </span>
            </div>
            <div className="font-body-md text-body-md text-on-surface-variant mb-2">
              <span className="font-semibold text-on-surface tabular-nums">248 / 260</span> Villages
              Assigned (95.4%)
            </div>
            <div className="w-full h-2 rounded-full bg-surface-container-high overflow-hidden mb-4">
              <div className="h-full bg-primary-container rounded-full" style={{ width: "95.4%" }} />
            </div>
            <div className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-error-container/50 border border-outline-variant">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px] text-error">warning</span>
                <span className="font-label-lg text-label-lg text-on-error-container">
                  12 Unassigned
                </span>
              </div>
              <Link
                to="/dept/offices/new"
                className="font-label-lg text-label-lg text-primary-container hover:text-primary transition-colors"
              >
                Assign →
              </Link>
            </div>
          </div>

          <div className="px-5 py-3 border-b border-outline-variant bg-surface-container-low flex items-center justify-between shrink-0">
            <span className="font-label-md text-label-md text-on-surface-variant">
              Active Offices (14)
            </span>
            <span className="font-label-md text-label-md text-on-surface-variant">SLA</span>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-outline-variant max-h-[420px] lg:max-h-none">
            {visibleOffices.map((office) => {
              const isSelected = office.code === selectedOffice.code;
              return (
                <button
                  key={office.code}
                  type="button"
                  onClick={() => setSelectedCode(office.code)}
                  className={`w-full text-left px-5 py-3.5 flex items-center justify-between gap-2 transition-colors ${
                    isSelected
                      ? "bg-primary-fixed/40 border-l-2 border-primary-container"
                      : "hover:bg-surface-container-low"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-label-lg text-label-lg text-on-surface font-semibold truncate">
                        {office.name}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full font-label-md text-label-md shrink-0 ${office.badgeCls}`}
                      >
                        {office.type}
                      </span>
                    </div>
                    <div className="font-body-sm text-body-sm text-on-surface-variant mt-0.5 truncate">
                      {office.subtitle}
                    </div>
                  </div>
                  <span
                    className={`font-label-mono text-label-mono font-semibold tabular-nums shrink-0 ${office.slaTone}`}
                  >
                    {office.sla}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>
      </main>
    </DeptStitchLayout>
  );
};
