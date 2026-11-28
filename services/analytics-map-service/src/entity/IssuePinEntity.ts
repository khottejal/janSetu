import { DepartmentCode, HierarchyType, IssueStatus, SeverityLevel } from "../contracts/types";

export interface IssuePinEntity {
  PK: string;
  SK: string;
  semanticIssueId: string;
  deptCode: DepartmentCode;
  departmentName?: string;
  subcategory: string;
  status: IssueStatus;
  severity: SeverityLevel;
  latitude: number;
  longitude: number;
  hierarchyType?: HierarchyType;
  districtCode: string;
  districtName?: string;
  officeId: string;
  officeName?: string;
  reportedAddress?: string;
  supportCount?: number;
  evidenceCount?: number;
  aiEstimatedHours?: number;
  aiDeadlineAt?: number;
  aiResolutionDeadline?: string;
  resolvedAt?: string;
  citizenVotesYes?: number;
  citizenVotesNo?: number;
  thumbnailKey?: string;
  thumbnailUrl?: string;
  socialHandles?: string[];
  socialMediaPostUrl?: string | null;
  createdAt: string;
  // Strictly zero citizen PII (no userId, no phoneHash) projected or exposed
}
