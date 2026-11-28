import { DepartmentCode } from "../../contracts/types";

export interface IssueCreateReq {
  mediaTrackingId: string;
  latitude: number;
  longitude: number;
  gpsAccuracyMeters?: number;
  reportedAddress?: string;
  citizenCategoryOverride?: DepartmentCode | null;
  forceNewIssue?: boolean;
  description?: string;
}

export interface AddEvidenceReq {
  mediaTrackingId: string;
  caption?: string;
}
