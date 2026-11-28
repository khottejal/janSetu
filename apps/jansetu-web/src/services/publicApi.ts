import { apiClient } from "../config/apiClient";
import type {
  ApiResponseEnvelope,
  DepartmentCode,
  GeoJsonPinCollection,
  GeoJsonPinFeature,
  ScoreboardData,
} from "../types/api";
import { demoGetMapPins, demoGetScoreboard, isBackendConfigured } from "./demoStore";

export async function fetchActiveMapPins(params: {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
  zoom: number;
  category?: string;
}): Promise<GeoJsonPinCollection> {
  if (!isBackendConfigured()) {
    return demoGetMapPins(params.category);
  }
  const res = await apiClient.get<ApiResponseEnvelope<GeoJsonPinCollection>>(
    "/v1/public/map/pins",
    { params }
  );
  const collection = res.data.data;
  const safeFeatures: GeoJsonPinFeature[] = (collection.features || [])
    .filter((f) => {
      const props = f.properties as unknown as Record<string, unknown>;
      return (
        !props?.cluster &&
        Boolean(props?.semanticIssueId) &&
        props?.status !== "CLOSED" &&
        props?.status !== "DISCARDED"
      );
    })
    .map((f) => {
      const props = f.properties as unknown as Record<string, unknown>;
      return {
        ...f,
        properties: {
          ...f.properties,
          departmentCode: (props.departmentCode || props.categoryCode || "RD") as DepartmentCode,
          category: String(props.category || "Civic Issue"),
        },
      };
    });
  return {
    ...collection,
    features: safeFeatures,
  };
}

export async function fetchPublicScoreboard(
  districtCode = "MUM"
): Promise<ScoreboardData> {
  if (!isBackendConfigured()) {
    return demoGetScoreboard(districtCode);
  }
  const res = await apiClient.get<ApiResponseEnvelope<ScoreboardData>>(
    "/v1/public/scoreboard",
    { params: { districtCode } }
  );
  return res.data.data;
}
