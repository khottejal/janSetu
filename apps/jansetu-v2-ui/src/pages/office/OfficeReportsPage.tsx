import React from "react";
import { Download } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { PageHeader, StatCard } from "../../components/ui/Primitives";
import { DAILY_VOLUME_DATA } from "../../data/mockData";

export const OfficeReportsPage: React.FC = () => {
  const handleExportCsv = () => {
    const headers = ["Day", "Incoming", "Resolved"];
    const rows = DAILY_VOLUME_DATA.map((d) => [d.day, d.incoming, d.resolved].join(","));
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "office-reports-mum-kw.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <PageHeader
        title="Reports & SLA"
        subtitle="Andheri K-West Ward Office (MUM_KW) weekly throughput and compliance analytics."
        actions={
          <button onClick={handleExportCsv} className="saas-btn-secondary">
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        }
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="SLA Compliance" value="93.6%" delta="+1.9%" trend="up" tone="emerald" />
        <StatCard label="Avg Closure Time" value="15.2h" delta="-1.8h" trend="up" tone="blue" />
        <StatCard label="Overdue Tickets" value={2} hint="both assigned" tone="amber" />
        <StatCard label="Citizen Rating" value="4.6 / 5" hint="based on 142 votes" tone="emerald" />
      </div>
      <div className="saas-card p-4 sm:p-6 min-w-0">
        <h2 className="text-sm font-semibold text-ink mb-4">Daily Incoming vs Resolved Issues</h2>
        <div className="h-[240px] sm:h-[320px] w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={DAILY_VOLUME_DATA} barGap={6} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #E2E8F0", fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
              <Bar dataKey="incoming" name="Incoming" fill="#CBD5E1" radius={[6, 6, 0, 0]} />
              <Bar dataKey="resolved" name="Resolved" fill="#2563EB" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
