import React, { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Search,
  Bell,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  Building2,
  Landmark,
  Smartphone,
  ChevronRight,
  LucideIcon,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { Avatar } from "../ui/Primitives";

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  badge?: string | number;
}

interface PortalShellProps {
  portal: "dept" | "office" | "admin";
  portalLabel: string;
  userName: string;
  userRole: string;
  navItems: NavItem[];
  loginPath: string;
  children: React.ReactNode;
}

const PORTAL_SWITCHER = [
  { key: "dept", label: "Department", to: "/dept/dashboard", icon: Building2 },
  { key: "office", label: "Office Ops", to: "/office/dashboard", icon: Landmark },
  { key: "admin", label: "Admin", to: "/admin/dashboard", icon: ShieldCheck },
  { key: "je", label: "JE Mobile", to: "/je/home", icon: Smartphone },
] as const;

const COMMAND_ITEMS = [
  // Department Portal
  { label: "Department Dashboard Overview", to: "/dept/dashboard", group: "Department" },
  { label: "Offices & Office Heads Directory", to: "/dept/offices", group: "Department" },
  { label: "Add New Office & Issue Scope", to: "/dept/offices/new", group: "Department" },
  { label: "Office Detail & Head Profile (MUM_KW)", to: "/dept/offices/MUM_KW", group: "Department" },
  { label: "Escalations & SLA Alerts", to: "/dept/escalations", group: "Department" },
  { label: "District Territory & Coverage Map", to: "/dept/map", group: "Department" },
  { label: "Department Reports, Analytics & SLA", to: "/dept/reports", group: "Department" },
  { label: "Department Profile & Settings", to: "/dept/settings", group: "Department" },
  { label: "Department Head Login", to: "/dept/login", group: "Department" },
  // Office Ops Portal
  { label: "Office Dashboard Overview", to: "/office/dashboard", group: "Office Ops" },
  { label: "Issues Queue & AI Triage", to: "/office/issues", group: "Office Ops" },
  { label: "Field Officers Directory", to: "/office/officers", group: "Office Ops" },
  { label: "Add Field JE / Sub-Officer", to: "/office/officers/new", group: "Office Ops" },
  { label: "Office Reports & SLA", to: "/office/reports", group: "Office Ops" },
  { label: "Territory & Live Field Map", to: "/office/map", group: "Office Ops" },
  { label: "Transfers & Dependencies", to: "/office/transfers", group: "Office Ops" },
  { label: "Office Profile & Settings", to: "/office/settings", group: "Office Ops" },
  // Admin Portal
  { label: "Admin Command Dashboard", to: "/admin/dashboard", group: "Admin" },
  { label: "Departments Directory", to: "/admin/departments", group: "Admin" },
  { label: "Add New Department & Head", to: "/admin/departments/new", group: "Admin" },
  { label: "Agentic AI Oversight & Audit Log", to: "/admin/ai-oversight", group: "Admin" },
  { label: "Cross-Department Reports & Settings", to: "/admin/reports", group: "Admin" },
  { label: "Admin Login", to: "/admin/login", group: "Admin" },
  // JE Mobile
  { label: "JE Mobile Login", to: "/je/login", group: "JE Mobile" },
  { label: "JE Home & Assigned Tasks", to: "/je/home", group: "JE Mobile" },
  { label: "JE Task Detail & Track Selection", to: "/je/task", group: "JE Mobile" },
  { label: "JE Live Camera Capture", to: "/je/camera", group: "JE Mobile" },
  { label: "JE Instant AI Pre-Check Result", to: "/je/ai-check", group: "JE Mobile" },
  { label: "JE History & Profile", to: "/je/profile", group: "JE Mobile" },
  // Hub
  { label: "All 32 Screens Index (Hub)", to: "/", group: "Hub" },
] as const;

export const PortalShell: React.FC<PortalShellProps> = ({
  portal,
  portalLabel,
  userName,
  userRole,
  navItems,
  loginPath,
  children,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const location = useLocation();

  // Auto-close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // Global Cmd/Ctrl+K and Escape shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const accentBadge =
    portal === "admin"
      ? "bg-indigo-50 text-indigo-700 border-indigo-200"
      : portal === "office"
        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
        : "bg-primary-soft text-primary-dark border-blue-200";

  const showLabels = !collapsed || mobileOpen;
  const filteredCommands = COMMAND_ITEMS.filter((item) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      item.label.toLowerCase().includes(q) ||
      item.group.toLowerCase().includes(q) ||
      item.to.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen flex bg-canvas text-ink overflow-x-hidden">
      {/* Mobile Backdrop Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Slide-over Mobile Drawer (< lg) / Persistent Collapsible Sidebar (lg+) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[264px] transform transition-all duration-200 ease-out bg-surface-sidebar border-r border-line flex flex-col lg:sticky lg:top-0 lg:h-screen lg:z-20 lg:translate-x-0 shrink-0 ${
          mobileOpen ? "translate-x-0 shadow-popover" : "-translate-x-full"
        } ${collapsed ? "lg:w-[72px]" : "lg:w-[256px]"}`}
      >
        {/* Brand */}
        <div
          className={`h-14 px-4 flex items-center border-b border-line ${
            showLabels ? "justify-between" : "justify-center"
          }`}
        >
          <NavLink
            to="/"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-2.5 overflow-hidden ${
              !showLabels ? "lg:hidden" : ""
            }`}
          >
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-white font-bold text-sm shrink-0 shadow-card">
              JS
            </div>
            <div className="leading-tight truncate">
              <div className="text-sm font-semibold text-ink tracking-tight">JanSetu v2</div>
              <div className="text-[11px] text-ink-muted truncate">{portalLabel}</div>
            </div>
          </NavLink>

          {/* Desktop Collapse Button */}
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="hidden lg:inline-flex p-1.5 rounded-md text-ink-muted hover:text-ink hover:bg-white/70 transition"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>

          {/* Mobile Drawer Close Button */}
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden inline-flex p-1.5 rounded-md text-ink-muted hover:text-ink hover:bg-white/70 transition"
            aria-label="Close navigation menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {showLabels && (
            <div className="px-2.5 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-ink-muted">
              Workspace
            </div>
          )}
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to.endsWith("dashboard")}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `group flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13.5px] font-medium transition ${
                    !showLabels ? "justify-center" : ""
                  } ${
                    isActive
                      ? "bg-white text-primary shadow-card border border-line"
                      : "text-ink-variant hover:bg-white/60 hover:text-ink border border-transparent"
                  }`
                }
                title={collapsed && !mobileOpen ? item.label : undefined}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {showLabels && (
                  <>
                    <span className="truncate flex-1">{item.label}</span>
                    {item.badge !== undefined && (
                      <span className="text-[11px] font-mono font-medium px-1.5 py-0.5 rounded-full bg-danger-soft text-danger border border-danger-border tabular-nums">
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}

          {/* Mobile / Tablet Portal Switcher inside Drawer */}
          <div className="xl:hidden pt-4 mt-4 border-t border-line">
            {showLabels && (
              <div className="px-2.5 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                Switch Portal
              </div>
            )}
            <div className="space-y-1">
              {PORTAL_SWITCHER.map((p) => {
                const Icon = p.icon;
                const active = p.key === portal;
                return (
                  <button
                    key={p.key}
                    onClick={() => {
                      navigate(p.to);
                      setMobileOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition ${
                      !showLabels ? "justify-center" : ""
                    } ${
                      active
                        ? "bg-primary-soft text-primary-dark border border-blue-200"
                        : "text-ink-variant hover:bg-white/60 hover:text-ink border border-transparent"
                    }`}
                    title={collapsed && !mobileOpen ? p.label : undefined}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {showLabels && <span className="truncate">{p.label}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        </nav>

        {/* Bottom Profile + Login Switch */}
        <div className="p-3 border-t border-line">
          {showLabels ? (
            <div className="flex items-center gap-2.5 px-2 py-2 rounded-lg bg-white border border-line">
              <Avatar name={userName} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-ink truncate">{userName}</div>
                <div className="text-[11px] text-ink-muted truncate">{userRole}</div>
              </div>
              <button
                onClick={() => {
                  setMobileOpen(false);
                  navigate(loginPath);
                }}
                className="p-1.5 rounded-md text-ink-muted hover:text-danger hover:bg-danger-soft transition shrink-0"
                title="View Login Screen"
                aria-label="Sign out / view login screen"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <div title={`${userName} · ${userRole}`}>
                <Avatar name={userName} size="sm" />
              </div>
              <button
                onClick={() => navigate(loginPath)}
                className="p-1.5 rounded-lg text-ink-muted hover:text-danger hover:bg-white border border-transparent hover:border-line transition"
                title="View Login Screen"
                aria-label="Sign out / view login screen"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Utility Bar */}
        <header className="h-14 bg-white border-b border-line px-4 sm:px-6 flex items-center justify-between gap-2 sm:gap-4 sticky top-0 z-10">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            {/* Mobile Hamburger Button */}
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-ink-variant hover:text-ink hover:bg-canvas transition shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <span
              className={`hidden md:inline-flex items-center h-6 px-2.5 rounded-full text-[11px] font-medium border shrink-0 ${accentBadge}`}
            >
              {portalLabel}
            </span>

            {/* Mobile brand label beside menu icon */}
            <span className="sm:hidden text-sm font-semibold text-ink truncate">
              {portalLabel}
            </span>

            {/* Search / Command Palette Trigger */}
            <button
              onClick={() => setSearchOpen(true)}
              className="hidden sm:flex items-center gap-2 w-56 md:w-64 lg:w-80 bg-canvas hover:bg-surface-low border border-line rounded-lg px-3 py-1.5 text-sm text-ink-muted transition min-w-0"
            >
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span className="flex-1 text-left truncate">Search issues, offices, JEs...</span>
              <kbd className="hidden md:inline-block font-mono text-[10px] px-1.5 py-0.5 bg-white border border-line rounded text-ink-muted shrink-0">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Mobile Search Icon Button */}
            <button
              onClick={() => setSearchOpen(true)}
              className="sm:hidden p-2 rounded-lg text-ink-muted hover:text-ink hover:bg-canvas border border-transparent hover:border-line transition"
              title="Search (Cmd+K)"
              aria-label="Open search"
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Quick Portal Switcher (xl+) */}
            <div className="hidden xl:flex items-center bg-surface-sidebar p-1 rounded-lg border border-line">
              {PORTAL_SWITCHER.map((p) => {
                const Icon = p.icon;
                const active = p.key === portal;
                return (
                  <button
                    key={p.key}
                    onClick={() => navigate(p.to)}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition ${
                      active
                        ? "bg-white text-ink shadow-card"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {p.label}
                  </button>
                );
              })}
            </div>

            <button
              onClick={() =>
                navigate(
                  portal === "dept"
                    ? "/dept/escalations"
                    : portal === "office"
                      ? "/office/issues"
                      : "/admin/ai-oversight"
                )
              }
              className="relative p-2 rounded-lg text-ink-muted hover:text-ink hover:bg-canvas border border-transparent hover:border-line transition"
              title="Alerts"
              aria-label="View alerts"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-danger ring-2 ring-white" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto overflow-x-hidden">
          {children}
        </main>
      </div>

      {/* Command Palette Modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/30 backdrop-blur-[1px] flex items-start justify-center pt-16 sm:pt-24 px-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white rounded-xl border border-line shadow-popover overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 px-4 py-3 border-b border-line">
              <Search className="w-4 h-4 text-ink-muted shrink-0" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to a screen, portal, or tool..."
                className="flex-1 text-sm text-ink placeholder:text-ink-muted focus:outline-none min-w-0"
              />
              <button
                onClick={() => setSearchOpen(false)}
                className="font-mono text-[11px] px-1.5 py-0.5 border border-line rounded text-ink-muted hover:bg-canvas shrink-0"
              >
                ESC
              </button>
            </div>
            <div className="p-2 max-h-80 overflow-y-auto">
              {filteredCommands.length === 0 ? (
                <div className="px-3 py-8 text-center text-xs text-ink-muted">
                  No matching screens for &ldquo;{query}&rdquo;
                </div>
              ) : (
                filteredCommands.map((item) => (
                  <button
                    key={item.to}
                    onClick={() => {
                      navigate(item.to);
                      setSearchOpen(false);
                      setQuery("");
                    }}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm hover:bg-primary-soft hover:text-primary-dark transition text-left"
                  >
                    <span className="font-medium truncate">{item.label}</span>
                    <span className="flex items-center gap-1 text-xs text-ink-muted shrink-0">
                      {item.group}
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
