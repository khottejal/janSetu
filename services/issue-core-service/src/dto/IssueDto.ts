import {
  DepartmentCode,
  DuplicateCandidateSummary,
  HierarchyType,
  IssueStatus,
  ResolutionSource,
  SeverityLevel,
} from "../contracts/types";

export interface PreviewRoutingDto {
  mediaTrackingId: string;
  latitude: number;
  longitude: number;
  reportedAddress?: string;
  description?: string;
}

export interface RoutingPreviewResDto {
  departmentCode: DepartmentCode;
  departmentName: string;
  subcategory: string;
  severity: SeverityLevel;
  infrastructureAssetHint: string;
  predictedOfficeType: string;
  officeId: string;
  officeName: string;
  districtName: string;
  hierarchyType: HierarchyType;
  resolutionSource: ResolutionSource;
  aiRoutingReasoning: string;
  aiEstimatedHours: number;
  confidence: number;
  duplicateCandidate: DuplicateCandidateSummary | null;
}

export interface IssueCreateDto {
  mediaTrackingId: string;
  latitude: number;
  longitude: number;
  gpsAccuracyMeters?: number;
  reportedAddress?: string;
  citizenCategoryOverride?: DepartmentCode | null;
  forceNewIssue?: boolean;
  description?: string;
}

export interface IssueDto {
  semanticIssueId: string;
  status: IssueStatus;
  categoryCode: DepartmentCode;
  category: string;
  subcategory: string;
  severity: SeverityLevel;
  description: string;
  reportedAddress: string;
  latitude: number;
  longitude: number;
  aiConfidenceScore: number;
  aiEstimatedHours: number;
  aiResolutionDeadline: string;
  aiRoutingReasoning: string;
  hierarchyType: HierarchyType;
  districtName: string;
  responsibleOffice: string;
  officeId: string;
  resolutionSource: ResolutionSource;
  supportCount: number;
  evidenceCount: number;
  isReportedByMe?: boolean;
  hasCurrentUserSupported?: boolean;
  media: { mediaType: "IMAGE" | "VIDEO"; mediaUrl: string; thumbnailUrl: string };
  beforeMedia: { type: "IMAGE" | "VIDEO"; url: string; thumbnail: string };
  afterMedia?: {
    type: "IMAGE" | "VIDEO";
    url: string;
    thumbnail: string;
    submittedBy?: string;
    submittedAt?: string;
    geofenceDistanceMeters?: number;
  };
  voting?: {
    votingDeadline: string;
    totalVotesCast: number;
    votesYes: number;
    votesNo: number;
    currentApprovalRate: number;
  };
  socialMediaPostUrl?: string;
  notificationsDispatchedTo: string[];
  timeline: Array<{ status: string; actor: string; timestamp: string }>;
  createdAt: string;
}
