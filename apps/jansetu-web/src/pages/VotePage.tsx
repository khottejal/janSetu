import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { extractApiError } from "../config/apiClient";
import { fetchVotingBallot, submitCitizenVote } from "../services/voteApi";
import type { AuthUser, BallotDetails, Locale } from "../types/api";
import { StitchHeader } from "../components/common/BrandHeader";
import { SemanticIdBadge, StatusBadge } from "../components/common/StatusBadge";
import { DualApprovalPlayer } from "../components/voting/DualApprovalPlayer";

interface VotePageProps {
  locale: Locale;
  onLocaleChange: (loc: Locale) => void;
  user: AuthUser | null;
  onRequireCitizenAuth: (reason: string) => void;
  onOpenAttachBrokenPhoto: (semanticId: string) => void;
  onOpenAuth: () => void;
  onDataChanged?: () => void;
  onApiError: (msg: string, code?: string, corrId?: string) => void;
}

function formatCountdown(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return `${h}h ${String(m).padStart(2, "0")}m`;
}

export const VotePage: React.FC<VotePageProps> = ({
  locale,
  onLocaleChange,
  user,
  onRequireCitizenAuth,
  onOpenAttachBrokenPhoto,
  onOpenAuth,
  onDataChanged,
  onApiError,
}) => {
  const { semanticId = "MUM-KW-RD-2026-0042" } = useParams<{
    semanticId: string;
  }>();
  const navigate = useNavigate();

  const [ballot, setBallot] = useState<BallotDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetchVotingBallot(semanticId)
      .then(setBallot)
      .catch((err) => {
        const parsed = extractApiError(err);
        onApiError(parsed.message, parsed.code, parsed.correlationId);
      })
      .finally(() => setLoading(false));
  }, [semanticId, onApiError]);

  const handleVote = async (
    choice: "YES_FIXED" | "STILL_BROKEN",
    feedback: string
  ) => {
    setSubmitting(true);
    try {
      const res = await submitCitizenVote(semanticId, choice, feedback);
      setBallot((prev) =>
        prev
          ? {
              ...prev,
              votingActive: false,
              hasCurrentUserVoted: true,
              userVoteChoice: choice,
              receiptHash: res.receiptHash,
              tally: {
                yesVotes: res.currentTally.yesVotes,
                noVotes: res.currentTally.noVotes,
                totalVotes:
                  res.currentTally.yesVotes + res.currentTally.noVotes,
                approvalRate: res.currentTally.approvalRate,
              },
            }
          : prev
      );
      onDataChanged?.();
    } catch (err) {
      const parsed = extractApiError(err);
      onApiError(parsed.message, parsed.code, parsed.correlationId);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-surface text-on-surface min-h-screen flex flex-col">
      <StitchHeader
        variant="stack"
        title="Verify Repair"
        locale={locale}
        onLocaleChange={onLocaleChange}
        user={user}
        onBack={() => navigate(`/issue/${semanticId}`)}
        onOpenAuth={onOpenAuth}
      />

      <main className="w-full max-w-2xl mx-auto px-4 pt-20 pb-24 space-y-4">
        {loading || !ballot ? (
          <div className="space-y-4 animate-pulse">
            <div className="h-20 rounded-xl bg-surface-container" />
            <div className="h-64 rounded-xl bg-surface-container" />
          </div>
        ) : (
          <>
            <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <SemanticIdBadge semanticId={semanticId} />
                  <StatusBadge status={ballot.votingActive ? "PENDING_CITIZEN_VOTE" : "CLOSED"} />
                </div>
                <p className="text-sm font-medium text-on-surface-variant truncate">
                  {ballot.location}
                </p>
              </div>

              <div className="px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/40 text-xs font-semibold text-on-surface tabular-nums">
                {ballot.votingActive && ballot.remainingSeconds > 0
                  ? `Time left: ${formatCountdown(ballot.remainingSeconds)}`
                  : "Voting window closed"}
              </div>
            </div>

            <DualApprovalPlayer
              ballot={ballot}
              isCitizen={user?.role === "CITIZEN"}
              isAuthenticated={Boolean(user)}
              submitting={submitting}
              onRequireCitizenAuth={() =>
                onRequireCitizenAuth(
                  "Verify your +91 mobile number to cast your 1-citizen-1-vote ballot."
                )
              }
              onCastVote={handleVote}
              onAttachBrokenPhoto={() => onOpenAttachBrokenPhoto(semanticId)}
            />
          </>
        )}
      </main>
    </div>
  );
};
