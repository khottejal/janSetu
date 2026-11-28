import { DepartmentCode, HierarchyType } from "../contracts/types";

export interface DepartmentTableRowDto {
  departmentCode: DepartmentCode;
  departmentName: string;
  activeCount: number;
  slaCompliancePercent: number;
  citizenApprovalPercent: number;
  avgResolutionHours: number;
  overdueOrTweetedCount: number;
}

export interface HeatmapPointDto {
  lat: number;
  lng: number;
  intensity: number;
  label: string;
}

export interface RepresentativeScoreDto {
  id: string;
  name: string;
  roleTitle: string;
  constituency: string;
  hierarchyType: HierarchyType;
  resolutionRatePercent: number;
  slaCompliancePercent: number;
  tier4AlertCount: number;
  handle: string;
}

export interface RecentEscalationDto {
  semanticIssueId: string;
  departmentName: string;
  location: string;
  hoursPending: number;
  aiHours: number;
  tweetUrl: string;
  handlesTagged: string[];
  timestamp: string;
  text: string;
}

export interface ScoreboardDto {
  districtCode: string;
  districtName: string;
  lastUpdatedAt: string;
  kpis: {
    activeUnresolved: number;
    citizenVerifiedClosed: number;
    aiSlaCompliancePercent: number;
    activeTier4Escalations: number;
  };
  departmentTable: DepartmentTableRowDto[];
  heatmapPoints: HeatmapPointDto[];
  representatives: RepresentativeScoreDto[];
  recentEscalations: RecentEscalationDto[];
}
