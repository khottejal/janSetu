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
} from "recharts";
import {
  Building2,
  Cpu,
  ShieldAlert,
  CheckCircle2,
  Plus,
  ArrowRight,
  Zap,
} from "lucide-react";
import {
  PageHeader,
  StatCard,
  StatusBadge,
  ProgressBar,
} from "../../components/ui/Primitives";
import { DEPARTMENTS, SLA_TREND_DATA, AI_AUDIT_LOGS } from "../../data/mockData";

export const AdminDashboardPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div>
      <PageHeader
        title="Admin Command Dashboard"
        subtitle="District-wide operational pulse, AI gateway health, and cross-department SLAs."
        badge={<StatusBadge variant="indigo" dot>Super Admin · A2</StatusBadge>}
        actions={
          <>
            <button onClick={() => navigate("/admin/ai-oversight")} className="saas-btn-secondary">
              <Cpu className="w-4 h-4" />
              AI Oversight
            </button>
            <button onClick={() => navigate("/admin/departments/new")} className="saas-btn-primary">
              <Plus className="w-4 h-4" />
              Add Department
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Active Departments" value={5} hint="56 subordinate offices" icon={Building2} tone="blue" />
        <StatCard label="District SLA Compliance" value="91.8%" delta="+2.3%" trend="up" icon={CheckCircle2} tone="emerald" />
        <StatCard label="AI Routing Accuracy" value="96.4%" delta="0.8% failover" trend="up" icon={Zap} tone="blue" />
        <StatCard label="Red Flag Fraud Queue" value={3} hint="requires review" icon={ShieldAlert} tone="rose" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">
        <div className="saas-card p-4 sm:p-5 lg:col-span-2 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-semibold text-ink">District-Wide SLA Trajectory</h2>
              <p className="text-xs text-ink-muted">PWD, Water, Sanitation & Electrical compliance (%)</p>
            </div>
            <StatusBadge variant="emerald" className="self-start sm:self-auto">Target 90%</StatusBadge>
          </div>
          <div className="h-[220px] sm:h-[260px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={SLA_TREND_DATA} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
                <YAxis domain={[75, 100]} tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #E2E8F0", fontSize: 12 }} />
                <Area type="monotone" dataKey="swm" name="Sanitation" stroke="#059669" fill="#059669" fillOpacity={0.08} strokeWidth={2} />
                <Area type="monotone" dataKey="pwd" name="PWD Roads" stroke="#2563EB" fill="#2563EB" fillOpacity={0.08} strokeWidth={2} />
                <Area type="monotone" dataKey="elc" name="Electrical" stroke="#D97706" fill="#D97706" fillOpacity={0.05} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="saas-card overflow-hidden min-w-0">
          <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-line flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-ink">Recent AI Decisions</h2>
            <button onClick={() => navigate("/admin/ai-oversight")} className="text-xs text-primary hover:underline font-medium whitespace-nowrap">
              Audit Log
            </button>
          </div>
          <div className="divide-y divide-line-subtle">
            {AI_AUDIT_LOGS.slice(0, 4).map((l) => (
              <div key={l.id} className="p-3.5 sm:p-4 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="font-mono font-medium text-ink truncate">{l.stage}</span>
                  <StatusBadge
                    variant={
                      l.outcome === "FLAGGED"
                        ? "rose"
                        : l.outcome === "FAILOVER_OK"
                          ? "amber"
                          : "emerald"
                    }
                  >
                    {l.outcome}
                  </StatusBadge>
                </div>
                <div className="text-ink-variant truncate">{l.prediction}</div>
                <div className="text-ink-muted tabular-nums">
                  {l.latencyMs}ms · conf {l.confidence}%
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="saas-card overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-ink">Departments Health Matrix</h2>
          <button
            onClick={() => navigate("/admin/departments")}
            className="text-xs font-medium text-primary hover:underline flex items-center gap-1 whitespace-nowrap self-start sm:self-auto"
          >
            Full Directory <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left border-collapse text-sm">
            <thead>
              <tr className="bg-canvas text-[11px] uppercase tracking-wider text-ink-muted border-b border-line whitespace-nowrap">
                <th className="px-4 sm:px-5 py-3">Department</th>
                <th className="px-4 py-3 text-right">Offices</th>
                <th className="px-4 py-3 text-right">Active Issues</th>
                <th className="px-4 py-3">SLA Compliance</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-subtle">
              {DEPARTMENTS.map((d) => (
                <tr
                  key={d.id}
                  onClick={() => navigate(`/admin/departments/${d.id}`)}
                  className="hover:bg-canvas cursor-pointer transition"
                >
                  <td className="px-4 sm:px-5 py-3 whitespace-nowrap">
                    <div className="font-medium text-ink">{d.name}</div>
                    <div className="text-xs text-ink-muted">
                      Head: {d.headName} · <span className="font-mono">{d.code}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">{d.officesCount}</td>
                  <td className="px-4 py-3 text-right tabular-nums font-medium whitespace-nowrap">{d.activeIssues}</td>
                  <td className="px-4 py-3 min-w-[160px] whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <ProgressBar value={d.slaCompliance} tone={d.slaCompliance >= 90 ? "emerald" : "amber"} />
                      <span className="text-xs font-semibold tabular-nums w-11 text-right">{d.slaCompliance}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <StatusBadge
                      variant={d.status === "ACTIVE" ? "emerald" : d.status === "REVIEW" ? "amber" : "rose"}
                      dot
                    >
                      {d.status}
                    </StatusBadge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
