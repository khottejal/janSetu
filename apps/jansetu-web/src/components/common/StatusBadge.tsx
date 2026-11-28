import React, { useState } from "react";
import { Check, Copy, X } from "lucide-react";
import {
  CIVIC_CATEGORIES,
  ISSUE_STATUS_META,
  SEVERITY_STYLES,
} from "../../constants/categories";
import type { DepartmentCode, IssueStatus, SeverityLevel } from "../../types/api";

export const StatusBadge: React.FC<{ status: IssueStatus; compact?: boolean }> = ({
  status,
  compact = false,
}) => {
  const meta = ISSUE_STATUS_META[status];
  const colorClasses =
    status === "REPORTED" || status === "REOPENED"
      ? "bg-error-container text-on-error-container"
      : status === "RED_FLAGGED" || status === "DISCARDED"
      ? "bg-fraud-crimson text-white"
      : status === "PENDING_CITIZEN_VOTE" || status === "CLOSED"
      ? "bg-secondary-container text-on-secondary-container"
      : "bg-tertiary-fixed text-on-tertiary-fixed";

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-semibold shrink-0 ${
        compact ? "px-2.5 py-0.5 text-[11px]" : "px-3 py-1 text-xs"
      } ${colorClasses}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          status === "REOPENED" ? "animate-ping" : ""
        }`}
        style={{
          backgroundColor:
            status === "RED_FLAGGED" || status === "DISCARDED"
              ? "#FFFFFF"
              : meta.color,
        }}
      />
      <span>{meta.label}</span>
    </span>
  );
};

export const SeverityBadge: React.FC<{ severity: SeverityLevel }> = ({
  severity,
}) => {
  const s = SEVERITY_STYLES[severity];
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold shadow-sm ${
        severity === "CRITICAL" || severity === "HIGH"
          ? "bg-error-container text-on-error-container"
          : severity === "MEDIUM"
          ? "bg-tertiary-fixed text-on-tertiary-fixed"
          : "bg-surface-container text-on-surface"
      }`}
    >
      <span className="material-symbols-outlined text-[14px]">warning</span>
      <span>{s.label} Severity</span>
    </span>
  );
};

export const CategoryBadge: React.FC<{ departmentCode: DepartmentCode }> = ({
  departmentCode,
}) => {
  const cat = CIVIC_CATEGORIES[departmentCode];
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-high text-on-surface text-xs font-semibold">
      <span>{cat.emoji}</span>
      <span>{cat.shortName}</span>
    </span>
  );
};

export const SemanticIdBadge: React.FC<{ semanticId: string }> = ({
  semanticId,
}) => (
  <span className="inline-flex items-center px-2.5 py-0.5 rounded bg-primary text-on-primary font-mono text-xs font-semibold tracking-wider tabular-nums">
    {semanticId}
  </span>
);

export const TraceableErrorToast: React.FC<{
  message: string;
  code?: string;
  correlationId?: string;
  onDismiss: () => void;
}> = ({ message, code, correlationId, onDismiss }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!correlationId) return;
    navigator.clipboard?.writeText(correlationId).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      role="alert"
      className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[70] w-[calc(100%-2rem)] max-w-md bg-surface-container-lowest border border-error/30 rounded-2xl shadow-float p-3.5 flex items-start gap-3"
    >
      <div className="w-9 h-9 rounded-xl bg-error-container text-on-error-container flex items-center justify-center shrink-0">
        <span className="material-symbols-outlined text-[20px]">gpp_maybe</span>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-error uppercase tracking-wide">
            {code || "ACTION_BLOCKED"}
          </span>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss error"
            className="p-1 rounded-lg text-on-surface-variant hover:bg-surface-container-low"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-sm text-on-surface font-medium mt-0.5 leading-snug">
          {message}
        </p>
        {correlationId && (
          <button
            type="button"
            onClick={handleCopy}
            className="mt-1.5 inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-surface-container-low hover:bg-surface-container text-primary font-mono text-[11px]"
          >
            {copied ? (
              <Check className="w-3 h-3 text-secondary" />
            ) : (
              <Copy className="w-3 h-3" />
            )}
            <span>Ref: {correlationId}</span>
          </button>
        )}
      </div>
    </div>
  );
};

export const RuralOfflineBanner: React.FC<{ visible: boolean; text: string }> = ({
  visible,
  text,
}) => {
  if (!visible) return null;
  return (
    <div className="bg-tertiary-fixed border-b border-tertiary-fixed-dim px-4 py-2 flex items-center justify-center gap-2 text-on-tertiary-fixed text-xs font-semibold z-50 relative">
      <span className="material-symbols-outlined text-[16px]">wifi_off</span>
      <span>{text}</span>
    </div>
  );
};
