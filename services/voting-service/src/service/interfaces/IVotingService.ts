import { UserClaimsDto } from "../../contracts/types";
import {
  BallotDetailsDto,
  CastVoteDto,
  VoteOutcomeDto,
  VoteReceiptDto,
} from "../../dto/VoteOutcomeDto";

export interface IVotingService {
  getBallot(semanticIssueId: string, userId?: string): Promise<BallotDetailsDto>;
  castVote(
    semanticIssueId: string,
    voteDto: CastVoteDto,
    claims: UserClaimsDto
  ): Promise<VoteReceiptDto>;
  evaluateVotingOutcome(semanticIssueId: string): Promise<VoteOutcomeDto>;
}
