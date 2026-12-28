import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle2, AlertCircle } from "lucide-react";
import { PageHeader } from "../../components/ui/Primitives";

interface FormState {
  fullName: string;
  employeeId: string;
  role: string;
  phone: string;
  email: string;
}

const INITIAL_FORM: FormState = {
  fullName: "",
  employeeId: "",
  role: "Junior Engineer (JE)",
  phone: "",
  email: "",
};

export const OfficeAddOfficerPage: React.FC = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [savedOfficer, setSavedOfficer] = useState<FormState | null>(null);

  const validate = (): boolean => {
    const next: Partial<Record<keyof FormState, string>> = {};
    if (form.fullName.trim().length < 3) {
      next.fullName = "Enter the officer's full name (at least 3 characters).";
    }
    if (!/^JS-[A-Z]{2,4}-\d{3,6}$/.test(form.employeeId.trim().toUpperCase())) {
      next.employeeId = "Use format JS-JE-4105 (letters + digits).";
    }
    const digits = form.phone.replace(/\D/g, "");
    if (digits.length < 10) {
      next.phone = "Enter a valid 10-digit mobile number.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = "Enter a valid official email address.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const updateField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSavedOfficer({ ...form, employeeId: form.employeeId.trim().toUpperCase() });
  };

  const handleAddAnother = () => {
    setForm(INITIAL_FORM);
    setErrors({});
    setSavedOfficer(null);
  };

  return (
    <div className="max-w-3xl">
      <button
        onClick={() => navigate("/office/officers")}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink mb-3"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Field Officers
      </button>

      <PageHeader
        title="Add Field JE / Sub-Officer"
        subtitle="Onboard a new field engineer to Andheri K-West Ward Office (MUM_KW)."
      />

      {savedOfficer && (
        <div className="mb-4 p-4 rounded-xl bg-success-soft border border-success-border space-y-3 text-sm text-success-dark">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold">
                Onboarding invite generated for {savedOfficer.fullName} ({savedOfficer.employeeId})
              </div>
              <div className="text-xs text-success-dark/80 mt-0.5">
                Credentials link queued for {savedOfficer.email} · Role: {savedOfficer.role}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 pl-6">
            <button type="button" onClick={handleAddAnother} className="saas-btn-secondary">
              Add Another Officer
            </button>
            <button type="button" onClick={() => navigate("/office/officers")} className="saas-btn-primary">
              Back to Directory
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="saas-card p-5 sm:p-6 space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-ink-variant mb-1.5">Full Name *</label>
            <input
              value={form.fullName}
              onChange={(e) => updateField("fullName", e.target.value)}
              className={`saas-input ${errors.fullName ? "border-danger focus:ring-danger/20" : ""}`}
              placeholder="e.g., Arjun Naik"
            />
            {errors.fullName && (
              <p className="mt-1 text-xs text-danger flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.fullName}
              </p>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-variant mb-1.5">Employee ID *</label>
            <input
              value={form.employeeId}
              onChange={(e) => updateField("employeeId", e.target.value)}
              className={`saas-input font-mono ${errors.employeeId ? "border-danger focus:ring-danger/20" : ""}`}
              placeholder="JS-JE-4105"
            />
            {errors.employeeId && (
              <p className="mt-1 text-xs text-danger flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.employeeId}
              </p>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-variant mb-1.5">Role</label>
            <select
              value={form.role}
              onChange={(e) => updateField("role", e.target.value)}
              className="saas-input"
            >
              <option>Junior Engineer (JE)</option>
              <option>Sub-Officer</option>
              <option>Ward Inspector</option>
              <option>Lineman Supervisor</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-variant mb-1.5">Mobile Number *</label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => updateField("phone", e.target.value)}
              className={`saas-input ${errors.phone ? "border-danger focus:ring-danger/20" : ""}`}
              placeholder="+91 98XXX XXXXX"
            />
            {errors.phone && (
              <p className="mt-1 text-xs text-danger flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.phone}
              </p>
            )}
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-ink-variant mb-1.5">Official Email *</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => updateField("email", e.target.value)}
              className={`saas-input ${errors.email ? "border-danger focus:ring-danger/20" : ""}`}
              placeholder="arjun.naik@jansetu.gov.in"
            />
            {errors.email && (
              <p className="mt-1 text-xs text-danger flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.email}
              </p>
            )}
          </div>
        </div>
        <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-line">
          <button type="button" onClick={() => navigate("/office/officers")} className="saas-btn-secondary">
            Cancel
          </button>
          <button type="submit" className="saas-btn-primary">
            Send JE App Invite
          </button>
        </div>
      </form>
    </div>
  );
};
