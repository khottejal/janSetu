import type { DepartmentCode, IssueStatus, SeverityLevel } from "../types/api";

export interface CategoryMeta {
  code: DepartmentCode;
  labelKey: string;
  shortName: string;
  fullName: string;
  color: string;
  bgTint: string;
  borderTint: string;
  emoji: string;
  defaultHours: number;
}

export const CIVIC_CATEGORIES: Record<DepartmentCode, CategoryMeta> = {
  RD: {
    code: "RD",
    labelKey: "cat_RD",
    shortName: "Roads",
    fullName: "Roads & Bridges Department",
    color: "#DC2626",
    bgTint: "#FEE2E2",
    borderTint: "#FECACA",
    emoji: "🛣️",
    defaultHours: 48,
  },
  WS: {
    code: "WS",
    labelKey: "cat_WS",
    shortName: "Water",
    fullName: "Water Supply & Distribution",
    color: "#0284C7",
    bgTint: "#E0F2FE",
    borderTint: "#BAE6FD",
    emoji: "💧",
    defaultHours: 24,
  },
  DS: {
    code: "DS",
    labelKey: "cat_DS",
    shortName: "Drainage",
    fullName: "Drainage & Sewerage",
    color: "#D97706",
    bgTint: "#FEF3C7",
    borderTint: "#FDE68A",
    emoji: "🕳️",
    defaultHours: 18,
  },
  EL: {
    code: "EL",
    labelKey: "cat_EL",
    shortName: "Power",
    fullName: "Street Lighting & Electrical",
    color: "#CA8A04",
    bgTint: "#FEF9C3",
    borderTint: "#FEF08A",
    emoji: "⚡",
    defaultHours: 36,
  },
  SW: {
    code: "SW",
    labelKey: "cat_SW",
    shortName: "Waste",
    fullName: "Solid Waste Management",
    color: "#059669",
    bgTint: "#D1FAE5",
    borderTint: "#A7F3D0",
    emoji: "🗑️",
    defaultHours: 12,
  },
  EN: {
    code: "EN",
    labelKey: "cat_EN",
    shortName: "Encroachment",
    fullName: "Encroachment & Public Safety",
    color: "#7C3AED",
    bgTint: "#EDE9FE",
    borderTint: "#DDD6FE",
    emoji: "🚧",
    defaultHours: 240,
  },
};

export const CATEGORY_LIST: CategoryMeta[] = Object.values(CIVIC_CATEGORIES);

export interface StatusStyleMeta {
  status: IssueStatus;
  labelKey: string;
  label: string;
  color: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  pinHex: string;
}

export const ISSUE_STATUS_META: Record<IssueStatus, StatusStyleMeta> = {
  REPORTED: {
    status: "REPORTED",
    labelKey: "status_REPORTED",
    label: "Open / Reported",
    color: "#DC2626",
    bgClass: "bg-red-50",
    textClass: "text-red-700",
    borderClass: "border-red-200",
    pinHex: "#DC2626",
  },
  REOPENED: {
    status: "REOPENED",
    labelKey: "status_REOPENED",
    label: "Reopened (Citizen Rejected)",
    color: "#DC2626",
    bgClass: "bg-red-100",
    textClass: "text-red-800",
    borderClass: "border-red-300",
    pinHex: "#DC2626",
  },
  WORK_ASSIGNED: {
    status: "WORK_ASSIGNED",
    labelKey: "status_WORK_ASSIGNED",
    label: "Work Assigned",
    color: "#D97706",
    bgClass: "bg-amber-50",
    textClass: "text-amber-800",
    borderClass: "border-amber-200",
    pinHex: "#D97706",
  },
  WORK_IN_PROGRESS: {
    status: "WORK_IN_PROGRESS",
    labelKey: "status_WORK_IN_PROGRESS",
    label: "In Progress",
    color: "#D97706",
    bgClass: "bg-amber-50",
    textClass: "text-amber-800",
    borderClass: "border-amber-200",
    pinHex: "#D97706",
  },
  REDIRECTED: {
    status: "REDIRECTED",
    labelKey: "status_REDIRECTED",
    label: "Redirected",
    color: "#D97706",
    bgClass: "bg-amber-50",
    textClass: "text-amber-800",
    borderClass: "border-amber-200",
    pinHex: "#D97706",
  },
  PENDING_CITIZEN_VOTE: {
    status: "PENDING_CITIZEN_VOTE",
    labelKey: "status_PENDING_CITIZEN_VOTE",
    label: "Verify Repair Vote",
    color: "#0284C7",
    bgClass: "bg-sky-50",
    textClass: "text-sky-700",
    borderClass: "border-sky-200",
    pinHex: "#0284C7",
  },
  CLOSED: {
    status: "CLOSED",
    labelKey: "status_CLOSED",
    label: "Closed (Verified)",
    color: "#059669",
    bgClass: "bg-emerald-50",
    textClass: "text-emerald-700",
    borderClass: "border-emerald-200",
    pinHex: "#059669",
  },
  RED_FLAGGED: {
    status: "RED_FLAGGED",
    labelKey: "status_RED_FLAGGED",
    label: "Red Flagged (Review)",
    color: "#BE123C",
    bgClass: "bg-rose-50",
    textClass: "text-rose-800",
    borderClass: "border-rose-200",
    pinHex: "#BE123C",
  },
  DISCARDED: {
    status: "DISCARDED",
    labelKey: "status_DISCARDED",
    label: "Discarded (Purged)",
    color: "#BE123C",
    bgClass: "bg-rose-100",
    textClass: "text-rose-900",
    borderClass: "border-rose-300",
    pinHex: "#BE123C",
  },
};

export const SEVERITY_STYLES: Record<SeverityLevel, { label: string; className: string }> = {
  CRITICAL: {
    label: "CRITICAL",
    className: "bg-rose-100 text-rose-800 border-rose-300",
  },
  HIGH: {
    label: "HIGH",
    className: "bg-red-50 text-red-700 border-red-200",
  },
  MEDIUM: {
    label: "MEDIUM",
    className: "bg-amber-50 text-amber-800 border-amber-200",
  },
  LOW: {
    label: "LOW",
    className: "bg-slate-100 text-slate-700 border-slate-200",
  },
};

export const RED_FLAG_REASONS = [
  { code: "NO_DEFECT_FOUND", label: "No physical defect found at site" },
  { code: "STAGED_AI_MEDIA", label: "Staged / AI-generated / misleading photo" },
  { code: "PRIVATE_PROPERTY", label: "Private property — non-municipal jurisdiction" },
  { code: "DUPLICATE_VANDAL", label: "Duplicate vandal / spam report" },
] as const;
