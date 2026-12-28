import React from "react";
import { useNavigate } from "react-router-dom";
import { ClipboardList, Users, Clock, CheckCircle2, ArrowRight, Plus, MapPin } from "lucide-react";
import {
  PageHeader,
  StatCard,
  StatusBadge,
  Avatar,
  issueStatusVariant,
  priorityVariant,
} from "../../components/ui/Primitives";
import { ISSUES, FIELD_OFFICERS } from "../../data/mockData";

export const OfficeDashboardPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div>
      <PageHeader
        title="Office Dashboard Overview"
        subtitle="Andheri K-West Ward Office (MUM_KW) · Head: Priya Sharma"
        badge={<StatusBadge variant="emerald" dot>16 Field JEs Active</StatusBadge>}
        actions={
          <>
            <button onClick={() => navigate("/office/map")} className="saas-btn-secondary">
              <MapPin className="w-4 h-4" />
              Live Field Map
            </button>
            <button onClick={() => navigate("/office/officers/new")} className="saas-btn-primary">
              <Plus className="w-4 h-4" />
              Add Field JE
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Assigned Queue" value={34} delta="-4" trend="up" hint="since morning" icon={ClipboardList} tone="blue" />
        <StatCard label="SLA At Risk (<6h)" value={5} delta="+2" trend="down" hint="needs dispatch" icon={Clock} tone="rose" />
        <StatCard label="Field JEs On Duty" value="12 / 16" hint="3 on-site now" icon={Users} tone="emerald" />
        <StatCard label="Resolved Today" value={11} delta="+22%" trend="up" hint="avg 15.2h" icon={CheckCircle2} tone="emerald" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Live Triage Queue */}
        <div className="saas-card lg:col-span-2 overflow-hidden min-w-0">
          <div className="px-4 sm:px-5 py-4 border-b border-line flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-ink">Priority Issues Queue</h2>
              <p className="text-xs text-ink-muted truncate">Click any row to inspect AI verification &amp; assign a JE</p>
            </div>
            <button
              onClick={() => navigate("/office/issues")}
              className="text-xs font-medium text-primary hover:underline flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              Open Full Queue <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-line-subtle">
            {ISSUES.slice(0, 4).map((iss) => (
              <div
                key={iss.id}
                onClick={() => navigate(`/office/issues/${iss.id}`)}
                className="px-4 sm:px-5 py-3.5 hover:bg-canvas cursor-pointer transition flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-4"
              >
                <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                  <img
                    src={iss.thumbnail}
                    alt={iss.title}
                    className="w-11 h-11 rounded-lg object-cover border border-line shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap mb-1">
                      <span className="mono-id whitespace-nowrap">{iss.semanticId}</span>
                      <StatusBadge variant={priorityVariant(iss.priority)}>{iss.priority}</StatusBadge>
                    </div>
                    <div className="text-sm font-medium text-ink line-clamp-2 sm:truncate">{iss.title}</div>
                  </div>
                </div>
                <div className="flex items-center justify-between sm:block sm:text-right shrink-0 pl-14 sm:pl-0 sm:space-y-1 gap-2">
                  <StatusBadge variant={issueStatusVariant(iss.status)}>
                    {iss.status.replace(/_/g, " ")}
                  </StatusBadge>
                  <div className="text-[11px] text-ink-muted whitespace-nowrap">
                    {iss.assignedToName ? `JE: ${iss.assignedToName}` : "Unassigned"}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Field Officers Pulse */}
        <div className="saas-card overflow-hidden min-w-0">
          <div className="px-4 sm:px-5 py-4 border-b border-line flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-ink">Field Officers Live</h2>
            <button onClick={() => navigate("/office/officers")} className="text-xs text-primary hover:underline font-medium shrink-0">
              Directory
            </button>
          </div>
          <div className="divide-y divide-line-subtle">
            {FIELD_OFFICERS.slice(0, 4).map((je) => (
              <div
                key={je.id}
                onClick={() => navigate(`/office/officers/${je.id}`)}
                className="p-4 hover:bg-canvas cursor-pointer transition flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <Avatar name={je.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-ink truncate">{je.name}</div>
                    <div className="text-xs text-ink-muted truncate">{je.lastLocation}</div>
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
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
