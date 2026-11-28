import { DepartmentCode, JurisdictionResult } from "../../contracts/types";

export interface IGisService {
  resolveCoordinates(
    lat: number,
    lng: number,
    deptCode: DepartmentCode,
    aiAssetHint?: string
  ): Promise<JurisdictionResult>;
}
