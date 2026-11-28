import React from "react";
import { useNavigate } from "react-router-dom";
import type { AuthUser, Locale } from "../../types/api";

/** Matches the Stitch JanSetu Pin-Arch Civic Emblem */
export const JanSetuLogoMark: React.FC<{ className?: string }> = ({
  className = "w-8 h-8",
}) => (
  <svg
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect width="40" height="40" rx="10" fill="#EFF4FF" />
    <path
      d="M20 7C14.477 7 10 11.477 10 17C10 23.8 18.5 31.8 19.35 32.57C19.72 32.91 20.28 32.91 20.65 32.57C21.5 31.8 30 23.8 30 17C30 11.477 25.523 7 20 7Z"
      stroke="#006A61"
      strokeWidth="2.5"
      fill="#FFFFFF"
    />
    <path
      d="M14.5 22.5C15.5 18.5 18.5 16.5 20 16.5C21.5 16.5 24.5 18.5 25.5 22.5"
      stroke="#001B2E"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <circle cx="20" cy="14" r="2.6" fill="#006A61" />
  </svg>
);

interface StitchHeaderProps {
  variant?: "tab" | "stack";
  title?: string;
  subtitle?: string;
  locale: Locale;
  onLocaleChange?: (loc: Locale) => void;
  user: AuthUser | null;
  onBack?: () => void;
  onOpenAuth: () => void;
  rightSlot?: React.ReactNode;
}

export const StitchHeader: React.FC<StitchHeaderProps> = ({
  variant = "tab",
  title = "JanSetu",
  subtitle = "Explore Map",
  locale,
  onLocaleChange,
  user,
  onBack,
  onOpenAuth,
  rightSlot,
}) => {
  const navigate = useNavigate();

  return (
    <header className="fixed top-0 left-0 right-0 z-40 bg-surface/85 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] pt-[env(safe-area-inset-top,0px)]">
      <div className="h-16 px-4 max-w-6xl mx-auto flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {variant === "stack" && (
            <button
              type="button"
              aria-label="Go Back"
              onClick={onBack ?? (() => navigate(-1))}
              className="w-10 h-10 -ml-1 flex items-center justify-center rounded-full text-on-surface hover:bg-surface-container-low transition-colors shrink-0"
            >
              <span className="material-symbols-outlined text-[22px]">
                arrow_back
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate("/")}
            className="flex items-center gap-2.5 min-w-0 text-left"
          >
            <JanSetuLogoMark className="w-8 h-8 shrink-0" />
            {variant === "tab" ? (
              <div className="flex flex-col min-w-0">
                <span className="font-heading text-[18px] font-bold text-primary leading-none">
                  {title}
                </span>
                <span className="text-[11px] font-medium text-on-surface-variant truncate mt-0.5">
                  {subtitle}
                </span>
              </div>
            ) : (
              <h1 className="font-heading text-[18px] font-bold text-primary truncate">
                {title}
              </h1>
            )}
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {onLocaleChange && (
            <div
              className={`${
                rightSlot ? "hidden sm:inline-flex" : "inline-flex"
              } rounded-full bg-surface-container-low p-0.5 border border-outline-variant/40`}
            >
              {(["en", "hi", "mr"] as Locale[]).map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => onLocaleChange(loc)}
                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold transition-colors ${
                    locale === loc
                      ? "bg-primary text-on-primary"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  {loc === "en" ? "EN" : loc === "hi" ? "हिं" : "मर"}
                </button>
              ))}
            </div>
          )}

          {rightSlot}

          {variant === "tab" && (
            <button
              type="button"
              aria-label="Public Dashboard"
              onClick={() => navigate("/dashboard")}
              className="w-10 h-10 flex items-center justify-center rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-colors"
            >
              <span className="material-symbols-outlined text-[22px]">
                analytics
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenAuth}
            aria-label="Account & Role Login"
            title={
              user
                ? `${user.name || user.phoneMasked} (${user.role})`
                : "Login / Staff Portal"
            }
            className={`h-8 rounded-full bg-primary text-on-primary flex items-center justify-center transition-colors hover:bg-primary-container ${
              user ? "px-2.5 gap-1" : "w-8"
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">person</span>
            {user && (
              <span className="text-[11px] font-bold max-w-[74px] truncate">
                {user.role === "CITIZEN"
                  ? user.phoneMasked?.slice(-4) || "User"
                  : user.role === "ADMIN"
                  ? "ADMIN"
                  : user.departmentCode || "STAFF"}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
