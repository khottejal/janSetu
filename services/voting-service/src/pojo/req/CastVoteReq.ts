import { VoteChoice } from "../../dto/VoteOutcomeDto";

export interface CastVoteReq {
  vote: VoteChoice;
  optionalFeedback?: string;
}
