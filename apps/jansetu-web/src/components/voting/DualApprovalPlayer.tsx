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

  return (
    <div className="space-y-4">
      {/* Synchronized Before vs. After Comparator */}
      <section className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-surface-container flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
            <span className="material-symbols-outlined text-[18px] text-secondary">
              compare
            </span>
            <span>Drag Slider: Before vs. After Repair</span>
          </div>
          {hasVideo && (
            <button
              type="button"
              onClick={toggleSyncPlay}
              className="px-3 py-1 rounded-full bg-primary text-on-primary text-xs font-semibold"
            >
              {playingSynced ? "Pause Sync" : "Sync Play"}
            </button>
          )}
        </div>

        <div className="relative w-full aspect-[16/10] bg-primary select-none overflow-hidden">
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
          ) : (
            <img
              src={ballot.afterVisual.url}
              alt="After repair"
              className="absolute inset-0 w-full h-full object-cover"
            />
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
            ) : (
              <img
                src={ballot.beforeVisual.url}
                alt="Before repair"
                className="w-full h-full object-cover"
              />
            )}
          </div>

          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-error text-on-error text-[11px] font-bold shadow">
            BEFORE (Citizen)
          </span>
          <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-secondary text-on-secondary text-[11px] font-bold shadow">
            AFTER (Officer Live)
          </span>

          <div
            className="absolute top-0 bottom-0 w-0.5 bg-white shadow-lg pointer-events-none"
            style={{ left: `${sliderPct}%` }}
          >
            <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white text-primary shadow-float flex items-center justify-center border-2 border-secondary">
              <span className="material-symbols-outlined text-[18px]">
                drag_indicator
              </span>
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
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/85 backdrop-blur-md text-on-primary text-[11px] font-semibold">
              <span className="material-symbols-outlined text-[15px] text-secondary-fixed">
                my_location
              </span>
              <span>
                Verified {ballot.afterVisual.geofenceDistanceMeters}m from pin
                (≤30m) • {ballot.afterVisual.submittedBy}
              </span>
            </div>
          </div>
        </div>

        {ballot.afterVisual.resolutionNotes && (
          <div className="px-4 py-3 bg-surface-container-low text-xs text-on-surface">
            <strong className="text-primary">Officer Note:</strong>{" "}
            {ballot.afterVisual.resolutionNotes}
          </div>
        )}
      </section>

      {/* Democratic Quorum & >50% Majority Tally Card */}
      <section className="bg-surface-container-lowest rounded-xl p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-heading text-base font-semibold text-on-surface">
              Democratic Approval Tally
            </h3>
            <p className="text-xs text-on-surface-variant">
              {ballot.tally.yesVotes} Yes / {ballot.tally.noVotes} No (
              {ballot.tally.totalVotes} votes cast)
            </p>
          </div>
          <span
            className={`font-mono text-lg font-extrabold tabular-nums ${
              approvalPct > 50 ? "text-secondary" : "text-error"
            }`}
          >
            {approvalPct.toFixed(1)}%
          </span>
        </div>

        <div className="relative pt-2 pb-2">
          <div className="w-full h-3.5 rounded-full bg-error-container overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${
                approvalPct > 50 ? "bg-secondary" : "bg-error"
              }`}
              style={{
                width: `${Math.min(100, Math.max(0, approvalPct))}%`,
              }}
            />
          </div>
          <div
            className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none"
            title="50% Approval Threshold"
          >
            <div className="w-0.5 h-6 bg-primary" />
            <span className="mt-0.5 px-1.5 py-0.5 rounded bg-primary text-on-primary font-mono text-[9px] font-bold">
              50%
            </span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-2 text-[10px] font-semibold text-center">
          <div className="p-2 rounded-lg bg-error-container text-on-error-container">
            ≤50% → REOPENED (Map Red)
          </div>
          <div className="p-2 rounded-lg bg-secondary-container text-on-secondary-container">
            &gt;50% → CLOSED (Map Purge)
          </div>
          <div className="p-2 rounded-lg bg-surface-container-low text-on-surface-variant">
            0 Votes @ 48h → Auto-Verified
          </div>
        </div>
      </section>

      {/* Citizen Ballot Actions */}
      {ballot.hasCurrentUserVoted ? (
        <div className="rounded-xl bg-secondary-container/60 p-4 flex items-center gap-3">
          <span
            className="material-symbols-outlined text-[24px] text-secondary shrink-0"
            style={{ fontVariationSettings: "'FILL' 1" }}
          >
            verified
          </span>
          <div className="text-xs text-on-secondary-fixed">
            <p className="font-bold">
              ✓ Your vote is locked (1-Citizen-1-Vote enforced)
            </p>
            <p className="mt-0.5">
              Choice:{" "}
              <strong>
                {ballot.userVoteChoice === "YES_FIXED"
                  ? "Yes, Fixed Properly"
                  : "Still Broken"}
              </strong>{" "}
              • Receipt:{" "}
              <span className="font-mono">{ballot.receiptHash}</span>
            </p>
          </div>
        </div>
      ) : isAuthenticated && !isCitizen ? (
        <div className="rounded-xl bg-tertiary-fixed p-4 text-xs font-semibold text-on-tertiary-fixed">
          ⚖️ <strong>403 CITIZEN_ROLE_REQUIRED:</strong> Voting is reserved
          exclusively for verified Citizens (+91 OTP). Department officers
          cannot vote on their own repairs.
        </div>
      ) : (
        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm space-y-3">
          <input
            type="text"
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Optional feedback note..."
            className="w-full min-h-[44px] px-3.5 rounded-lg border border-outline-variant bg-surface text-xs focus:outline-none focus:ring-2 focus:ring-secondary"
          />

          {showStillBrokenPrompt && onAttachBrokenPhoto && (
            <div className="p-3 rounded-lg bg-error-container/50 flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-on-error-container">
                Optional: Attach fresh live photo proof.
              </span>
              <button
                type="button"
                onClick={onAttachBrokenPhoto}
                className="px-3 py-1.5 rounded-lg bg-error text-on-error font-semibold shrink-0"
              >
                📸 Attach Photo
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
              className="min-h-[52px] rounded-xl bg-error hover:bg-red-700 disabled:opacity-50 text-on-error font-semibold text-sm flex items-center justify-center gap-1.5"
            >
              <span>❌</span>
              <span>Still Broken</span>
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
              className="min-h-[52px] rounded-xl bg-secondary hover:bg-on-secondary-fixed-variant disabled:opacity-50 text-on-secondary font-semibold text-sm flex items-center justify-center gap-1.5"
            >
              <span>✅</span>
              <span>Yes, Fixed</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
