import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Building2, ArrowUpRight, Search, X } from "lucide-react";
import { PageHeader, StatusBadge, Avatar, ProgressBar } from "../../components/ui/Primitives";
import { DEPARTMENTS, Department } from "../../data/mockData";

type StatusFilter = "ALL" | Department["status"];

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "All Statuses" },
  { value: "ACTIVE", label: "Active" },
  { value: "REVIEW", label: "Review" },
  { value: "DEGRADED", label: "Degraded" },
];

export const AdminDepartmentsPage: React.FC = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DEPARTMENTS.filter((d) => {
      if (statusFilter !== "ALL" && d.status !== statusFilter) return false;
      if (!q) return true;
      return (
        d.name.toLowerCase().includes(q) ||
        d.code.toLowerCase().includes(q) ||
        d.headName.toLowerCase().includes(q) ||
        d.headEmail.toLowerCase().includes(q) ||
        d.categories.some((c) => c.toLowerCase().includes(q))
      );
    });
  }, [query, statusFilter]);

  const hasFilters = query.trim().length > 0 || statusFilter !== "ALL";

  const clearFilters = () => {
    setQuery("");
    setStatusFilter("ALL");
  };

  return (
    <div>
      <PageHeader
        title="Departments Directory"
        subtitle="Manage all civic departments, appointed heads, SLA targets, and budgets."
        badge={<StatusBadge variant="indigo">Screen A3</StatusBadge>}
        actions={
          <button onClick={() => navigate("/admin/departments/new")} className="saas-btn-primary w-full sm:w-auto justify-center">
            <Plus className="w-4 h-4" />
            Add New Department
          </button>
        }
      />

      <div className="saas-card p-3.5 sm:p-4 mb-5 flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by department, code, head, or category..."
            className="saas-input pl-9 pr-8 w-full"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 md:pb-0">
          {STATUS_OPTIONS.map((opt) => {
            const active = statusFilter === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStatusFilter(opt.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap transition ${
                  active
                    ? "bg-primary text-white border-primary"
                    : "bg-white text-ink-variant border-line hover:bg-canvas"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="saas-card p-10 text-center space-y-3">
          <div className="w-11 h-11 rounded-full bg-surface-sidebar text-ink-muted mx-auto flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-ink">No departments match your filters</h3>
            <p className="text-xs text-ink-muted mt-1">
              Try adjusting your search query or switching the status filter.
            </p>
          </div>
          {hasFilters && (
            <button type="button" onClick={clearFilters} className="saas-btn-secondary mx-auto">
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((d) => (
            <div
              key={d.id}
              onClick={() => navigate(`/admin/departments/${d.id}`)}
              className="saas-card p-4 sm:p-5 hover:border-primary/40 hover:shadow-popover cursor-pointer transition flex flex-col justify-between gap-4 min-w-0"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <span className="mono-id">{d.code}</span>
                  <StatusBadge
                    variant={d.status === "ACTIVE" ? "emerald" : d.status === "REVIEW" ? "amber" : "rose"}
                    dot
                  >
                    {d.status}
                  </StatusBadge>
                </div>
                <h3 className="text-base font-semibold text-ink leading-snug">{d.name}</h3>
                <p className="text-xs text-ink-muted mt-0.5 flex items-center gap-1 flex-wrap">
                  <Building2 className="w-3.5 h-3.5 shrink-0" /> {d.officesCount} offices · {d.activeIssues} open issues
                </p>

                <div className="mt-4 pt-4 border-t border-line-subtle flex items-center gap-3">
                  <Avatar name={d.headName} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-ink truncate">{d.headName}</div>
                    <div className="text-xs text-ink-muted truncate">{d.headEmail}</div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-ink-muted shrink-0" />
                </div>
              </div>

              <div className="space-y-2 pt-3 border-t border-line-subtle">
                <div className="flex justify-between text-xs">
                  <span className="text-ink-muted">SLA Compliance</span>
                  <span className="font-semibold tabular-nums">{d.slaCompliance}%</span>
                </div>
                <ProgressBar value={d.slaCompliance} tone={d.slaCompliance >= 90 ? "emerald" : "amber"} />
                <div className="flex flex-wrap gap-1 pt-1">
                  {d.categories.slice(0, 3).map((c) => (
                    <span key={c} className="text-[11px] bg-surface-sidebar px-2 py-0.5 rounded border border-line text-ink-variant">
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
