import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Building2, Clock, CheckCircle2, AlertTriangle, ChevronRight } from "lucide-react";
import { PageHeader, StatCard, StatusBadge, Avatar, ProgressBar } from "../../components/ui/Primitives";
import { DEPARTMENTS, OFFICES } from "../../data/mockData";

export const AdminDepartmentDetailPage: React.FC = () => {
  const { deptId } = useParams();
  const navigate = useNavigate();
  const dept = DEPARTMENTS.find((d) => d.id === deptId) ?? DEPARTMENTS[0];
  const subOffices = OFFICES.filter((o) => o.departmentCode === dept.code);
  const displayedOffices = subOffices.length > 0 ? subOffices : OFFICES.slice(0, 3);
  const usingFallback = subOffices.length === 0;

  return (
    <div>
      <button
        type="button"
        onClick={() => navigate("/admin/departments")}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink mb-3 py-1"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Departments
      </button>

      <PageHeader
        title={dept.name}
        subtitle={`Department Head: ${dept.headName} · ${dept.district}`}
        badge={
          <div className="flex gap-2 flex-wrap">
            <span className="mono-id">{dept.code}</span>
            <StatusBadge
              variant={dept.status === "ACTIVE" ? "emerald" : dept.status === "REVIEW" ? "amber" : "rose"}
              dot
            >
              {dept.status}
            </StatusBadge>
          </div>
        }
        actions={
          <button onClick={() => navigate("/dept/dashboard")} className="saas-btn-secondary w-full sm:w-auto justify-center">
            Open Department View →
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Sub-Offices" value={dept.officesCount} hint={`${displayedOffices.length} shown below`} icon={Building2} tone="blue" />
        <StatCard label="Active Issues" value={dept.activeIssues} icon={Clock} tone="amber" />
        <StatCard label="SLA Compliance" value={`${dept.slaCompliance}%`} icon={CheckCircle2} tone="emerald" />
        <StatCard label="Escalations" value={dept.escalationCount} icon={AlertTriangle} tone="rose" />
      </div>

      <div className="saas-card overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm font-semibold text-ink">Subordinate Offices</h3>
            <StatusBadge variant="slate">{displayedOffices.length}</StatusBadge>
          </div>
          {usingFallback && (
            <span className="text-[11px] text-ink-muted">Showing representative pilot offices</span>
          )}
        </div>
        <div className="divide-y divide-line-subtle">
          {displayedOffices.map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => navigate(`/dept/offices/${o.id}`)}
              className="w-full text-left px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-canvas active:bg-slate-100/70 transition cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Avatar name={o.headName} size="sm" />
                <div className="min-w-0">
                  <div className="text-sm font-medium text-ink truncate">{o.name}</div>
                  <div className="text-xs text-ink-muted truncate">
                    {o.headName} · <span className="font-mono">{o.code}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3 sm:gap-4 w-full sm:w-auto pl-10 sm:pl-0">
                <div className="flex-1 sm:w-28">
                  <ProgressBar value={o.slaCompliance} tone={o.slaCompliance >= 90 ? "emerald" : "amber"} />
                </div>
                <span className="text-xs font-semibold tabular-nums w-12 text-right">{o.slaCompliance}%</span>
                <ChevronRight className="w-4 h-4 text-ink-muted shrink-0" />
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
