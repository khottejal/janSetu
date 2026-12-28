import React, { useState } from "react";
import { CheckCircle2, X, Bell } from "lucide-react";
import { PageHeader } from "../../components/ui/Primitives";

export const OfficeSettingsPage: React.FC = () => {
  const [officeName, setOfficeName] = useState("Andheri K-West Ward Office");
  const [officeHead, setOfficeHead] = useState("Priya Sharma");
  const [shiftWindow, setShiftWindow] = useState("08:00 AM – 08:00 PM IST");
  const [slaAlerts, setSlaAlerts] = useState(true);
  const [autoDispatch, setAutoDispatch] = useState(false);
  const [shiftReminders, setShiftReminders] = useState(true);
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
  };

  const markDirty = () => {
    if (saved) setSaved(false);
  };

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Office Profile & Settings"
        subtitle="Manage Andheri K-West Ward Office contact info, shift timings, and dispatch rules."
      />
      {saved && (
        <div className="mb-4 p-3.5 rounded-xl bg-success-soft border border-success-border flex items-center justify-between gap-3 text-sm text-success-dark">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Office settings and notification preferences updated.</span>
          </div>
          <button
            type="button"
            onClick={() => setSaved(false)}
            aria-label="Dismiss notification"
            className="text-success-dark/70 hover:text-success-dark shrink-0 p-0.5 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      <form onSubmit={handleSave} className="saas-card p-5 sm:p-6 space-y-6">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-ink-variant mb-1.5">Office Name</label>
            <input
              className="saas-input"
              value={officeName}
              onChange={(e) => {
                setOfficeName(e.target.value);
                markDirty();
              }}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-variant mb-1.5">Office Code</label>
            <input className="saas-input font-mono bg-canvas" value="MUM_KW" disabled />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-variant mb-1.5">Office Head</label>
            <input
              className="saas-input"
              value={officeHead}
              onChange={(e) => {
                setOfficeHead(e.target.value);
                markDirty();
              }}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-variant mb-1.5">Shift Window</label>
            <input
              className="saas-input"
              value={shiftWindow}
              onChange={(e) => {
                setShiftWindow(e.target.value);
                markDirty();
              }}
              required
            />
          </div>
        </div>

        <div className="pt-4 border-t border-line space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Bell className="w-4 h-4 text-primary" /> Shift &amp; Dispatch Notifications
          </div>
          <label className="flex items-center justify-between gap-4 p-3 rounded-lg bg-canvas border border-line cursor-pointer">
            <div className="min-w-0">
              <div className="text-sm font-medium text-ink">SLA Breach Alerts (&lt; 6h)</div>
              <div className="text-xs text-ink-muted">Notify Office Head before tickets escalate to Tier-4 social alerts.</div>
            </div>
            <input
              type="checkbox"
              checked={slaAlerts}
              onChange={(e) => {
                setSlaAlerts(e.target.checked);
                markDirty();
              }}
              className="w-4 h-4 accent-primary shrink-0"
            />
          </label>
          <label className="flex items-center justify-between gap-4 p-3 rounded-lg bg-canvas border border-line cursor-pointer">
            <div className="min-w-0">
              <div className="text-sm font-medium text-ink">Auto-Dispatch Critical Issues</div>
              <div className="text-xs text-ink-muted">Automatically assign CRITICAL intake issues to the nearest on-duty JE.</div>
            </div>
            <input
              type="checkbox"
              checked={autoDispatch}
              onChange={(e) => {
                setAutoDispatch(e.target.checked);
                markDirty();
              }}
              className="w-4 h-4 accent-primary shrink-0"
            />
          </label>
          <label className="flex items-center justify-between gap-4 p-3 rounded-lg bg-canvas border border-line cursor-pointer">
            <div className="min-w-0">
              <div className="text-sm font-medium text-ink">Shift Handover Reminders</div>
              <div className="text-xs text-ink-muted">Send a daily digest 30 minutes before shift close with unresolved items.</div>
            </div>
            <input
              type="checkbox"
              checked={shiftReminders}
              onChange={(e) => {
                setShiftReminders(e.target.checked);
                markDirty();
              }}
              className="w-4 h-4 accent-primary shrink-0"
            />
          </label>
        </div>

        <div className="flex justify-end pt-3 border-t border-line">
          <button type="submit" className="saas-btn-primary">
            Save Office Profile
          </button>
        </div>
      </form>
    </div>
  );
};
