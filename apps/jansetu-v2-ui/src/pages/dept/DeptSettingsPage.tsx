import React, { useState } from "react";
import { CheckCircle2, AlertCircle, Bell, Shield } from "lucide-react";
import { PageHeader } from "../../components/ui/Primitives";

export const DeptSettingsPage: React.FC = () => {
  const [deptName, setDeptName] = useState("Public Works & Roads");
  const [deptHead, setDeptHead] = useState("Rajeshwar Kulkarni");
  const [contactEmail, setContactEmail] = useState("r.kulkarni@jansetu.gov.in");
  const [rules, setRules] = useState({
    dualTarget: true,
    autoEscalate24h: true,
    geofence30m: true,
  });
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedAt(null);

    if (!deptName.trim() || !deptHead.trim()) {
      setError("Department Name and Department Head cannot be empty.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())) {
      setError("Please enter a valid official contact email address.");
      return;
    }

    setSavedAt(
      new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    );
  };

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Department Profile & Settings"
        subtitle="Configure SLA thresholds, escalation alerts, and department head metadata."
      />
      {savedAt && (
        <div
          role="status"
          className="mb-4 p-3.5 rounded-xl bg-success-soft border border-success-border flex items-center gap-2 text-sm text-success-dark"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Settings saved successfully at {savedAt}.</span>
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="mb-4 p-3.5 rounded-xl bg-danger-soft border border-danger-border flex items-center gap-2 text-sm text-danger-dark"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-5" noValidate>
        <div className="saas-card p-4 sm:p-6 space-y-4">
          <h2 className="text-sm font-semibold text-ink border-b border-line pb-3">Department Identity</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-ink-variant mb-1.5">Department Name *</label>
              <input
                className="saas-input"
                value={deptName}
                onChange={(e) => {
                  setDeptName(e.target.value);
                  setSavedAt(null);
                }}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-variant mb-1.5">Department Code</label>
              <input className="saas-input font-mono" value="PWD" disabled />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-variant mb-1.5">Department Head *</label>
              <input
                className="saas-input"
                value={deptHead}
                onChange={(e) => {
                  setDeptHead(e.target.value);
                  setSavedAt(null);
                }}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-variant mb-1.5">Contact Email *</label>
              <input
                type="email"
                className="saas-input"
                value={contactEmail}
                onChange={(e) => {
                  setContactEmail(e.target.value);
                  setSavedAt(null);
                }}
              />
            </div>
          </div>
        </div>

        <div className="saas-card p-4 sm:p-6 space-y-4">
          <h2 className="text-sm font-semibold text-ink border-b border-line pb-3 flex items-center gap-2">
            <Bell className="w-4 h-4 text-primary shrink-0" /> Escalation & Notification Rules
          </h2>
          {(
            [
              {
                key: "dualTarget" as const,
                label: "Notify Dept Head + Office Head on intake",
                desc: "Strict dual-target routing; never spam JEs directly.",
              },
              {
                key: "autoEscalate24h" as const,
                label: "Auto-escalate unviewed issues after 24h",
                desc: "Triggers Tier-4 social media escalation check.",
              },
              {
                key: "geofence30m" as const,
                label: "Require 30m geofence proof on resolution",
                desc: "Enforced by workforce-service before citizen vote.",
              },
            ]
          ).map((rule) => (
            <label key={rule.key} className="flex items-start justify-between gap-4 py-2 cursor-pointer">
              <div className="min-w-0">
                <div className="text-sm font-medium text-ink">{rule.label}</div>
                <div className="text-xs text-ink-muted">{rule.desc}</div>
              </div>
              <input
                type="checkbox"
                checked={rules[rule.key]}
                onChange={(e) => {
                  setRules((prev) => ({ ...prev, [rule.key]: e.target.checked }));
                  setSavedAt(null);
                }}
                className="mt-1 h-4 w-4 accent-primary shrink-0"
              />
            </label>
          ))}
        </div>

        <div className="saas-card p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <Shield className="w-5 h-5 text-primary shrink-0 mt-0.5 sm:mt-0" />
            <div className="min-w-0">
              <div className="text-sm font-semibold text-ink">Cognito Role Isolation</div>
              <div className="text-xs text-ink-muted break-words">
                Enforced via API Gateway JWT authorizer (`role=DEPT_HEAD`)
              </div>
            </div>
          </div>
          <button type="submit" className="saas-btn-primary w-full sm:w-auto justify-center whitespace-nowrap">
            Save Changes
          </button>
        </div>
      </form>
    </div>
  );
};
