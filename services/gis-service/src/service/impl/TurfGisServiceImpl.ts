import { DepartmentCode, JurisdictionResult } from "../../contracts/types";
import { ISpatialRepo } from "../../repository/interfaces/ISpatialRepo";
import { encodeGeohash5 } from "../../util/geohashUtil";
import { IGisService } from "../interfaces/IGisService";

export class TurfGisServiceImpl implements IGisService {
  constructor(private readonly spatialRepo: ISpatialRepo) {}

  async resolveCoordinates(
    lat: number,
    lng: number,
    deptCode: DepartmentCode,
    aiAssetHint?: string
  ): Promise<JurisdictionResult> {
    const geohash5 = encodeGeohash5(lat, lng);

    // 1. Check Urban Ward boundary, else Rural Block boundary
    const polygonMatch =
      this.spatialRepo.findUrbanWard(lng, lat) ||
      this.spatialRepo.findRuralBlock(lng, lat);

    if (!polygonMatch) {
      // Outside pilot boundaries -> issue-core-service invokes AI Geo Fallback
      return {
        territoryMatched: false,
        resolutionSource: "GIS_EXACT",
        hierarchyType: null,
        stateCode: null,
        geohash5,
        district: null,
        responsibleOffice: null,
        department: null,
        roadAsset: null,
        political: null,
        socialHandles: [],
      };
    }

    let effectiveOfficeCode = polygonMatch.officeCode;
    let roadAsset = {
      ownerType: polygonMatch.hierarchyType === "URBAN" ? "MUNICIPAL" : "RURAL_ZP",
      roadName: polygonMatch.gramPanchayat
        ? `${polygonMatch.gramPanchayat} Local Road`
        : `${polygonMatch.unitName} Local Street`,
      dlpActive: false,
    };

    // 2. Non-Uniform Department -> Office Overrides
    if (deptCode === "RD") {
      const hwMatch = this.spatialRepo.findNearestHighwayCorridor(lng, lat, 25);
      if (hwMatch) {
        effectiveOfficeCode = hwMatch.officeCode;
        roadAsset = {
          ownerType: hwMatch.ownerType,
          roadName: hwMatch.roadName,
          dlpActive: hwMatch.dlpActive,
        };
      } else if (aiAssetHint === "NATIONAL_HIGHWAY" && polygonMatch.districtCode === "MUM") {
        effectiveOfficeCode = "NH48";
        roadAsset = {
          ownerType: "NHAI",
          roadName: "Western Express Highway (NH-48)",
          dlpActive: false,
        };
      }
    } else if (
      deptCode === "EL" &&
      aiAssetHint === "DISCOM_HT_GRID" &&
      polygonMatch.districtCode === "MUM"
    ) {
      effectiveOfficeCode = "EL_SUBDIV";
    }

    // 3. Directory Lookup (falls back cleanly to base office if override key missing)
    let office = this.spatialRepo.findOfficeByJurisdiction(
      polygonMatch.districtCode,
      effectiveOfficeCode,
      deptCode
    );
    if (!office) {
      effectiveOfficeCode = polygonMatch.officeCode;
      office = this.spatialRepo.findOfficeByJurisdiction(
        polygonMatch.districtCode,
        effectiveOfficeCode,
        deptCode
      );
    }

    if (!office) {
      return {
        territoryMatched: false,
        resolutionSource: "GIS_EXACT",
        hierarchyType: polygonMatch.hierarchyType,
        stateCode: polygonMatch.stateCode,
        geohash5,
        district: { code: polygonMatch.districtCode, name: polygonMatch.districtName },
        responsibleOffice: null,
        department: null,
        roadAsset,
        political: {
          assemblyConstituency: polygonMatch.mlaConstituency,
          parliamentaryConstituency: polygonMatch.mpConstituency,
        },
        socialHandles: [],
      };
    }

    return {
      territoryMatched: true,
      resolutionSource: "GIS_EXACT",
      hierarchyType: polygonMatch.hierarchyType,
      stateCode: polygonMatch.stateCode,
      geohash5,
      district: {
        code: polygonMatch.districtCode,
        name: polygonMatch.districtName,
      },
      responsibleOffice: {
        officeId: office.officeId.replace(/^OFFICE#/, ""), // NEVER OFFICE# prefix
        officeCode: effectiveOfficeCode,
        name: office.officeName,
        headDesignation: office.officeHeadDesignation,
        headOfficerId: office.officeHeadUserId,
        headName: office.officeHeadName,
      },
      department: {
        code: deptCode,
        name: office.departmentName,
        headOfficerId: office.deptHeadUserId,
        headName: office.deptHeadName,
      },
      roadAsset,
      political: {
        assemblyConstituency: polygonMatch.mlaConstituency,
        parliamentaryConstituency: polygonMatch.mpConstituency,
      },
      socialHandles: office.socialHandles,
    };
  }
}
