export type VoteChoice = "YES_FIXED" | "STILL_BROKEN";

export interface CastVoteDto {
  vote: VoteChoice;
  optionalFeedback?: string;
}

export interface BallotDetailsDto {
  semanticIssueId: string;
  location: string;
  category: string;
  departmentName: string;
  responsibleOffice: string;
  votingActive: boolean;
  remainingSeconds: number;
  beforeVisual: {
    mediaType: "IMAGE" | "VIDEO";
    url: string;
    thumbnail: string;
  };
  afterVisual: {
    mediaType: "IMAGE" | "VIDEO";
    url: string;
    thumbnail: string;
    submittedBy: string;
    geofenceDistanceMeters: number;
    resolutionNotes?: string;
  };
  tally: {
    yesVotes: number;
    noVotes: number;
    totalVotes: number;
    approvalRate: number;
  };
  hasCurrentUserVoted: boolean;
  userVoteChoice?: VoteChoice;
  receiptHash?: string;
}

export interface VoteReceiptDto {
  semanticIssueId: string;
  receiptHash: string;
  currentTally: {
    yesVotes: number;
    noVotes: number;
    approvalRate: number;
  };
}

export interface VoteOutcomeDto {
  semanticIssueId: string;
  outcome: "CLOSED" | "REOPENED" | "SKIPPED";
  autoVerified: boolean;
  yesVotes: number;
  noVotes: number;
  approvalRate: number;
  newDeadlineEpoch?: number;
}
