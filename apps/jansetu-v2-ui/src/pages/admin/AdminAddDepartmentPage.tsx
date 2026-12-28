import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { PageHeader, StatusBadge } from "../../components/ui/Primitives";

export const AdminAddDepartmentPage: React.FC = () => {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [slaHours, setSlaHours] = useState("24");
  const [district, setDistrict] = useState("Mumbai Suburban");
  const [headName, setHeadName] = useState("");
  const [headEmail, setHeadEmail] = useState("");
  const [headPhone, setHeadPhone] = useState("");
  const [savedDept, setSavedDept] = useState<{ name: string; code: string; email: string } | null>(null);

  const handleCodeChange = (value: string) => {
    setCode(value.toUpperCase().replace(/[^A-Z0-9_]/g, ""));
  };

  return (
    <div className="max-w-3xl">
      <button
        type="button"
        onClick={() => navigate("/admin/departments")}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink mb-3 py-1"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Departments
      </button>

      <PageHeader
        title="Add New Department & Head"
        subtitle="Register a new civic department and provision its Department Head account."
        badge={<StatusBadge variant="indigo">Screen A4</StatusBadge>}
      />

      {savedDept && (
        <div className="mb-4 p-4 rounded-xl bg-success-soft border border-success-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-success-dark">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">{savedDept.name}</span>{" "}
              <span className="font-mono text-xs bg-white/70 border border-success-border px-1.5 py-0.5 rounded">
                {savedDept.code}
              </span>{" "}
              created and Head invite dispatched to <span className="font-medium">{savedDept.email}</span>.
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate("/admin/departments")}
            className="text-xs font-semibold text-success-dark underline whitespace-nowrap self-start sm:self-auto"
          >
            View Directory
          </button>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const normalizedCode = code.trim().toUpperCase();
          setCode(normalizedCode);
          setSavedDept({
            name: name.trim(),
            code: normalizedCode,
            email: headEmail.trim(),
          });
        }}
        className="space-y-5"
      >
        <div className="saas-card p-4 sm:p-6 space-y-4">
          <h2 className="text-sm font-semibold text-ink border-b border-line pb-3">Department Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-ink-variant mb-1.5">Department Name *</label>
              <input
                className="saas-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Parks & Urban Forestry"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-variant mb-1.5">Department Code *</label>
              <input
                className="saas-input font-mono uppercase"
                value={code}
                onChange={(e) => handleCodeChange(e.target.value)}
                placeholder="e.g., PRK"
                maxLength={10}
                required
              />
              <p className="text-[11px] text-ink-muted mt-1">Auto-normalized to uppercase (A–Z, 0–9, _).</p>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-variant mb-1.5">Default SLA Window (hours)</label>
              <input
                type="number"
                min={1}
                className="saas-input"
                value={slaHours}
                onChange={(e) => setSlaHours(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-variant mb-1.5">District Scope</label>
              <input
                className="saas-input"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="saas-card p-4 sm:p-6 space-y-4">
          <h2 className="text-sm font-semibold text-ink border-b border-line pb-3">Department Head Credentials</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-ink-variant mb-1.5">Full Name *</label>
              <input
                className="saas-input"
                value={headName}
                onChange={(e) => setHeadName(e.target.value)}
                placeholder="e.g., Dr. Anil Sawant"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-variant mb-1.5">Official Email *</label>
              <input
                type="email"
                className="saas-input"
                value={headEmail}
                onChange={(e) => setHeadEmail(e.target.value)}
                placeholder="a.sawant@jansetu.gov.in"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-variant mb-1.5">Phone *</label>
              <input
                className="saas-input"
                value={headPhone}
                onChange={(e) => setHeadPhone(e.target.value)}
                placeholder="+91 98XXX XXXXX"
                required
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <button
            type="button"
            onClick={() => navigate("/admin/departments")}
            className="saas-btn-secondary w-full sm:w-auto justify-center"
          >
            Cancel
          </button>
          <button type="submit" className="saas-btn-primary w-full sm:w-auto justify-center">
            Provision Department
          </button>
        </div>
      </form>
    </div>
  );
};
