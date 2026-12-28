import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, Share2, Clock, CheckCircle2, X } from "lucide-react";
import { PageHeader, StatusBadge, priorityVariant } from "../../components/ui/Primitives";
import { ISSUES } from "../../data/mockData";

export const DeptEscalationsPage: React.FC = () => {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<"ALL" | "CRITICAL" | "TWEETED">("ALL");
  const [nudgedIds, setNudgedIds] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<string | null>(null);

  const list = ISSUES.filter((i) => {
    if (filter === "CRITICAL") return i.priority === "CRITICAL";
    if (filter === "TWEETED") return i.socialMediaEscalated;
    return true;
  });

  const handleNudge = (issueId: string, semanticId: string, officeName: string) => {
    setNudgedIds((prev) => ({ ...prev, [issueId]: true }));
    setToast(`SLA nudge sent to Office Head of ${officeName} for ${semanticId}.`);
  };

  return (
    <div>
      <PageHeader
        title="Escalations & SLA Alerts"
        subtitle="Real-time breach queue, 24h unviewed checks, and Tier-4 social media auto-tweet guard."
        badge={<StatusBadge variant="rose" dot>2 Critical Breaches</StatusBadge>}
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            {(["ALL", "CRITICAL", "TWEETED"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition whitespace-nowrap ${
                  filter === f
                    ? "bg-primary-soft text-primary-dark border-blue-200"
                    : "bg-white text-ink-variant border-line hover:bg-canvas"
                }`}
              >
                {f === "ALL" ? "All Alerts" : f === "CRITICAL" ? "Critical SLA" : "Auto-Tweeted"}
              </button>
            ))}
          </div>
        }
      />

      {toast && (
        <div
          role="status"
          className="mb-4 p-3.5 rounded-xl bg-success-soft border border-success-border flex items-center justify-between gap-3 text-sm text-success-dark"
        >
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className="truncate sm:whitespace-normal">{toast}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="p-1 rounded-md hover:bg-black/5 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {list.length === 0 ? (
        <div className="saas-card p-10 text-center">
          <h3 className="text-sm font-semibold text-ink">No escalations match this filter</h3>
          <p className="text-xs text-ink-muted mt-1">Switch back to All Alerts to view the full queue.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {list.map((iss) => {
            const isNudged = Boolean(nudgedIds[iss.id]);
            return (
              <div
                key={iss.id}
                className="saas-card p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 min-w-0"
              >
                <div className="flex items-start gap-3 sm:gap-4 min-w-0 flex-1">
                  <img
                    src={iss.thumbnail}
                    alt={iss.title}
                    className="w-14 h-14 sm:w-16 sm:h-16 rounded-lg object-cover border border-line shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap mb-1">
                      <span className="mono-id">{iss.semanticId}</span>
                      <StatusBadge variant={priorityVariant(iss.priority)}>{iss.priority}</StatusBadge>
                      {iss.socialMediaEscalated && (
                        <StatusBadge variant="indigo">
                          <Share2 className="w-3 h-3" /> Tier-4 Tweeted
                        </StatusBadge>
                      )}
                    </div>
                    <h3 className="text-sm font-semibold text-ink break-words">{iss.title}</h3>
                    <p className="text-xs text-ink-muted mt-0.5 break-words">
                      {iss.officeName} · Assigned: {iss.assignedToName ?? "Unassigned"} · {iss.supporters} citizen supports
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-line-subtle shrink-0">
                  <div className="text-left lg:text-right">
                    <div className="text-xs font-semibold tabular-nums flex items-center gap-1 lg:justify-end text-danger whitespace-nowrap">
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      {iss.slaRemainingHours > 0 ? `${iss.slaRemainingHours}h left` : "Breached"}
                    </div>
                    <div className="text-[11px] text-ink-muted whitespace-nowrap">AI Conf: {iss.aiConfidence}%</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isNudged}
                      onClick={() => handleNudge(iss.id, iss.semanticId, iss.officeName)}
                      className={`saas-btn-secondary whitespace-nowrap ${
                        isNudged ? "opacity-60 cursor-not-allowed" : ""
                      }`}
                    >
                      {isNudged ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5 text-warning shrink-0" />
                      )}
                      {isNudged ? "Nudged" : "Nudge Head"}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(`/office/issues/${iss.id}`)}
                      className="saas-btn-primary whitespace-nowrap"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      Review
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
