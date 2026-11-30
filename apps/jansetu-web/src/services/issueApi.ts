import { apiClient } from "../config/apiClient";
import type {
  ApiResponseEnvelope,
  DepartmentCode,
  DuplicateCandidate,
  GisJurisdictionResponse,
  IssueDetail,
  RoutingPreviewResponse,
} from "../types/api";
import {
  demoAddEvidence,
  demoCreateIssue,
  demoGetIssueById,
  demoGetMyIssues,
  demoPreviewRouting,
  demoResolveJurisdiction,
  demoSupportIssue,
  isBackendConfigured,
} from "./demoStore";

function normalizeDuplicateCandidate(
  raw: unknown
): DuplicateCandidate | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  return {
    semanticIssueId: String(r.semanticIssueId || ""),
    category: String(r.category || r.subcategory || "Civic Issue"),
    departmentCode: (r.departmentCode || r.categoryCode || "RD") as DepartmentCode,
    status: (r.status || "REPORTED") as DuplicateCandidate["status"],
    reportedAddress: String(r.reportedAddress || "Nearby Reported Site"),
    distanceMeters: Number(r.distanceMeters ?? 0),
    supportCount: Number(r.supportCount ?? 1),
    thumbnailUrl: String(r.thumbnailUrl || ""),
    createdAt: String(r.createdAt || new Date().toISOString()),
  };
}

function normalizeIssueDetail(raw: IssueDetail & { categoryCode?: DepartmentCode }): IssueDetail {
  return {
    ...raw,
    departmentCode: raw.departmentCode ?? raw.categoryCode ?? "RD",
    districtName:
      raw.districtName ?? (raw.hierarchyType === "RURAL" ? "Satara District" : "Mumbai District"),
    evidenceClips: Array.isArray(raw.evidenceClips) ? raw.evidenceClips : [],
    mergedDuplicatesCount: raw.mergedDuplicatesCount ?? 0,
    timeline: Array.isArray(raw.timeline) ? raw.timeline : [],
  };
}

export async function resolveJurisdiction(params: {
  latitude: number;
  longitude: number;
  departmentCode?: DepartmentCode;
  aiAssetHint?: string;
}): Promise<GisJurisdictionResponse> {
  if (!isBackendConfigured()) {
    return demoResolveJurisdiction(
      params.latitude,
      params.longitude,
      params.departmentCode ?? "RD"
    );
  }
  const res = await apiClient.post<ApiResponseEnvelope<GisJurisdictionResponse>>(
    "/v1/gis/resolve-jurisdiction",
    {
      latitude: params.latitude,
      longitude: params.longitude,
      departmentCode: params.departmentCode ?? "RD",
      aiAssetHint: params.aiAssetHint ?? "MUNICIPAL_STREET",
    }
  );
  const raw = res.data.data;
  if (raw.territoryMatched && raw.responsibleOffice && raw.district) {
    return raw;
  }
  const fallbackDept = params.departmentCode ?? "RD";
  return {
    ...raw,
    hierarchyType: raw.hierarchyType ?? "URBAN",
    stateCode: raw.stateCode ?? "MH",
    district: raw.district ?? { code: "OUTSIDE_PILOT", name: "Outside Pilot Polygon" },
    responsibleOffice: raw.responsibleOffice ?? {
      officeId: "AI_GEO_FALLBACK",
      officeCode: "FALLBACK",
      name: "AI Geo-Fallback Local Authority",
      headDesignation: "Municipal / Gram Officer",
      headOfficerId: "",
    },
    department: raw.department ?? {
      code: fallbackDept,
      name: "Civic Department",
      headOfficerId: "",
    },
    political: raw.political ?? {
      assemblyConstituency: "Inferred by AI at Capture",
      parliamentaryConstituency: "Inferred by AI at Capture",
    },
  };
}

export async function previewIssueRouting(params: {
  mediaTrackingId: string;
  latitude: number;
  longitude: number;
  reportedAddress: string;
  description?: string;
  overrideDept?: DepartmentCode;
}): Promise<RoutingPreviewResponse> {
  if (!isBackendConfigured()) {
    return demoPreviewRouting(params);
  }
  const res = await apiClient.post<ApiResponseEnvelope<RoutingPreviewResponse>>(
    "/v1/issues/preview-routing",
    {
      mediaTrackingId: params.mediaTrackingId,
      latitude: params.latitude,
      longitude: params.longitude,
      reportedAddress: params.reportedAddress,
      description: params.description ?? "",
    }
  );
  const raw = res.data.data;
  return {
    ...raw,
    severity: raw.severity ?? "HIGH",
    duplicateCandidate: normalizeDuplicateCandidate(raw.duplicateCandidate),
  };
}

export async function createCivicIssue(params: {
  mediaTrackingId: string;
  latitude: number;
  longitude: number;
  gpsAccuracyMeters: number;
  reportedAddress: string;
  districtName?: string;
  citizenCategoryOverride?: DepartmentCode | null;
  forceNewIssue?: boolean;
  description?: string;
}): Promise<IssueDetail> {
  if (!isBackendConfigured()) {
    return demoCreateIssue(params);
  }
  const res = await apiClient.post<
    ApiResponseEnvelope<IssueDetail & { categoryCode?: DepartmentCode }>
  >("/v1/issues", params);
  return normalizeIssueDetail(res.data.data);
}

export async function fetchIssueDetails(
  semanticIssueId: string
): Promise<IssueDetail> {
  if (!isBackendConfigured()) {
    return demoGetIssueById(semanticIssueId);
  }
  const res = await apiClient.get<
    ApiResponseEnvelope<IssueDetail & { categoryCode?: DepartmentCode }>
  >(`/v1/issues/${semanticIssueId}`);
  return normalizeIssueDetail(res.data.data);
}

export async function supportCivicIssue(semanticIssueId: string): Promise<{
  semanticIssueId: string;
  updatedSupportCount: number;
  isPriorityBumped: boolean;
}> {
  if (!isBackendConfigured()) {
    return demoSupportIssue(semanticIssueId);
  }
  const res = await apiClient.post<
    ApiResponseEnvelope<{
      semanticIssueId: string;
      updatedSupportCount: number;
      isPriorityBumped: boolean;
    }>
  >(`/v1/issues/${semanticIssueId}/support`);
  return res.data.data;
}

export async function addIssueEvidence(
  semanticIssueId: string,
  mediaTrackingId: string,
  caption: string
): Promise<{
  semanticIssueId: string;
  evidenceCount: number;
  supportCount: number;
}> {
  if (!isBackendConfigured()) {
    return demoAddEvidence(semanticIssueId, mediaTrackingId, caption);
  }
  const res = await apiClient.post<
    ApiResponseEnvelope<{
      semanticIssueId: string;
      evidenceCount: number;
      supportCount?: number;
    }>
  >(`/v1/issues/${semanticIssueId}/evidence`, { mediaTrackingId, caption });
  return {
    ...res.data.data,
    supportCount: res.data.data.supportCount ?? 1,
  };
}

export async function verifyCivicPhoto(
  mediaTrackingId: string
): Promise<{ isCivicIssue: boolean; confidence: number }> {
  if (!isBackendConfigured()) {
    return { isCivicIssue: true, confidence: 0.96 };
  }
  const res = await apiClient.post<
    ApiResponseEnvelope<{ isCivicIssue: boolean; confidence: number }>
  >("/v1/issues/verify-photo", { mediaTrackingId });
  return res.data.data;
}

export async function fetchMyIssues(): Promise<IssueDetail[]> {
  if (!isBackendConfigured()) {
    return demoGetMyIssues();
  }
  const res = await apiClient.get<ApiResponseEnvelope<IssueDetail[]>>("/v1/issues/my");
  const items = Array.isArray(res.data.data) ? res.data.data : [];
  const deduped = new Map<string, IssueDetail>();
  for (const item of items) {
    const normalized = normalizeIssueDetail(item);
    deduped.set(normalized.semanticIssueId, normalized);
  }
  return Array.from(deduped.values());
}
