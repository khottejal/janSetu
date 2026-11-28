import React from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import type { AuthUser, Locale } from "../../types/api";
import { useTranslator } from "../../i18n/translations";

interface MobileBottomDockProps {
  locale: Locale;
  pendingVerifyCount: number;
  user: AuthUser | null;
  onOpenReportCamera: () => void;
  onOpenProfileMenu: () => void;
}

export const MobileBottomDock: React.FC<MobileBottomDockProps> = ({
  locale,
  pendingVerifyCount,
  user,
  onOpenReportCamera,
  onOpenProfileMenu,
}) => {
  const t = useTranslator(locale);
  const navigate = useNavigate();
  const location = useLocation();

  const isProfileActive =
    location.pathname.startsWith("/officer") ||
    location.pathname.startsWith("/admin") ||
    location.pathname.startsWith("/vote");

  const handleProfileClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (user?.role === "ADMIN") {
      navigate("/admin");
      return;
    }
    if (
      user?.role === "DEPT_HEAD" ||
      user?.role === "OFFICE_HEAD" ||
      user?.role === "FIELD_JE"
    ) {
      navigate("/officer");
      return;
    }
    onOpenProfileMenu();
  };

  return (
    <nav
      aria-label="Primary Bottom Navigation"
      className="fixed bottom-0 left-0 right-0 z-40 pb-[env(safe-area-inset-bottom,0px)] bg-surface/92 backdrop-blur-xl shadow-[0_-2px_12px_rgba(0,0,0,0.05)]"
    >
      <div className="max-w-lg mx-auto flex justify-around items-center h-20 px-2">
        {/* 1. Explore Map */}
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-1 min-w-[60px] h-14 transition-colors ${
              isActive || location.pathname.startsWith("/issue/")
                ? "text-secondary font-bold"
                : "text-on-surface-variant hover:text-on-surface"
            }`
          }
        >
          <span className="material-symbols-outlined text-[22px]">explore</span>
          <span className="text-[11px] leading-none">
            {locale === "en" ? "Explore Map" : t("mapTab")}
          </span>
        </NavLink>

        {/* 2. My Activity */}
        <NavLink
          to="/activity"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-1 min-w-[60px] h-14 transition-colors ${
              isActive
                ? "text-secondary font-bold"
                : "text-on-surface-variant hover:text-on-surface"
            }`
          }
        >
          <span className="material-symbols-outlined text-[22px]">
            assignment
          </span>
          <span className="text-[11px] leading-none">My Activity</span>
        </NavLink>

        {/* 3. Raised Center Civic Teal Camera FAB (Exact Stitch #006a61 circle) */}
        <button
          type="button"
          onClick={onOpenReportCamera}
          aria-label="Report Issue"
          className="flex flex-col items-center justify-center -mt-6 w-14 h-14 rounded-full bg-secondary text-on-secondary shadow-fab hover:bg-on-secondary-fixed-variant active:scale-95 transition-all"
        >
          <span className="material-symbols-outlined text-[26px]">
            add_a_photo
          </span>
        </button>

        {/* 4. Notifications (with pending verification badge) */}
        <NavLink
          to="/notifications"
          className={({ isActive }) =>
            `relative flex flex-col items-center justify-center gap-1 min-w-[60px] h-14 transition-colors ${
              isActive
                ? "text-secondary font-bold"
                : "text-on-surface-variant hover:text-on-surface"
            }`
          }
        >
          <div className="relative">
            <span className="material-symbols-outlined text-[22px]">
              notifications
            </span>
            {pendingVerifyCount > 0 && (
              <span className="absolute -top-1 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-error text-on-error text-[10px] font-bold flex items-center justify-center tabular-nums">
                {pendingVerifyCount}
              </span>
            )}
          </div>
          <span className="text-[11px] leading-none">Notifications</span>
        </NavLink>

        {/* 5. Profile / Staff Portal */}
        <a
          href="/officer"
          onClick={handleProfileClick}
          className={`flex flex-col items-center justify-center gap-1 min-w-[60px] h-14 transition-colors ${
            isProfileActive
              ? "text-secondary font-bold"
              : "text-on-surface-variant hover:text-on-surface"
          }`}
        >
          <span className="material-symbols-outlined text-[22px]">person</span>
          <span className="text-[11px] leading-none">
            {user?.role === "ADMIN"
              ? "Admin"
              : user && user.role !== "CITIZEN"
              ? "Officer"
              : "Profile"}
          </span>
        </a>
      </div>
    </nav>
  );
};
