import { DepartmentCode } from "../../contracts/types";

export interface GisResolveReq {
  latitude: number;
  longitude: number;
  departmentCode: DepartmentCode;
  aiAssetHint?: string;
}
