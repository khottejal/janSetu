import React, { useEffect, useMemo, useRef, useState } from "react";
import { NavLink, useNavigate, useSearchParams } from "react-router-dom";
import {
  Camera,
  CheckCircle2,
  MapPin,
  Clock,
  Home,
  History,
  User,
  Sparkles,
  ArrowLeft,
  ShieldCheck,
  Navigation,
  Loader2,
} from "lucide-react";
import { StatusBadge, Avatar } from "../../components/ui/Primitives";
import { ISSUES, FIELD_OFFICERS } from "../../data/mockData";

const MobileFrame: React.FC<{ children: React.ReactNode; showNav?: boolean; title?: string }> = ({
  children,
  showNav = true,
  title = "JanSetu JE",
}) => {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen w-full bg-canvas sm:bg-slate-100 flex flex-col sm:items-center sm:py-6 sm:px-4">
      <div className="hidden sm:flex mb-4 items-center gap-3 text-xs text-ink-muted flex-wrap justify-center">
        <button onClick={() => navigate("/")} className="text-primary font-medium hover:underline">
          ← Screen Hub
        </button>
        <span>·</span>
        <span>JE Mobile Companion (390×844)</span>
        <span>·</span>
        <div className="flex gap-1.5">
          {[
            { label: "11", to: "/je/login" },
            { label: "12", to: "/je/home" },
            { label: "13", to: "/je/task" },
            { label: "14", to: "/je/camera" },
            { label: "15", to: "/je/ai-check" },
            { label: "16", to: "/je/profile" },
          ].map((s) => (
            <NavLink
              key={s.to}
              to={s.to}
              className={({ isActive }) =>
                `px-2 py-0.5 rounded font-mono border ${
                  isActive ? "bg-primary text-white border-primary" : "bg-white border-line text-ink-variant"
                }`
              }
            >
              {s.label}
            </NavLink>
          ))}
        </div>
      </div>

      <div className="w-full min-h-screen sm:min-h-0 sm:h-[780px] sm:max-w-[390px] bg-canvas sm:bg-white sm:rounded-[36px] sm:border-[8px] sm:border-slate-900 sm:shadow-2xl sm:overflow-hidden flex flex-col">
        {/* Desktop preview status bar */}
        <div className="hidden sm:flex h-10 bg-slate-900 text-white px-6 items-center justify-between text-[11px] font-medium shrink-0">
          <span>14:52</span>
          <span className="truncate font-semibold">{title}</span>
          <span>5G · 84%</span>
        </div>

        {/* Native compact header on real mobile */}
        <div className="sm:hidden sticky top-0 z-20 h-12 bg-white/95 backdrop-blur border-b border-line px-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-6 h-6 rounded-lg bg-primary text-white text-[10px] font-bold flex items-center justify-center shrink-0">
              JS
            </div>
            <span className="text-sm font-semibold text-ink truncate">{title}</span>
          </div>
          <button
            type="button"
            onClick={() => navigate("/")}
            className="text-[11px] font-medium text-primary whitespace-nowrap"
          >
            Hub
          </button>
        </div>

        <div className="flex-1 sm:overflow-y-auto bg-canvas">{children}</div>

        {showNav && (
          <nav className="sticky sm:static bottom-0 z-20 h-16 bg-white border-t border-line grid grid-cols-3 text-[11px] font-medium shrink-0 pb-[env(safe-area-inset-bottom)]">
            {[
              { label: "Tasks", to: "/je/home", icon: Home },
              { label: "Capture", to: "/je/camera", icon: Camera },
              { label: "History", to: "/je/profile", icon: History },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex flex-col items-center justify-center gap-1 active:scale-95 transition ${
                      isActive ? "text-primary" : "text-ink-muted"
                    }`
                  }
                >
                  <Icon className="w-5 h-5" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>
        )}
      </div>
    </div>
  );
};

export const JELoginPage: React.FC = () => {
  const navigate = useNavigate();
  return (
    <MobileFrame showNav={false} title="JE Sign In">
      <div className="p-6 flex flex-col justify-center min-h-[calc(100vh-48px)] sm:min-h-[680px]">
        <div className="w-12 h-12 rounded-2xl bg-primary text-white font-bold text-lg flex items-center justify-center mb-5 shadow-card">
          JS
        </div>
        <h1 className="text-xl font-semibold text-ink tracking-tight">Field Engineer Sign In</h1>
        <p className="text-xs text-ink-muted mt-1 mb-6">
          11. JE Mobile Login · Ward K-West (MUM_KW)
        </p>
        <div className="space-y-3">
          <input className="saas-input" defaultValue="JS-JE-4012" placeholder="Employee ID" />
          <input className="saas-input" type="password" defaultValue="••••••••" placeholder="PIN / Password" />
          <button onClick={() => navigate("/je/home")} className="saas-btn-primary w-full py-2.5 justify-center">
            Sign In to Field Ops
          </button>
        </div>
        <div className="mt-6 p-3 rounded-xl bg-primary-soft border border-blue-200 text-[11px] text-primary-dark flex gap-2">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          Live camera-only & 30m GPS geofence are enforced on resolution uploads.
        </div>
      </div>
    </MobileFrame>
  );
};

type TaskFilter = "ALL" | "URGENT" | "IN_PROGRESS";

const TASK_FILTERS: { value: TaskFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "URGENT", label: "Urgent" },
  { value: "IN_PROGRESS", label: "In Progress" },
];

export const JEHomePage: React.FC = () => {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<TaskFilter>("ALL");

  const jeTasks = useMemo(() => ISSUES.slice(0, 5), []);

  const filteredTasks = useMemo(() => {
    if (filter === "URGENT") {
      return jeTasks.filter(
        (iss) => iss.priority === "CRITICAL" || iss.status === "ESCALATED" || (iss.slaRemainingHours > 0 && iss.slaRemainingHours <= 4)
      );
    }
    if (filter === "IN_PROGRESS") {
      return jeTasks.filter(
        (iss) => iss.status === "IN_PROGRESS" || iss.status === "ASSIGNED" || iss.status === "PENDING_CITIZEN_VOTE"
      );
    }
    return jeTasks;
  }, [filter, jeTasks]);

  const urgentCount = useMemo(
    () =>
      jeTasks.filter(
        (iss) => iss.priority === "CRITICAL" || iss.status === "ESCALATED" || (iss.slaRemainingHours > 0 && iss.slaRemainingHours <= 4)
      ).length,
    [jeTasks]
  );

  return (
    <MobileFrame title="Assigned Tasks">
      <div className="p-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-xs text-ink-muted">Good afternoon,</div>
            <div className="text-base font-semibold text-ink">Rohan Verma (JE)</div>
          </div>
          <StatusBadge variant="emerald" dot>On Site</StatusBadge>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="saas-card p-3 text-center">
            <div className="text-lg font-semibold text-ink tabular-nums">{jeTasks.length}</div>
            <div className="text-[10px] text-ink-muted">Assigned</div>
          </div>
          <div className="saas-card p-3 text-center">
            <div className="text-lg font-semibold text-danger tabular-nums">{urgentCount}</div>
            <div className="text-[10px] text-ink-muted">Urgent SLA</div>
          </div>
          <div className="saas-card p-3 text-center">
            <div className="text-lg font-semibold text-success tabular-nums">38</div>
            <div className="text-[10px] text-ink-muted">Closed Dec</div>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
          {TASK_FILTERS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setFilter(opt.value)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border whitespace-nowrap transition active:scale-95 ${
                filter === opt.value
                  ? "bg-primary text-white border-primary"
                  : "bg-white text-ink-variant border-line hover:bg-slate-50"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {filteredTasks.length === 0 ? (
          <div className="saas-card p-6 text-center space-y-2">
            <div className="text-sm font-semibold text-ink">No tasks in this view</div>
            <p className="text-xs text-ink-muted">Try switching back to All assigned tasks.</p>
            <button
              type="button"
              onClick={() => setFilter("ALL")}
              className="saas-btn-secondary mx-auto text-xs"
            >
              Show All Tasks
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredTasks.map((iss) => (
              <button
                key={iss.id}
                type="button"
                onClick={() => navigate(`/je/task?issueId=${iss.id}`)}
                className="w-full text-left saas-card p-3.5 hover:border-primary/40 active:scale-[0.985] active:bg-slate-50 transition space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="mono-id text-[10px]">{iss.semanticId}</span>
                  <span
                    className={`text-[10px] font-semibold flex items-center gap-1 whitespace-nowrap ${
                      iss.slaRemainingHours > 0 && iss.slaRemainingHours <= 4
                        ? "text-danger"
                        : "text-ink-muted"
                    }`}
                  >
                    <Clock className="w-3 h-3" />
                    {iss.slaRemainingHours > 0 ? `${iss.slaRemainingHours}h left` : "In vote"}
                  </span>
                </div>
                <div className="text-sm font-semibold text-ink leading-snug">{iss.title}</div>
                <div className="text-[11px] text-ink-muted flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1 truncate">
                    <MapPin className="w-3 h-3 shrink-0" /> {iss.ward} · 420m away
                  </span>
                  <span className="text-[10px] font-medium text-primary shrink-0">
                    {iss.status.replace(/_/g, " ")}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </MobileFrame>
  );
};

const RESOLUTION_TRACKS = [
  "Standard On-Site Repair",
  "Temporary Patch + Follow-up",
  "Escalate Utility Dependency",
];

export const JETaskDetailPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const issueId = searchParams.get("issueId");
  const iss = ISSUES.find((i) => i.id === issueId) ?? ISSUES[0];
  const [selectedTrack, setSelectedTrack] = useState<string>(RESOLUTION_TRACKS[0]);

  return (
    <MobileFrame title="Task Detail">
      <div className="p-4 space-y-4">
        <button
          type="button"
          onClick={() => navigate("/je/home")}
          className="text-xs text-ink-muted hover:text-ink flex items-center gap-1 py-1"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Tasks
        </button>
        <img src={iss.thumbnail} alt={iss.title} className="w-full h-44 object-cover rounded-xl border border-line" />
        <div>
          <span className="mono-id">{iss.semanticId}</span>
          <h2 className="text-base font-semibold text-ink mt-2">{iss.title}</h2>
          <p className="text-xs text-ink-muted mt-1">{iss.description}</p>
        </div>
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs text-emerald-800">
          <span className="flex items-center gap-1.5 font-medium">
            <Navigation className="w-3.5 h-3.5" /> Inside 30m Geofence
          </span>
          <span className="font-mono font-semibold">{iss.geofenceDistanceM ?? 12}m away</span>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-semibold text-ink">Select Resolution Track</div>
            <span className="text-[10px] font-medium text-primary truncate">Active</span>
          </div>
          {RESOLUTION_TRACKS.map((t) => {
            const isSelected = selectedTrack === t;
            return (
              <label
                key={t}
                className={`flex items-center gap-2.5 p-3 rounded-xl border text-xs font-medium cursor-pointer transition ${
                  isSelected
                    ? "bg-primary-soft/60 border-primary text-primary-dark"
                    : "bg-white border-line text-ink hover:bg-slate-50"
                }`}
              >
                <input
                  type="radio"
                  name="track"
                  checked={isSelected}
                  onChange={() => setSelectedTrack(t)}
                  className="accent-primary"
                />
                <span className="flex-1">{t}</span>
                {isSelected && <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />}
              </label>
            );
          })}
          <div className="text-[11px] text-ink-muted px-1">
            Selected track: <span className="font-semibold text-ink">{selectedTrack}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate("/je/camera")}
          className="saas-btn-primary w-full py-3 justify-center active:scale-[0.985] transition"
        >
          <Camera className="w-4 h-4" /> Capture After-Work Proof
        </button>
      </div>
    </MobileFrame>
  );
};

export const JECameraCapturePage: React.FC = () => {
  const navigate = useNavigate();
  const [analyzing, setAnalyzing] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCapture = () => {
    if (analyzing) return;
    setAnalyzing(true);
    timerRef.current = window.setTimeout(() => {
      navigate("/je/ai-check");
    }, 700);
  };

  return (
    <MobileFrame title="Live Camera Capture">
      <div className="relative min-h-[calc(100vh-112px)] sm:h-[640px] bg-slate-900 text-white flex flex-col justify-between p-4">
        <div className="flex items-center justify-between text-[11px]">
          <span className="px-2.5 py-1 rounded-full bg-black/50 border border-white/20">
            ENVIRONMENT_CAMERA
          </span>
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
            GPS: 12m ✓
          </span>
        </div>

        <div className="border-2 border-dashed border-white/40 rounded-2xl h-72 flex flex-col items-center justify-center text-center p-4 bg-white/5">
          {analyzing ? (
            <>
              <Loader2 className="w-9 h-9 text-primary-soft animate-spin mb-3" />
              <div className="text-sm font-semibold">Analyzing photo...</div>
              <div className="text-[11px] text-white/70 mt-1">
                Verifying repair match, moderation & GPS geofence
              </div>
            </>
          ) : (
            <>
              <Camera className="w-8 h-8 text-white/70 mb-2" />
              <div className="text-xs font-medium">Align repaired surface inside frame</div>
              <div className="text-[10px] text-white/60 mt-1">Gallery uploads disabled · EXIF stripped</div>
            </>
          )}
        </div>

        <div className="flex flex-col items-center gap-3 pb-2">
          <button
            type="button"
            disabled={analyzing}
            onClick={handleCapture}
            aria-label="Capture repair photo"
            className="w-16 h-16 rounded-full bg-white border-4 border-primary flex items-center justify-center shadow-lg active:scale-95 transition disabled:opacity-60"
          >
            <div className={`w-11 h-11 rounded-full ${analyzing ? "bg-slate-400" : "bg-primary"}`} />
          </button>
          <span className="text-[11px] text-white/80">
            {analyzing ? "Running AI Pre-Check..." : "Tap to run Instant AI Pre-Check"}
          </span>
        </div>
      </div>
    </MobileFrame>
  );
};

export const JEAiCheckPage: React.FC = () => {
  const navigate = useNavigate();
  const [submitted, setSubmitted] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleSubmitProof = () => {
    if (submitted) return;
    setSubmitted(true);
    timerRef.current = window.setTimeout(() => {
      navigate("/je/profile");
    }, 1400);
  };

  return (
    <MobileFrame title="AI Pre-Check Result">
      <div className="p-4 space-y-4">
        {submitted && (
          <div className="p-3.5 rounded-xl bg-success-soft border border-success-border text-xs text-success-dark flex items-center gap-2 shadow-card">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-success" />
            <span>
              <strong>Proof submitted!</strong> Issue moved to{" "}
              <span className="font-mono font-semibold">PENDING_CITIZEN_VOTE</span>.
            </span>
          </div>
        )}

        <div className="saas-card p-5 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-success-soft text-success mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h2 className="text-base font-semibold text-ink">AI Pre-Check Passed!</h2>
          <p className="text-xs text-ink-muted">
            Repair matches reported pothole location and passes moderation & quality checks.
          </p>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary bg-primary-soft px-3 py-1 rounded-full">
            <Sparkles className="w-3.5 h-3.5" /> 96.8% Match Confidence
          </div>
        </div>

        <div className="saas-card p-4 space-y-2.5 text-xs">
          <div className="flex justify-between gap-2">
            <span className="text-ink-muted">Geofence Distance</span>
            <span className="font-mono font-semibold text-success">12m (Pass &lt;= 30m)</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-ink-muted">EXIF Metadata</span>
            <span className="font-mono text-ink">Stripped by FFmpeg</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-ink-muted">Next Workflow State</span>
            <span className="font-mono text-indigo-700 font-semibold">PENDING_CITIZEN_VOTE</span>
          </div>
        </div>

        <button
          type="button"
          disabled={submitted}
          onClick={handleSubmitProof}
          className="saas-btn-primary w-full py-3 justify-center disabled:opacity-75"
        >
          {submitted ? (
            <>
              <CheckCircle2 className="w-4 h-4" /> Proof Submitted — Redirecting...
            </>
          ) : (
            "Submit Proof for 48h Citizen Vote"
          )}
        </button>
      </div>
    </MobileFrame>
  );
};

export const JEHistoryProfilePage: React.FC = () => {
  const je = FIELD_OFFICERS[0];
  return (
    <MobileFrame title="History & Profile">
      <div className="p-4 space-y-4">
        <div className="saas-card p-4 flex items-center gap-3">
          <Avatar name={je.name} size="lg" />
          <div className="min-w-0">
            <div className="font-semibold text-sm text-ink truncate">{je.name}</div>
            <div className="text-xs text-ink-muted truncate">{je.officeName}</div>
            <span className="mono-id mt-1 inline-block">{je.employeeId}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="saas-card p-3.5">
            <div className="text-[11px] text-ink-muted">SLA On-Time</div>
            <div className="text-xl font-semibold text-success tabular-nums">{je.slaRate}%</div>
          </div>
          <div className="saas-card p-3.5">
            <div className="text-[11px] text-ink-muted">Geofence Pass</div>
            <div className="text-xl font-semibold text-primary tabular-nums">{je.geofencePassRate}%</div>
          </div>
        </div>

        <div className="saas-card divide-y divide-line-subtle">
          <div className="px-4 py-2.5 text-xs font-semibold text-ink flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-primary" /> Recent Completions
          </div>
          {ISSUES.slice(0, 3).map((i) => (
            <div key={i.id} className="px-4 py-3 flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <div className="font-medium text-ink line-clamp-1">{i.title}</div>
                <div className="text-[10px] font-mono text-ink-muted mt-0.5 truncate">{i.semanticId}</div>
              </div>
              <StatusBadge variant="emerald">Verified</StatusBadge>
            </div>
          ))}
        </div>
      </div>
    </MobileFrame>
  );
};
