import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useNavigate } from "react-router-dom";

export function AdminLoginPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<"email" | "sso">("email");
  const [email, setEmail] = useState("admin.state@gov.in");
  const [otp, setOtp] = useState<string[]>(["4", "8", "2", "9", "", ""]);
  const [rememberDevice, setRememberDevice] = useState(true);
  const [otpSent, setOtpSent] = useState(false);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const handleSendOtp = () => {
    setOtpSent(true);
    setTimeout(() => {
      setOtpSent(false);
    }, 2500);
  };

  const handleOtpChange = (index: number, value: string) => {
    const clean = value.replace(/\D/g, "").slice(-1);
    const next = [...otp];
    next[index] = clean;
    setOtp(next);
    if (clean && index < inputRefs.current.length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    navigate("/admin/dashboard");
  };

  return (
    <main className="min-h-screen w-full flex flex-col lg:flex-row bg-surface text-on-surface antialiased selection:bg-primary-fixed selection:text-on-primary-fixed overflow-x-hidden">
      {/* Left 60% Auth Panel */}
      <section className="w-full lg:w-[60%] bg-surface-container-lowest flex flex-col justify-between p-6 lg:p-10 min-h-screen">
        {/* Top-Left Brand Mark */}
        <header className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary-container flex items-center justify-center text-on-primary shadow-sm shrink-0">
            <span className="material-symbols-outlined" style={{ fontSize: 20 }}>
              shield_person
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="font-headline-sm text-headline-sm text-on-surface tracking-tight">
              JanSetu
            </span>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-label-md text-label-md border border-outline-variant/60">
              SUPER ADMIN
            </span>
          </div>
        </header>

        {/* Centered Form Stack */}
        <div className="w-full max-w-[400px] mx-auto my-auto py-8">
          <div className="mb-7">
            <h1 className="font-headline-md text-headline-md text-on-surface mb-1.5">
              Admin Control Sign In
            </h1>
            <p className="font-body-md text-body-md text-on-surface-variant">
              System governance &amp; Agentic AI oversight console.
            </p>
          </div>

          {/* Segmented Tabs */}
          <div
            className="grid grid-cols-2 p-1 rounded-lg bg-surface-container-low border border-outline-variant/60 mb-6"
            role="tablist"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "email"}
              onClick={() => setActiveTab("email")}
              className={
                activeTab === "email"
                  ? "py-1.5 px-3 rounded-md font-label-lg text-label-lg bg-surface-container-lowest text-on-surface shadow-sm border border-outline-variant/40 transition-all"
                  : "py-1.5 px-3 rounded-md font-label-lg text-label-lg text-on-surface-variant hover:text-on-surface transition-all"
              }
            >
              Email OTP
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "sso"}
              onClick={() => setActiveTab("sso")}
              className={
                activeTab === "sso"
                  ? "py-1.5 px-3 rounded-md font-label-lg text-label-lg bg-surface-container-lowest text-on-surface shadow-sm border border-outline-variant/40 transition-all"
                  : "py-1.5 px-3 rounded-md font-label-lg text-label-lg text-on-surface-variant hover:text-on-surface transition-all"
              }
            >
              Parichay SSO
            </button>
          </div>

          {/* Email OTP Form */}
          {activeTab === "email" ? (
            <form className="space-y-5" onSubmit={handleSubmit}>
              {/* Official Email Input + Inline Send OTP */}
              <div>
                <label
                  htmlFor="official-email"
                  className="block font-label-md text-label-md text-on-surface mb-1.5"
                >
                  Official Email
                </label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1 min-w-0">
                    <input
                      id="official-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@gov.in"
                      className="w-full h-10 px-3 rounded-lg bg-surface-container-lowest border border-outline-variant font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed transition-all"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    className={`h-10 px-4 rounded-lg ${
                      otpSent
                        ? "bg-tertiary-container"
                        : "bg-primary-container hover:bg-primary"
                    } text-on-primary font-label-lg text-label-lg whitespace-nowrap transition-colors shrink-0`}
                  >
                    {otpSent ? "OTP Sent ✓" : "Send OTP"}
                  </button>
                </div>
                <p className="mt-1.5 font-body-sm text-body-sm text-on-surface-variant flex items-center gap-1.5">
                  <span
                    className="material-symbols-outlined text-on-surface-variant"
                    style={{ fontSize: 15 }}
                  >
                    verified_user
                  </span>
                  Must end in .gov.in or .nic.in
                </p>
              </div>

              {/* 6-Digit Monospace OTP Boxes */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block font-label-md text-label-md text-on-surface">
                    6-Digit Verification Code
                  </label>
                  <span className="font-label-mono text-label-mono text-primary">01:48</span>
                </div>
                <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
                  {otp.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        inputRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      placeholder="•"
                      onChange={(e) => handleOtpChange(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      className={`h-11 w-full text-center rounded-lg bg-surface-container-lowest border font-label-mono text-headline-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed transition-all ${
                        idx === 4
                          ? "border-primary-container ring-2 ring-primary-fixed"
                          : "border-outline-variant"
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Remember Device + Security Help */}
              <div className="flex items-center justify-between pt-0.5 gap-2">
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberDevice}
                    onChange={(e) => setRememberDevice(e.target.checked)}
                    className="w-4 h-4 rounded border-outline-variant text-primary-container focus:ring-primary-fixed"
                  />
                  <span className="font-body-sm text-body-sm text-on-surface-variant">
                    Remember this device for 12h
                  </span>
                </label>
                <a
                  href="#security-help"
                  onClick={(e) => e.preventDefault()}
                  className="font-label-md text-label-md text-primary hover:underline whitespace-nowrap"
                >
                  Security Help?
                </a>
              </div>

              {/* Primary Submit Button */}
              <button
                type="submit"
                className="w-full h-10 rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-lg text-label-lg flex items-center justify-center gap-2 transition-colors shadow-sm"
              >
                <span>Verify &amp; Sign In</span>
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                  arrow_forward
                </span>
              </button>

              {/* OR Divider */}
              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-outline-variant/70" />
                <span className="shrink mx-3 font-label-md text-label-md text-on-surface-variant">
                  OR
                </span>
                <div className="flex-grow border-t border-outline-variant/70" />
              </div>

              {/* Outlined Secondary Button */}
              <button
                type="button"
                onClick={() => setActiveTab("sso")}
                className="w-full h-10 rounded-lg bg-surface-container-lowest hover:bg-surface-container-low border border-outline-variant text-on-surface font-label-lg text-label-lg flex items-center justify-center gap-2 transition-colors"
              >
                <span
                  className="material-symbols-outlined text-on-surface-variant"
                  style={{ fontSize: 18 }}
                >
                  key
                </span>
                <span>Sign in with Parichay / Hardware Key</span>
              </button>
            </form>
          ) : (
            /* Parichay SSO Panel */
            <div className="space-y-5">
              <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/70 space-y-2">
                <div className="flex items-center gap-2 text-on-surface font-label-lg text-label-lg">
                  <span className="material-symbols-outlined text-primary" style={{ fontSize: 20 }}>
                    badge
                  </span>
                  <span>NIC Parichay Federated Identity</span>
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  Authenticate using your State Super Admin Parichay credentials or FIDO2 hardware
                  security token.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate("/admin/dashboard")}
                className="w-full h-10 rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-lg text-label-lg flex items-center justify-center gap-2 transition-colors shadow-sm"
              >
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                  login
                </span>
                <span>Continue to Parichay Portal</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("email")}
                className="w-full h-10 rounded-lg bg-surface-container-lowest hover:bg-surface-container-low border border-outline-variant text-on-surface font-label-lg text-label-lg transition-colors"
              >
                Back to Email OTP
              </button>
            </div>
          )}
        </div>

        {/* Subtle bottom spacer for vertical balance */}
        <div className="h-6 hidden lg:block" />
      </section>

      {/* Right 40% Feature & Telemetry Panel */}
      <aside
        className="w-full lg:w-[40%] bg-surface-container-low border-t lg:border-t-0 lg:border-l border-outline-variant flex flex-col justify-between p-8 lg:p-12 min-h-[420px] lg:min-h-screen"
        style={{
          backgroundImage: "radial-gradient(#c3c6d7 1px, transparent 1px)",
          backgroundSize: "20px 20px",
        }}
      >
        <div className="my-auto max-w-[440px] mx-auto w-full">
          {/* Pill Badge */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-fixed text-primary font-label-md text-label-md mb-5">
            <span className="w-1.5 h-1.5 rounded-full bg-primary-container" />
            SYSTEM ADMINISTRATION
          </div>

          {/* Headline */}
          <h2 className="font-headline-lg text-headline-lg text-on-surface mb-8">
            Oversee every department. Let Agentic AI handle triage.
          </h2>

          {/* 3 Feature Cards */}
          <div className="space-y-4">
            <div
              className="p-4 rounded-xl bg-surface-container-lowest border border-outline-variant flex items-start gap-4"
              style={{
                boxShadow: "0 1px 2px rgba(15, 23, 42, 0.04), 0 4px 12px rgba(15, 23, 42, 0.03)",
              }}
            >
              <div className="w-10 h-10 rounded-lg bg-primary-fixed/70 text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined" style={{ fontSize: 20 }}>
                  domain_add
                </span>
              </div>
              <div>
                <h3 className="font-label-lg text-label-lg text-on-surface">
                  Department Onboarding
                </h3>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                  Create departments &amp; assign Dept Heads
                </p>
              </div>
            </div>

            <div
              className="p-4 rounded-xl bg-surface-container-lowest border border-outline-variant flex items-start gap-4"
              style={{
                boxShadow: "0 1px 2px rgba(15, 23, 42, 0.04), 0 4px 12px rgba(15, 23, 42, 0.03)",
              }}
            >
              <div className="w-10 h-10 rounded-lg bg-primary-fixed/70 text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined" style={{ fontSize: 20 }}>
                  monitoring
                </span>
              </div>
              <div>
                <h3 className="font-label-lg text-label-lg text-on-surface">
                  Unified Office Monitoring
                </h3>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                  Track SLA across every office &amp; district
                </p>
              </div>
            </div>

            <div
              className="p-4 rounded-xl bg-surface-container-lowest border border-outline-variant flex items-start gap-4"
              style={{
                boxShadow: "0 1px 2px rgba(15, 23, 42, 0.04), 0 4px 12px rgba(15, 23, 42, 0.03)",
              }}
            >
              <div className="w-10 h-10 rounded-lg bg-primary-fixed/70 text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined" style={{ fontSize: 20 }}>
                  smart_toy
                </span>
              </div>
              <div>
                <h3 className="font-label-lg text-label-lg text-on-surface">
                  Agentic AI Operations
                </h3>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                  Autonomous flags &amp; social media escalations
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Panel Footer */}
        <footer className="pt-8 mt-8 border-t border-outline-variant/60 flex flex-wrap items-center justify-between gap-3 max-w-[440px] mx-auto w-full">
          <span className="font-body-sm text-body-sm text-on-surface-variant">
            Government of Maharashtra • JanSetu Core
          </span>
          <span className="inline-flex items-center gap-2 font-label-md text-label-md text-tertiary">
            <span className="w-2 h-2 rounded-full bg-tertiary-container animate-pulse" />
            Agentic AI Engine • Online
          </span>
        </footer>
      </aside>
    </main>
  );
}
