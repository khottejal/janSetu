export type Locale = "en" | "hi" | "mr";

export type UserRole =
  | "CITIZEN"
  | "DEPT_HEAD"
  | "OFFICE_HEAD"
  | "FIELD_JE"
  | "ADMIN";

export type DepartmentCode = "RD" | "WS" | "DS" | "EL" | "SW" | "EN";

export type IssueStatus =
  | "REPORTED"
  | "WORK_ASSIGNED"
  | "WORK_IN_PROGRESS"
  | "REDIRECTED"
  | "PENDING_CITIZEN_VOTE"
  | "CLOSED"
  | "REOPENED"
  | "RED_FLAGGED"
  | "DISCARDED";

export type SeverityLevel = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";

export type HierarchyType = "URBAN" | "RURAL";

export type ResolutionSource = "GIS_EXACT" | "AI_GEO_FALLBACK";

export type MediaType = "IMAGE" | "VIDEO";

export interface ApiMetadata {
  timestamp: string;
  correlationId: string;
  path: string;
  version: string;
}

export interface ApiErrorDetail {
  errorCode: string;
  details?: string;
  fieldErrors?: Array<{ field: string; message: string }>;
}

export interface ApiResponseEnvelope<T> {
  success: boolean;
  statusCode: number;
  message: string;
  data: T;
  error: ApiErrorDetail | null;
  metadata: ApiMetadata;
}

export interface AuthUser {
  userId: string;
  role: UserRole;
  phoneMasked?: string;
  reputationScore?: number;
  officerId?: string;
  name?: string;
  designation?: string;
  departmentCode?: DepartmentCode;
  officeId?: string;
  jurisdictionType?: HierarchyType;
  districtCode?: string;
}

export interface OtpSendResponse {
  sessionToken: string;
  expiresInSeconds: number;
  resendAvailableInSeconds: number;
  demoOtpHint?: string;
}

export interface AuthTokenResponse {
  accessToken: string;
  idToken?: string;
  refreshToken?: string;
  expiresIn: number;
  user?: {
    userId: string;
    role: "CITIZEN";
    reputationScore: number;
  };
  officer?: {
    officerId: string;
    name: string;
    designation: string;
    role: Exclude<UserRole, "CITIZEN">;
    departmentCode: DepartmentCode;
    officeId: string;
    jurisdictionType: HierarchyType;
    districtCode: string;
  };
}

export interface PresignUploadResponse {
  trackingId: string;
  uploadMethod: "PUT";
  presignedUrl: string;
  expiresInSeconds: number;
  s3ObjectKey: string;
}

export interface MediaStatusResponse {
  trackingId: string;
  status: "PENDING_UPLOAD" | "PROCESSING" | "READY" | "FAILED";
  mediaType: MediaType;
  processedUrl: string;
  thumbnailUrl: string;
  keyframeKeys: string[];
}

export interface GisJurisdictionResponse {
  territoryMatched: boolean;
  resolutionSource: ResolutionSource;
  hierarchyType: HierarchyType;
  stateCode: string;
  district: {
    code: string;
    name: string;
  };
  responsibleOffice: {
    officeId: string;
    officeCode: string;
    name: string;
    headDesignation: string;
    headOfficerId: string;
  };
  department: {
    code: DepartmentCode;
    name: string;
    headOfficerId: string;
  };
  roadAsset?: {
    ownerType: "MUNICIPAL" | "NHAI" | "PWD" | "PMGSY";
    roadName: string;
    dlpActive: boolean;
  };
  political: {
    assemblyConstituency: string;
    parliamentaryConstituency: string;
  };
}

export interface DuplicateCandidate {
  semanticIssueId: string;
  category: string;
  departmentCode: DepartmentCode;
  status: IssueStatus;
  reportedAddress: string;
  distanceMeters: number;
  supportCount: number;
  thumbnailUrl: string;
  createdAt: string;
}

export interface RoutingPreviewResponse {
  departmentCode: DepartmentCode;
  departmentName: string;
  subcategory: string;
  severity: SeverityLevel;
  officeName: string;
  officeId?: string;
  hierarchyType: HierarchyType;
  resolutionSource: ResolutionSource;
  aiRoutingReasoning: string;
  aiEstimatedHours: number;
  offHoursPaused?: boolean;
  confidence: number;
  duplicateCandidate: DuplicateCandidate | null;
}

export interface IssueMediaAsset {
  type: MediaType;
  url: string;
  thumbnail: string;
  submittedBy?: string;
  submittedAt?: string;
  geofenceDistanceMeters?: number;
  resolutionNotes?: string;
}

export interface EvidenceClip {
  id: string;
  mediaType: MediaType;
  url: string;
  thumbnailUrl: string;
  caption: string;
  timestamp: string;
}

export interface TimelineEntry {
  status: string;
  actor: string;
  note?: string;
  timestamp: string;
}

export interface VotingSummary {
  votingDeadline: string;
  totalVotesCast: number;
  votesYes: number;
  votesNo: number;
  currentApprovalRate: number;
}

export interface IssueDetail {
  semanticIssueId: string;
  status: IssueStatus;
  category: string;
  departmentCode: DepartmentCode;
  subcategory: string;
  severity: SeverityLevel;
  description: string;
  reportedAddress: string;
  latitude: number;
  longitude: number;
  hierarchyType: HierarchyType;
  districtName: string;
  responsibleOffice: string;
  officeId: string;
  resolutionSource: ResolutionSource;
  aiConfidenceScore: number;
  aiEstimatedHours: number;
  aiResolutionDeadline: string;
  offHoursPaused?: boolean;
  recurrenceCount?: number;
  previousClosedId?: string;
  dlpFlagged?: boolean;
  supportCount: number;
  evidenceCount: number;
  mergedDuplicatesCount: number;
  isReportedByMe?: boolean;
  hasCurrentUserSupported?: boolean;
  createdAt: string;
  viewedAt?: string | null;
  delegatedToName?: string;
  beforeMedia: IssueMediaAsset;
  afterMedia?: IssueMediaAsset | null;
  evidenceClips: EvidenceClip[];
  voting?: VotingSummary | null;
  timeline: TimelineEntry[];
  socialMediaPostUrl?: string | null;
  redFlag?: {
    reasonCode: string;
    explanation: string;
    flaggedByOfficerName: string;
    flaggedAt: string;
    onSiteProofUrl: string;
    officerLatitude: number;
    officerLongitude: number;
    geofenceDistanceMeters: number;
  } | null;
  notificationsDispatchedTo?: string[];
}

export interface MapPinProperties {
  semanticIssueId: string;
  status: IssueStatus;
  departmentCode: DepartmentCode;
  category: string;
  subcategory: string;
  severity: SeverityLevel;
  reportedAddress: string;
  responsibleOffice: string;
  hierarchyType: HierarchyType;
  supportCount: number;
  evidenceCount: number;
  aiEstimatedHours: number;
  aiResolutionDeadline: string;
  createdAt: string;
  thumbnailUrl: string;
  redFlagBadge: boolean;
  flashingRed: boolean;
  socialMediaPostUrl?: string | null;
}

export interface GeoJsonPinFeature {
  type: "Feature";
  geometry: {
    type: "Point";
    coordinates: [number, number]; // [lng, lat]
  };
  properties: MapPinProperties;
}

export interface GeoJsonPinCollection {
  type: "FeatureCollection";
  features: GeoJsonPinFeature[];
}

export interface BallotDetails {
  semanticIssueId: string;
  location: string;
  category: string;
  departmentName: string;
  responsibleOffice: string;
  votingActive: boolean;
  remainingSeconds: number;
  beforeVisual: {
    mediaType: MediaType;
    url: string;
    thumbnail: string;
  };
  afterVisual: {
    mediaType: MediaType;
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
  userVoteChoice?: "YES_FIXED" | "STILL_BROKEN";
  receiptHash?: string;
}

export interface VoteCastResponse {
  semanticIssueId: string;
  receiptHash: string;
  currentTally: {
    yesVotes: number;
    noVotes: number;
    approvalRate: number;
  };
}

export interface TeamOfficer {
  officerId: string;
  name: string;
  designation: string;
  role?: string;
  email?: string;
  departmentCode: DepartmentCode;
  officeId: string;
  officeName: string;
  activeAssignedCount: number;
}

export interface WorkOrderItem {
  semanticIssueId: string;
  status: IssueStatus;
  departmentCode: DepartmentCode;
  category: string;
  subcategory: string;
  severity: SeverityLevel;
  reportedAddress: string;
  latitude: number;
  longitude: number;
  officeId: string;
  officeName: string;
  districtName?: string;
  hierarchyType: HierarchyType;
  description?: string;
  supportCount: number;
  evidenceCount: number;
  aiEstimatedHours: number;
  aiResolutionDeadline: string;
  createdAt: string;
  viewedAt: string | null;
  delegatedToOfficerId?: string | null;
  delegatedToName?: string | null;
  internalDirective?: string | null;
  beforeMedia: IssueMediaAsset;
  timeline?: TimelineEntry[];
  redFlag?: IssueDetail["redFlag"];
  rejectionRatePercent?: number;
  socialMediaPostUrl?: string | null;
  dlpFlagged?: boolean;
}

export interface DeptAnalyticsData {
  activeTickets: number;
  resolvedThisWeek: number;
  aiSlaCompliancePercent: number;
  avgFixHours: number;
  avgAiEstimatedHours: number;
  breachRiskCount: number;
  unviewedWarningCount: number;
  weeklyTrend: Array<{
    day: string;
    resolved: number;
    breached: number;
  }>;
  jeLeaderboard: Array<{
    officerId: string;
    name: string;
    wardOrBlock: string;
    slaPercent: number;
    avgHours: number;
    resolvedCount: number;
  }>;
  hotspots: Array<{
    corridor: string;
    officeCode: string;
    count: number;
    severity: SeverityLevel;
  }>;
}

export interface FraudQueueItem {
  semanticIssueId: string;
  departmentCode: DepartmentCode;
  category: string;
  districtName?: string;
  responsibleOffice?: string;
  reportedAddress: string;
  latitude: number;
  longitude: number;
  reporterCredibilityScore: number;
  reporterMaskedId: string;
  evidenceCount: number;
  citizenMedia: IssueMediaAsset;
  officerName: string;
  officerDesignation: string;
  reasonCode: string;
  explanation: string;
  onSiteProofUrl: string;
  officerLatitude: number;
  officerLongitude: number;
  geofenceDistanceMeters: number;
  flaggedAt: string;
}

export interface DepartmentHeadRecord {
  officerId: string;
  name: string;
  email: string;
  designation: string;
  role: string;
  departmentCode: DepartmentCode;
  districtCode: string;
  officeId: string;
  createdAt?: string;
}

export interface KillSwitchState {
  paused: boolean;
  reason: string;
  updatedAt: string;
  updatedBy: string;
  districtHourlyPostsUsed: number;
  districtHourlyPostsCap: number;
}

export interface JurisdictionDirectoryRow {
  officeId: string;
  districtCode: string;
  districtName: string;
  officeName: string;
  hierarchyType: HierarchyType;
  deptHeadName: string;
  officeHeadName: string;
  deptHandle: string;
  commissionerHandle: string;
  mlaHandle: string;
  corporatorHandle: string;
  ministerHandle: string;
}

export interface SlaBenchmarkConfig {
  code: string;
  label: string;
  departmentCode: DepartmentCode;
  severity: SeverityLevel;
  hours: number;
}

export interface ScoreboardData {
  districtCode: string;
  districtName: string;
  lastUpdatedAt: string;
  kpis: {
    activeUnresolved: number;
    citizenVerifiedClosed: number;
    aiSlaCompliancePercent: number;
    activeTier4Escalations: number;
  };
  departmentTable: Array<{
    departmentCode: DepartmentCode;
    departmentName: string;
    activeCount: number;
    slaCompliancePercent: number;
    citizenApprovalPercent: number;
    avgResolutionHours: number;
    overdueOrTweetedCount: number;
  }>;
  heatmapPoints: Array<{
    lat: number;
    lng: number;
    intensity: number;
    label: string;
  }>;
  representatives: Array<{
    id: string;
    name: string;
    roleTitle: string;
    constituency: string;
    hierarchyType: HierarchyType;
    resolutionRatePercent: number;
    slaCompliancePercent: number;
    tier4AlertCount: number;
    handle: string;
  }>;
  recentEscalations: Array<{
    semanticIssueId: string;
    departmentName: string;
    location: string;
    hoursPending: number;
    aiHours: number;
    tweetUrl: string;
    handlesTagged: string[];
    timestamp: string;
    text: string;
  }>;
}
