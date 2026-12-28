import React from "react";
import { useNavigate } from "react-router-dom";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from "recharts";
import {
  Building2,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Plus,
  Download,
  ArrowRight,
} from "lucide-react";
import {
  PageHeader,
  StatCard,
  StatusBadge,
  ProgressBar,
  Avatar,
} from "../../components/ui/Primitives";
import {
  OFFICES,
  ISSUES,
  SLA_TREND_DATA,
  DAILY_VOLUME_DATA,
} from "../../data/mockData";

export const DeptDashboardPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div>
      <PageHeader
        title="Department Dashboard"
        subtitle="Public Works & Roads (PWD) · Mumbai Suburban District"
        badge={<StatusBadge variant="emerald" dot>All Systems Operational</StatusBadge>}
        actions={
          <>
            <button onClick={() => navigate("/dept/reports")} className="saas-btn-secondary">
              <Download className="w-4 h-4" />
              Export SLA Brief
            </button>
            <button onClick={() => navigate("/dept/offices/new")} className="saas-btn-primary">
              <Plus className="w-4 h-4" />
              Add New Office
            </button>
          </>
        }
      />

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Active Offices"
          value={14}
          delta="+2"
          trend="up"
          hint="this quarter"
          icon={Building2}
          tone="blue"
        />
        <StatCard
          label="Open Civic Issues"
          value={128}
          delta="-11.4%"
          trend="up"
          hint="vs last week"
          icon={Clock}
          tone="amber"
        />
        <StatCard
          label="SLA Compliance"
          value="91.4%"
          delta="+2.1%"
          trend="up"
          hint="target 90%"
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Active Escalations"
          value={9}
          delta="+3"
          trend="down"
          hint="2 critical breaches"
          icon={AlertTriangle}
          tone="rose"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <div className="saas-card p-4 sm:p-5 lg:col-span-2 min-w-0">
          <div className="flex items-start sm:items-center justify-between gap-2 flex-wrap mb-4">
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-ink">SLA Compliance Trend (6 Months)</h2>
              <p className="text-xs text-ink-muted">Monthly on-time closure rate vs 90% mandate</p>
            </div>
            <StatusBadge variant="blue">PWD: 91.4%</StatusBadge>
          </div>
          <div className="h-[230px] sm:h-[250px] min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={SLA_TREND_DATA} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="pwdFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
                <YAxis domain={[70, 100]} tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 10,
                    border: "1px solid #E2E8F0",
                    boxShadow: "0 8px 24px -4px rgba(15,23,42,0.08)",
                    fontSize: 12,
                  }}
                />
                <Area type="monotone" dataKey="pwd" name="PWD Roads (%)" stroke="#2563EB" strokeWidth={2} fill="url(#pwdFill)" />
                <Area type="monotone" dataKey="target" name="Target (%)" stroke="#94A3B8" strokeDasharray="4 4" fill="none" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="saas-card p-4 sm:p-5 min-w-0">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-ink">Weekly Intake vs Resolved</h2>
            <p className="text-xs text-ink-muted">Last 7 days across district</p>
          </div>
          <div className="h-[230px] sm:h-[250px] min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={DAILY_VOLUME_DATA} barGap={4} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ borderRadius: 10, border: "1px solid #E2E8F0", fontSize: 12 }}
                />
                <Bar dataKey="incoming" name="Incoming" fill="#CBD5E1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="resolved" name="Resolved" fill="#2563EB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="saas-card lg:col-span-2 overflow-hidden min-w-0">
          <div className="px-4 sm:px-5 py-4 border-b border-line flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-ink">Offices Performance Snapshot</h2>
              <p className="text-xs text-ink-muted">Direct subordinate offices reporting to PWD Head</p>
            </div>
            <button
              onClick={() => navigate("/dept/offices")}
              className="text-xs font-medium text-primary hover:underline flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              View directory <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-canvas text-[11px] font-medium uppercase tracking-wider text-ink-muted border-b border-line">
                  <th className="px-4 sm:px-5 py-3 whitespace-nowrap">Office & Head</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Active</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Overdue</th>
                  <th className="px-4 py-3 whitespace-nowrap">SLA Rate</th>
                  <th className="px-4 py-3 whitespace-nowrap">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-subtle text-sm">
                {OFFICES.slice(0, 4).map((off) => (
                  <tr
                    key={off.id}
                    onClick={() => navigate(`/dept/offices/${off.id}`)}
                    className="hover:bg-canvas cursor-pointer transition"
                  >
                    <td className="px-4 sm:px-5 py-3 min-w-[210px]">
                      <div className="flex items-center gap-3">
                        <Avatar name={off.headName} size="sm" />
                        <div className="min-w-0">
                          <div className="font-medium text-ink truncate">{off.name}</div>
                          <div className="text-xs text-ink-muted truncate">
                            {off.headName} · <span className="font-mono">{off.code}</span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-medium tabular-nums whitespace-nowrap">{off.activeIssues}</td>
                    <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                      <span className={off.overdueCount > 3 ? "text-danger font-semibold" : "text-ink-variant"}>
                        {off.overdueCount}
                      </span>
                    </td>
                    <td className="px-4 py-3 min-w-[140px] whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <ProgressBar
                          value={off.slaCompliance}
                          tone={off.slaCompliance >= 90 ? "emerald" : off.slaCompliance >= 85 ? "amber" : "rose"}
                        />
                        <span className="text-xs font-medium tabular-nums w-11 text-right whitespace-nowrap">
                          {off.slaCompliance}%
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusBadge variant={off.status === "ACTIVE" ? "emerald" : "amber"} dot>
                        {off.status === "ACTIVE" ? "Healthy" : "On Watch"}
                      </StatusBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="saas-card overflow-hidden min-w-0">
          <div className="px-4 sm:px-5 py-4 border-b border-line flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-ink">Urgent Escalations</h2>
            <button
              onClick={() => navigate("/dept/escalations")}
              className="text-xs font-medium text-primary hover:underline whitespace-nowrap shrink-0"
            >
              See all
            </button>
          </div>
          <div className="divide-y divide-line-subtle">
            {ISSUES.filter((i) => i.priority === "CRITICAL").map((iss) => (
              <div
                key={iss.id}
                onClick={() => navigate("/dept/escalations")}
                className="p-4 hover:bg-canvas cursor-pointer transition min-w-0"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
                  <span className="mono-id">{iss.semanticId}</span>
                  <StatusBadge variant="rose">
                    {iss.slaRemainingHours > 0 ? `${iss.slaRemainingHours}h left` : "Breached"}
                  </StatusBadge>
                </div>
                <div className="text-sm font-medium text-ink line-clamp-1">{iss.title}</div>
                <div className="text-xs text-ink-muted mt-1 truncate">{iss.officeName}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
