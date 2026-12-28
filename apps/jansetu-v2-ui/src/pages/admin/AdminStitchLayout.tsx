import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";

export type AdminNavKey =
  | "overview"
  | "departments"
  | "add-department"
  | "offices"
  | "ai-oversight"
  | "reports"
  | "settings";

export interface AdminBreadcrumbItem {
  label: string;
  to?: string;
  mono?: boolean;
}

interface AdminStitchLayoutProps {
  activeKey: AdminNavKey;
  breadcrumb: AdminBreadcrumbItem[];
  showStatePill?: boolean;
  statusPill?: ReactNode;
  headerSearch?: {
    placeholder: string;
    value: string;
    onChange: (value: string) => void;
    widthClass?: string;
  };
  headerRight?: ReactNode;
  showProfile?: boolean;
  profileLabel?: string;
  showFooter?: boolean;
  aiLiveBadge?: boolean;
  children: ReactNode;
}

interface NavItem {
  key: AdminNavKey;
  label: string;
  icon: string;
  to: string;
  badge?: string;
  badgeType?: "count" | "live";
}

const NAV_ITEMS: NavItem[] = [
  { key: "overview", label: "Overview", icon: "dashboard", to: "/admin/dashboard" },
  {
    key: "departments",
    label: "Departments",
    icon: "domain",
    to: "/admin/departments",
    badge: "6",
    badgeType: "count",
  },
  {
    key: "add-department",
    label: "Add Department",
    icon: "add_business",
    to: "/admin/departments/new",
  },
  {
    key: "offices",
    label: "All Offices",
    icon: "apartment",
    to: "/admin/departments/DEPT_PWD",
    badge: "42",
    badgeType: "count",
  },
  {
    key: "ai-oversight",
    label: "Agentic AI Monitor",
    icon: "smart_toy",
    to: "/admin/ai-oversight",
    badge: "LIVE",
    badgeType: "live",
  },
  { key: "reports", label: "Reports & SLA", icon: "analytics", to: "/admin/reports" },
  { key: "settings", label: "Settings", icon: "settings", to: "/admin/reports" },
];

export function AdminStitchLayout({
  activeKey,
  breadcrumb,
  showStatePill = true,
  statusPill,
  headerSearch,
  headerRight,
  showProfile = true,
  profileLabel = "System Admin",
  showFooter = false,
  aiLiveBadge = false,
  children,
}: AdminStitchLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const renderSidebarContent = (onNavigate?: () => void) => (
    <>
      <div>
        {/* Brand Header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-outline-variant">
          <Link
            to="/admin/dashboard"
            onClick={onNavigate}
            className="flex items-center gap-2.5 min-w-0"
          >
            <div className="w-7 h-7 rounded-lg bg-primary-container flex items-center justify-center text-on-primary shadow-sm shrink-0">
              <span
                className="material-symbols-outlined"
                style={{ fontSize: 16, fontVariationSettings: "'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 20" }}
              >
                account_balance
              </span>
            </div>
            <span className="font-headline-sm text-headline-sm text-on-surface tracking-tight">
              JanSetu
            </span>
          </Link>
          <div className="flex items-center gap-1.5">
            <span className="bg-secondary-container text-on-secondary-fixed-variant font-label-md text-label-md px-2 py-0.5 rounded-full">
              ADMIN
            </span>
            {onNavigate && (
              <button
                type="button"
                aria-label="Close menu"
                onClick={onNavigate}
                className="lg:hidden p-1 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
              >
                <span className="material-symbols-outlined" style={{ fontSize: 20 }}>
                  close
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Admin Sidebar Navigation" className="p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const isActive = item.key === activeKey;
            const showBadge =
              item.badge && (item.badgeType !== "live" || aiLiveBadge || isActive);
            return (
              <Link
                key={item.key}
                to={item.to}
                onClick={onNavigate}
                aria-current={isActive ? "page" : undefined}
                className={
                  isActive
                    ? "flex items-center justify-between px-3 py-2 rounded-lg bg-primary-fixed text-primary font-label-lg text-label-lg transition-colors"
                    : "flex items-center justify-between px-3 py-2 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface font-label-lg text-label-lg transition-colors"
                }
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="material-symbols-outlined shrink-0"
                    style={{
                      fontSize: 18,
                      fontVariationSettings: isActive
                        ? "'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 20"
                        : "'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 20",
                    }}
                  >
                    {item.icon}
                  </span>
                  <span className="truncate">{item.label}</span>
                </div>
                {showBadge &&
                  (item.badgeType === "live" ? (
                    <span className="bg-tertiary-fixed text-on-tertiary-fixed-variant font-label-mono text-label-mono px-2 py-0.5 rounded-full shrink-0">
                      {item.badge}
                    </span>
                  ) : (
                    <span className="bg-surface-container-highest text-on-surface-variant font-label-mono text-label-mono px-1.5 py-0.5 rounded-full shrink-0">
                      {item.badge}
                    </span>
                  ))}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Autonomous AI Status Pill */}
      <div className="p-3 border-t border-outline-variant">
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant">
          <span className="w-2 h-2 rounded-full bg-tertiary-container animate-pulse shrink-0" />
          <span className="font-label-md text-label-md text-on-surface truncate">
            AI Engine • Autonomous
          </span>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen w-full max-w-full bg-background text-on-surface flex overflow-x-hidden">
      {/* Desktop Fixed 240px Left Sidebar */}
      <aside className="hidden lg:flex w-60 shrink-0 bg-surface-container-low border-r border-outline-variant flex-col justify-between sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer Overlay (< lg) */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-inverse-surface/40 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[82vw] h-full bg-surface-container-low border-r border-outline-variant flex flex-col justify-between shadow-xl">
            {renderSidebarContent(() => setMobileMenuOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 max-w-full">
        {/* White Top Bar */}
        <header className="bg-surface-container-lowest border-b border-outline-variant px-4 sm:px-6 py-3 flex items-center justify-between gap-3 sticky top-0 z-20 min-w-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            {/* Mobile Hamburger */}
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 -ml-1 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface border border-outline-variant shrink-0"
            >
              <span className="material-symbols-outlined" style={{ fontSize: 20 }}>
                menu
              </span>
            </button>

            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 font-body-md text-body-md min-w-0 overflow-hidden"
            >
              {breadcrumb.map((item, idx) => {
                const isLast = idx === breadcrumb.length - 1;
                return (
                  <span key={`${item.label}-${idx}`} className="flex items-center gap-1.5 min-w-0">
                    {idx > 0 && <span className="text-outline shrink-0">/</span>}
                    {item.to && !isLast ? (
                      <Link
                        to={item.to}
                        className="text-on-surface-variant hover:text-on-surface transition-colors truncate"
                      >
                        {item.label}
                      </Link>
                    ) : (
                      <span
                        className={
                          isLast
                            ? item.mono
                              ? "text-on-surface font-label-mono text-label-mono truncate"
                              : "text-on-surface font-label-lg text-label-lg truncate"
                            : "text-on-surface-variant truncate"
                        }
                      >
                        {item.label}
                      </span>
                    )}
                  </span>
                );
              })}
            </nav>

            {showStatePill && (
              <span className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary-fixed/60 text-on-primary-fixed-variant font-label-md text-label-md shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-primary-container" />
                Maharashtra • State Governance
              </span>
            )}

            {statusPill}
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {headerSearch && (
              <div className={`relative hidden md:block ${headerSearch.widthClass ?? "w-64 lg:w-72"}`}>
                <span
                  className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline pointer-events-none"
                  style={{ fontSize: 16 }}
                >
                  search
                </span>
                <input
                  type="text"
                  value={headerSearch.value}
                  onChange={(e) => headerSearch.onChange(e.target.value)}
                  placeholder={headerSearch.placeholder}
                  className="w-full pl-9 pr-3 py-1.5 bg-surface-container-low border border-outline-variant rounded-lg font-body-sm text-body-sm text-on-surface placeholder-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed transition-all"
                />
              </div>
            )}

            {headerRight}

            {!headerRight && (
              <button
                type="button"
                aria-label="Notifications"
                className="relative p-2 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface border border-outline-variant transition-colors"
              >
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                  notifications
                </span>
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-primary-container" />
              </button>
            )}

            {showProfile && (
              <div className="flex items-center gap-2.5 pl-2 border-l border-outline-variant">
                <div className="w-7 h-7 rounded-full bg-primary-container text-on-primary flex items-center justify-center font-label-md text-label-md shrink-0">
                  SA
                </div>
                <span className="hidden sm:inline font-label-md text-label-md text-on-surface whitespace-nowrap">
                  {profileLabel}
                </span>
              </div>
            )}
          </div>
        </header>

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0 max-w-full">{children}</div>

        {/* Optional Shared Footer */}
        {showFooter && (
          <footer className="bg-surface-container-lowest border-t border-outline-variant flex flex-col sm:flex-row justify-between items-center gap-3 w-full px-4 sm:px-6 py-4">
            <span className="font-body-sm text-body-sm text-on-surface-variant">
              JanSetu Portal • All Systems Operational
            </span>
            <div className="flex items-center gap-6">
              <a
                href="#privacy"
                onClick={(e) => e.preventDefault()}
                className="font-label-md text-label-md text-on-surface-variant hover:text-on-surface transition-colors duration-150"
              >
                Privacy Policy
              </a>
              <a
                href="#terms"
                onClick={(e) => e.preventDefault()}
                className="font-label-md text-label-md text-on-surface-variant hover:text-on-surface transition-colors duration-150"
              >
                Terms of Service
              </a>
              <a
                href="#support"
                onClick={(e) => e.preventDefault()}
                className="font-label-md text-label-md text-on-surface-variant hover:text-on-surface transition-colors duration-150"
              >
                Support
              </a>
            </div>
          </footer>
        )}
      </div>
    </div>
  );
}
