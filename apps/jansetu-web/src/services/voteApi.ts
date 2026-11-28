import { apiClient } from "../config/apiClient";
import type {
  ApiResponseEnvelope,
  BallotDetails,
  VoteCastResponse,
} from "../types/api";
import { demoCastVote, demoGetBallot, isBackendConfigured } from "./demoStore";

export async function fetchVotingBallot(
  semanticIssueId: string
): Promise<BallotDetails> {
  if (!isBackendConfigured()) {
    return demoGetBallot(semanticIssueId);
  }
  const res = await apiClient.get<ApiResponseEnvelope<BallotDetails>>(
    `/v1/voting/${semanticIssueId}/ballot`
  );
  return res.data.data;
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
  return res.data.data;
}
