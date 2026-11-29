import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { extractApiError } from "../../config/apiClient";
import {
  loginOfficer,
  sendCitizenOtp,
  verifyCitizenOtp,
} from "../../services/authApi";
import type { AuthTokenResponse, AuthUser, Locale } from "../../types/api";

interface AuthModalProps {
  open: boolean;
  locale: Locale;
  currentUser: AuthUser | null;
  initialTab?: "CITIZEN" | "OFFICER";
  reasonBanner?: string | null;
  onLocaleChange: (loc: Locale) => void;
  onClose: () => void;
  onLogout: () => void;
  onAuthenticated: (
    payload: AuthTokenResponse,
    phoneMasked?: string
  ) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  locale,
  currentUser,
  initialTab = "CITIZEN",
  reasonBanner,
  onLocaleChange,
  onClose,
  onLogout,
  onAuthenticated,
}) => {
  const navigate = useNavigate();
  const [tab, setTab] = useState<"CITIZEN" | "OFFICER">(initialTab);
  const [phoneDigits, setPhoneDigits] = useState("9820012345");
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [otpDigits, setOtpDigits] = useState(["4", "8", "2", "9", "1", "0"]);
  const [resendTimer, setResendTimer] = useState(0);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [districtCode, setDistrictCode] = useState("SAN");
  const [departmentCode, setDepartmentCode] = useState("RD");
  const [officerRole, setOfficerRole] = useState<"DEPT_HEAD" | "FIELD_JE" | "ADMIN">("DEPT_HEAD");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [demoHint, setDemoHint] = useState<string | null>(null);

  useEffect(() => {
    setTab(initialTab);
    setErrorMsg(null);
  }, [initialTab, open]);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const t = window.setInterval(
      () => setResendTimer((s) => Math.max(0, s - 1)),
      1000
    );
    return () => window.clearInterval(t);
  }, [resendTimer]);

  if (!open) return null;

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      const normalized = `+91${phoneDigits.replace(/\D/g, "").slice(-10)}`;
      const res = await sendCitizenOtp(normalized, locale);
      setSessionToken(res.sessionToken);
      setResendTimer(res.resendAvailableInSeconds || 30);
      if (res.demoOtpHint) {
        setDemoHint(`Demo OTP: ${res.demoOtpHint}`);
        setOtpDigits(res.demoOtpHint.split(""));
      }
    } catch (err) {
      setErrorMsg(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToken) return;
    setErrorMsg(null);
    setLoading(true);
    try {
      const code = otpDigits.join("");
      const res = await verifyCitizenOtp(sessionToken, code);
      const clean = phoneDigits.replace(/\D/g, "").slice(-10);
      onAuthenticated(res, `+91•••${clean.slice(-4)}`);
      onClose();
    } catch (err) {
      setErrorMsg(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChar = (idx: number, val: string) => {
    const digit = val.replace(/\D/g, "").slice(-1);
    const next = [...otpDigits];
    next[idx] = digit;
    setOtpDigits(next);
    if (digit && idx < 5) {
      document.getElementById(`otp-box-${idx + 1}`)?.focus();
    }
  };

  const handleOfficerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await loginOfficer(
        email,
        password,
        undefined,
        districtCode,
        departmentCode,
        officerRole
      );
      onAuthenticated(res);
      onClose();
    } catch (err) {
      setErrorMsg(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-primary/60 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4">
      <div className="w-full max-w-[440px] bg-surface-container-lowest rounded-t-3xl sm:rounded-3xl shadow-float border border-outline-variant/40 overflow-hidden">
        {/* Top Bar */}
        <div className="px-5 pt-4 pb-3 border-b border-surface-container flex items-center justify-between">
          <div>
            <h2 className="font-heading text-lg font-bold text-primary">
              JanSetu Sign In
            </h2>
            <p className="text-xs text-on-surface-variant">
              Sign in to report, track, or manage civic issues
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-full bg-surface-container-low p-0.5">
              {(["en", "hi", "mr"] as Locale[]).map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => onLocaleChange(loc)}
                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${locale === loc
                    ? "bg-primary text-on-primary"
                    : "text-on-surface-variant"
                    }`}
                >
                  {loc === "en" ? "EN" : loc === "hi" ? "हिं" : "मर"}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close login modal"
              className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container-low"
            >
              <span className="material-symbols-outlined text-[20px]">
                close
              </span>
            </button>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {/* Active Session Summary Card when signed in */}
          {currentUser && (
            <div className="p-3.5 rounded-xl bg-surface-container-low flex items-center justify-between gap-2">
              <div className="text-xs">
                <div className="font-bold text-primary">
                  Signed in as {currentUser.name || currentUser.phoneMasked}
                </div>
                <div className="font-mono text-[11px] text-secondary font-semibold">
                  Role: {currentUser.role}
                  {currentUser.departmentCode
                    ? ` • ${currentUser.departmentCode}`
                    : ""}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {currentUser.role === "CITIZEN" && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      navigate("/vote/MUM-KW-RD-2026-0042");
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-secondary text-on-secondary text-[11px] font-semibold"
                  >
                    Vote Ballot
                  </button>
                )}
                <button
                  type="button"
                  onClick={onLogout}
                  className="px-2.5 py-1.5 rounded-lg bg-error-container text-on-error-container text-[11px] font-semibold"
                >
                  Logout
                </button>
              </div>
            </div>
          )}

          {reasonBanner && (
            <div className="px-3.5 py-2.5 rounded-xl bg-primary-fixed text-on-primary-fixed text-xs font-medium flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">info</span>
              <span>{reasonBanner}</span>
            </div>
          )}

          {/* Segmented Mode Switcher */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-surface-container-low">
            <button
              type="button"
              onClick={() => {
                setTab("CITIZEN");
                setErrorMsg(null);
              }}
              className={`min-h-[44px] rounded-lg text-xs font-bold transition-all ${tab === "CITIZEN"
                ? "bg-surface-container-lowest text-primary shadow-sm"
                : "text-on-surface-variant"
                }`}
            >
              Citizen (Mobile OTP)
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("OFFICER");
                setErrorMsg(null);
              }}
              className={`min-h-[44px] rounded-lg text-xs font-bold transition-all ${tab === "OFFICER"
                ? "bg-surface-container-lowest text-primary shadow-sm"
                : "text-on-surface-variant"
                }`}
            >
              Officer / Admin Login
            </button>
          </div>

          {errorMsg && (
            <div className="px-3.5 py-2.5 rounded-xl bg-error-container text-on-error-container text-xs font-semibold">
              {errorMsg}
            </div>
          )}

          {tab === "CITIZEN" ? (
            <div className="space-y-4">
              <div className="px-3.5 py-2.5 rounded-xl bg-secondary-container/45 flex items-center gap-2.5">
                <span
                  className="material-symbols-outlined text-[20px] text-secondary"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  verified_user
                </span>
                <p className="text-xs text-on-secondary-fixed leading-snug">
                  Your mobile number is kept private and{" "}
                  <strong>never displayed publicly</strong>.
                </p>
              </div>

              {!sessionToken ? (
                <form onSubmit={handleSendOtp} className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-on-surface mb-1.5">
                      Indian Mobile Number
                    </label>
                    <div className="flex items-center rounded-xl border border-outline-variant bg-surface-container-lowest overflow-hidden focus-within:ring-2 focus-within:ring-secondary">
                      <span className="px-3.5 py-3 bg-surface-container-low border-r border-outline-variant/50 font-mono text-sm font-bold text-primary">
                        +91
                      </span>
                      <input
                        type="tel"
                        maxLength={10}
                        value={phoneDigits}
                        onChange={(e) =>
                          setPhoneDigits(e.target.value.replace(/\D/g, ""))
                        }
                        placeholder="9820012345"
                        className="w-full px-3.5 py-3 font-mono text-sm text-on-surface focus:outline-none"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={loading || phoneDigits.length < 10}
                    className="w-full min-h-[48px] rounded-xl bg-secondary hover:bg-on-secondary-fixed-variant disabled:opacity-50 text-on-secondary font-semibold text-sm"
                  >
                    {loading ? "Sending OTP..." : "Send OTP via SMS"}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-on-surface-variant">
                      Sent to{" "}
                      <strong className="font-mono text-on-surface">
                        +91 {phoneDigits}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setSessionToken(null)}
                      className="text-secondary font-semibold hover:underline"
                    >
                      Change
                    </button>
                  </div>

                  {demoHint && (
                    <div className="text-xs font-mono text-on-secondary-container bg-secondary-container/50 px-3 py-1.5 rounded-lg">
                      {demoHint}
                    </div>
                  )}

                  <div className="grid grid-cols-6 gap-2">
                    {otpDigits.map((digit, i) => (
                      <input
                        key={i}
                        id={`otp-box-${i}`}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleOtpChar(i, e.target.value)}
                        className="h-12 text-center font-mono text-lg font-bold rounded-xl border border-outline-variant bg-surface-container-low focus:bg-surface-container-lowest focus:ring-2 focus:ring-secondary focus:outline-none"
                      />
                    ))}
                  </div>

                  <button
                    type="submit"
                    disabled={loading || otpDigits.join("").length !== 6}
                    className="w-full min-h-[48px] rounded-xl bg-secondary hover:bg-on-secondary-fixed-variant disabled:opacity-50 text-on-secondary font-semibold text-sm"
                  >
                    {loading ? "Verifying..." : "Verify & Continue"}
                  </button>

                  <div className="flex items-center justify-between text-xs text-on-surface-variant">
                    <span>
                      {resendTimer > 0
                        ? `Resend OTP in ${resendTimer}s`
                        : "Didn't receive SMS?"}
                    </span>
                    <button
                      type="button"
                      disabled={resendTimer > 0}
                      onClick={handleSendOtp}
                      className="font-semibold text-secondary disabled:opacity-40"
                    >
                      Resend OTP
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : (
            <form onSubmit={handleOfficerSubmit} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    District Office
                  </label>
                  <select
                    value={districtCode}
                    onChange={(e) => setDistrictCode(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-outline-variant bg-surface-container-lowest text-xs font-semibold focus:ring-2 focus:ring-secondary focus:outline-none"
                  >
                    <option value="SAN">Sangli District</option>
                    <option value="KOL">Kolhapur District</option>
                    <option value="MUM">Mumbai District</option>
                    <option value="PUN">Pune District</option>
                    <option value="SAT">Satara District</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    Department
                  </label>
                  <select
                    value={departmentCode}
                    onChange={(e) => setDepartmentCode(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-outline-variant bg-surface-container-lowest text-xs font-semibold focus:ring-2 focus:ring-secondary focus:outline-none"
                  >
                    <option value="RD">Roads &amp; Bridges</option>
                    <option value="WS">Water Supply</option>
                    <option value="DS">Drainage</option>
                    <option value="EL">Streetlight &amp; Power</option>
                    <option value="SW">Solid Waste</option>
                    <option value="EN">Encroachment</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    Department
                  </label>
                  <select
                    value={departmentCode}
                    onChange={(e) => setDepartmentCode(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-outline-variant bg-surface-container-lowest text-xs font-semibold focus:ring-2 focus:ring-secondary focus:outline-none"
                  >
                    <option value="RD">Roads &amp; Bridges (RD)</option>
                    <option value="WS">Water Supply (WS)</option>
                    <option value="DS">Drainage (DS)</option>
                    <option value="EL">Streetlight &amp; Power (EL)</option>
                    <option value="SW">Solid Waste (SW)</option>
                    <option value="EN">Encroachment (EN)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    Role
                  </label>
                  <select
                    value={officerRole}
                    onChange={(e) =>
                      setOfficerRole(e.target.value as "DEPT_HEAD" | "FIELD_JE" | "ADMIN")
                    }
                    className="w-full min-h-[44px] px-3 rounded-xl border border-outline-variant bg-surface-container-lowest text-xs font-semibold focus:ring-2 focus:ring-secondary focus:outline-none"
                  >
                    <option value="DEPT_HEAD">Department Head</option>
                    <option value="FIELD_JE">Lead Officer (JE)</option>
                    <option value="ADMIN">Platform Admin</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-on-surface mb-1">
                  Official Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="officer@department.gov.in"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-outline-variant text-sm focus:ring-2 focus:ring-secondary focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-on-surface mb-1">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 pr-10 rounded-xl border border-outline-variant text-sm focus:ring-2 focus:ring-secondary focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label="Toggle password visibility"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      {showPassword ? "visibility_off" : "visibility"}
                    </span>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[48px] rounded-xl bg-primary hover:bg-primary-container text-on-primary font-semibold text-sm"
              >
                {loading ? "Signing In..." : "Sign In"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
