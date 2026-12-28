import React from "react";
import { LucideIcon, ArrowUpRight, ArrowDownRight } from "lucide-react";

type BadgeVariant = "blue" | "emerald" | "amber" | "rose" | "slate" | "indigo";

const BADGE_STYLES: Record<BadgeVariant, string> = {
  blue: "bg-primary-soft text-primary-dark border-blue-200",
  emerald: "bg-success-soft text-success-dark border-success-border",
  amber: "bg-warning-soft text-amber-800 border-warning-border",
  rose: "bg-danger-soft text-danger-dark border-danger-border",
  slate: "bg-surface-sidebar text-ink-variant border-line",
  indigo: "bg-indigo-50 text-indigo-700 border-indigo-200",
};

export const StatusBadge: React.FC<{
  children: React.ReactNode;
  variant?: BadgeVariant;
  dot?: boolean;
  className?: string;
}> = ({ children, variant = "slate", dot = false, className = "" }) => (
  <span
    className={`inline-flex items-center gap-1.5 min-h-6 px-2.5 py-0.5 rounded-full text-xs font-medium border leading-tight max-w-full whitespace-normal sm:whitespace-nowrap ${BADGE_STYLES[variant]} ${className}`}
  >
    {dot && (
      <span
        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
          variant === "emerald"
            ? "bg-success"
            : variant === "amber"
              ? "bg-warning"
              : variant === "rose"
                ? "bg-danger"
                : variant === "blue"
                  ? "bg-primary"
                  : variant === "indigo"
                    ? "bg-indigo-600"
                    : "bg-slate-400"
        }`}
      />
    )}
    <span className="inline-flex items-center gap-1 min-w-0 truncate">{children}</span>
  </span>
);

export function issueStatusVariant(status: string): BadgeVariant {
  switch (status) {
    case "CLOSED":
      return "emerald";
    case "PENDING_CITIZEN_VOTE":
      return "indigo";
    case "IN_PROGRESS":
    case "ASSIGNED":
      return "blue";
    case "REPORTED":
    case "REOPENED":
      return "amber";
    case "ESCALATED":
    case "RED_FLAGGED":
      return "rose";
    default:
      return "slate";
  }
}

export function priorityVariant(priority: string): BadgeVariant {
  switch (priority) {
    case "CRITICAL":
      return "rose";
    case "HIGH":
      return "amber";
    case "MEDIUM":
      return "blue";
    default:
      return "slate";
  }
}

export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
}> = ({ title, subtitle, badge, actions }) => (
  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6 min-w-0">
    <div className="min-w-0">
      <div className="flex items-center gap-2.5 flex-wrap">
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-ink break-words">
          {title}
        </h1>
        {badge}
      </div>
      {subtitle && <p className="text-sm text-ink-muted mt-0.5 break-words">{subtitle}</p>}
    </div>
    {actions && (
      <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">{actions}</div>
    )}
  </div>
);

export const StatCard: React.FC<{
  label: string;
  value: string | number;
  delta?: string;
  trend?: "up" | "down" | "neutral";
  hint?: string;
  icon?: LucideIcon;
  tone?: "blue" | "emerald" | "amber" | "rose" | "slate";
}> = ({ label, value, delta, trend = "neutral", hint, icon: Icon, tone = "blue" }) => {
  const iconTone =
    tone === "emerald"
      ? "bg-success-soft text-success"
      : tone === "amber"
        ? "bg-warning-soft text-warning"
        : tone === "rose"
          ? "bg-danger-soft text-danger"
          : tone === "slate"
            ? "bg-surface-sidebar text-ink-variant"
            : "bg-primary-soft text-primary";

  return (
    <div className="saas-card p-4 sm:p-5 flex flex-col justify-between gap-3 hover:border-line-strong transition min-w-0">
      <div className="flex items-start justify-between gap-2 min-w-0">
        <span className="text-[13px] font-medium text-ink-muted leading-snug break-words">
          {label}
        </span>
        {Icon && (
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${iconTone}`}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>
      <div className="min-w-0">
        <div className="text-xl sm:text-2xl font-semibold text-ink tabular-nums tracking-tight break-words">
          {value}
        </div>
        {(delta || hint) && (
          <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 mt-1.5 text-xs">
            {delta && (
              <span
                className={`inline-flex items-center gap-0.5 font-medium tabular-nums shrink-0 ${
                  trend === "up"
                    ? "text-success"
                    : trend === "down"
                      ? "text-danger"
                      : "text-ink-muted"
                }`}
              >
                {trend === "up" && <ArrowUpRight className="w-3.5 h-3.5" />}
                {trend === "down" && <ArrowDownRight className="w-3.5 h-3.5" />}
                {delta}
              </span>
            )}
            {hint && <span className="text-ink-muted break-words">{hint}</span>}
          </div>
        )}
      </div>
    </div>
  );
};

export const Avatar: React.FC<{ name: string; size?: "sm" | "md" | "lg"; color?: string }> = ({
  name,
  size = "md",
  color = "bg-primary-soft text-primary-dark",
}) => {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
  const sz =
    size === "sm"
      ? "w-7 h-7 text-[11px]"
      : size === "lg"
        ? "w-11 h-11 text-sm"
        : "w-9 h-9 text-xs";
  return (
    <div
      className={`${sz} ${color} rounded-full font-semibold flex items-center justify-center shrink-0 border border-black/5`}
    >
      {initials}
    </div>
  );
};

export const ProgressBar: React.FC<{
  value: number;
  tone?: "blue" | "emerald" | "amber" | "rose";
  className?: string;
}> = ({ value, tone = "blue", className = "" }) => {
  const pct = Math.max(0, Math.min(100, value));
  const fill =
    tone === "emerald"
      ? "bg-success"
      : tone === "amber"
        ? "bg-warning"
        : tone === "rose"
          ? "bg-danger"
          : "bg-primary";
  return (
    <div className={`w-full h-1.5 bg-surface-sidebar rounded-full overflow-hidden ${className}`}>
      <div className={`h-full rounded-full transition-all ${fill}`} style={{ width: `${pct}%` }} />
    </div>
  );
};
