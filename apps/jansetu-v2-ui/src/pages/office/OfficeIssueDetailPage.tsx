import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Sparkles,
  MapPin,
  Flag,
  UserCheck,
  CheckCircle2,
  ShieldAlert,
  Send,
  X,
} from "lucide-react";
import {
  PageHeader,
  StatusBadge,
  issueStatusVariant,
  priorityVariant,
} from "../../components/ui/Primitives";
import { ISSUES, FIELD_OFFICERS, type IssueStatus } from "../../data/mockData";

export const OfficeIssueDetailPage: React.FC = () => {
  const { issueId } = useParams();
  const navigate = useNavigate();
  const issue = ISSUES.find((i) => i.id === issueId) ?? ISSUES[0];

  const [selectedJe, setSelectedJe] = useState(issue.assignedToId ?? FIELD_OFFICERS[0].id);
  const [assignedJeName, setAssignedJeName] = useState<string | undefined>(issue.assignedToName);
  const [status, setStatus] = useState<IssueStatus>(issue.status);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setSelectedJe(issue.assignedToId ?? FIELD_OFFICERS[0].id);
    setAssignedJeName(issue.assignedToName);
    setStatus(issue.status);
    setToast(null);
  }, [issue.id, issue.assignedToId, issue.assignedToName, issue.status]);

  const handleAssign = () => {
    const officer = FIELD_OFFICERS.find((f) => f.id === selectedJe);
    if (officer) {
      setAssignedJeName(officer.name);
      if (status === "REPORTED" || status === "REOPENED") {
        setStatus("ASSIGNED");
      }
      setToast(`Issue assigned to ${officer.name} and pushed to the JE Mobile app.`);
    }
  };

  const handleRedFlag = () => {
    setStatus("RED_FLAGGED");
    setToast("Issue flagged as Red Flag and routed to the Admin Fraud Queue.");
  };

  return (
    <div>
      <button
        onClick={() => navigate("/office/issues")}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink mb-3"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Issues Queue
      </button>

      <PageHeader
        title={issue.title}
        subtitle={issue.address}
        badge={
          <div className="flex items-center gap-2 flex-wrap">
            <span className="mono-id whitespace-nowrap">{issue.semanticId}</span>
            <StatusBadge variant={issueStatusVariant(status)} dot>
              {status.replace(/_/g, " ")}
            </StatusBadge>
            <StatusBadge variant={priorityVariant(issue.priority)}>{issue.priority}</StatusBadge>
          </div>
        }
        actions={
          <>
            <button onClick={handleRedFlag} className="saas-btn-danger">
              <Flag className="w-4 h-4" />
              Red Flag
            </button>
            <button
              onClick={() => navigate("/office/transfers")}
              className="saas-btn-secondary"
            >
              <Send className="w-4 h-4" />
              Transfer Office
            </button>
          </>
        }
      />

      {toast && (
        <div className="mb-5 p-3.5 rounded-xl bg-success-soft border border-success-border flex items-center justify-between gap-3 text-sm text-success-dark">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toast}</span>
          </div>
          <button
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="text-success-dark/70 hover:text-success-dark shrink-0 p-0.5 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left: Evidence & Description */}
        <div className="lg:col-span-2 space-y-5 min-w-0">
          <div className="saas-card overflow-hidden">
            <img
              src={issue.thumbnail}
              alt={issue.title}
              className="w-full h-56 sm:h-80 object-cover border-b border-line"
            />
            <div className="p-4 sm:p-6">
              <h3 className="text-sm font-semibold text-ink mb-2">Citizen Report Description</h3>
              <p className="text-sm text-ink-variant leading-relaxed">{issue.description}</p>
              <div className="mt-4 pt-4 border-t border-line-subtle flex flex-wrap gap-x-6 gap-y-2 text-xs text-ink-muted">
                <span><strong className="text-ink">Reporter:</strong> {issue.citizenName}</span>
                <span><strong className="text-ink">Supports:</strong> +{issue.supporters} citizens</span>
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 shrink-0" /> {issue.lat.toFixed(5)}, {issue.lng.toFixed(5)}
                </span>
              </div>
            </div>
          </div>

          {/* AI Verification Card */}
          <div className="saas-card p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-primary-soft text-primary flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-ink">AI Verification &amp; Routing Trace</h3>
                  <p className="text-xs text-ink-muted truncate">{issue.aiModel}</p>
                </div>
              </div>
              <StatusBadge variant={issue.aiModeration === "PASS" ? "emerald" : "rose"} className="self-start sm:self-auto">
                Moderation: {issue.aiModeration}
              </StatusBadge>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-canvas border border-line">
                <div className="text-ink-muted">Confidence Score</div>
                <div className="text-lg font-semibold text-ink tabular-nums mt-0.5">{issue.aiConfidence}%</div>
              </div>
              <div className="p-3 rounded-lg bg-canvas border border-line">
                <div className="text-ink-muted">Predicted Asset Hint</div>
                <div className="text-sm font-semibold text-ink mt-1">{issue.aiAssetHint}</div>
              </div>
              <div className="p-3 rounded-lg bg-canvas border border-line">
                <div className="text-ink-muted">Assigned Office</div>
                <div className="text-sm font-semibold text-ink mt-1 font-mono">{issue.officeId}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Assign & Geofence */}
        <div className="space-y-5 min-w-0">
          <div className="saas-card p-5 space-y-4">
            <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-primary" /> Dispatch Field Officer (JE)
            </h3>
            <div className="p-3 rounded-lg bg-canvas border border-line flex items-center justify-between gap-2 text-xs">
              <span className="text-ink-muted">Currently Assigned</span>
              <span className={`font-semibold ${assignedJeName ? "text-ink" : "text-warning"}`}>
                {assignedJeName ?? "Unassigned"}
              </span>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-variant mb-1.5">
                Select Junior Engineer / Sub-Officer
              </label>
              <select
                value={selectedJe}
                onChange={(e) => setSelectedJe(e.target.value)}
                className="saas-input"
              >
                {FIELD_OFFICERS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({f.status.replace("_", " ")} · {f.assignedCount} active)
                  </option>
                ))}
              </select>
            </div>
            <button onClick={handleAssign} className="saas-btn-primary w-full">
              Assign &amp; Notify Field JE
            </button>
          </div>

          <div className="saas-card p-5 space-y-3">
            <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-warning" /> Resolution Guardrails
            </h3>
            <ul className="space-y-2 text-xs text-ink-variant">
              <li className="flex justify-between gap-2">
                <span>Haversine Geofence</span>
                <span className="font-mono font-semibold text-success whitespace-nowrap">&lt;= 30m required</span>
              </li>
              <li className="flex justify-between gap-2">
                <span>Last Check-In Distance</span>
                <span className="font-mono font-semibold text-ink whitespace-nowrap">
                  {issue.geofenceDistanceM != null ? `${issue.geofenceDistanceM}m` : "Pending"}
                </span>
              </li>
              <li className="flex justify-between gap-2">
                <span>Citizen Vote Window</span>
                <span className="font-mono text-ink whitespace-nowrap">48 hours</span>
              </li>
              <li className="flex justify-between gap-2">
                <span>SLA Deadline</span>
                <span className="font-mono text-danger whitespace-nowrap">{issue.slaDeadline}</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
