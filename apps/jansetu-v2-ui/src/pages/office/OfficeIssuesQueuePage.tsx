import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Sparkles, Inbox } from "lucide-react";
import {
  PageHeader,
  StatusBadge,
  issueStatusVariant,
  priorityVariant,
} from "../../components/ui/Primitives";
import { ISSUES } from "../../data/mockData";

const STATUS_FILTERS = [
  "ALL",
  "REPORTED",
  "ASSIGNED",
  "IN_PROGRESS",
  "ESCALATED",
  "PENDING_CITIZEN_VOTE",
  "RED_FLAGGED",
] as const;

export const OfficeIssuesQueuePage: React.FC = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  const filtered = ISSUES.filter((i) => {
    const q = search.trim().toLowerCase();
    const okSearch =
      !q ||
      i.semanticId.toLowerCase().includes(q) ||
      i.title.toLowerCase().includes(q) ||
      i.category.toLowerCase().includes(q) ||
      (i.assignedToName?.toLowerCase().includes(q) ?? false);
    const okStatus = statusFilter === "ALL" || i.status === statusFilter;
    return okSearch && okStatus;
  });

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
  };

  return (
    <div>
      <PageHeader
        title="Issues Queue"
        subtitle="AI-triaged civic complaints routed to Andheri K-West Ward Office (MUM_KW)."
        badge={<StatusBadge variant="blue">{filtered.length} Issues</StatusBadge>}
      />

      <div className="saas-card p-3.5 mb-4 flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
        <div className="relative w-full lg:w-80 shrink-0">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search semantic ID, title, category..."
            className="saas-input pl-9"
          />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 lg:flex-wrap w-full lg:w-auto -mx-0.5 px-0.5">
          {STATUS_FILTERS.map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition whitespace-nowrap shrink-0 ${
                statusFilter === st
                  ? "bg-primary-soft text-primary-dark border-blue-200"
                  : "bg-white text-ink-variant border-line hover:bg-canvas"
              }`}
            >
              {st === "ALL" ? "All" : st.replace(/_/g, " ")}
            </button>
          ))}
        </div>
      </div>

      <div className="saas-card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <div className="w-11 h-11 rounded-full bg-canvas border border-line flex items-center justify-center mx-auto mb-3 text-ink-muted">
              <Inbox className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-semibold text-ink">No matching issues found</h3>
            <p className="text-xs text-ink-muted mt-1 max-w-sm mx-auto">
              Try adjusting your search query or switching to a different status filter.
            </p>
            <button onClick={resetFilters} className="saas-btn-secondary mt-4">
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-canvas text-[11px] font-medium uppercase tracking-wider text-ink-muted border-b border-line whitespace-nowrap">
                  <th className="px-5 py-3">Issue</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">AI Confidence</th>
                  <th className="px-4 py-3">Assigned JE</th>
                  <th className="px-4 py-3">SLA Left</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-subtle">
                {filtered.map((iss) => (
                  <tr
                    key={iss.id}
                    onClick={() => navigate(`/office/issues/${iss.id}`)}
                    className="hover:bg-primary-soft/40 cursor-pointer transition"
                  >
                    <td className="px-5 py-3 min-w-[260px]">
                      <div className="flex items-center gap-3">
                        <img src={iss.thumbnail} alt="" className="w-10 h-10 rounded-lg object-cover border border-line shrink-0" />
                        <div className="min-w-0">
                          <div className="mono-id mb-0.5 inline-block whitespace-nowrap">{iss.semanticId}</div>
                          <div className="font-medium text-ink line-clamp-1">{iss.title}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusBadge variant={priorityVariant(iss.priority)}>{iss.priority}</StatusBadge>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-ink tabular-nums">
                        <Sparkles className="w-3.5 h-3.5 text-primary shrink-0" />
                        {iss.aiConfidence}%
                      </span>
                    </td>
                    <td className="px-4 py-3 text-ink-variant whitespace-nowrap">
                      {iss.assignedToName ?? "— Unassigned —"}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-xs font-medium whitespace-nowrap">
                      <span className={iss.slaRemainingHours <= 4 ? "text-danger" : "text-ink-variant"}>
                        {iss.slaRemainingHours > 0 ? `${iss.slaRemainingHours}h` : "Expired"}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusBadge variant={issueStatusVariant(iss.status)} dot>
                        {iss.status.replace(/_/g, " ")}
                      </StatusBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
