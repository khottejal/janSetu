import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { DeptStitchLayout } from "./DeptStitchLayout";

type TabKey = "all" | "verified" | "pending" | "invited";

export const DeptOfficesPage: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabKey>("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [verifiedOpen, setVerifiedOpen] = useState(true);
  const [pendingOpen, setPendingOpen] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const toggleRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const triggerToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  };

  const verifiedOffices = [
    {
      code: "RD_SAN_MIR",
      name: "Miraj Tehsil Office",
      area: "BOTH",
      areaCls: "bg-primary-fixed/60 text-on-primary-fixed-variant",
      category: "Potholes",
      extraCount: "+3",
      villages: 38,
      initials: "AK",
      avatarCls: "bg-secondary-container text-on-secondary-fixed",
      head: "Anil Kulkarni",
      aisId: "AIS_MH_8421",
    },
    {
      code: "RD_SAN_WAL",
      name: "Walwa Block Office",
      area: "RURAL",
      areaCls: "bg-tertiary-fixed/45 text-on-tertiary-fixed-variant",
      category: "Water Supply",
      extraCount: "+2",
      villages: 54,
      initials: "SP",
      avatarCls: "bg-primary-fixed text-on-primary-fixed-variant",
      head: "Sunita Patil",
      aisId: "AIS_MH_8422",
    },
    {
      code: "RD_SAN_KAV",
      name: "Kavathe Mahankal",
      area: "URBAN",
      areaCls: "bg-secondary-container text-on-secondary-fixed-variant",
      category: "Streetlights",
      extraCount: "+4",
      villages: 19,
      initials: "VM",
      avatarCls: "bg-tertiary-fixed/60 text-on-tertiary-fixed-variant",
      head: "Vikram More",
      aisId: "AIS_MH_8423",
    },
  ];

  const allVerifiedSelected = verifiedOffices.every((o) => selectedIds.includes(o.code));

  const subHeader = (
    <div className="bg-surface-container-lowest border-b border-outline-variant/60 px-4 sm:px-6 pt-3">
      <div className="flex items-center gap-4 sm:gap-6 border-b border-outline-variant/50 overflow-x-auto" role="tablist">
        {(
          [
            ["all", "All Offices (14)"],
            ["verified", "Verified (13)"],
            ["pending", "Pending OTP (1)"],
            ["invited", "Invited (0)"],
          ] as Array<[TabKey, string]>
        ).map(([key, label]) => {
          const active = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(key)}
              className={`pb-2.5 border-b-2 font-label-lg text-label-lg whitespace-nowrap transition-colors ${
                active
                  ? "border-primary-container text-primary-container"
                  : "border-transparent text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      <div className="py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-56">
            <span className="material-symbols-outlined text-[16px] text-outline absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
              search
            </span>
            <input
              type="text"
              placeholder="Filter directory..."
              className="w-full pl-8 pr-3 py-1.5 bg-surface-container-lowest border border-outline-variant/80 rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed"
            />
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary-fixed/50 text-on-primary-fixed-variant border border-primary-fixed-dim/60 font-label-md text-label-md">
            <span>State: Maharashtra</span>
            <button
              type="button"
              aria-label="Remove State filter"
              className="hover:text-on-primary-fixed flex items-center"
            >
              <span className="material-symbols-outlined" style={{ fontSize: "14px" }}>
                close
              </span>
            </button>
          </span>
          <button
            type="button"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container-lowest border border-outline-variant/80 text-on-surface-variant hover:bg-surface-container-low font-label-md text-label-md transition-colors"
          >
            <span>Area: All</span>
            <span className="material-symbols-outlined" style={{ fontSize: "15px" }}>
              expand_more
            </span>
          </button>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-container-lowest border border-outline-variant/80 text-on-surface-variant hover:bg-surface-container-low font-label-md text-label-md transition-colors"
          >
            <span className="material-symbols-outlined" style={{ fontSize: "15px" }}>
              tune
            </span>
            <span>Filters (1)</span>
          </button>
          <button
            type="button"
            className="px-2 py-1 font-label-md text-label-md text-primary-container hover:underline"
          >
            Clear all
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => triggerToast("Exported 14 offices to CSV")}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant/80 text-on-surface hover:bg-surface-container-low font-label-lg text-label-lg transition-colors whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[16px] text-on-surface-variant">
              download
            </span>
            <span>Export CSV</span>
          </button>
          <div className="inline-flex rounded-lg overflow-hidden">
            <Link
              to="/dept/offices/new"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-primary-container hover:bg-primary text-on-primary font-label-lg text-label-lg transition-colors whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[16px]">add</span>
              <span>Add New Office</span>
            </Link>
            <button
              type="button"
              aria-label="More add options"
              onClick={() => navigate("/dept/offices/new")}
              className="px-2 py-1.5 bg-primary-container hover:bg-primary text-on-primary border-l border-on-primary/20 transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">arrow_drop_down</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  const showVerified = activeTab === "all" || activeTab === "verified";
  const showPending = activeTab === "all" || activeTab === "pending";

  return (
    <DeptStitchLayout
      activeNav="offices"
      breadcrumbParent="Department"
      breadcrumbCurrent="Offices & Heads"
      districtPill="Maharashtra • Sangli District"
      searchPlaceholder="Search offices, codes, heads..."
      subHeader={subHeader}
      showFooter
    >
      <main className="p-4 sm:p-6 flex-1 space-y-5 min-w-0">
        <div className="bg-surface-container-lowest border border-outline-variant/70 rounded-xl overflow-hidden">
          {showVerified && (
            <>
              <div className="px-4 py-2.5 bg-surface-container-low/70 border-b border-outline-variant/60 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    aria-label="Collapse Verified group"
                    onClick={() => setVerifiedOpen((v) => !v)}
                    className="text-on-surface-variant hover:text-on-surface flex items-center"
                  >
                    <span
                      className={`material-symbols-outlined text-[16px] transition-transform ${
                        verifiedOpen ? "" : "-rotate-90"
                      }`}
                    >
                      expand_more
                    </span>
                  </button>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-tertiary-fixed/50 text-on-tertiary-fixed-variant font-label-md text-label-md">
                    <span className="w-1.5 h-1.5 rounded-full bg-tertiary" />
                    VERIFIED • 13
                  </span>
                </div>
                <span className="font-body-sm text-body-sm text-on-surface-variant hidden sm:inline">
                  Showing 3 of 13 verified offices
                </span>
              </div>

              {verifiedOpen && (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[920px] text-left border-collapse">
                    <thead>
                      <tr className="border-b border-outline-variant/60 bg-surface-container-lowest text-on-surface-variant font-label-md text-label-md uppercase tracking-wider">
                        <th className="w-10 px-4 py-2.5">
                          <input
                            type="checkbox"
                            aria-label="Select all verified offices"
                            checked={allVerifiedSelected}
                            onChange={(e) =>
                              setSelectedIds(
                                e.target.checked ? verifiedOffices.map((o) => o.code) : []
                              )
                            }
                            className="w-4 h-4 rounded border-outline-variant text-primary-container focus:ring-primary-fixed"
                          />
                        </th>
                        <th className="px-3 py-2.5 font-medium">Office Code</th>
                        <th className="px-3 py-2.5 font-medium">Office Name</th>
                        <th className="px-3 py-2.5 font-medium">Area Type</th>
                        <th className="px-3 py-2.5 font-medium">Issue Categories</th>
                        <th className="px-3 py-2.5 font-medium text-right">Villages</th>
                        <th className="px-3 py-2.5 font-medium">Office Head</th>
                        <th className="px-3 py-2.5 font-medium">AIS ID</th>
                        <th className="px-4 py-2.5 font-medium text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant/50">
                      {verifiedOffices.map((office) => {
                        const checked = selectedIds.includes(office.code);
                        return (
                          <tr
                            key={office.code}
                            className={`hover:bg-surface-container-low/60 transition-colors ${
                              checked ? "bg-primary-fixed/30" : ""
                            }`}
                          >
                            <td className="px-4 py-3">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleRow(office.code)}
                                aria-label={`Select ${office.name}`}
                                className="w-4 h-4 rounded border-outline-variant text-primary-container focus:ring-primary-fixed"
                              />
                            </td>
                            <td className="px-3 py-3 font-label-mono text-label-mono text-on-surface-variant">
                              {office.code}
                            </td>
                            <td className="px-3 py-3 font-label-lg text-label-lg text-on-surface">
                              {office.name}
                            </td>
                            <td className="px-3 py-3">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full font-label-md text-label-md ${office.areaCls}`}
                              >
                                {office.area}
                              </span>
                            </td>
                            <td className="px-3 py-3">
                              <div className="inline-flex items-center gap-1.5">
                                <span className="px-2 py-0.5 rounded-full bg-surface-container-low border border-outline-variant/70 font-label-md text-label-md text-on-surface-variant">
                                  {office.category}
                                </span>
                                <span className="px-1.5 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-label-md text-label-md">
                                  {office.extraCount}
                                </span>
                              </div>
                            </td>
                            <td className="px-3 py-3 text-right font-body-md text-body-md text-on-surface tabular-nums">
                              {office.villages}
                            </td>
                            <td className="px-3 py-3">
                              <div className="flex items-center gap-2.5">
                                <div
                                  className={`w-7 h-7 rounded-full font-label-md text-label-md flex items-center justify-center shrink-0 ${office.avatarCls}`}
                                >
                                  {office.initials}
                                </div>
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="font-label-lg text-label-lg text-on-surface truncate">
                                    {office.head}
                                  </span>
                                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-tertiary-fixed/40 text-on-tertiary-fixed-variant font-label-md text-label-md shrink-0">
                                    <span
                                      className="material-symbols-outlined"
                                      style={{ fontSize: "13px", fontVariationSettings: "'FILL' 1" }}
                                    >
                                      verified
                                    </span>
                                    .gov.in
                                  </span>
                                </div>
                              </div>
                            </td>
                            <td className="px-3 py-3 font-label-mono text-label-mono text-on-surface-variant">
                              {office.aisId}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => navigate(`/dept/offices/${office.code}`)}
                                className="px-2.5 py-1 rounded-lg bg-surface-container-lowest border border-outline-variant/80 text-on-surface hover:bg-surface-container-low font-label-md text-label-md transition-colors"
                              >
                                View
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {showPending && (
            <>
              <div className="px-4 py-2.5 bg-surface-container-low/70 border-y border-outline-variant/60 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    aria-label="Collapse Pending OTP group"
                    onClick={() => setPendingOpen((v) => !v)}
                    className="text-on-surface-variant hover:text-on-surface flex items-center"
                  >
                    <span
                      className={`material-symbols-outlined text-[16px] transition-transform ${
                        pendingOpen ? "" : "-rotate-90"
                      }`}
                    >
                      expand_more
                    </span>
                  </button>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-error-container/60 text-on-error-container font-label-md text-label-md">
                    <span className="w-1.5 h-1.5 rounded-full bg-error" />
                    PENDING OTP • 1
                  </span>
                </div>
                <span className="font-body-sm text-body-sm text-on-surface-variant hidden sm:inline">
                  Awaiting .gov.in OTP verification
                </span>
              </div>

              {pendingOpen && (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[920px] text-left border-collapse">
                    <tbody>
                      <tr
                        className={`hover:bg-surface-container-low/60 transition-colors ${
                          selectedIds.includes("RD_SAN_JAT") ? "bg-primary-fixed/30" : ""
                        }`}
                      >
                        <td className="w-10 px-4 py-3">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes("RD_SAN_JAT")}
                            onChange={() => toggleRow("RD_SAN_JAT")}
                            aria-label="Select Jat Tehsil Office"
                            className="w-4 h-4 rounded border-outline-variant text-primary-container focus:ring-primary-fixed"
                          />
                        </td>
                        <td className="px-3 py-3 font-label-mono text-label-mono text-on-surface-variant">
                          RD_SAN_JAT
                        </td>
                        <td className="px-3 py-3 font-label-lg text-label-lg text-on-surface">
                          Jat Tehsil Office
                        </td>
                        <td className="px-3 py-3">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-tertiary-fixed/45 text-on-tertiary-fixed-variant font-label-md text-label-md">
                            RURAL
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <div className="inline-flex items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded-full bg-surface-container-low border border-outline-variant/70 font-label-md text-label-md text-on-surface-variant">
                              Drainage
                            </span>
                            <span className="px-1.5 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-label-md text-label-md">
                              +1
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-3 text-right font-body-md text-body-md text-on-surface tabular-nums">
                          18
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-full bg-error-container/70 text-on-error-container font-label-md text-label-md flex items-center justify-center shrink-0">
                              RK
                            </div>
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="font-label-lg text-label-lg text-on-surface truncate">
                                Rohan Kulkarni
                              </span>
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-error-container/60 text-on-error-container font-label-md text-label-md shrink-0">
                                Pending OTP
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3 font-label-mono text-label-mono text-on-surface-variant">
                          AIS_MH_8429
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => triggerToast("OTP resent to Rohan Kulkarni (.gov.in)")}
                            className="px-2.5 py-1 rounded-lg bg-primary-fixed/50 border border-primary-fixed-dim/60 text-primary-container hover:bg-primary-fixed font-label-md text-label-md transition-colors whitespace-nowrap"
                          >
                            Resend OTP
                          </button>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {activeTab === "invited" && (
            <div className="p-10 text-center">
              <p className="font-body-md text-body-md text-on-surface-variant">
                No pending invitations at this time.
              </p>
            </div>
          )}
        </div>
      </main>

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-lg bg-inverse-surface text-inverse-on-surface font-body-sm text-body-sm shadow-lg">
          <span className="material-symbols-outlined text-[18px] text-tertiary-fixed">
            check_circle
          </span>
          <span>{toast}</span>
        </div>
      )}
    </DeptStitchLayout>
  );
};
