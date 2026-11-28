import { DepartmentCode, HierarchyType, IssueStatus, SeverityLevel } from "../../contracts/types";

export interface PublicPinProperties {
  cluster?: false;
  semanticIssueId: string;
  status: IssueStatus;
  departmentCode: DepartmentCode;
  categoryCode: DepartmentCode;
  category: string;
  subcategory: string;
  severity: SeverityLevel;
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

export interface ClusterProperties {
  cluster: true;
  cluster_id: number;
  point_count: number;
  point_count_abbreviated: string | number;
}

export interface GeoJsonFeature {
  type: "Feature";
  id?: string | number;
  geometry: {
    type: "Point";
    coordinates: [number, number]; // [lng, lat]
  };
  properties: PublicPinProperties | ClusterProperties;
}

export interface GeoJsonMapRes {
  type: "FeatureCollection";
  bbox: [number, number, number, number];
  zoom: number;
  totalFeatures: number;
  features: GeoJsonFeature[];
}
