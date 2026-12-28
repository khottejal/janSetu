import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, MapPin, Battery, ArrowUpRight, Search, Users } from "lucide-react";
import { PageHeader, StatusBadge, Avatar, ProgressBar } from "../../components/ui/Primitives";
import { FIELD_OFFICERS } from "../../data/mockData";

export const OfficeOfficersPage: React.FC = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");

  const filtered = FIELD_OFFICERS.filter((je) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      je.name.toLowerCase().includes(q) ||
      je.role.toLowerCase().includes(q) ||
      je.status.toLowerCase().replace("_", " ").includes(q) ||
      je.employeeId.toLowerCase().includes(q) ||
      je.lastLocation.toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <PageHeader
        title="Field Officers Directory"
        subtitle="Junior Engineers (JEs), Sub-Officers, and Ward Inspectors assigned to this office."
        badge={<StatusBadge variant="emerald">{filtered.length} Personnel</StatusBadge>}
        actions={
          <button onClick={() => navigate("/office/officers/new")} className="saas-btn-primary">
            <Plus className="w-4 h-4" />
            Add Field JE / Sub-Officer
          </button>
        }
      />

      <div className="saas-card p-3.5 mb-4 flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by name, role, ID, status, or location..."
            className="saas-input pl-9"
          />
        </div>
        {search && (
          <button onClick={() => setSearch("")} className="text-xs font-medium text-primary hover:underline self-start sm:self-auto">
            Reset Search
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="saas-card px-6 py-14 text-center">
          <div className="w-11 h-11 rounded-full bg-canvas border border-line flex items-center justify-center mx-auto mb-3 text-ink-muted">
            <Users className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-semibold text-ink">No field officers match your search</h3>
          <p className="text-xs text-ink-muted mt-1">Try searching by a different name, role, or duty status.</p>
          <button onClick={() => setSearch("")} className="saas-btn-secondary mt-4">
            Clear Search
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((je) => (
            <div
              key={je.id}
              onClick={() => navigate(`/office/officers/${je.id}`)}
              className="saas-card p-4 sm:p-5 hover:border-primary/40 hover:shadow-popover cursor-pointer transition space-y-4 min-w-0"
            >
              <div className="flex flex-wrap sm:flex-nowrap items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <Avatar name={je.name} size="lg" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-ink truncate">{je.name}</div>
                    <div className="text-xs text-ink-muted truncate">{je.role}</div>
                    <span className="mono-id mt-1 inline-block">{je.employeeId}</span>
                  </div>
                </div>
                <StatusBadge
                  variant={je.status === "ON_SITE" ? "emerald" : je.status === "IN_TRANSIT" ? "blue" : "slate"}
                  dot
                  className="shrink-0"
                >
                  {je.status.replace("_", " ")}
                </StatusBadge>
              </div>

              <div className="text-xs text-ink-muted flex items-center justify-between gap-3 border-t border-line-subtle pt-3">
                <span className="flex items-center gap-1 min-w-0 flex-1">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{je.lastLocation}</span>
                </span>
                <span className="flex items-center gap-1 shrink-0 tabular-nums whitespace-nowrap">
                  <Battery className="w-3.5 h-3.5" /> {je.batteryPct}%
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs gap-2">
                  <span className="text-ink-muted">SLA On-Time Rate</span>
                  <span className="font-semibold tabular-nums text-ink">{je.slaRate}%</span>
                </div>
                <ProgressBar value={je.slaRate} tone={je.slaRate >= 92 ? "emerald" : "amber"} />
                <div className="flex justify-between text-xs text-ink-muted pt-1 gap-2">
                  <span className="truncate">{je.assignedCount} Active · {je.completedMonth} Closed</span>
                  <span className="inline-flex items-center text-primary font-medium shrink-0">
                    Profile <ArrowUpRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
