import { HierarchyType } from "../contracts/types";

export interface PolygonMatchEntity {
  hierarchyType: HierarchyType;
  stateCode: string;
  districtCode: string;
  districtName: string;
  officeCode: string;
  unitName: string;
  gramPanchayat?: string;
  mlaConstituency: string;
  mpConstituency: string;
}

export interface HighwayMatchEntity {
  ownerType: string;
  districtCode: string;
  officeCode: string;
  roadName: string;
  dlpActive: boolean;
}

export interface OfficeDirectoryEntity {
  officeId: string; // clean value without OFFICE#
  officeName: string;
  officeHeadUserId: string;
  officeHeadName: string;
  officeHeadDesignation: string;
  deptHeadUserId: string;
  deptHeadName: string;
  departmentName: string;
  socialHandles: string[];
}
