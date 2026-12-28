import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const BEFORE_POTHOLE_IMG =
  "https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=600&q=80";
const AFTER_REPAIRED_IMG =
  "https://images.unsplash.com/photo-1590496793929-36417d3117de?w=600&q=80";

const FILL_ICON: React.CSSProperties = {
  fontVariationSettings: "'FILL' 1",
};

/**
 * 11. JanSetu Field JE — Mobile Login (`je_11_login.html`)
 */
export const JELoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [employeeId, setEmployeeId] = useState("MH-SAN-JE-042");
  const [pin, setPin] = useState("4829");
  const [showPin, setShowPin] = useState(false);
  const [gpsEnabled, setGpsEnabled] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate("/je/home");
  };

  return (
    <div className="min-h-screen w-full bg-[#F5F7FA] text-[#0F172A] antialiased">
      <div className="mx-auto min-h-screen w-full max-w-[390px] bg-[#F5F7FA] sm:shadow-sm flex flex-col justify-between px-4 py-6">
        {/* Top Brand Header */}
        <header className="flex flex-col items-center text-center gap-3 pt-4">
          <div className="h-14 w-14 rounded-xl bg-[#2563EB] flex items-center justify-center text-white">
            <span
              className="material-symbols-outlined text-[28px]"
              style={FILL_ICON}
              aria-hidden="true"
            >
              engineering
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <h1 className="text-[20px] leading-[28px] tracking-[-0.15px] font-semibold text-[#0F172A]">
              JanSetu Field JE
            </h1>
            <p className="text-[12px] leading-[16px] font-normal text-[#475569]">
              Miraj Block Panchayat Samiti • Roads Cell
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DBEAFE] px-3 py-1 font-mono text-[12px] leading-[16px] tracking-[0.1px] font-medium text-[#1E40AF]">
            <span>RD_SAN_MIR • SANGLI (MH)</span>
          </span>
        </header>

        {/* Sign-In Card */}
        <main className="my-auto py-6">
          <section
            aria-label="Field Officer Sign In"
            className="rounded-lg border border-[#E2E8F0] bg-white p-4 flex flex-col gap-4"
          >
            <div className="flex flex-col gap-1">
              <h2 className="text-[16px] leading-[24px] font-semibold text-[#0F172A]">
                Officer Sign In
              </h2>
              <p className="text-[12px] leading-[16px] font-normal text-[#475569]">
                Use your government Employee ID or registered mobile number.
              </p>
            </div>

            <form className="flex flex-col gap-3" onSubmit={handleSubmit}>
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="employee-id"
                  className="text-[12px] leading-[16px] tracking-[0.1px] font-medium text-[#0F172A]"
                >
                  Employee ID or Mobile
                </label>
                <div className="relative flex items-center">
                  <span
                    className="material-symbols-outlined text-[18px] text-[#475569] absolute left-3 pointer-events-none"
                    aria-hidden="true"
                  >
                    badge
                  </span>
                  <input
                    id="employee-id"
                    type="text"
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                    placeholder="e.g. MH-SAN-JE-042"
                    className="w-full rounded border border-[#E2E8F0] bg-white pl-10 pr-3 py-2.5 font-mono text-[13px] leading-[18px] font-medium text-[#0F172A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="pin-input"
                    className="text-[12px] leading-[16px] tracking-[0.1px] font-medium text-[#0F172A]"
                  >
                    4-Digit Field PIN
                  </label>
                  <button
                    type="button"
                    className="text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#2563EB]"
                  >
                    <span>Use OTP instead</span>
                  </button>
                </div>
                <div className="relative flex items-center">
                  <span
                    className="material-symbols-outlined text-[18px] text-[#475569] absolute left-3 pointer-events-none"
                    aria-hidden="true"
                  >
                    lock
                  </span>
                  <input
                    id="pin-input"
                    type={showPin ? "text" : "password"}
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    placeholder="Enter 4-digit PIN"
                    className="w-full rounded border border-[#E2E8F0] bg-white pl-10 pr-10 py-2.5 font-mono text-[13px] leading-[18px] font-medium text-[#0F172A] tracking-widest focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin((prev) => !prev)}
                    aria-label="Toggle PIN visibility"
                    className="absolute right-3 text-[#475569]"
                  >
                    <span
                      className="material-symbols-outlined text-[18px]"
                      aria-hidden="true"
                    >
                      {showPin ? "visibility" : "visibility_off"}
                    </span>
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={gpsEnabled}
                  onChange={(e) => setGpsEnabled(e.target.checked)}
                  className="h-4 w-4 rounded border-[#E2E8F0] text-[#2563EB] focus:ring-[#2563EB]"
                />
                <span className="text-[12px] leading-[16px] font-normal text-[#475569]">
                  Enable live GPS tracking during shift
                </span>
              </label>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 rounded bg-[#2563EB] px-4 py-3 text-[14px] leading-[20px] font-medium text-white mt-1"
              >
                <span
                  className="material-symbols-outlined text-[18px]"
                  aria-hidden="true"
                >
                  login
                </span>
                <span>Sign In to Field Portal</span>
              </button>

              <button
                type="button"
                onClick={() => navigate("/je/home")}
                className="w-full inline-flex items-center justify-center gap-2 rounded border border-[#E2E8F0] bg-white px-4 py-2.5 text-[12px] leading-[16px] tracking-[0.1px] font-medium text-[#0F172A]"
              >
                <span
                  className="material-symbols-outlined text-[18px] text-[#2563EB]"
                  aria-hidden="true"
                >
                  fingerprint
                </span>
                <span>Unlock with Biometrics</span>
              </button>
            </form>
          </section>
        </main>

        {/* Footer Status */}
        <footer className="flex flex-col items-center gap-2 text-center pb-2">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#DCFCE7] px-3 py-1 text-[#166534]">
            <span
              className="inline-block h-2 w-2 rounded-full bg-[#16A34A]"
              aria-hidden="true"
            />
            <span className="text-[12px] leading-[14px] tracking-[0.2px] font-semibold">
              Offline Queue Synced • v2.4.1
            </span>
          </div>
          <p className="text-[12px] leading-[16px] font-normal text-[#475569]">
            Need access? Contact BDO Office Control (
            <span className="font-mono text-[12px] leading-[16px] tracking-[0.1px] font-medium">
              RD_SAN_MIR
            </span>
            )
          </p>
        </footer>
      </div>
    </div>
  );
};

/**
 * 12. JanSetu Field JE — Home & Assigned Tasks (`je_12_home.html`)
 */
export const JEHomePage: React.FC = () => {
  const navigate = useNavigate();
  const [activeFilter, setActiveFilter] = useState("all");

  const filters = [
    { id: "all", label: "All (5)" },
    { id: "urgent", label: "Urgent (2)" },
    { id: "in_progress", label: "In Progress (2)" },
    { id: "retake", label: "Needs Retake (1)" },
  ];

  return (
    <div className="min-h-screen w-full bg-[#F5F7FA] text-[#0F172A] antialiased">
      <div className="mx-auto min-h-screen w-full max-w-[390px] bg-[#F5F7FA] sm:shadow-sm flex flex-col pb-24">
        {/* Top Header */}
        <header className="bg-white border-b border-[#E2E8F0] px-4 py-3 flex items-center justify-between gap-3 sticky top-0 z-10">
          <div className="min-w-0">
            <h1 className="text-[16px] leading-[24px] font-semibold text-[#0F172A]">
              Hi, Amit Kulkarni
            </h1>
            <p className="font-mono text-[12px] leading-[16px] tracking-[0.1px] font-medium text-[#475569]">
              RD_SAN_MIR • MH-SAN-JE-042
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-2.5 py-1 text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#166534]">
              <span
                className="inline-block h-2 w-2 rounded-full bg-[#16A34A]"
                aria-hidden="true"
              />
              <span>Tracking ON</span>
            </span>

            <button
              type="button"
              aria-label="Notifications"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded border border-[#E2E8F0] bg-white text-[#475569]"
            >
              <span
                className="material-symbols-outlined text-[20px]"
                aria-hidden="true"
              >
                notifications
              </span>
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="px-4 pt-4 flex flex-col gap-4">
          {/* Horizontal 2-Stat Strip */}
          <section
            aria-label="Task Summary"
            className="grid grid-cols-2 gap-2 items-stretch"
          >
            <div className="rounded-lg border border-[#E2E8F0] bg-white p-3 flex flex-col gap-1">
              <span className="text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#475569]">
                Assigned
              </span>
              <span className="text-[20px] leading-[28px] tracking-[-0.15px] font-semibold text-[#0F172A] tabular-nums">
                5
              </span>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] bg-white p-3 flex flex-col gap-1">
              <span className="text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#475569]">
                Due Today
              </span>
              <span className="text-[20px] leading-[28px] tracking-[-0.15px] font-semibold text-[#DC2626] tabular-nums">
                2
              </span>
            </div>
          </section>

          {/* Filter Pills */}
          <section
            aria-label="Filter Tasks"
            className="flex items-center gap-2 overflow-x-auto pb-1"
          >
            {filters.map((f) => {
              const active = activeFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setActiveFilter(f.id)}
                  className={
                    active
                      ? "shrink-0 rounded-full bg-[#2563EB] px-3.5 py-1.5 text-[12px] leading-[16px] tracking-[0.1px] font-medium text-white"
                      : "shrink-0 rounded-full border border-[#E2E8F0] bg-white px-3.5 py-1.5 text-[12px] leading-[16px] tracking-[0.1px] font-medium text-[#475569]"
                  }
                >
                  <span>{f.label}</span>
                </button>
              );
            })}
          </section>

          {/* Task Cards Stack */}
          <section aria-label="Assigned Tasks" className="flex flex-col gap-3">
            {/* Task 1 */}
            <article className="rounded-lg border border-[#E2E8F0] bg-white p-4 flex flex-col gap-3">
              <header className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-[14px] leading-[20px] font-semibold text-[#0F172A]">
                    RD-SAN-0142 • Deep Pothole
                  </h2>
                  <p className="text-[12px] leading-[16px] font-normal text-[#475569]">
                    Budhagaon (CT) • 1.2 km away
                  </p>
                </div>
                <span className="shrink-0 inline-flex items-center rounded-full bg-[#FEE2E2] px-2.5 py-0.5 text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#991B1B] tabular-nums">
                  <span>4h 15m SLA</span>
                </span>
              </header>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center rounded bg-[#F1F5F9] px-2 py-0.5 text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#334155]">
                  <span>Track A: Routine O&amp;M</span>
                </span>
              </div>
              <footer className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate("/je/task")}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded border border-[#E2E8F0] bg-white px-3 py-2 text-[12px] leading-[16px] tracking-[0.1px] font-medium text-[#0F172A]"
                >
                  <span
                    className="material-symbols-outlined text-[16px]"
                    aria-hidden="true"
                  >
                    directions
                  </span>
                  <span>Navigate</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/je/task")}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded bg-[#2563EB] px-3 py-2 text-[12px] leading-[16px] tracking-[0.1px] font-medium text-white"
                >
                  <span
                    className="material-symbols-outlined text-[16px]"
                    aria-hidden="true"
                  >
                    photo_camera
                  </span>
                  <span>Start / Upload</span>
                </button>
              </footer>
            </article>

            {/* Task 3 */}
            <article className="rounded-lg border border-[#E2E8F0] bg-white p-4 flex flex-col gap-3">
              <header className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-[14px] leading-[20px] font-semibold text-[#0F172A]">
                    RD-SAN-0139 • Culvert Crack
                  </h2>
                  <p className="text-[12px] leading-[16px] font-normal text-[#475569]">
                    Kupwad • 2.4 km away
                  </p>
                </div>
                <span className="shrink-0 inline-flex items-center rounded bg-[#F1F5F9] px-2 py-0.5 text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#334155]">
                  <span>Track B: DLP Warranty</span>
                </span>
              </header>
              <footer className="flex items-center">
                <button
                  type="button"
                  onClick={() => navigate("/je/task")}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded border border-[#E2E8F0] bg-white px-3 py-2 text-[12px] leading-[16px] tracking-[0.1px] font-medium text-[#0F172A]"
                >
                  <span
                    className="material-symbols-outlined text-[16px]"
                    aria-hidden="true"
                  >
                    visibility
                  </span>
                  <span>Inspect Site</span>
                </button>
              </footer>
            </article>
          </section>
        </main>

        {/* Bottom Fixed Navigation Bar */}
        <nav
          aria-label="Field JE Navigation"
          className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[390px] bg-white border-t border-[#E2E8F0] px-2 py-2 grid grid-cols-4 z-20"
        >
          <Link
            to="/je/home"
            aria-current="page"
            className="flex flex-col items-center justify-center gap-0.5 text-[#2563EB]"
          >
            <span
              className="material-symbols-outlined text-[22px]"
              style={FILL_ICON}
              aria-hidden="true"
            >
              checklist
            </span>
            <span className="text-[12px] leading-[14px] tracking-[0.2px] font-semibold">
              Tasks
            </span>
          </Link>
          <Link
            to="/je/home"
            className="flex flex-col items-center justify-center gap-0.5 text-[#475569]"
          >
            <span
              className="material-symbols-outlined text-[22px]"
              aria-hidden="true"
            >
              map
            </span>
            <span className="text-[12px] leading-[14px] tracking-[0.2px] font-semibold">
              Map
            </span>
          </Link>
          <Link
            to="/je/profile"
            className="flex flex-col items-center justify-center gap-0.5 text-[#475569]"
          >
            <span
              className="material-symbols-outlined text-[22px]"
              aria-hidden="true"
            >
              history
            </span>
            <span className="text-[12px] leading-[14px] tracking-[0.2px] font-semibold">
              History
            </span>
          </Link>
          <Link
            to="/je/profile"
            className="flex flex-col items-center justify-center gap-0.5 text-[#475569]"
          >
            <span
              className="material-symbols-outlined text-[22px]"
              aria-hidden="true"
            >
              person
            </span>
            <span className="text-[12px] leading-[14px] tracking-[0.2px] font-semibold">
              Profile
            </span>
          </Link>
        </nav>
      </div>
    </div>
  );
};

/**
 * 13. JanSetu Field JE — Task Detail & Track Selection (`je_13_task_detail.html`)
 */
export const JETaskDetailPage: React.FC = () => {
  const navigate = useNavigate();
  const [track, setTrack] = useState<"A" | "B" | "C">("A");
  const [activeTab, setActiveTab] = useState<"updates" | "history">("updates");
  const [updateStatus, setUpdateStatus] = useState("Work In Progress");
  const [note, setNote] = useState("");

  return (
    <div className="min-h-screen w-full bg-[#F5F7FA] text-[#0F172A] antialiased">
      <div className="mx-auto min-h-screen w-full max-w-[390px] bg-[#F5F7FA] sm:shadow-sm flex flex-col pb-24">
        {/* Contextual Back Header */}
        <header className="bg-white border-b border-[#E2E8F0] px-4 py-3 flex items-center justify-between gap-3 sticky top-0 z-10">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              to="/je/home"
              aria-label="Back to Assigned Tasks"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded border border-[#E2E8F0] bg-white text-[#0F172A]"
            >
              <span
                className="material-symbols-outlined text-[20px]"
                aria-hidden="true"
              >
                arrow_back
              </span>
            </Link>
            <div className="min-w-0">
              <h1 className="text-[14px] leading-[20px] font-semibold text-[#0F172A] font-mono tabular-nums">
                RD-SAN-0142
              </h1>
              <p className="text-[12px] leading-[16px] font-normal text-[#475569] truncate">
                Deep Pothole • Budhagaon (CT)
              </p>
            </div>
          </div>

          <span className="shrink-0 inline-flex items-center rounded-full bg-[#FEE2E2] px-2.5 py-1 text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#991B1B] tabular-nums">
            <span>4h 15m SLA</span>
          </span>
        </header>

        {/* Main Content */}
        <main className="px-4 pt-4 flex flex-col gap-4">
          {/* Citizen Evidence Photo */}
          <section
            aria-label="Citizen Report Evidence"
            className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden flex flex-col"
          >
            <div className="relative">
              <img
                src={BEFORE_POTHOLE_IMG}
                alt="Deep pothole reported near Budhagaon Bus Stand"
                className="w-full h-48 object-cover"
              />
              <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded bg-[#0F172A]/90 px-2.5 py-1 text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-white">
                <span>Before Photo • Citizen</span>
              </span>
            </div>

            <div className="p-4 flex flex-col gap-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-[14px] leading-[20px] font-semibold text-[#0F172A]">
                    Main Bus Stand Approach Road
                  </h2>
                  <p className="text-[12px] leading-[16px] font-normal text-[#475569] mt-0.5">
                    Water-filled pothole (~45 cm wide) causing two-wheeler skids
                    near Ward 4 junction.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="inline-flex items-center gap-1 rounded bg-[#F1F5F9] px-2 py-1 font-mono text-[12px] leading-[16px] tracking-[0.1px] font-medium text-[#334155] tabular-nums">
                  <span
                    className="material-symbols-outlined text-[14px]"
                    aria-hidden="true"
                  >
                    location_on
                  </span>
                  <span>16.8624° N, 74.6012° E</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded bg-[#DBEAFE] px-2 py-1 text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#1E40AF] tabular-nums">
                  <span
                    className="material-symbols-outlined text-[14px]"
                    aria-hidden="true"
                  >
                    near_me
                  </span>
                  <span>1.2 km from you</span>
                </span>
              </div>
            </div>
          </section>

          {/* Track Selection */}
          <section
            aria-label="Execution Track Selection"
            className="flex flex-col gap-2"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[14px] leading-[20px] font-semibold text-[#0F172A]">
                Confirm Execution Track
              </h2>
              <span className="text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#475569]">
                Required before capture
              </span>
            </div>

            <div
              className="flex flex-col gap-2"
              role="radiogroup"
              aria-label="Execution Track"
            >
              {/* Track A */}
              <label
                className={
                  track === "A"
                    ? "rounded-lg border-2 border-[#2563EB] bg-[#DBEAFE]/30 p-3 flex items-start gap-3 cursor-pointer"
                    : "rounded-lg border border-[#E2E8F0] bg-white p-3 flex items-start gap-3 cursor-pointer"
                }
              >
                <input
                  type="radio"
                  name="track"
                  value="A"
                  checked={track === "A"}
                  onChange={() => setTrack("A")}
                  className="mt-0.5 h-4 w-4 text-[#2563EB] border-[#64748B] focus:ring-[#2563EB]"
                />
                <div className="flex-1 flex flex-col gap-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[14px] leading-[20px] font-semibold text-[#0F172A]">
                      Track A: Routine O&amp;M
                    </span>
                    <span className="rounded-full bg-[#DBEAFE] px-2 py-0.5 text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#1E40AF]">
                      <span>24h SLA</span>
                    </span>
                  </div>
                  <p className="text-[12px] leading-[16px] font-normal text-[#475569]">
                    Direct cold-mix / asphalt patch by departmental gang. AI
                    auto-close eligible.
                  </p>
                </div>
              </label>

              {/* Track B */}
              <label
                className={
                  track === "B"
                    ? "rounded-lg border-2 border-[#2563EB] bg-[#DBEAFE]/30 p-3 flex items-start gap-3 cursor-pointer"
                    : "rounded-lg border border-[#E2E8F0] bg-white p-3 flex items-start gap-3 cursor-pointer"
                }
              >
                <input
                  type="radio"
                  name="track"
                  value="B"
                  checked={track === "B"}
                  onChange={() => setTrack("B")}
                  className="mt-0.5 h-4 w-4 text-[#2563EB] border-[#64748B] focus:ring-[#2563EB]"
                />
                <div className="flex-1 flex flex-col gap-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[14px] leading-[20px] font-semibold text-[#0F172A]">
                      Track B: DLP Warranty
                    </span>
                    <span className="rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#334155]">
                      <span>Contractor</span>
                    </span>
                  </div>
                  <p className="text-[12px] leading-[16px] font-normal text-[#475569]">
                    Route notice to Defect Liability Period contractor for
                    zero-cost rectification.
                  </p>
                </div>
              </label>

              {/* Track C */}
              <label
                className={
                  track === "C"
                    ? "rounded-lg border-2 border-[#2563EB] bg-[#DBEAFE]/30 p-3 flex items-start gap-3 cursor-pointer"
                    : "rounded-lg border border-[#E2E8F0] bg-white p-3 flex items-start gap-3 cursor-pointer"
                }
              >
                <input
                  type="radio"
                  name="track"
                  value="C"
                  checked={track === "C"}
                  onChange={() => setTrack("C")}
                  className="mt-0.5 h-4 w-4 text-[#2563EB] border-[#64748B] focus:ring-[#2563EB]"
                />
                <div className="flex-1 flex flex-col gap-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[14px] leading-[20px] font-semibold text-[#0F172A]">
                      Track C: Estimate / Tender
                    </span>
                    <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#92400E]">
                      <span>BDO Approval</span>
                    </span>
                  </div>
                  <p className="text-[12px] leading-[16px] font-normal text-[#475569]">
                    Requires BOQ measurement &amp; formal budget sanction from
                    Office Head.
                  </p>
                </div>
              </label>
            </div>
          </section>

          {/* Status Progression (7-Step Horizontal Stepper) */}
          <section
            aria-label="Status Progression"
            className="rounded-lg border border-[#E2E8F0] bg-white p-4 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[14px] leading-[20px] font-semibold text-[#0F172A]">
                Status Progression
              </h2>
              <span className="rounded-full bg-[#DBEAFE] px-2.5 py-0.5 text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#1E40AF] tabular-nums">
                Step 3 of 7
              </span>
            </div>

            <div className="grid grid-cols-7 gap-1 items-start text-center">
              {/* 1: Reported */}
              <div className="flex flex-col items-center gap-1">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#16A34A] text-white">
                  <span
                    className="material-symbols-outlined text-[14px]"
                    aria-hidden="true"
                  >
                    check
                  </span>
                </span>
                <span className="text-[10px] font-semibold leading-tight text-[#0F172A]">
                  Reported
                </span>
              </div>
              {/* 2: Ack */}
              <div className="flex flex-col items-center gap-1">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#16A34A] text-white">
                  <span
                    className="material-symbols-outlined text-[14px]"
                    aria-hidden="true"
                  >
                    check
                  </span>
                </span>
                <span className="text-[10px] font-semibold leading-tight text-[#0F172A]">
                  Ack
                </span>
              </div>
              {/* 3: Assigned (Current) */}
              <div className="flex flex-col items-center gap-1">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#2563EB] bg-[#DBEAFE] text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#1E40AF] tabular-nums">
                  3
                </span>
                <span className="text-[10px] font-semibold leading-tight text-[#2563EB]">
                  Assigned
                </span>
              </div>
              {/* 4: In Prog */}
              <div className="flex flex-col items-center gap-1">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#F1F5F9] text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#475569] tabular-nums">
                  4
                </span>
                <span className="text-[10px] font-semibold leading-tight text-[#475569]">
                  In Prog
                </span>
              </div>
              {/* 5: Submit */}
              <div className="flex flex-col items-center gap-1">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#F1F5F9] text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#475569] tabular-nums">
                  5
                </span>
                <span className="text-[10px] font-semibold leading-tight text-[#475569]">
                  Submit
                </span>
              </div>
              {/* 6: Verify */}
              <div className="flex flex-col items-center gap-1">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#F1F5F9] text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#475569] tabular-nums">
                  6
                </span>
                <span className="text-[10px] font-semibold leading-tight text-[#475569]">
                  Verify
                </span>
              </div>
              {/* 7: Closed */}
              <div className="flex flex-col items-center gap-1">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#F1F5F9] text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#475569] tabular-nums">
                  7
                </span>
                <span className="text-[10px] font-semibold leading-tight text-[#475569]">
                  Closed
                </span>
              </div>
            </div>
          </section>

          {/* Progress Updates & Activity History */}
          <section
            aria-label="Progress Updates and Activity History"
            className="rounded-lg border border-[#E2E8F0] bg-white p-4 flex flex-col gap-3"
          >
            {/* Header Tabs + Post Update CTA */}
            <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0]">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab("updates")}
                  className={
                    activeTab === "updates"
                      ? "border-b-2 border-[#2563EB] pb-2.5 text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#2563EB]"
                      : "border-b-2 border-transparent pb-2.5 text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#475569]"
                  }
                >
                  Progress Updates (4)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("history")}
                  className={
                    activeTab === "history"
                      ? "border-b-2 border-[#2563EB] pb-2.5 text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#2563EB]"
                      : "border-b-2 border-transparent pb-2.5 text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#475569]"
                  }
                >
                  Activity History
                </button>
              </div>
              <button
                type="button"
                className="mb-2 inline-flex items-center gap-1 rounded bg-[#0F172A] px-2.5 py-1.5 text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-white"
              >
                <span
                  className="material-symbols-outlined text-[14px]"
                  aria-hidden="true"
                >
                  add
                </span>
                <span>Post Update</span>
              </button>
            </div>

            {/* Inline Update Composer */}
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 flex flex-col gap-2">
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="je-status-select"
                  className="text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#475569]"
                >
                  Update Status
                </label>
                <select
                  id="je-status-select"
                  value={updateStatus}
                  onChange={(e) => setUpdateStatus(e.target.value)}
                  className="w-full rounded border border-[#E2E8F0] bg-white px-3 py-2 text-[12px] leading-[16px] font-normal text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                >
                  <option value="Work In Progress">Work In Progress</option>
                  <option value="Material / Crew Delayed">
                    Material / Crew Delayed
                  </option>
                  <option value="Blocked — Waiting on Another Dept">
                    Blocked — Waiting on Another Dept
                  </option>
                </select>
              </div>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                aria-label="Progress note"
                placeholder="Enter progress note (e.g., Repair team dispatched, material arranged)..."
                className="w-full rounded border border-[#E2E8F0] bg-white px-3 py-2 text-[12px] leading-[16px] font-normal text-[#0F172A] placeholder:text-[#475569] focus:border-[#2563EB] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
              />
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setNote("")}
                  className="rounded px-3 py-1.5 text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#475569] hover:bg-[#F1F5F9]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => setNote("")}
                  className="rounded bg-[#2563EB] px-3.5 py-1.5 text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-white"
                >
                  Save Update
                </button>
              </div>
            </div>

            {/* Compact Timeline Log Rows */}
            <div className="divide-y divide-[#E2E8F0]">
              <div className="py-2.5 flex flex-col gap-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#2563EB]">
                    WORK ASSIGNED
                  </span>
                  <span className="text-[12px] leading-[16px] font-normal text-[#475569] tabular-nums">
                    Dec 28, 10:15 AM
                  </span>
                </div>
                <p className="text-[12px] leading-[16px] font-normal text-[#475569]">
                  Office Head assigned to Amit Kulkarni
                </p>
              </div>
              <div className="py-2.5 flex flex-col gap-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#0F172A]">
                    ACKNOWLEDGED
                  </span>
                  <span className="text-[12px] leading-[16px] font-normal text-[#475569] tabular-nums">
                    Dec 28, 9:40 AM
                  </span>
                </div>
                <p className="text-[12px] leading-[16px] font-normal text-[#475569]">
                  RD_SAN_MIR acknowledged report
                </p>
              </div>
            </div>
          </section>
        </main>

        {/* Bottom Sticky Action Bar */}
        <footer className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[390px] bg-white border-t border-[#E2E8F0] px-4 py-3 flex items-center gap-2 z-20">
          <button
            type="button"
            className="inline-flex items-center justify-center gap-1.5 rounded border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-[12px] leading-[16px] tracking-[0.1px] font-medium text-[#0F172A]"
          >
            <span
              className="material-symbols-outlined text-[18px]"
              aria-hidden="true"
            >
              directions
            </span>
            <span>Navigate</span>
          </button>
          <button
            type="button"
            onClick={() => navigate("/je/camera")}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded bg-[#2563EB] px-4 py-2.5 text-[12px] leading-[16px] tracking-[0.1px] font-medium text-white"
          >
            <span
              className="material-symbols-outlined text-[18px]"
              aria-hidden="true"
            >
              photo_camera
            </span>
            <span>Capture Live After Photo (≤30m)</span>
          </button>
        </footer>
      </div>
    </div>
  );
};

/**
 * 14. JanSetu Field JE — Live Camera Capture (`je_14_camera.html`)
 */
export const JECameraCapturePage: React.FC = () => {
  return (
    <div className="min-h-screen w-full bg-[#0F172A] text-white antialiased">
      <div className="mx-auto min-h-screen w-full max-w-[390px] bg-[#0F172A] sm:shadow-sm flex flex-col justify-between">
        {/* Top Camera Bar */}
        <header className="px-4 py-3 flex items-center justify-between gap-2 border-b border-[#475569]">
          <Link
            to="/je/task"
            aria-label="Close Camera"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#475569] text-white"
          >
            <span
              className="material-symbols-outlined text-[20px]"
              aria-hidden="true"
            >
              close
            </span>
          </Link>
          <div className="text-center">
            <h1 className="text-[14px] leading-[20px] font-semibold text-white font-mono tabular-nums">
              RD-SAN-0142 • After Proof
            </h1>
            <p className="text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#E2E8F0]">
              Live Camera Only (Gallery Disabled)
            </p>
          </div>
          <button
            type="button"
            aria-label="Toggle Flash"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#475569] text-white"
          >
            <span
              className="material-symbols-outlined text-[20px]"
              aria-hidden="true"
            >
              flash_auto
            </span>
          </button>
        </header>

        {/* Viewfinder Area */}
        <main className="relative flex-1 flex flex-col justify-between p-3 gap-3">
          {/* Live Feed Container */}
          <div className="relative flex-1 rounded-xl overflow-hidden border border-[#475569] min-h-[420px] flex flex-col justify-between">
            <img
              src={AFTER_REPAIRED_IMG}
              alt="Live camera preview of repaired road patch"
              className="absolute inset-0 w-full h-full object-cover"
            />

            {/* Top Telemetry Overlay */}
            <div className="relative z-10 p-3 flex items-start justify-between gap-2">
              <div className="rounded bg-[#0F172A]/90 px-2.5 py-1.5 flex flex-col gap-0.5">
                <span className="font-mono text-[12px] leading-[16px] tracking-[0.1px] font-medium text-white tabular-nums">
                  16.8624° N, 74.6012° E
                </span>
                <span className="inline-flex items-center gap-1.5 text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-white">
                  <span
                    className="inline-block h-2 w-2 rounded-full bg-[#16A34A]"
                    aria-hidden="true"
                  />
                  <span>GPS Lock: 8m • Geofence OK</span>
                </span>
              </div>

              <span className="rounded bg-[#0F172A]/90 px-2.5 py-1 font-mono text-[12px] leading-[16px] tracking-[0.1px] font-medium text-white tabular-nums">
                <span>12:55 PM</span>
              </span>
            </div>

            {/* Framing Guide Corner Box */}
            <div className="relative z-10 mx-auto my-auto w-64 h-44 border-2 border-dashed border-white/80 rounded-lg flex items-end justify-center p-2">
              <span className="rounded bg-[#0F172A]/85 px-2.5 py-1 text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-white">
                <span>Align repaired patch inside frame</span>
              </span>
            </div>

            {/* Bottom Reference Overlay */}
            <div className="relative z-10 p-3 flex items-end justify-between gap-3">
              <div className="rounded-lg border border-white/40 bg-[#0F172A]/90 p-1.5 flex items-center gap-2">
                <img
                  src={BEFORE_POTHOLE_IMG}
                  alt="Citizen Before Photo reference"
                  className="h-12 w-12 rounded object-cover"
                />
                <div className="pr-2 flex flex-col">
                  <span className="text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-white">
                    Before Ref.
                  </span>
                  <span className="text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#E2E8F0]">
                    Match angle
                  </span>
                </div>
              </div>

              <span className="rounded-full bg-[#7C3AED] px-2.5 py-1 text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-white">
                <span>AI Angle Match: 92%</span>
              </span>
            </div>
          </div>
        </main>

        {/* Bottom Shutter Controls */}
        <footer className="px-4 py-4 flex items-center justify-between gap-4 border-t border-[#475569]">
          <div className="w-16 flex flex-col items-center gap-1">
            <span
              className="material-symbols-outlined text-[20px] text-[#E2E8F0]"
              aria-hidden="true"
            >
              grid_on
            </span>
            <span className="text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#E2E8F0]">
              Grid ON
            </span>
          </div>

          <Link
            to="/je/ai-check"
            aria-label="Capture After Photo"
            className="h-16 w-16 rounded-full border-4 border-white bg-[#2563EB] flex items-center justify-center text-white"
          >
            <span
              className="material-symbols-outlined text-[28px]"
              aria-hidden="true"
            >
              photo_camera
            </span>
          </Link>

          <div className="w-16 flex flex-col items-center gap-1">
            <span
              className="material-symbols-outlined text-[20px] text-[#E2E8F0]"
              aria-hidden="true"
            >
              flip_camera_android
            </span>
            <span className="text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#E2E8F0]">
              Wide 1x
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
};

/**
 * 15. JanSetu Field JE — Instant AI Pre-Check Result (`je_15_ai_check.html`)
 */
export const JEAiCheckPage: React.FC = () => {
  const [remarks, setRemarks] = useState(
    "Cold-mix asphalt patch compacted with hand roller; drainage edge cleared."
  );

  return (
    <div className="min-h-screen w-full bg-[#F5F7FA] text-[#0F172A] antialiased">
      <div className="mx-auto min-h-screen w-full max-w-[390px] bg-[#F5F7FA] sm:shadow-sm flex flex-col pb-24">
        {/* Contextual Back Header */}
        <header className="bg-white border-b border-[#E2E8F0] px-4 py-3 flex items-center justify-between gap-3 sticky top-0 z-10">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              to="/je/camera"
              aria-label="Back to Camera"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded border border-[#E2E8F0] bg-white text-[#0F172A]"
            >
              <span
                className="material-symbols-outlined text-[20px]"
                aria-hidden="true"
              >
                arrow_back
              </span>
            </Link>
            <div className="min-w-0">
              <h1 className="text-[14px] leading-[20px] font-semibold text-[#0F172A]">
                AI Pre-Check Result
              </h1>
              <p className="font-mono text-[12px] leading-[16px] tracking-[0.1px] font-medium text-[#475569] tabular-nums">
                RD-SAN-0142 • Track A
              </p>
            </div>
          </div>

          <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#EDE9FE] px-2.5 py-1 text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#5B21B6] tabular-nums">
            <span
              className="material-symbols-outlined text-[14px]"
              aria-hidden="true"
            >
              auto_awesome
            </span>
            <span>94% Match</span>
          </span>
        </header>

        {/* Main Content */}
        <main className="px-4 pt-4 flex flex-col gap-4">
          {/* AI Verdict Banner */}
          <section
            aria-label="AI Verdict"
            className="rounded-lg border border-[#16A34A] bg-[#DCFCE7] p-4 flex items-start gap-3"
          >
            <span
              className="material-symbols-outlined text-[24px] text-[#166534] shrink-0"
              style={FILL_ICON}
              aria-hidden="true"
            >
              verified
            </span>
            <div className="flex flex-col gap-1">
              <h2 className="text-[14px] leading-[20px] font-semibold text-[#166534]">
                Pre-Check Passed • Ready to Submit
              </h2>
              <p className="text-[12px] leading-[16px] font-normal text-[#166534]">
                Before and after photos match location, road background, and
                asphalt repair quality.
              </p>
            </div>
          </section>

          {/* Before vs After Comparison */}
          <section
            aria-label="Before and After Comparison"
            className="grid grid-cols-2 gap-2"
          >
            <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden flex flex-col">
              <img
                src={BEFORE_POTHOLE_IMG}
                alt="Before repair pothole"
                className="w-full h-32 object-cover"
              />
              <div className="p-2 flex items-center justify-between">
                <span className="text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#475569]">
                  Before
                </span>
                <span className="font-mono text-[12px] leading-[16px] tracking-[0.1px] font-medium text-[#475569]">
                  Citizen
                </span>
              </div>
            </div>
            <div className="rounded-lg border border-[#16A34A] bg-white overflow-hidden flex flex-col">
              <img
                src={AFTER_REPAIRED_IMG}
                alt="After repair asphalt patch"
                className="w-full h-32 object-cover"
              />
              <div className="p-2 flex items-center justify-between">
                <span className="text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#166534]">
                  After (Live)
                </span>
                <span className="font-mono text-[12px] leading-[16px] tracking-[0.1px] font-medium text-[#166534]">
                  12:55 PM
                </span>
              </div>
            </div>
          </section>

          {/* Automated Verification Checks */}
          <section
            aria-label="Automated Checks"
            className="rounded-lg border border-[#E2E8F0] bg-white p-4 flex flex-col gap-3"
          >
            <h2 className="text-[14px] leading-[20px] font-semibold text-[#0F172A]">
              Verification Checks
            </h2>

            <ul className="flex flex-col gap-2">
              <li className="flex items-center justify-between gap-2 pb-2 border-b border-[#E2E8F0]">
                <div className="flex items-center gap-2">
                  <span
                    className="material-symbols-outlined text-[18px] text-[#16A34A]"
                    style={FILL_ICON}
                    aria-hidden="true"
                  >
                    check_circle
                  </span>
                  <span className="text-[12px] leading-[16px] font-normal text-[#0F172A]">
                    GPS Geofence Match
                  </span>
                </div>
                <span className="text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#166534] tabular-nums">
                  8m from site
                </span>
              </li>
              <li className="flex items-center justify-between gap-2 pb-2 border-b border-[#E2E8F0]">
                <div className="flex items-center gap-2">
                  <span
                    className="material-symbols-outlined text-[18px] text-[#16A34A]"
                    style={FILL_ICON}
                    aria-hidden="true"
                  >
                    check_circle
                  </span>
                  <span className="text-[12px] leading-[16px] font-normal text-[#0F172A]">
                    Background Alignment
                  </span>
                </div>
                <span className="text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#166534] tabular-nums">
                  92% match
                </span>
              </li>
              <li className="flex items-center justify-between gap-2 pb-2 border-b border-[#E2E8F0]">
                <div className="flex items-center gap-2">
                  <span
                    className="material-symbols-outlined text-[18px] text-[#16A34A]"
                    style={FILL_ICON}
                    aria-hidden="true"
                  >
                    check_circle
                  </span>
                  <span className="text-[12px] leading-[16px] font-normal text-[#0F172A]">
                    Surface &amp; Patch Quality
                  </span>
                </div>
                <span className="text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#166534]">
                  Compacted
                </span>
              </li>
              <li className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="material-symbols-outlined text-[18px] text-[#16A34A]"
                    style={FILL_ICON}
                    aria-hidden="true"
                  >
                    check_circle
                  </span>
                  <span className="text-[12px] leading-[16px] font-normal text-[#0F172A]">
                    Live Tamper Check
                  </span>
                </div>
                <span className="text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#166534]">
                  Verified
                </span>
              </li>
            </ul>
          </section>

          {/* Field Remarks */}
          <section aria-label="JE Remarks" className="flex flex-col gap-1.5">
            <label
              htmlFor="je-remarks"
              className="text-[12px] leading-[16px] tracking-[0.1px] font-medium text-[#0F172A]"
            >
              Field Remarks (Optional)
            </label>
            <textarea
              id="je-remarks"
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Add material or site notes..."
              className="w-full rounded border border-[#E2E8F0] bg-white px-3 py-2 text-[12px] leading-[16px] font-normal text-[#0F172A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            />
          </section>
        </main>

        {/* Bottom Sticky Action Bar */}
        <footer className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[390px] bg-white border-t border-[#E2E8F0] px-4 py-3 flex items-center gap-2 z-20">
          <Link
            to="/je/camera"
            className="inline-flex items-center justify-center gap-1.5 rounded border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-[12px] leading-[16px] tracking-[0.1px] font-medium text-[#0F172A]"
          >
            <span
              className="material-symbols-outlined text-[18px]"
              aria-hidden="true"
            >
              replay
            </span>
            <span>Retake</span>
          </Link>
          <Link
            to="/je/home"
            className="flex-1 inline-flex items-center justify-center gap-2 rounded bg-[#2563EB] px-4 py-2.5 text-[12px] leading-[16px] tracking-[0.1px] font-medium text-white"
          >
            <span
              className="material-symbols-outlined text-[18px]"
              aria-hidden="true"
            >
              send
            </span>
            <span>Submit Proof &amp; Close Task</span>
          </Link>
        </footer>
      </div>
    </div>
  );
};

/**
 * 16. JanSetu Field JE — History & Profile (`je_16_profile.html`)
 */
export const JEHistoryProfilePage: React.FC = () => {
  return (
    <div className="min-h-screen w-full bg-[#F5F7FA] text-[#0F172A] antialiased">
      <div className="mx-auto min-h-screen w-full max-w-[390px] bg-[#F5F7FA] sm:shadow-sm flex flex-col pb-24">
        {/* Top Header */}
        <header className="bg-white border-b border-[#E2E8F0] px-4 py-3 flex items-center justify-between gap-3 sticky top-0 z-10">
          <div className="min-w-0">
            <h1 className="text-[16px] leading-[24px] font-semibold text-[#0F172A]">
              Profile &amp; History
            </h1>
            <p className="font-mono text-[12px] leading-[16px] tracking-[0.1px] font-medium text-[#475569]">
              RD_SAN_MIR • MH-SAN-JE-042
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-2.5 py-1 text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#166534]">
              <span
                className="inline-block h-2 w-2 rounded-full bg-[#16A34A]"
                aria-hidden="true"
              />
              <span>Tracking ON</span>
            </span>

            <button
              type="button"
              aria-label="Notifications"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded border border-[#E2E8F0] bg-white text-[#475569]"
            >
              <span
                className="material-symbols-outlined text-[20px]"
                aria-hidden="true"
              >
                notifications
              </span>
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="px-4 pt-4 flex flex-col gap-4">
          {/* Officer Identity Card */}
          <section
            aria-label="Officer Identity"
            className="rounded-lg border border-[#E2E8F0] bg-white p-4 flex flex-col gap-3"
          >
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-full bg-[#DBEAFE] text-[#1E40AF] flex items-center justify-center text-[14px] leading-[20px] font-semibold shrink-0">
                <span>AK</span>
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-[14px] leading-[20px] font-semibold text-[#0F172A]">
                  Amit Kulkarni
                </h2>
                <p className="text-[12px] leading-[16px] font-normal text-[#475569]">
                  Junior Engineer • Roads &amp; Bridges (RD)
                </p>
              </div>
            </div>

            <div className="rounded bg-[#F8FAFC] px-3 py-2 flex items-center justify-between gap-2">
              <div>
                <p className="text-[12px] leading-[16px] tracking-[0.1px] font-medium text-[#0F172A]">
                  Live GPS Shift Tracking
                </p>
                <p className="text-[12px] leading-[16px] font-normal text-[#475569]">
                  Shared with BDO Office Control
                </p>
              </div>
              <span className="inline-flex items-center rounded-full bg-[#DCFCE7] px-2.5 py-1 text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#166534]">
                <span>Active</span>
              </span>
            </div>
          </section>

          {/* 30-Day Performance Strip */}
          <section
            aria-label="30-Day Performance"
            className="grid grid-cols-3 gap-2 items-stretch"
          >
            <div className="rounded-lg border border-[#E2E8F0] bg-white p-3 flex flex-col gap-1">
              <span className="text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#475569]">
                Resolved
              </span>
              <span className="text-[20px] leading-[28px] tracking-[-0.15px] font-semibold text-[#0F172A] tabular-nums">
                24
              </span>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] bg-white p-3 flex flex-col gap-1">
              <span className="text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#475569]">
                AI Pass
              </span>
              <span className="text-[20px] leading-[28px] tracking-[-0.15px] font-semibold text-[#166534] tabular-nums">
                96%
              </span>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] bg-white p-3 flex flex-col gap-1">
              <span className="text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#475569]">
                Avg SLA
              </span>
              <span className="text-[20px] leading-[28px] tracking-[-0.15px] font-semibold text-[#2563EB] tabular-nums">
                3.2h
              </span>
            </div>
          </section>

          {/* Recent Completed History */}
          <section
            aria-label="Completed History"
            className="flex flex-col gap-2"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[14px] leading-[20px] font-semibold text-[#0F172A]">
                Recent Completed Tasks
              </h2>
              <span className="text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#475569]">
                Last 7 days
              </span>
            </div>

            <div className="flex flex-col gap-2">
              <article className="rounded-lg border border-[#E2E8F0] bg-white p-3 flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-[14px] leading-[20px] font-semibold text-[#0F172A]">
                    RD-SAN-0135 • Asphalt Patch
                  </h3>
                  <p className="text-[12px] leading-[16px] font-normal text-[#475569]">
                    Kupwad • 26 Dec, 4:10 PM
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#166534]">
                  <span>AI Closed</span>
                </span>
              </article>

              <article className="rounded-lg border border-[#E2E8F0] bg-white p-3 flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-[14px] leading-[20px] font-semibold text-[#0F172A]">
                    RD-SAN-0129 • Culvert Desilting
                  </h3>
                  <p className="text-[12px] leading-[16px] font-normal text-[#475569]">
                    Miraj Rural • 24 Dec, 11:20 AM
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-[#DBEAFE] px-2.5 py-0.5 text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#1E40AF]">
                  <span>BDO Verified</span>
                </span>
              </article>

              <article className="rounded-lg border border-[#E2E8F0] bg-white p-3 flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-[14px] leading-[20px] font-semibold text-[#0F172A]">
                    RD-SAN-0124 • Shoulder Repair
                  </h3>
                  <p className="text-[12px] leading-[16px] font-normal text-[#475569]">
                    Budhagaon (CT) • 22 Dec, 2:45 PM
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[12px] leading-[14px] tracking-[0.2px] font-semibold text-[#166534]">
                  <span>AI Closed</span>
                </span>
              </article>
            </div>
          </section>

          {/* Sign Out Action */}
          <Link
            to="/je/login"
            className="w-full inline-flex items-center justify-center gap-2 rounded border border-[#DC2626] bg-white px-4 py-2.5 text-[12px] leading-[16px] tracking-[0.1px] font-medium text-[#DC2626]"
          >
            <span
              className="material-symbols-outlined text-[18px]"
              aria-hidden="true"
            >
              logout
            </span>
            <span>End Shift &amp; Sign Out</span>
          </Link>
        </main>

        {/* Bottom Fixed Navigation Bar */}
        <nav
          aria-label="Field JE Navigation"
          className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[390px] bg-white border-t border-[#E2E8F0] px-2 py-2 grid grid-cols-4 z-20"
        >
          <Link
            to="/je/home"
            className="flex flex-col items-center justify-center gap-0.5 text-[#475569]"
          >
            <span
              className="material-symbols-outlined text-[22px]"
              aria-hidden="true"
            >
              checklist
            </span>
            <span className="text-[12px] leading-[14px] tracking-[0.2px] font-semibold">
              Tasks
            </span>
          </Link>
          <Link
            to="/je/home"
            className="flex flex-col items-center justify-center gap-0.5 text-[#475569]"
          >
            <span
              className="material-symbols-outlined text-[22px]"
              aria-hidden="true"
            >
              map
            </span>
            <span className="text-[12px] leading-[14px] tracking-[0.2px] font-semibold">
              Map
            </span>
          </Link>
          <Link
            to="/je/profile"
            className="flex flex-col items-center justify-center gap-0.5 text-[#475569]"
          >
            <span
              className="material-symbols-outlined text-[22px]"
              aria-hidden="true"
            >
              history
            </span>
            <span className="text-[12px] leading-[14px] tracking-[0.2px] font-semibold">
              History
            </span>
          </Link>
          <Link
            to="/je/profile"
            aria-current="page"
            className="flex flex-col items-center justify-center gap-0.5 text-[#2563EB]"
          >
            <span
              className="material-symbols-outlined text-[22px]"
              style={FILL_ICON}
              aria-hidden="true"
            >
              person
            </span>
            <span className="text-[12px] leading-[14px] tracking-[0.2px] font-semibold">
              Profile
            </span>
          </Link>
        </nav>
      </div>
    </div>
  );
};
