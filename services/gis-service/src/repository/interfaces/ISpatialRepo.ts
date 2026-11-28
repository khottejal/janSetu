import {
  HighwayMatchEntity,
  OfficeDirectoryEntity,
  PolygonMatchEntity,
} from "../../entity/SpatialEntities";

export interface ISpatialRepo {
  findUrbanWard(lng: number, lat: number): PolygonMatchEntity | null;
  findRuralBlock(lng: number, lat: number): PolygonMatchEntity | null;
  findNearestHighwayCorridor(
    lng: number,
    lat: number,
    toleranceMeters: number
  ): HighwayMatchEntity | null;
  findOfficeByJurisdiction(
    districtCode: string,
    officeCode: string,
    deptCode: string
  ): OfficeDirectoryEntity | null;
}
