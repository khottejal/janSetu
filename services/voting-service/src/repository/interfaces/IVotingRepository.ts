import { DepartmentCode } from "../../contracts/types";
import { VoteChoice } from "../../dto/VoteOutcomeDto";
import { CitizenVoteRecordEntity, IssueVotingEntity } from "../../entity/VotingEntities";

export interface VoteTallyResult {
  yesVotes: number;
  noVotes: number;
  receiptHash: string;
}

export interface IVotingRepository {
  getIssueVotingState(semanticId: string): Promise<IssueVotingEntity | null>;
  getExistingUserVote(semanticId: string, userId: string): Promise<CitizenVoteRecordEntity | null>;
  recordUniqueVoteTransaction(
    semanticId: string,
    userId: string,
    vote: VoteChoice,
    receiptHash: string,
    optionalFeedback?: string
  ): Promise<VoteTallyResult>;
  finalizeVoteOutcome(params: {
    semanticId: string;
    deptCode: DepartmentCode;
    newStatus: "CLOSED" | "REOPENED";
    approvalRate: number;
    autoVerified: boolean;
    nextDeadlineEpoch?: number;
  }): Promise<void>;
  signProcessedMediaKey(key?: string): Promise<string>;
  publishVoteConcludedEvent(payload: Record<string, unknown>): Promise<void>;
}
