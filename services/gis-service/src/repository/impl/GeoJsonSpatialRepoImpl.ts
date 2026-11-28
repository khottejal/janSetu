import * as fs from "node:fs";
import * as path from "node:path";
import * as turf from "@turf/turf";
import { FeatureCollection, LineString, Polygon } from "geojson";
import {
  HighwayMatchEntity,
  OfficeDirectoryEntity,
  PolygonMatchEntity,
} from "../../entity/SpatialEntities";
import { ISpatialRepo } from "../interfaces/ISpatialRepo";

export class GeoJsonSpatialRepoImpl implements ISpatialRepo {
  private readonly urbanWards: FeatureCollection<Polygon>;
  private readonly ruralBlocks: FeatureCollection<Polygon>;
  private readonly highways: FeatureCollection<LineString>;
  private readonly officeDirectory: Record<string, OfficeDirectoryEntity>;

  constructor() {
    // Resolves cleanly whether invoked from src/ (ts-node) or dist/ (Lambda)
    const dataDir = fs.existsSync(path.resolve(__dirname, "../../../data"))
      ? path.resolve(__dirname, "../../../data")
      : path.resolve(__dirname, "../../data");

    this.urbanWards = JSON.parse(fs.readFileSync(path.join(dataDir, "urban_wards.geojson"), "utf8"));
    this.ruralBlocks = JSON.parse(fs.readFileSync(path.join(dataDir, "rural_blocks.geojson"), "utf8"));
    this.highways = JSON.parse(fs.readFileSync(path.join(dataDir, "highways_nhai_pwd.geojson"), "utf8"));
    this.officeDirectory = JSON.parse(
      fs.readFileSync(path.join(dataDir, "office_directory.json"), "utf8")
    );
  }

  findUrbanWard(lng: number, lat: number): PolygonMatchEntity | null {
    const pt = turf.point([lng, lat]);
    for (const feature of this.urbanWards.features) {
      if (turf.booleanPointInPolygon(pt, feature)) {
        const p = feature.properties || {};
        return {
          hierarchyType: "URBAN",
          stateCode: p.stateCode,
          districtCode: p.districtCode,
          districtName: p.districtName,
          officeCode: p.officeCode,
          unitName: p.wardName,
          mlaConstituency: p.mlaConstituency,
          mpConstituency: p.mpConstituency,
        };
      }
    }
    return null;
  }

  findRuralBlock(lng: number, lat: number): PolygonMatchEntity | null {
    const pt = turf.point([lng, lat]);
    for (const feature of this.ruralBlocks.features) {
      if (turf.booleanPointInPolygon(pt, feature)) {
        const p = feature.properties || {};
        return {
          hierarchyType: "RURAL",
          stateCode: p.stateCode,
          districtCode: p.districtCode,
          districtName: p.districtName,
          officeCode: p.officeCode,
          unitName: p.blockName,
          gramPanchayat: p.gramPanchayat,
          mlaConstituency: p.mlaConstituency,
          mpConstituency: p.mpConstituency,
        };
      }
    }
    return null;
  }

  findNearestHighwayCorridor(
    lng: number,
    lat: number,
    toleranceMeters: number
  ): HighwayMatchEntity | null {
    const pt = turf.point([lng, lat]);
    for (const feature of this.highways.features) {
      const dist = turf.pointToLineDistance(pt, feature, { units: "meters" });
      if (dist <= toleranceMeters) {
        const p = feature.properties || {};
        return {
          ownerType: p.ownerType,
          districtCode: p.districtCode,
          officeCode: p.officeCode,
          roadName: p.roadName,
          dlpActive: Boolean(p.dlpActive),
        };
      }
    }
    return null;
  }

  findOfficeByJurisdiction(
    districtCode: string,
    officeCode: string,
    deptCode: string
  ): OfficeDirectoryEntity | null {
    const key = `${districtCode}|${officeCode}|${deptCode}`;
    return this.officeDirectory[key] || null;
  }
}
