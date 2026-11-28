import { apiClient } from "../config/apiClient";
import type {
  ApiResponseEnvelope,
  BallotDetails,
  VoteCastResponse,
} from "../types/api";
import { demoCastVote, demoGetBallot, isBackendConfigured } from "./demoStore";

function normalizeVisual(
  raw: Record<string, unknown> | undefined,
  fallbackUrl: string
): {
  mediaType: "IMAGE" | "VIDEO";
  url: string;
  thumbnail: string;
} {
  const url = String(raw?.url || fallbackUrl || "");
  const rawType = String(raw?.mediaType || raw?.type || "IMAGE").toUpperCase();
  return {
    mediaType: rawType === "VIDEO" ? "VIDEO" : "IMAGE",
    url,
    thumbnail: String(raw?.thumbnail || url),
  };
}

function normalizeBallotDetails(
  raw: Record<string, unknown>,
  fallbackId: string
): BallotDetails {
  const tallyRaw = (raw.tally as Record<string, unknown> | undefined) ?? {};
  const yesVotes = Number(tallyRaw.yesVotes ?? 0);
  const noVotes = Number(tallyRaw.noVotes ?? 0);
  const totalVotes = Number(tallyRaw.totalVotes ?? yesVotes + noVotes);
  const computedRate =
    totalVotes > 0 ? Math.round((yesVotes / totalVotes) * 1000) / 10 : 0;
  const approvalRate = Number(tallyRaw.approvalRate ?? computedRate);

  const beforeRaw = raw.beforeVisual as Record<string, unknown> | undefined;
  const afterRaw = raw.afterVisual as Record<string, unknown> | undefined;
  const beforeVisual = normalizeVisual(beforeRaw, "");
  const afterVisualBase = normalizeVisual(afterRaw, "");

  return {
    semanticIssueId: String(raw.semanticIssueId || fallbackId),
    location: String(raw.location || raw.reportedAddress || "Verified Civic Site"),
    category: (raw.category || raw.departmentCode || "RD") as BallotDetails["category"],
    departmentName: String(raw.departmentName || raw.category || "Civic Department"),
    responsibleOffice: String(raw.responsibleOffice || raw.officeName || "Local Civic Office"),
    votingActive: raw.votingActive !== undefined ? Boolean(raw.votingActive) : true,
    remainingSeconds: Math.max(0, Number(raw.remainingSeconds ?? 0)),
    beforeVisual,
    afterVisual: {
      ...afterVisualBase,
      submittedBy: String(afterRaw?.submittedBy || "Department Engineer"),
      geofenceDistanceMeters: Number(afterRaw?.geofenceDistanceMeters ?? 0),
      resolutionNotes:
        afterRaw?.resolutionNotes !== undefined && afterRaw?.resolutionNotes !== null
          ? String(afterRaw.resolutionNotes)
          : undefined,
    },
    tally: {
      yesVotes,
      noVotes,
      totalVotes,
      approvalRate,
    },
    hasCurrentUserVoted: Boolean(raw.hasCurrentUserVoted),
    userVoteChoice:
      raw.userVoteChoice === "YES_FIXED" || raw.userVoteChoice === "STILL_BROKEN"
        ? raw.userVoteChoice
        : undefined,
    receiptHash: raw.receiptHash ? String(raw.receiptHash) : undefined,
  };
}

function normalizeVoteReceipt(
  raw: Record<string, unknown>,
  fallbackId: string
): VoteCastResponse {
  const tallyRaw = (raw.currentTally as Record<string, unknown> | undefined) ?? {};
  const yesVotes = Number(tallyRaw.yesVotes ?? 0);
  const noVotes = Number(tallyRaw.noVotes ?? 0);
  const total = yesVotes + noVotes;
  const approvalRate = Number(
    tallyRaw.approvalRate ?? (total > 0 ? Math.round((yesVotes / total) * 1000) / 10 : 0)
  );
  return {
    semanticIssueId: String(raw.semanticIssueId || fallbackId),
    receiptHash: String(raw.receiptHash || ""),
    currentTally: {
      yesVotes,
      noVotes,
      approvalRate,
    },
  };
}

export async function fetchVotingBallot(
  semanticIssueId: string
): Promise<BallotDetails> {
  if (!isBackendConfigured()) {
    return demoGetBallot(semanticIssueId);
  }
  const res = await apiClient.get<ApiResponseEnvelope<BallotDetails>>(
    `/v1/voting/${semanticIssueId}/ballot`
  );
  return normalizeBallotDetails(
    (res.data.data ?? {}) as unknown as Record<string, unknown>,
    semanticIssueId
  );
}

export async function submitCitizenVote(
  semanticIssueId: string,
  vote: "YES_FIXED" | "STILL_BROKEN",
  optionalFeedback?: string
): Promise<VoteCastResponse> {
  if (!isBackendConfigured()) {
    return demoCastVote(semanticIssueId, vote);
  }
  const res = await apiClient.post<ApiResponseEnvelope<VoteCastResponse>>(
    `/v1/voting/${semanticIssueId}/vote`,
    { vote, optionalFeedback }
  );
  return normalizeVoteReceipt(
    (res.data.data ?? {}) as unknown as Record<string, unknown>,
    semanticIssueId
  );
}
