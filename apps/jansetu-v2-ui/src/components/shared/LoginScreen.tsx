import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Shield, Lock, Mail, ArrowRight, CheckCircle2, Info } from "lucide-react";

interface LoginScreenProps {
  portalTitle: string;
  portalSubtitle: string;
  roleLabel: string;
  demoEmail: string;
  redirectTo: string;
  accentColor?: "blue" | "indigo";
  highlights: string[];
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  portalTitle,
  portalSubtitle,
  roleLabel,
  demoEmail,
  redirectTo,
  accentColor = "blue",
  highlights,
}) => {
  const navigate = useNavigate();
  const [email, setEmail] = useState(demoEmail);
  const [password, setPassword] = useState("••••••••••••");
  const [showResetHelp, setShowResetHelp] = useState(false);

  const panelBg =
    accentColor === "indigo"
      ? "bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900"
      : "bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900";

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-canvas">
      {/* Left Brand Panel */}
      <div className={`hidden lg:flex flex-col justify-between p-12 text-white ${panelBg}`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center font-bold text-base">
            JS
          </div>
          <div>
            <div className="font-semibold text-base tracking-tight">JanSetu Civic Ops</div>
            <div className="text-xs text-slate-300">Maharashtra Digital Governance Suite</div>
          </div>
        </div>

        <div className="max-w-md">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium mb-6">
            <Shield className="w-3.5 h-3.5 text-blue-300" />
            {roleLabel}
          </div>
          <h2 className="text-3xl font-semibold tracking-tight leading-tight mb-4">
            {portalTitle}
          </h2>
          <p className="text-slate-300 text-sm leading-relaxed mb-8">{portalSubtitle}</p>
          <ul className="space-y-3">
            {highlights.map((h) => (
              <li key={h} className="flex items-start gap-2.5 text-sm text-slate-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{h}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="text-xs text-slate-400">
          Protected by Amazon Cognito JWT · Precision Light SaaS v2.0
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="flex flex-col items-center justify-center p-4 sm:p-12">
        {/* Compact Mobile Brand Header */}
        <div className="lg:hidden w-full max-w-md mb-5 flex items-center gap-3 px-1">
          <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center font-bold text-sm shadow-card shrink-0">
            JS
          </div>
          <div className="min-w-0">
            <div className="font-semibold text-base text-ink tracking-tight leading-tight">
              JanSetu Civic Ops
            </div>
            <div className="text-xs text-ink-muted truncate">
              Maharashtra Digital Governance Suite
            </div>
          </div>
        </div>

        <div className="w-full max-w-md">
          <div className="saas-card p-6 sm:p-8">
            <div className="mb-6">
              <div className="text-xs font-mono font-medium text-primary uppercase tracking-wider mb-1.5">
                {roleLabel}
              </div>
              <h1 className="text-xl font-semibold text-ink tracking-tight">Sign in to workspace</h1>
              <p className="text-sm text-ink-muted mt-1">
                Use your official government email credentials.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                navigate(redirectTo);
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-medium text-ink-variant mb-1.5">
                  Official Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="saas-input pl-9"
                    required
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-ink-variant">Password</label>
                  <button
                    type="button"
                    onClick={() => setShowResetHelp((prev) => !prev)}
                    className="text-xs text-primary hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="saas-input pl-9"
                    required
                  />
                </div>
                {showResetHelp && (
                  <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-blue-200 bg-primary-soft px-3 py-2.5 text-xs text-primary-dark leading-relaxed">
                    <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      Demo mode is active — click <strong>Continue to Dashboard</strong> to enter.
                      For official Cognito accounts, request a reset link from your District IT
                      Nodal Officer.
                    </div>
                  </div>
                )}
              </div>

              <button type="submit" className="saas-btn-primary w-full py-2.5 mt-2">
                Continue to Dashboard
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-line flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
              <span>Demo mode enabled</span>
              <button
                onClick={() => navigate("/")}
                className="text-primary hover:underline font-medium"
              >
                ← Back to Screen Hub
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
