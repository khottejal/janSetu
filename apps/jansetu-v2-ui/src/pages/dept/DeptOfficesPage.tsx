import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Search, MapPin, Phone, Users, ArrowUpRight, RotateCcw } from "lucide-react";
import { PageHeader, StatusBadge, Avatar, ProgressBar } from "../../components/ui/Primitives";
import { OFFICES } from "../../data/mockData";

export const DeptOfficesPage: React.FC = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");

  const filtered = OFFICES.filter((o) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      o.name.toLowerCase().includes(q) ||
      o.headName.toLowerCase().includes(q) ||
      o.code.toLowerCase().includes(q);
    const matchesType = typeFilter === "ALL" || o.type === typeFilter;
    return matchesSearch && matchesType;
  });

  const resetFilters = () => {
    setSearch("");
    setTypeFilter("ALL");
  };

  return (
    <div>
      <PageHeader
        title="Offices & Office Heads Directory"
        subtitle="Manage subordinate ward offices, divisional PWD units, and assigned heads."
        badge={<StatusBadge variant="slate">{OFFICES.length} Offices</StatusBadge>}
        actions={
          <button onClick={() => navigate("/dept/offices/new")} className="saas-btn-primary">
            <Plus className="w-4 h-4" />
            Add New Office
          </button>
        }
      />

      {/* Filter Toolbar */}
      <div className="saas-card p-3.5 mb-5 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search office name, code, or head..."
            className="saas-input pl-9"
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap w-full lg:w-auto">
          {["ALL", "WARD_OFFICE", "DIVISIONAL_PWD", "NHAI_PIU", "DISCOM_SUB"].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition whitespace-nowrap ${
                typeFilter === t
                  ? "bg-primary-soft text-primary-dark border-blue-200"
                  : "bg-white text-ink-variant border-line hover:bg-canvas"
              }`}
            >
              {t === "ALL" ? "All Types" : t.replace(/_/g, " ")}
            </button>
          ))}
        </div>
      </div>

      {/* Office Directory Grid / Empty State */}
      {filtered.length === 0 ? (
        <div className="saas-card p-10 text-center flex flex-col items-center justify-center gap-3">
          <div className="w-11 h-11 rounded-full bg-surface-sidebar flex items-center justify-center text-ink-muted">
            <Search className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-ink">No matching offices found</h3>
            <p className="text-xs text-ink-muted mt-1">
              Try adjusting your search query or selecting a different office type filter.
            </p>
          </div>
          <button type="button" onClick={resetFilters} className="saas-btn-secondary mt-1">
            <RotateCcw className="w-3.5 h-3.5" />
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((off) => (
            <div
              key={off.id}
              onClick={() => navigate(`/dept/offices/${off.id}`)}
              className="saas-card p-4 sm:p-5 hover:border-primary/40 hover:shadow-popover transition cursor-pointer flex flex-col justify-between gap-4 min-w-0"
            >
              <div className="min-w-0">
                <div className="flex items-start justify-between gap-2 flex-wrap mb-3">
                  <span className="mono-id">{off.code}</span>
                  <StatusBadge variant={off.status === "ACTIVE" ? "emerald" : "amber"} dot>
                    {off.status === "ACTIVE" ? "Active" : "On Watch"}
                  </StatusBadge>
                </div>
                <h3 className="text-base font-semibold text-ink tracking-tight">{off.name}</h3>
                <p className="text-xs text-ink-muted flex items-center gap-1 mt-1">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{off.coverageArea}</span>
                </p>

                <div className="mt-4 pt-4 border-t border-line-subtle flex items-center gap-3">
                  <Avatar name={off.headName} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-ink truncate">{off.headName}</div>
                    <div className="text-xs text-ink-muted flex items-center gap-1">
                      <Phone className="w-3 h-3 shrink-0" />
                      <span className="truncate">{off.headPhone}</span>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-ink-muted shrink-0" />
                </div>
              </div>

              <div className="space-y-2.5 pt-3 border-t border-line-subtle">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="text-ink-muted flex items-center gap-1 whitespace-nowrap">
                    <Users className="w-3.5 h-3.5 shrink-0" /> {off.officersCount} Field JEs
                  </span>
                  <span className="text-ink-variant font-medium tabular-nums whitespace-nowrap">
                    {off.activeIssues} Open Issues
                  </span>
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-ink-muted">SLA Compliance</span>
                    <span className="font-semibold tabular-nums text-ink">{off.slaCompliance}%</span>
                  </div>
                  <ProgressBar
                    value={off.slaCompliance}
                    tone={off.slaCompliance >= 90 ? "emerald" : off.slaCompliance >= 85 ? "amber" : "rose"}
                  />
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {off.issueScope.slice(0, 3).map((sc) => (
                    <span
                      key={sc}
                      className="text-[11px] bg-surface-sidebar text-ink-variant px-2 py-0.5 rounded-md border border-line"
                    >
                      {sc}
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
