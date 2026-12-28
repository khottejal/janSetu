import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Phone, Mail, ShieldCheck, CheckCircle2, Clock, ClipboardList, ArrowRight } from "lucide-react";
import {
  PageHeader,
  StatCard,
  StatusBadge,
  Avatar,
  issueStatusVariant,
  priorityVariant,
} from "../../components/ui/Primitives";
import { CivicMap } from "../../components/shared/CivicMap";
import { FIELD_OFFICERS, ISSUES } from "../../data/mockData";

export const OfficeOfficerDetailPage: React.FC = () => {
  const { officerId } = useParams();
  const navigate = useNavigate();
  const je = FIELD_OFFICERS.find((f) => f.id === officerId) ?? FIELD_OFFICERS[0];
  const assignedIssues = ISSUES.filter((i) => i.assignedToId === je.id);

  const statusTone =
    je.status === "ON_SITE" ? "emerald" : je.status === "IN_TRANSIT" ? "blue" : "slate";

  return (
    <div>
      <button
        onClick={() => navigate("/office/officers")}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink mb-3"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Field Officers
      </button>

      <PageHeader
        title={je.name}
        subtitle={`${je.role} · ${je.officeName}`}
        badge={
          <div className="flex items-center gap-2 flex-wrap">
            <span className="mono-id whitespace-nowrap">{je.employeeId}</span>
            <StatusBadge variant={statusTone} dot>{je.status.replace("_", " ")}</StatusBadge>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">
        <div className="saas-card p-5 sm:p-6 space-y-4 min-w-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <Avatar name={je.name} size="lg" />
            <div className="min-w-0">
              <div className="font-semibold text-ink truncate">{je.name}</div>
              <div className="text-xs text-ink-muted">Last ping: {je.lastPing}</div>
            </div>
          </div>
          <div className="space-y-2 text-sm text-ink-variant border-t border-line-subtle pt-4">
            <div className="flex items-center gap-2 break-all">
              <Phone className="w-4 h-4 text-ink-muted shrink-0" /> {je.phone}
            </div>
            <div className="flex items-center gap-2 break-all">
              <Mail className="w-4 h-4 text-ink-muted shrink-0" /> {je.email}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="p-3 rounded-lg bg-canvas border border-line">
              <div className="text-[11px] text-ink-muted">Battery</div>
              <div className="text-base font-semibold tabular-nums">{je.batteryPct}%</div>
            </div>
            <div className="p-3 rounded-lg bg-canvas border border-line">
              <div className="text-[11px] text-ink-muted">Geofence Pass</div>
              <div className="text-base font-semibold tabular-nums text-success">{je.geofencePassRate}%</div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-4 min-w-0">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard label="Closed (Dec)" value={je.completedMonth} icon={CheckCircle2} tone="emerald" />
            <StatCard label="SLA Rate" value={`${je.slaRate}%`} icon={ShieldCheck} tone="blue" />
            <StatCard label="Avg Check-In" value={`${je.avgCheckInMin}m`} icon={Clock} tone="amber" />
          </div>
          <div className="saas-card p-3">
            <div className="h-[240px] sm:h-[320px] w-full">
              <CivicMap
                center={[je.lat, je.lng]}
                zoom={14}
                height="100%"
                pins={[
                  { id: je.id, label: je.name, sublabel: je.lastLocation, lat: je.lat, lng: je.lng, color: "#059669", radius: 10 },
                  ...assignedIssues.map((i) => ({
                    id: i.id,
                    label: i.semanticId,
                    sublabel: i.title,
                    lat: i.lat,
                    lng: i.lng,
                    color: i.priority === "CRITICAL" ? "#DC2626" : "#2563EB",
                    radius: 7,
                  })),
                ]}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Currently Assigned Issues */}
      <div className="saas-card overflow-hidden">
        <div className="px-4 sm:px-5 py-4 border-b border-line flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <ClipboardList className="w-4 h-4 text-primary shrink-0" />
            <h2 className="text-sm font-semibold text-ink">Currently Assigned Issues</h2>
          </div>
          <StatusBadge variant="blue">{assignedIssues.length} Linked</StatusBadge>
        </div>
        {assignedIssues.length === 0 ? (
          <div className="px-6 py-10 text-center text-xs text-ink-muted">
            No active issues are currently linked to {je.name}.
          </div>
        ) : (
          <div className="divide-y divide-line-subtle">
            {assignedIssues.map((iss) => (
              <div
                key={iss.id}
                onClick={() => navigate(`/office/issues/${iss.id}`)}
                className="px-4 sm:px-5 py-3.5 hover:bg-canvas cursor-pointer transition flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4"
              >
                <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                  <img
                    src={iss.thumbnail}
                    alt={iss.title}
                    className="w-10 h-10 rounded-lg object-cover border border-line shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                      <span className="mono-id whitespace-nowrap">{iss.semanticId}</span>
                      <StatusBadge variant={priorityVariant(iss.priority)}>{iss.priority}</StatusBadge>
                    </div>
                    <div className="text-sm font-medium text-ink line-clamp-2 sm:truncate">{iss.title}</div>
                  </div>
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-3 pl-[52px] sm:pl-0 shrink-0">
                  <StatusBadge variant={issueStatusVariant(iss.status)} dot>
                    {iss.status.replace(/_/g, " ")}
                  </StatusBadge>
                  <ArrowRight className="w-4 h-4 text-ink-muted shrink-0" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
