import {
  AiPerceptionResult,
  DepartmentCode,
  HierarchyType,
  IssueStatus,
  ResolutionSource,
  SeverityLevel,
} from "../contracts/types";

export interface MediaRecordEntity {
  PK: string;
  SK: "META";
  trackingId: string;
  status: "PENDING_UPLOAD" | "PROCESSING" | "READY" | "FAILED";
  mediaType: "IMAGE" | "VIDEO";
  processedKey?: string;
  thumbnailKey?: string;
  keyframeKeys?: string[];
  aiCachedPerception?: AiPerceptionResult;
}

export interface IssueMasterEntity {
  PK: string; // ISSUE#<semanticId>
  SK: "METADATA";
  GSI1_PK: string; // DEPT#<deptCode>#<districtCode>
  GSI1_SK: string; // REPORTED#<epoch>
  GSI2_PK: string; // GEO#<geohash5>
  GSI2_SK: string; // <deptCode>#<status>
  GSI3_PK?: string; // Sparse SLA#PENDING (only REPORTED / REOPENED)
  GSI3_SK?: string; // zero-padded epoch deadline or ISO/epoch string
  semanticIssueId: string;
  status: IssueStatus;
  deptCode: DepartmentCode;
  departmentName: string;
  subcategory: string;
  severity: SeverityLevel;
  aiConfidenceScore: number;
  aiEstimatedHours: number;
  aiDeadlineAt: number;
  aiResolutionDeadline: string;
  aiRoutingReasoning: string;
  hierarchyType: HierarchyType;
  districtCode: string;
  districtName: string;
  officeCode: string;
  officeId: string; // clean value without OFFICE#
  officeName: string;
  deptHeadUserId: string;
  deptHeadName: string;
  officeHeadUserId: string;
  officeHeadName: string;
  resolutionSource: ResolutionSource;
  latitude: number;
  longitude: number;
  geohash5: string;
  reportedAddress: string;
  description: string;
  createdByUserId: string;
  supportCount: number;
  evidenceCount: number;
  viewedAt: string | null;
  mediaType: "IMAGE" | "VIDEO";
  processedKey: string;
  thumbnailKey: string;
  afterMediaType?: "IMAGE" | "VIDEO";
  afterProcessedKey?: string;
  afterThumbnailKey?: string;
  afterSubmittedBy?: string;
  afterSubmittedAt?: string;
  afterGeofenceMeters?: number;
  citizenVotingDeadline?: string;
  citizenVotesYes?: number;
  citizenVotesNo?: number;
  socialHandles?: string[];
  socialMediaPostUrl?: string;
  timeline: Array<{ status: string; actor: string; timestamp: string }>;
  createdAt: string;
}

export interface OfficeIndexEntity {
  PK: string;
  SK: "OFFICE_INDEX";
  GSI1_PK: string; // OFFICE#<officeId>
  GSI1_SK: string; // <deptCode>#REPORTED#<epoch>
  semanticIssueId: string;
  deptCode: DepartmentCode;
  status: IssueStatus;
  officeId: string;
  severity: SeverityLevel;
  createdAt: string;
}
