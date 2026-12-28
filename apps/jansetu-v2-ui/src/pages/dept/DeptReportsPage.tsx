import React, { useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { Download, CheckCircle2 } from "lucide-react";
import { PageHeader, StatCard, StatusBadge } from "../../components/ui/Primitives";
import { SLA_TREND_DATA, OFFICES } from "../../data/mockData";

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export const DeptReportsPage: React.FC = () => {
  const [downloaded, setDownloaded] = useState(false);

  const handleDownloadCsv = () => {
    const headers = [
      "Office Code",
      "Office Name",
      "Office Head",
      "Zone",
      "Avg Resolution Hours",
      "Open Issues",
      "Overdue Issues",
      "SLA Compliance (%)",
      "Grade",
      "Status",
    ];
    const rows = OFFICES.map((o) => {
      const grade = o.slaCompliance >= 92 ? "A" : o.slaCompliance >= 85 ? "B" : "C";
      return [
        o.code,
        o.name,
        o.headName,
        o.zone,
        o.avgHours,
        o.activeIssues,
        o.overdueCount,
        o.slaCompliance,
        grade,
        o.status,
      ].map(escapeCsvCell);
    });

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "jansetu-pwd-office-scorecard.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setDownloaded(true);
  };

  return (
    <div>
      <PageHeader
        title="Reports, Analytics & SLA"
        subtitle="Audit-ready closure metrics, average resolution times, and office scorecards."
        actions={
          <button type="button" onClick={handleDownloadCsv} className="saas-btn-primary">
            <Download className="w-4 h-4" />
            Download CSV Report
          </button>
        }
      />

      {downloaded && (
        <div
          role="status"
          className="mb-5 p-3.5 rounded-xl bg-success-soft border border-success-border flex items-center gap-2 text-sm text-success-dark"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          Downloaded <span className="font-mono text-xs">jansetu-pwd-office-scorecard.csv</span> ({OFFICES.length} offices).
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Avg Resolution Time" value="16.8h" delta="-2.4h" trend="up" hint="vs last month" />
        <StatCard label="Issues Closed (Dec)" value={412} delta="+14.2%" trend="up" tone="emerald" />
        <StatCard label="Citizen Vote Pass Rate" value="88.6%" delta="+1.8%" trend="up" tone="blue" />
        <StatCard label="Reopen Rate" value="4.1%" delta="-0.9%" trend="up" tone="amber" />
      </div>

      <div className="saas-card p-4 sm:p-6 mb-6 min-w-0">
        <h2 className="text-sm font-semibold text-ink mb-1">Cross-Department SLA Comparison</h2>
        <p className="text-xs text-ink-muted mb-4">Monthly compliance percentage (Jul–Dec 2026)</p>
        <div className="h-[260px] sm:h-[300px] min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={SLA_TREND_DATA} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
              <YAxis domain={[70, 100]} tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #E2E8F0", fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
              <Line type="monotone" dataKey="pwd" name="PWD Roads" stroke="#2563EB" strokeWidth={2.5} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="swm" name="Sanitation" stroke="#059669" strokeWidth={2} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="wat" name="Water" stroke="#0284C7" strokeWidth={2} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="elc" name="Electrical" stroke="#D97706" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="saas-card overflow-hidden min-w-0">
        <div className="px-4 sm:px-5 py-4 border-b border-line">
          <h3 className="text-sm font-semibold text-ink">Office Scorecard</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-canvas text-[11px] uppercase tracking-wider text-ink-muted border-b border-line">
                <th className="px-4 sm:px-5 py-3 whitespace-nowrap">Office</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Avg Hours</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Open</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Overdue</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">SLA %</th>
                <th className="px-4 py-3 whitespace-nowrap">Grade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-subtle">
              {OFFICES.map((o) => (
                <tr key={o.id} className="hover:bg-canvas">
                  <td className="px-4 sm:px-5 py-3 font-medium text-ink min-w-[200px]">{o.name}</td>
                  <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">{o.avgHours}h</td>
                  <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">{o.activeIssues}</td>
                  <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">{o.overdueCount}</td>
                  <td className="px-4 py-3 text-right tabular-nums font-semibold whitespace-nowrap">{o.slaCompliance}%</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <StatusBadge variant={o.slaCompliance >= 92 ? "emerald" : o.slaCompliance >= 85 ? "blue" : "amber"}>
                      {o.slaCompliance >= 92 ? "A" : o.slaCompliance >= 85 ? "B" : "C"}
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
