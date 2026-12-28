import React from "react";
import { useNavigate } from "react-router-dom";
import { Building2, Landmark, ShieldCheck, Smartphone, ArrowRight } from "lucide-react";
import { StatusBadge } from "../components/ui/Primitives";

const SECTIONS = [
  {
    title: "Department Portal (1–9)",
    subtitle: "Stitch Project: JanSetu Dept Portal — Final (Light Theme)",
    icon: Building2,
    badge: "9 Screens",
    color: "blue" as const,
    screens: [
      { id: "1", name: "Department Head Login", to: "/dept/login" },
      { id: "2", name: "Department Dashboard Overview", to: "/dept/dashboard" },
      { id: "3", name: "Offices & Office Heads Directory", to: "/dept/offices" },
      { id: "4", name: "Add New Office & Issue Scope", to: "/dept/offices/new" },
      { id: "5", name: "Office Detail & Head Profile", to: "/dept/offices/MUM_KW" },
      { id: "6", name: "Escalations & SLA Alerts", to: "/dept/escalations" },
      { id: "7", name: "District Territory & Coverage Map", to: "/dept/map" },
      { id: "8", name: "Reports, Analytics & SLA", to: "/dept/reports" },
      { id: "9", name: "Department Profile & Settings", to: "/dept/settings" },
    ],
  },
  {
    title: "Office Ops Portal (1–10)",
    subtitle: "Stitch Project: JanSetu Civic Ops Suite (Desktop)",
    icon: Landmark,
    badge: "10 Screens",
    color: "emerald" as const,
    screens: [
      { id: "1", name: "Office Dashboard Overview", to: "/office/dashboard" },
      { id: "2", name: "Issues Queue", to: "/office/issues" },
      { id: "3", name: "Issue Detail, Triage & AI Verification", to: "/office/issues/iss-1" },
      { id: "4", name: "Field Officers Directory", to: "/office/officers" },
      { id: "5", name: "Add Field JE / Sub-Officer", to: "/office/officers/new" },
      { id: "6", name: "Officer Profile & Tracking", to: "/office/officers/je-01" },
      { id: "7", name: "Reports & SLA", to: "/office/reports" },
      { id: "8", name: "Territory & Live Field Map", to: "/office/map" },
      { id: "9", name: "Transfers & Dependencies", to: "/office/transfers" },
      { id: "10", name: "Office Profile & Settings", to: "/office/settings" },
    ],
  },
  {
    title: "Admin Portal (A1–A7)",
    subtitle: "Stitch Project: JanSetu Dept Portal — Final (Admin Suite)",
    icon: ShieldCheck,
    badge: "7 Screens",
    color: "indigo" as const,
    screens: [
      { id: "A1", name: "Admin Login", to: "/admin/login" },
      { id: "A2", name: "Admin Command Dashboard", to: "/admin/dashboard" },
      { id: "A3", name: "Departments Directory", to: "/admin/departments" },
      { id: "A4", name: "Add New Department & Head", to: "/admin/departments/new" },
      { id: "A5", name: "Department Detail & Sub-Offices", to: "/admin/departments/d-pwd" },
      { id: "A6", name: "Agentic AI Oversight & Audit Log", to: "/admin/ai-oversight" },
      { id: "A7", name: "Cross-Department Reports & Settings", to: "/admin/reports" },
    ],
  },
  {
    title: "JE Mobile Companion (11–16)",
    subtitle: "Stitch Project: JanSetu Civic Ops Suite (390px Mobile)",
    icon: Smartphone,
    badge: "6 Screens",
    color: "amber" as const,
    screens: [
      { id: "11", name: "JE Mobile Login", to: "/je/login" },
      { id: "12", name: "JE Home & Assigned Tasks", to: "/je/home" },
      { id: "13", name: "JE Task Detail & Track Selection", to: "/je/task" },
      { id: "14", name: "JE Live Camera Capture", to: "/je/camera" },
      { id: "15", name: "JE Instant AI Pre-Check Result", to: "/je/ai-check" },
      { id: "16", name: "JE History & Profile", to: "/je/profile" },
    ],
  },
];

export const PortalHubPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-canvas">
      <header className="bg-white border-b border-line sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 min-h-16 flex flex-wrap items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-primary text-white font-bold flex items-center justify-center text-sm shadow-card shrink-0">
              JS
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-ink tracking-tight truncate">
                JanSetu v2 UI Revamp
              </div>
              <div className="text-xs text-ink-muted truncate hidden sm:block">
                Precision Light SaaS · React 18 + Vite + Tailwind
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <StatusBadge variant="emerald" dot className="hidden md:inline-flex">
              32 / 32 Screens Built
            </StatusBadge>
            <button
              onClick={() => navigate("/dept/dashboard")}
              className="saas-btn-primary text-xs sm:text-sm px-3 sm:px-3.5 py-1.5 sm:py-2 whitespace-nowrap"
            >
              <span className="sm:hidden">Launch</span>
              <span className="hidden sm:inline">Launch Dept Portal</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <div className="mb-6 sm:mb-8 max-w-2xl">
          <div className="flex items-center gap-2 mb-2 md:hidden">
            <StatusBadge variant="emerald" dot>
              32 / 32 Screens Built
            </StatusBadge>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
            Complete Civic Ops, Department & Admin Suite
          </h1>
          <p className="text-sm text-ink-muted mt-2 leading-relaxed">
            Built in a clean standalone folder (<code className="font-mono text-xs bg-white border border-line px-1.5 py-0.5 rounded">jansetu-v2-ui/</code>) without modifying any existing code in <code className="font-mono text-xs bg-white border border-line px-1.5 py-0.5 rounded">jansetu/</code>. Jump straight into any screen below.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          {SECTIONS.map((sec) => {
            const Icon = sec.icon;
            return (
              <div key={sec.title} className="saas-card overflow-hidden min-w-0">
                <div className="px-4 sm:px-6 py-4 border-b border-line flex flex-wrap items-start sm:items-center justify-between gap-2.5 bg-surface/50">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-9 h-9 rounded-lg bg-white border border-line flex items-center justify-center text-primary shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-sm font-semibold text-ink break-words">{sec.title}</h2>
                      <p className="text-xs text-ink-muted break-words">{sec.subtitle}</p>
                    </div>
                  </div>
                  <StatusBadge variant={sec.color} className="shrink-0">
                    {sec.badge}
                  </StatusBadge>
                </div>
                <div className="p-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {sec.screens.map((s) => (
                    <button
                      key={s.to}
                      onClick={() => navigate(s.to)}
                      className="group flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border border-transparent hover:border-line hover:bg-canvas text-left transition"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono text-[11px] font-medium px-1.5 py-0.5 rounded bg-surface-sidebar border border-line text-ink-variant shrink-0">
                          {s.id}
                        </span>
                        <span className="text-xs font-medium text-ink truncate group-hover:text-primary">
                          {s.name}
                        </span>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-ink-muted opacity-0 group-hover:opacity-100 transition shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
};
