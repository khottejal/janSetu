import React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DeptAnalyticsData } from "../../types/api";

interface DeptAnalyticsProps {
  analytics: DeptAnalyticsData;
  departmentLabel: string;
}

export const DeptAnalytics: React.FC<DeptAnalyticsProps> = ({
  analytics,
  departmentLabel,
}) => {
  return (
    <section className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-on-surface-variant">
              Active Tickets
            </span>
            <div className="w-8 h-8 rounded-lg bg-primary-fixed text-on-primary-fixed flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]">
                assignment
              </span>
            </div>
          </div>
          <div className="font-heading text-[28px] font-bold text-primary tabular-nums">
            {analytics.activeTickets}
          </div>
          <span className="text-[11px] text-on-surface-variant">
            {departmentLabel} • {analytics.resolvedThisWeek} closed this wk
          </span>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-on-surface-variant">
              AI SLA Compliance
            </span>
            <div className="w-8 h-8 rounded-lg bg-secondary-container text-on-secondary-container flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]">
                check_circle
              </span>
            </div>
          </div>
          <div className="font-heading text-[28px] font-bold text-secondary tabular-nums">
            {analytics.aiSlaCompliancePercent}%
          </div>
          <span className="text-[11px] text-on-surface-variant">
            Within AI complexity SLA
          </span>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-on-surface-variant">
              Avg Fix vs AI ETA
            </span>
            <div className="w-8 h-8 rounded-lg bg-surface-container-low text-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]">
                schedule
              </span>
            </div>
          </div>
          <div className="font-heading text-2xl font-bold text-primary tabular-nums">
            {analytics.avgFixHours}h{" "}
            <span className="text-sm font-medium text-on-surface-variant">
              / {analytics.avgAiEstimatedHours}h
            </span>
          </div>
          <span className="text-[11px] font-semibold text-secondary">
            Ahead of AI SLA forecast
          </span>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-on-surface-variant">
              Breach Risk (&lt;12h)
            </span>
            <div className="w-8 h-8 rounded-lg bg-error-container text-on-error-container flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]">
                warning
              </span>
            </div>
          </div>
          <div className="font-heading text-[28px] font-bold text-error tabular-nums">
            {analytics.breachRiskCount}
          </div>
          <span className="text-[11px] font-bold text-error">
            {analytics.unviewedWarningCount} unviewed nearing 24h tweet
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-base font-semibold text-on-surface">
              Weekly Resolved vs. AI SLA Breached
            </h3>
            <span className="text-[11px] font-semibold text-on-surface-variant">
              Isolated Dept Partition
            </span>
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.weeklyTrend ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5eeff" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="resolved"
                  name="Resolved"
                  stroke="#006a61"
                  fill="#86f2e4"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="breached"
                  name="Breached"
                  stroke="#ba1a1a"
                  fill="#ffdad6"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-base font-semibold text-on-surface">
              Subordinate JE Speed Leaderboard
            </h3>
            <span className="text-[11px] font-semibold text-secondary">
              SLA %
            </span>
          </div>

          <div className="space-y-2">
            {(analytics.jeLeaderboard ?? []).map((je, idx) => (
              <div
                key={je.officerId}
                className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-surface-container-low"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-6 h-6 rounded-full bg-primary text-on-primary text-xs font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-on-surface truncate">
                      {je.name}
                    </div>
                    <div className="text-[11px] text-on-surface-variant">
                      {je.wardOrBlock} • {je.resolvedCount} closed • Avg{" "}
                      {je.avgHours}h
                    </div>
                  </div>
                </div>
                <span
                  className={`font-mono text-xs font-bold px-2 py-0.5 rounded-full ${
                    je.slaPercent >= 85
                      ? "bg-secondary-container text-on-secondary-container"
                      : je.slaPercent >= 75
                      ? "bg-tertiary-fixed text-on-tertiary-fixed"
                      : "bg-error-container text-on-error-container"
                  }`}
                >
                  {je.slaPercent}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
