export type UserRole = "CITIZEN" | "DEPT_HEAD" | "OFFICE_HEAD" | "FIELD_JE" | "ADMIN";

export type HierarchyType = "URBAN" | "RURAL";

export type DepartmentCode = "RD" | "WS" | "DS" | "EL" | "SW" | "EN";

export type SeverityLevel = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";

export type ResolutionSource = "GIS_EXACT" | "AI_GEO_FALLBACK";

export type IssueStatus =
  | "REPORTED"
  | "ACKNOWLEDGED"
  | "WORK_ASSIGNED"
  | "WORK_IN_PROGRESS"
  | "PENDING_CITIZEN_VOTE"
  | "CLOSED"
  | "REOPENED"
  | "RED_FLAGGED"
  | "DISCARDED";

export interface UserClaimsDto {
  userId: string;
  role: UserRole;
  deptCode: string;
  officeId: string;
  districtCode: string;
}

export interface JurisdictionResult {
  territoryMatched: boolean;
  resolutionSource: ResolutionSource;
  hierarchyType: HierarchyType | null;
  stateCode: string | null;
  geohash5: string;
  district: { code: string; name: string } | null;
  responsibleOffice: {
    officeId: string;
    officeCode: string;
    name: string;
    headDesignation: string;
    headOfficerId: string;
    headName: string;
  } | null;
  department: {
    code: DepartmentCode;
    name: string;
    headOfficerId: string;
    headName: string;
  } | null;
  roadAsset: {
    ownerType: string;
    roadName: string;
    dlpActive: boolean;
  } | null;
  political: {
    assemblyConstituency: string;
    parliamentaryConstituency: string;
  } | null;
  socialHandles: string[];
}

export interface AiPerceptionResult {
  departmentCode: DepartmentCode;
  departmentName: string;
  subcategory: string;
  infrastructureAssetHint: string;
  predictedOfficeType: string;
  aiRoutingReasoning: string;
  severity: SeverityLevel;
  visualScale?: "SMALL" | "MEDIUM" | "LARGE_INFRA";
  confidence: number;
  aiEstimatedHours: number;
}

export interface DuplicateCandidateSummary {
  semanticIssueId: string;
  subcategory: string;
  status: IssueStatus;
  supportCount: number;
  distanceMeters: number;
  reportedAddress: string;
}
