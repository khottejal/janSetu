import React, { useRef, useState } from "react";
import type { BallotDetails } from "../../types/api";

interface DualApprovalPlayerProps {
  ballot: BallotDetails;
  isCitizen: boolean;
  isAuthenticated: boolean;
  submitting: boolean;
  onRequireCitizenAuth: () => void;
  onCastVote: (
    vote: "YES_FIXED" | "STILL_BROKEN",
    feedback: string
  ) => Promise<void>;
  onAttachBrokenPhoto?: () => void;
}

export const DualApprovalPlayer: React.FC<DualApprovalPlayerProps> = ({
  ballot,
  isCitizen,
  isAuthenticated,
  submitting,
  onRequireCitizenAuth,
  onCastVote,
  onAttachBrokenPhoto,
}) => {
  const [sliderPct, setSliderPct] = useState(50);
  const [feedback, setFeedback] = useState("");
  const [showStillBrokenPrompt, setShowStillBrokenPrompt] = useState(false);
  const [playingSynced, setPlayingSynced] = useState(false);

  const beforeVidRef = useRef<HTMLVideoElement | null>(null);
  const afterVidRef = useRef<HTMLVideoElement | null>(null);

  const hasVideo =
    ballot.beforeVisual.mediaType === "VIDEO" ||
    ballot.afterVisual.mediaType === "VIDEO";

  const toggleSyncPlay = () => {
    if (playingSynced) {
      beforeVidRef.current?.pause();
      afterVidRef.current?.pause();
      setPlayingSynced(false);
    } else {
      beforeVidRef.current?.play().catch(() => undefined);
      afterVidRef.current?.play().catch(() => undefined);
      setPlayingSynced(true);
    }
  };

  const approvalPct = ballot.tally.approvalRate;
  const isVotingOpen = ballot.votingActive && ballot.remainingSeconds > 0;

  return (
    <div className="space-y-4">
      {/* Synchronized Before vs. After Comparator */}
      <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-outline-variant/30 flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-on-surface">
            Before and After Comparison
          </span>
          {hasVideo && (
            <button
              type="button"
              onClick={toggleSyncPlay}
              className="px-3.5 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold"
            >
              {playingSynced ? "Pause Sync" : "Sync Play"}
            </button>
          )}
        </div>

        <div className="relative w-full aspect-[16/10] bg-slate-900 select-none overflow-hidden">
          {ballot.afterVisual.mediaType === "VIDEO" ? (
            <video
              ref={afterVidRef}
              src={ballot.afterVisual.url}
              poster={ballot.afterVisual.thumbnail}
              loop
              muted
              playsInline
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : ballot.afterVisual.url ? (
            <img
              src={ballot.afterVisual.url}
              alt="After repair"
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-400">
              After-repair image unavailable
            </div>
          )}

          <div
            className="absolute inset-0 overflow-hidden"
            style={{ clipPath: `inset(0 ${100 - sliderPct}% 0 0)` }}
          >
            {ballot.beforeVisual.mediaType === "VIDEO" ? (
              <video
                ref={beforeVidRef}
                src={ballot.beforeVisual.url}
                poster={ballot.beforeVisual.thumbnail}
                loop
                muted
                playsInline
                className="w-full h-full object-cover"
              />
            ) : ballot.beforeVisual.url ? (
              <img
                src={ballot.beforeVisual.url}
                alt="Before repair"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs text-slate-400 bg-slate-950">
                Before image unavailable
              </div>
            )}
          </div>

          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-slate-950/80 text-white text-[11px] font-semibold tracking-wide uppercase">
            Before
          </span>
          <span className="absolute top-3 right-3 px-2.5 py-1 rounded-md bg-teal-900/85 text-white text-[11px] font-semibold tracking-wide uppercase">
            After
          </span>

          <div
            className="absolute top-0 bottom-0 w-0.5 bg-white shadow-lg pointer-events-none"
            style={{ left: `${sliderPct}%` }}
          >
            <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white text-slate-800 shadow-lg flex items-center justify-center border border-slate-300 text-xs font-bold">
              ||
            </div>
          </div>

          <input
            type="range"
            min={5}
            max={95}
            value={sliderPct}
            aria-label="Compare before and after repair"
            onChange={(e) => setSliderPct(Number(e.target.value))}
            className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
          />

          <div className="absolute bottom-3 left-3 right-3 pointer-events-none">
            <div className="inline-flex items-center px-3 py-1.5 rounded-lg bg-slate-950/80 backdrop-blur-md text-white text-xs font-medium">
              Verified {Math.round(ballot.afterVisual.geofenceDistanceMeters)}m from site •{" "}
              {ballot.afterVisual.submittedBy}
            </div>
          </div>
        </div>

        {ballot.afterVisual.resolutionNotes && (
          <div className="px-5 py-3.5 bg-surface-container-low text-xs text-on-surface border-t border-outline-variant/20">
            <span className="font-semibold text-primary">Officer Note:</span>{" "}
            {ballot.afterVisual.resolutionNotes}
          </div>
        )}
      </section>

      {/* Citizen Verification Tally */}
      <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-heading text-base font-semibold text-on-surface">
              Citizen Verification
            </h3>
            <p className="text-xs text-on-surface-variant mt-0.5">
              {ballot.tally.totalVotes} {ballot.tally.totalVotes === 1 ? "vote" : "votes"} cast
            </p>
          </div>
          <span
            className={`font-mono text-xl font-bold tabular-nums ${
              approvalPct > 30 ? "text-secondary" : "text-error"
            }`}
          >
            {approvalPct.toFixed(1)}%
          </span>
        </div>

        <div className="relative pt-2 pb-3">
          <div className="w-full h-3 rounded-full bg-surface-container overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${
                approvalPct > 30 ? "bg-secondary" : "bg-error"
              }`}
              style={{
                width: `${Math.min(100, Math.max(0, approvalPct))}%`,
              }}
            />
          </div>
          <div
            className="absolute top-0 bottom-0 flex flex-col items-center pointer-events-none"
            style={{ left: "30%" }}
            title="30% Approval Threshold"
          >
            <div className="w-0.5 h-5 bg-slate-800" />
            <span className="mt-1 px-1.5 py-0.5 rounded bg-slate-800 text-white font-mono text-[10px] font-semibold">
              30%
            </span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5 pt-1 text-[11px] font-medium text-center">
          <div className="p-2.5 rounded-xl bg-surface-container-low text-on-surface-variant border border-outline-variant/30">
            30% or less: Reopened
          </div>
          <div className="p-2.5 rounded-xl bg-surface-container-low text-on-surface-variant border border-outline-variant/30">
            Over 30%: Closed
          </div>
          <div className="p-2.5 rounded-xl bg-surface-container-low text-on-surface-variant border border-outline-variant/30">
            0 votes at 48h: Auto-closed
          </div>
        </div>
      </section>

      {/* Citizen Ballot Actions */}
      {ballot.hasCurrentUserVoted ? (
        <div className="rounded-2xl bg-secondary-container/50 border border-secondary/30 p-4 text-xs text-on-secondary-fixed space-y-1">
          <p className="font-semibold text-sm">
            Your vote has been recorded
          </p>
          <p>
            Choice:{" "}
            <strong>
              {ballot.userVoteChoice === "YES_FIXED"
                ? "Yes, Fixed Properly"
                : "Still Broken"}
            </strong>{" "}
            • Receipt: <span className="font-mono">{ballot.receiptHash}</span>
          </p>
        </div>
      ) : !isVotingOpen ? (
        <div className="rounded-2xl bg-surface-container-low border border-outline-variant/40 p-4 text-xs font-medium text-on-surface-variant">
          The citizen verification voting window for this issue has closed.
        </div>
      ) : isAuthenticated && !isCitizen ? (
        <div className="rounded-2xl bg-tertiary-fixed border border-outline-variant/30 p-4 text-xs font-medium text-on-tertiary-fixed">
          Voting is reserved for verified citizens. Department officers cannot vote on their own repairs.
        </div>
      ) : (
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-5 shadow-sm space-y-3.5">
          <input
            type="text"
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Optional feedback note..."
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-outline-variant bg-surface text-xs focus:outline-none focus:ring-2 focus:ring-secondary"
          />

          {showStillBrokenPrompt && onAttachBrokenPhoto && (
            <div className="p-3 rounded-xl bg-error-container/40 flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-on-error-container">
                Optional: Attach fresh live photo proof.
              </span>
              <button
                type="button"
                onClick={onAttachBrokenPhoto}
                className="px-3 py-1.5 rounded-lg bg-error text-on-error font-semibold shrink-0"
              >
                Attach Photo
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                if (!isAuthenticated) {
                  onRequireCitizenAuth();
                  return;
                }
                setShowStillBrokenPrompt(true);
                onCastVote("STILL_BROKEN", feedback);
              }}
              className="min-h-[48px] rounded-xl bg-error hover:bg-red-700 disabled:opacity-50 text-on-error font-semibold text-sm flex items-center justify-center"
            >
              Still Broken
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                if (!isAuthenticated) {
                  onRequireCitizenAuth();
                  return;
                }
                onCastVote("YES_FIXED", feedback);
              }}
              className="min-h-[48px] rounded-xl bg-secondary hover:bg-on-secondary-fixed-variant disabled:opacity-50 text-on-secondary font-semibold text-sm flex items-center justify-center"
            >
              Yes, Fixed Properly
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
