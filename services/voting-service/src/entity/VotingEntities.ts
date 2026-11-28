import { DepartmentCode, IssueStatus } from "../contracts/types";

export interface IssueVotingEntity {
  PK: string;
  SK: "METADATA";
  semanticIssueId: string;
  status: IssueStatus;
  deptCode: DepartmentCode;
  departmentName?: string;
  districtCode: string;
  officeId: string;
  officeName?: string;
  deptHeadUserId?: string;
  officeHeadUserId?: string;
  reportedAddress?: string;
  mediaType?: "IMAGE" | "VIDEO";
  processedKey?: string;
  thumbnailKey?: string;
  afterMediaType?: "IMAGE" | "VIDEO";
  afterProcessedKey?: string;
  afterThumbnailKey?: string;
  afterSubmittedBy?: string;
  afterGeofenceMeters?: number;
  afterResolutionNotes?: string;
  aiEstimatedHours?: number;
  aiDeadlineAt?: number;
  citizenVotingDeadline?: string;
  citizenVotesYes?: number;
  citizenVotesNo?: number;
  timeline?: Array<{ status: string; actor: string; note?: string; timestamp: string }>;
}

export interface CitizenVoteRecordEntity {
  PK: string;
  SK: string;
  userId: string;
  vote: "YES_FIXED" | "STILL_BROKEN";
  optionalFeedback?: string;
  receiptHash: string;
  castAt: string;
}
