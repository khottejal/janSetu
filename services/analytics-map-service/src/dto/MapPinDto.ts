import { DepartmentCode, HierarchyType, IssueStatus, SeverityLevel } from "../contracts/types";

export interface MapPinDto {
  semanticIssueId: string;
  status: IssueStatus;
  departmentCode: DepartmentCode;
  categoryCode: DepartmentCode;
  category: string;
  subcategory: string;
  severity: SeverityLevel;
  latitude: number;
  longitude: number;
  reportedAddress: string;
  responsibleOffice: string;
  officeName: string;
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
