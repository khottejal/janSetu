import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Mail, Phone, MapPin, Users, Clock, ShieldCheck, ChevronRight } from "lucide-react";
import { PageHeader, StatCard, StatusBadge, Avatar, ProgressBar } from "../../components/ui/Primitives";
import { OFFICES, FIELD_OFFICERS, ISSUES } from "../../data/mockData";

export const DeptOfficeDetailPage: React.FC = () => {
  const { officeId } = useParams();
  const navigate = useNavigate();
  const office = OFFICES.find((o) => o.id === officeId) ?? OFFICES[0];
  const officers = FIELD_OFFICERS.filter((f) => f.officeId === office.id);
  const issues = ISSUES.filter((i) => i.officeId === office.id);
  const listedOfficers = officers.length ? officers : FIELD_OFFICERS.slice(0, 3);
  const listedIssues = issues.length ? issues : ISSUES.slice(0, 3);

  return (
    <div>
      <button
        type="button"
        onClick={() => navigate("/dept/offices")}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink mb-3"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Offices Directory
      </button>

      <PageHeader
        title={office.name}
        subtitle={`${office.zone} · ${office.coverageArea}`}
        badge={
          <div className="flex items-center gap-2 flex-wrap">
            <span className="mono-id">{office.code}</span>
            <StatusBadge variant={office.status === "ACTIVE" ? "emerald" : "amber"} dot>
              {office.status === "ACTIVE" ? "Healthy" : "On Watch"}
            </StatusBadge>
          </div>
        }
        actions={
          <button type="button" onClick={() => navigate("/office/dashboard")} className="saas-btn-secondary">
            Open Office Ops View →
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">
        {/* Office Head Profile Card */}
        <div className="saas-card p-4 sm:p-6 min-w-0">
          <div className="text-xs font-medium uppercase tracking-wider text-ink-muted mb-4">
            Office Head Profile
          </div>
          <div className="flex items-center gap-3.5 mb-5">
            <Avatar name={office.headName} size="lg" />
            <div className="min-w-0">
              <div className="text-base font-semibold text-ink truncate">{office.headName}</div>
              <div className="text-xs text-ink-muted">Responsible Office Head · {office.type}</div>
            </div>
          </div>
          <div className="space-y-2.5 text-sm text-ink-variant border-t border-line-subtle pt-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <Mail className="w-4 h-4 text-ink-muted shrink-0" />
              <span className="truncate">{office.headEmail}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-ink-muted shrink-0" />
              <span className="whitespace-nowrap">{office.headPhone}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <MapPin className="w-4 h-4 text-ink-muted shrink-0" />
              <span className="tabular-nums whitespace-nowrap">
                {office.lat.toFixed(4)}, {office.lng.toFixed(4)}
              </span>
            </div>
          </div>
          <div className="mt-5 pt-4 border-t border-line-subtle">
            <div className="text-xs font-medium text-ink-muted mb-2">Assigned Issue Scope</div>
            <div className="flex flex-wrap gap-1.5">
              {office.issueScope.map((sc) => (
                <StatusBadge key={sc} variant="blue">
                  {sc}
                </StatusBadge>
              ))}
            </div>
          </div>
        </div>

        {/* KPIs & Roster */}
        <div className="lg:col-span-2 space-y-4 min-w-0">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard label="Active Issues" value={office.activeIssues} icon={Clock} tone="amber" />
            <StatCard label="SLA Compliance" value={`${office.slaCompliance}%`} icon={ShieldCheck} tone="emerald" />
            <StatCard label="Field Officers (JE)" value={office.officersCount} icon={Users} tone="blue" />
          </div>

          <div className="saas-card overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-line flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-ink">Assigned Field Team</h3>
              <span className="text-xs text-ink-muted whitespace-nowrap">{listedOfficers.length} listed</span>
            </div>
            <div className="divide-y divide-line-subtle">
              {listedOfficers.map((f) => (
                <div
                  key={f.id}
                  onClick={() => navigate(`/office/officers/${f.id}`)}
                  className="px-4 sm:px-5 py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 hover:bg-canvas cursor-pointer transition"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <Avatar name={f.name} size="sm" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-ink truncate">{f.name}</div>
                      <div className="text-xs text-ink-muted truncate">
                        {f.role} · <span className="font-mono">{f.employeeId}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 ml-auto">
                    <div className="w-24 hidden sm:block">
                      <ProgressBar value={f.slaRate} tone="emerald" />
                    </div>
                    <StatusBadge variant={f.status === "ON_SITE" ? "emerald" : "blue"} dot>
                      {f.status.replace(/_/g, " ")}
                    </StatusBadge>
                    <ChevronRight className="w-4 h-4 text-ink-muted shrink-0" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Issues */}
      <div className="saas-card overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-line flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-ink">Recent Issues Under This Office</h3>
          <span className="text-xs text-ink-muted whitespace-nowrap">{listedIssues.length} shown</span>
        </div>
        <div className="divide-y divide-line-subtle">
          {listedIssues.map((iss) => (
            <div
              key={iss.id}
              onClick={() => navigate(`/office/issues/${iss.id}`)}
              className="px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4 hover:bg-canvas cursor-pointer transition"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-0.5">
                  <span className="mono-id">{iss.semanticId}</span>
                  <span className="text-xs text-ink-muted">{iss.category}</span>
                </div>
                <div className="text-sm font-medium text-ink truncate">{iss.title}</div>
              </div>
              <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
                <StatusBadge variant={iss.priority === "CRITICAL" ? "rose" : "blue"}>
                  {iss.status.replace(/_/g, " ")}
                </StatusBadge>
                <ChevronRight className="w-4 h-4 text-ink-muted hidden sm:block shrink-0" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
