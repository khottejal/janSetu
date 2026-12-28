import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, AlertCircle, CheckCircle2, MapPin, ShieldCheck } from "lucide-react";
import { PageHeader, StatusBadge } from "../../components/ui/Primitives";

const SCOPE_OPTIONS = [
  "Potholes",
  "Road Cave-in",
  "Footpath Repair",
  "Culverts & Bridges",
  "Stormwater Drain",
  "Highway Service Rd",
  "Speed Breakers",
  "Manhole Covers",
];

export const DeptAddOfficePage: React.FC = () => {
  const navigate = useNavigate();
  const [officeName, setOfficeName] = useState("");
  const [officeCode, setOfficeCode] = useState("");
  const [officeType, setOfficeType] = useState("WARD_OFFICE");
  const [zone, setZone] = useState("");
  const [coverageArea, setCoverageArea] = useState("");
  const [headName, setHeadName] = useState("");
  const [headEmail, setHeadEmail] = useState("");
  const [headPhone, setHeadPhone] = useState("");
  const [selectedScopes, setSelectedScopes] = useState<string[]>([
    "Potholes",
    "Footpath Repair",
  ]);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [savedOffice, setSavedOffice] = useState<{ name: string; code: string } | null>(null);

  const toggleScope = (scope: string) =>
    setSelectedScopes((prev) =>
      prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope]
    );

  const validateOfficeCode = (raw: string): string | null => {
    const trimmed = raw.trim();
    if (!trimmed) return "Office Code is required.";
    if (/^OFFICE#/i.test(trimmed)) {
      return 'Do not include the "OFFICE#" prefix. Enter only the bare code (e.g., MUM_RC).';
    }
    if (!/^[A-Z0-9_]+$/i.test(trimmed)) {
      return "Use only letters, numbers, and underscores (e.g., MUM_RC).";
    }
    return null;
  };

  const handleCodeChange = (value: string) => {
    setOfficeCode(value);
    if (codeError) {
      setCodeError(validateOfficeCode(value));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const codeValidationError = validateOfficeCode(officeCode);
    if (codeValidationError) {
      setCodeError(codeValidationError);
      setFormError("Please fix the highlighted Office Code before submitting.");
      return;
    }

    if (!officeName.trim() || !headName.trim() || !headEmail.trim() || !headPhone.trim()) {
      setFormError("Please fill in all required fields marked with *.");
      return;
    }

    const normalizedCode = officeCode.trim().toUpperCase();
    setCodeError(null);
    setSavedOffice({ name: officeName.trim(), code: normalizedCode });
  };

  const handleReset = () => {
    setOfficeName("");
    setOfficeCode("");
    setOfficeType("WARD_OFFICE");
    setZone("");
    setCoverageArea("");
    setHeadName("");
    setHeadEmail("");
    setHeadPhone("");
    setSelectedScopes(["Potholes", "Footpath Repair"]);
    setCodeError(null);
    setFormError(null);
    setSavedOffice(null);
  };

  return (
    <div className="max-w-4xl">
      <button
        type="button"
        onClick={() => navigate("/dept/offices")}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink mb-3"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Offices Directory
      </button>

      <PageHeader
        title="Add New Office & Issue Scope"
        subtitle="Provision a new subordinate office, appoint its Office Head, and bind GIS routing scopes."
        badge={<StatusBadge variant="blue">Screen 4</StatusBadge>}
      />

      {savedOffice && (
        <div
          role="status"
          className="mb-5 p-4 rounded-xl bg-success-soft border border-success-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-success-dark"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold">Office provisioned successfully</div>
              <div className="text-xs mt-0.5">
                {savedOffice.name} (<span className="font-mono">{savedOffice.code}</span>) saved in draft mode. Invite queued for Office Head.
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button type="button" onClick={handleReset} className="saas-btn-secondary">
              Add Another
            </button>
            <button
              type="button"
              onClick={() => navigate("/dept/offices")}
              className="saas-btn-primary"
            >
              Return to Offices Directory
            </button>
          </div>
        </div>
      )}

      {formError && (
        <div
          role="alert"
          className="mb-5 p-3.5 rounded-xl bg-danger-soft border border-danger-border flex items-center gap-2.5 text-sm text-danger-dark"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <div className="saas-card p-4 sm:p-6 space-y-4">
          <h2 className="text-sm font-semibold text-ink border-b border-line pb-3">
            1. Office Identity & Jurisdiction
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-ink-variant mb-1.5">
                Office Name *
              </label>
              <input
                value={officeName}
                onChange={(e) => setOfficeName(e.target.value)}
                className="saas-input"
                placeholder="e.g., Borivali R-Central Ward Office"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-variant mb-1.5">
                Office Code (No OFFICE# prefix) *
              </label>
              <input
                value={officeCode}
                onChange={(e) => handleCodeChange(e.target.value)}
                className={`saas-input font-mono ${codeError ? "border-danger focus:ring-danger/20" : ""}`}
                placeholder="e.g., MUM_RC"
                required
              />
              {codeError && (
                <p className="text-xs text-danger mt-1">{codeError}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-variant mb-1.5">
                Office Type
              </label>
              <select
                value={officeType}
                onChange={(e) => setOfficeType(e.target.value)}
                className="saas-input"
              >
                <option value="WARD_OFFICE">WARD_OFFICE</option>
                <option value="DIVISIONAL_PWD">DIVISIONAL_PWD</option>
                <option value="NHAI_PIU">NHAI_PIU</option>
                <option value="DISCOM_SUB">DISCOM_SUB</option>
                <option value="GRAM_PANCHAYAT">GRAM_PANCHAYAT</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-variant mb-1.5">
                Zone / Sub-District
              </label>
              <input
                value={zone}
                onChange={(e) => setZone(e.target.value)}
                className="saas-input"
                placeholder="e.g., Zone VII (Western North)"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-variant mb-1.5">
              Coverage Description & GeoJSON Polygon Tag
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-ink-muted absolute left-3 top-3" />
              <textarea
                rows={2}
                value={coverageArea}
                onChange={(e) => setCoverageArea(e.target.value)}
                className="saas-input pl-9"
                placeholder="Borivali West, IC Colony, Gorai Link Road..."
              />
            </div>
          </div>
        </div>

        <div className="saas-card p-4 sm:p-6 space-y-4">
          <h2 className="text-sm font-semibold text-ink border-b border-line pb-3">
            2. Appoint Office Head (Dual-Target Alert Recipient)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-ink-variant mb-1.5">
                Full Name *
              </label>
              <input
                value={headName}
                onChange={(e) => setHeadName(e.target.value)}
                className="saas-input"
                placeholder="e.g., Sanjay Deshpande"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-variant mb-1.5">
                Official Email *
              </label>
              <input
                type="email"
                value={headEmail}
                onChange={(e) => setHeadEmail(e.target.value)}
                className="saas-input"
                placeholder="s.deshpande@jansetu.gov.in"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-variant mb-1.5">
                Mobile Number *
              </label>
              <input
                value={headPhone}
                onChange={(e) => setHeadPhone(e.target.value)}
                className="saas-input"
                placeholder="+91 98XXX XXXXX"
                required
              />
            </div>
          </div>
        </div>

        <div className="saas-card p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap border-b border-line pb-3">
            <h2 className="text-sm font-semibold text-ink">
              3. Issue Scope & AI Asset Routing Tags
            </h2>
            <span className="text-xs text-ink-muted whitespace-nowrap">
              {selectedScopes.length} selected
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {SCOPE_OPTIONS.map((scope) => {
              const active = selectedScopes.includes(scope);
              return (
                <button
                  type="button"
                  key={scope}
                  onClick={() => toggleScope(scope)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                    active
                      ? "bg-primary text-white border-primary"
                      : "bg-white text-ink-variant border-line hover:bg-canvas"
                  }`}
                >
                  {scope}
                </button>
              );
            })}
          </div>
          <div className="p-3.5 rounded-lg bg-primary-soft border border-blue-200 flex items-start gap-2.5 text-xs text-primary-dark">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              In-memory `@turf/turf` routing will automatically assign matching citizen issues to
              this office and notify both the Department Head and Office Head on intake.
            </span>
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate("/dept/offices")}
            className="saas-btn-secondary w-full sm:w-auto justify-center"
          >
            Cancel
          </button>
          <button type="submit" className="saas-btn-primary w-full sm:w-auto justify-center">
            Create Office & Send Invite
          </button>
        </div>
      </form>
    </div>
  );
};
