import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { extractApiError } from "../config/apiClient";
import { fetchMyIssues, supportCivicIssue } from "../services/issueApi";
import type { AuthUser, IssueDetail, Locale } from "../types/api";
import { StitchHeader } from "../components/common/BrandHeader";
import { StatusBadge } from "../components/common/StatusBadge";

interface MyActivityPageProps {
  locale: Locale;
  onLocaleChange: (loc: Locale) => void;
  user: AuthUser | null;
  onOpenAuth: (reason?: string, tab?: "CITIZEN" | "OFFICER") => void;
  onApiError: (msg: string, code?: string, corrId?: string) => void;
  refreshSignal: number;
}

interface ActivityCardItem {
  semanticIssueId: string;
  subcategory: string;
  status: IssueDetail["status"];
  reportedAddress: string;
  supportCount: number;
  aiEstimatedHours: number;
  thumbnailUrl: string;
  hasCurrentUserSupported?: boolean;
}

function fromIssueDetail(i: IssueDetail): ActivityCardItem {
  return {
    semanticIssueId: i.semanticIssueId,
    subcategory: i.subcategory,
    status: i.status,
    reportedAddress: i.reportedAddress,
    supportCount: i.supportCount,
    aiEstimatedHours: i.aiEstimatedHours,
    thumbnailUrl: i.beforeMedia?.thumbnail || i.beforeMedia?.url || "",
    hasCurrentUserSupported: i.hasCurrentUserSupported,
  };
}

export const MyActivityPage: React.FC<MyActivityPageProps> = ({
  locale,
  onLocaleChange,
  user,
  onOpenAuth,
  onApiError,
  refreshSignal,
}) => {
  const navigate = useNavigate();
  const [issues, setIssues] = useState<IssueDetail[]>([]);
  const [tab, setTab] = useState<"reports" | "supported" | "resolved">("reports");
  const [loading, setLoading] = useState(true);

  const loadActivity = useCallback(async () => {
    if (!user) {
      setIssues([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const mine = await fetchMyIssues();
      setIssues(mine);
    } catch (err) {
      const parsed = extractApiError(err);
      onApiError(parsed.message, parsed.code, parsed.correlationId);
    } finally {
      setLoading(false);
    }
  }, [user, onApiError]);

  useEffect(() => {
    loadActivity();
  }, [loadActivity, refreshSignal]);

  const activeReportsList = useMemo(
    () =>
      issues
        .filter(
          (i) =>
            i.isReportedByMe !== false &&
            i.status !== "CLOSED" &&
            i.status !== "DISCARDED"
        )
        .map(fromIssueDetail),
    [issues]
  );

  const supportedList = useMemo(
    () =>
      issues
        .filter((i) => i.hasCurrentUserSupported === true)
        .map(fromIssueDetail),
    [issues]
  );

  const verifyReadyList = useMemo(
    () =>
      issues
        .filter((i) => i.status === "PENDING_CITIZEN_VOTE")
        .map(fromIssueDetail),
    [issues]
  );

  const filtered = useMemo(() => {
    if (tab === "supported") return supportedList;
    if (tab === "resolved") return verifyReadyList;
    return activeReportsList;
  }, [tab, activeReportsList, supportedList, verifyReadyList]);

  const handleSupport = async (
    e: React.MouseEvent,
    semanticId: string
  ) => {
    e.stopPropagation();
    if (!user) {
      onOpenAuth("Verify your +91 mobile number to +1 Support this issue.");
      return;
    }
    try {
      await supportCivicIssue(semanticId);
      await loadActivity();
    } catch (err) {
      const parsed = extractApiError(err);
      onApiError(parsed.message, parsed.code, parsed.correlationId);
    }
  };

  return (
    <div className="bg-surface text-on-surface min-h-screen flex flex-col">
      <StitchHeader
        variant="tab"
        title="JanSetu"
        subtitle="My Activity"
        locale={locale}
        onLocaleChange={onLocaleChange}
        user={user}
        onOpenAuth={() => onOpenAuth()}
      />

      <main className="w-full max-w-2xl mx-auto px-4 pt-20 pb-24 space-y-4">
        {/* Activity Summary - Click to filter */}
        <section
          aria-label="Activity Summary"
          className="grid grid-cols-3 gap-2.5 w-full"
        >
          <button
            type="button"
            onClick={() => setTab("reports")}
            className={`bg-surface-container-lowest rounded-xl p-3 shadow-sm flex flex-col items-start justify-between gap-2 text-left transition-all ${
              tab === "reports" ? "ring-2 ring-primary" : ""
            }`}
          >
            <div className="w-8 h-8 rounded-lg bg-primary-fixed flex items-center justify-center text-on-primary-fixed">
              <span className="material-symbols-outlined text-[18px]">
                campaign
              </span>
            </div>
            <div>
              <div className="font-heading text-[22px] font-semibold text-on-surface tabular-nums leading-tight">
                {activeReportsList.length}
              </div>
              <div className="text-[11px] font-medium text-on-surface-variant">
                Active Reports
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setTab("supported")}
            className={`bg-surface-container-lowest rounded-xl p-3 shadow-sm flex flex-col items-start justify-between gap-2 text-left transition-all ${
              tab === "supported" ? "ring-2 ring-primary" : ""
            }`}
          >
            <div className="w-8 h-8 rounded-lg bg-secondary-container flex items-center justify-center text-on-secondary-container">
              <span className="material-symbols-outlined text-[18px]">
                thumb_up
              </span>
            </div>
            <div>
              <div className="font-heading text-[22px] font-semibold text-on-surface tabular-nums leading-tight">
                {supportedList.length}
              </div>
              <div className="text-[11px] font-medium text-on-surface-variant">
                Supported
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setTab("resolved")}
            className={`bg-surface-container-lowest rounded-xl p-3 shadow-sm flex flex-col items-start justify-between gap-2 text-left transition-all ${
              tab === "resolved" ? "ring-2 ring-primary" : ""
            }`}
          >
            <div className="w-8 h-8 rounded-lg bg-tertiary-fixed flex items-center justify-center text-on-tertiary-fixed-variant">
              <span className="material-symbols-outlined text-[18px]">
                verified
              </span>
            </div>
            <div>
              <div className="font-heading text-[22px] font-semibold text-on-surface tabular-nums leading-tight">
                {verifyReadyList.length}
              </div>
              <div className="text-[11px] font-medium text-on-surface-variant">
                Verify Ready
              </div>
            </div>
          </button>
        </section>

        {/* Tab Switcher */}
        <section aria-label="Filter Activity" className="w-full">
          <div
            className="bg-surface-container-low p-1 rounded-xl grid grid-cols-3 gap-1"
            role="tablist"
          >
            {(
              [
                { id: "reports", label: "Active Reports" },
                { id: "supported", label: "Supported" },
                { id: "resolved", label: "Verify Ready" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`h-11 rounded-lg text-xs font-semibold flex items-center justify-center transition-all ${
                  tab === t.id
                    ? "bg-surface-container-lowest text-primary shadow-sm"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </section>

        {/* Issue Cards */}
        <section className="flex flex-col gap-3 w-full">
          {!user ? (
            <div className="bg-surface-container-lowest rounded-xl p-6 text-center shadow-sm space-y-3">
              <p className="text-sm font-medium text-on-surface">
                Sign in to view your reported issues.
              </p>
              <button
                type="button"
                onClick={() => onOpenAuth("Verify your mobile number to view your reported issues.")}
                className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold"
              >
                Sign In
              </button>
            </div>
          ) : loading ? (
            <div className="space-y-3 animate-pulse">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-28 rounded-xl bg-surface-container" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="bg-surface-container-lowest rounded-xl p-6 text-center text-sm text-on-surface-variant shadow-sm">
              {tab === "reports"
                ? "No active reports found."
                : tab === "supported"
                ? "No issues with community support yet."
                : "No issues awaiting citizen verification."}
            </div>
          ) : (
            filtered.map((issue) => (
              <article
                key={issue.semanticIssueId}
                onClick={() =>
                  navigate(`/issue/${issue.semanticIssueId}`)
                }
                className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex gap-4 items-start cursor-pointer hover:shadow-md transition-shadow"
              >
                {issue.thumbnailUrl ? (
                  <img
                    src={issue.thumbnailUrl}
                    alt={issue.subcategory}
                    className="w-20 h-20 rounded-lg object-cover shrink-0 bg-surface-container"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-lg shrink-0 bg-surface-container flex items-center justify-center text-on-surface-variant">
                    <span className="material-symbols-outlined text-[24px]">image</span>
                  </div>
                )}
                <div className="flex flex-col flex-1 min-w-0 gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-medium text-on-surface-variant tracking-wide truncate">
                      {issue.semanticIssueId}
                    </span>
                    <StatusBadge status={issue.status} compact />
                  </div>

                  <h3 className="font-heading text-base font-semibold text-on-surface truncate">
                    {issue.subcategory}
                  </h3>

                  <div className="flex items-center gap-1 text-on-surface-variant">
                    <span className="material-symbols-outlined text-[15px] shrink-0">
                      location_on
                    </span>
                    <span className="text-xs truncate">
                      {issue.reportedAddress}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      disabled={issue.hasCurrentUserSupported}
                      onClick={(e) =>
                        handleSupport(e, issue.semanticIssueId)
                      }
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                        issue.hasCurrentUserSupported
                          ? "bg-secondary-container text-on-secondary-container"
                          : "bg-surface-container-low text-on-surface-variant hover:bg-secondary-container hover:text-on-secondary-container"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[16px]">
                        arrow_upward
                      </span>
                      <span className="tabular-nums">
                        {issue.supportCount} supporters
                      </span>
                    </button>

                    {issue.status === "PENDING_CITIZEN_VOTE" ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/vote/${issue.semanticIssueId}`);
                        }}
                        className="px-3 py-1 rounded-lg bg-secondary text-on-secondary text-xs font-semibold hover:bg-on-secondary-fixed-variant transition-colors"
                      >
                        Verify &amp; Vote
                      </button>
                    ) : (
                      <span className="text-[11px] font-medium text-on-surface-variant">
                        AI SLA {issue.aiEstimatedHours}h
                      </span>
                    )}
                  </div>
                </div>
              </article>
            ))
          )}
        </section>
      </main>
    </div>
  );
};
