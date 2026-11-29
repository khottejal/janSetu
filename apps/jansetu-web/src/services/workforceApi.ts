import { apiClient } from "../config/apiClient";
import type {
  ApiResponseEnvelope,
  DepartmentCode,
  DepartmentHeadRecord,
  DeptAnalyticsData,
  FraudQueueItem,
  JurisdictionDirectoryRow,
  KillSwitchState,
  SlaBenchmarkConfig,
  TeamOfficer,
  WorkOrderItem,
} from "../types/api";
import {
  demoDelegateIssue,
  demoDiscardFraudIssue,
  demoDismissRedFlag,
  demoGetFraudQueue,
  demoGetTeamOfficers,
  demoGetWorkforceInbox,
  demoMarkViewed,
  demoRaiseRedFlag,
  demoResolveIssue,
  demoSaveSlaBenchmarks,
  demoToggleKillSwitch,
  isBackendConfigured,
} from "./demoStore";

export async function fetchWorkforceInbox(params?: {
  status?: string;
  severity?: string;
  requestedDepartmentCode?: DepartmentCode;
}): Promise<{ items: WorkOrderItem[]; analytics: DeptAnalyticsData }> {
  if (!isBackendConfigured()) {
    return demoGetWorkforceInbox(params?.requestedDepartmentCode);
  }
  const res = await apiClient.get<
    ApiResponseEnvelope<{ items: WorkOrderItem[]; analytics: DeptAnalyticsData }>
  >("/v1/workforce/inbox", { params });
  return res.data.data;
}

export async function markWorkOrderViewed(semanticIssueId: string): Promise<string> {
  if (!isBackendConfigured()) {
    return demoMarkViewed(semanticIssueId);
  }
  try {
    const res = await apiClient.post<ApiResponseEnvelope<{ viewedAt?: string }>>(
      `/v1/workforce/issues/${semanticIssueId}/view`,
      {}
    );
    return res.data?.data?.viewedAt || new Date().toISOString();
  } catch {
    await apiClient.get(`/v1/issues/${semanticIssueId}`);
    return new Date().toISOString();
  }
}

export async function fetchTeamOfficers(): Promise<TeamOfficer[]> {
  if (!isBackendConfigured()) {
    return demoGetTeamOfficers();
  }
  const res = await apiClient.get<ApiResponseEnvelope<TeamOfficer[]>>(
    "/v1/workforce/team"
  );
  return res.data.data;
}

export async function createTeamOfficer(params: {
  name: string;
  email: string;
  password: string;
  designation: string;
  districtCode: string;
  departmentCode: string;
}): Promise<TeamOfficer> {
  const res = await apiClient.post<ApiResponseEnvelope<TeamOfficer>>(
    "/v1/workforce/team",
    params
  );
  return res.data.data;
}

export async function delegateWorkOrder(params: {
  semanticIssueId: string;
  assigneeOfficerId: string;
  internalDirective: string;
}) {
  if (!isBackendConfigured()) {
    return demoDelegateIssue(params);
  }
  const res = await apiClient.post("/v1/workforce/delegate", params);
  return res.data.data;
}

export async function postWorkforceProgressUpdate(params: {
  semanticIssueId: string;
  status: string;
  note: string;
  actorName?: string;
}) {
  if (!isBackendConfigured()) {
    return { semanticIssueId: params.semanticIssueId, status: params.status };
  }
  const res = await apiClient.post(
    `/v1/workforce/issues/${params.semanticIssueId}/progress`,
    { status: params.status, note: params.note, actorName: params.actorName }
  );
  return res.data.data;
}

export async function raiseRedFlag(params: {
  semanticIssueId: string;
  reasonCode: string;
  explanation: string;
  onSiteProofMediaTrackingId: string;
  officerLatitude: number;
  officerLongitude: number;
}) {
  if (!isBackendConfigured()) {
    return demoRaiseRedFlag(params);
  }
  const res = await apiClient.post("/v1/workforce/red-flag", params);
  return res.data.data;
}

export async function submitGeofencedResolution(params: {
  semanticIssueId: string;
  mediaTrackingId: string;
  officerLatitude: number;
  officerLongitude: number;
  resolutionNotes: string;
}) {
  if (!isBackendConfigured()) {
    return demoResolveIssue(params);
  }
  const res = await apiClient.post("/v1/workforce/resolve", params);
  return res.data.data;
}

const LEGACY_DEPT_MAP: Record<string, SlaBenchmarkConfig["departmentCode"]> = {
  RD: "RD",
  WS: "WS",
  DS: "DS",
  EL: "EL",
  SW: "SW",
  EN: "EN",
  TR: "RD",
  ED: "EL",
  PW: "DS",
};

function normalizeDeptCode(raw: unknown): SlaBenchmarkConfig["departmentCode"] {
  const code = String(raw || "RD").toUpperCase();
  return LEGACY_DEPT_MAP[code] || "RD";
}

function normalizeDirectoryRow(
  raw: Record<string, unknown>,
  idx: number
): JurisdictionDirectoryRow {
  const officeId = String(raw.officeId || `OFFICE_${idx + 1}`);
  const handles = Array.isArray(raw.officialHandles)
    ? raw.officialHandles.map((h) => String(h)).filter(Boolean)
    : [];
  const rawDist = String(
    raw.districtCode || (officeId.includes("_") ? officeId.split("_")[0] : "MUM")
  ).toUpperCase();
  const hierarchyRaw = String(raw.hierarchyType || "").toUpperCase();
  const hierarchyType: JurisdictionDirectoryRow["hierarchyType"] =
    hierarchyRaw === "RURAL" ||
    hierarchyRaw.includes("RURAL") ||
    officeId.includes("BLK")
      ? "RURAL"
      : "URBAN";

  const deptHandle = String(raw.deptHandle || handles[0] || "@JanSetu_Dept");
  const commissionerHandle = String(
    raw.commissionerHandle || handles[1] || "@MunicipalComm"
  );
  const mlaHandle = String(raw.mlaHandle || handles[2] || "@LocalMLA_Civic");
  const corporatorHandle = String(
    raw.corporatorHandle || handles[3] || "@WardOffice_Live"
  );
  const ministerHandle = String(
    raw.ministerHandle || handles[4] || "@UrbanDevDept"
  );

  return {
    officeId,
    districtCode: rawDist,
    districtName: String(
      raw.districtName || (rawDist === "PUN" ? "Pune District" : "Mumbai Suburban")
    ),
    officeName: String(raw.officeName || "Jurisdictional Civic Office"),
    hierarchyType,
    deptHeadName: String(raw.deptHeadName || "Department Head"),
    officeHeadName: String(raw.officeHeadName || raw.headOfficer || "Office Head"),
    deptHandle,
    commissionerHandle,
    mlaHandle,
    corporatorHandle,
    ministerHandle,
  };
}

function normalizeSlaBenchmark(
  raw: Record<string, unknown>,
  idx: number
): SlaBenchmarkConfig {
  const departmentCode = normalizeDeptCode(raw.departmentCode ?? raw.deptCode);
  const rawSeverity = String(raw.severity || "HIGH").toUpperCase();
  const severity: SlaBenchmarkConfig["severity"] =
    rawSeverity === "CRITICAL" ||
    rawSeverity === "HIGH" ||
    rawSeverity === "MEDIUM" ||
    rawSeverity === "LOW"
      ? rawSeverity
      : "HIGH";

  return {
    code: String(raw.code || `${departmentCode}_SLA_${idx + 1}`),
    label: String(raw.label || raw.category || `${departmentCode} Standard SLA`),
    departmentCode,
    severity,
    hours: Math.max(1, Number(raw.hours ?? raw.defaultSlaHours ?? 48)),
  };
}

function normalizeFraudQueueItem(raw: Record<string, unknown>): FraudQueueItem {
  const mediaRaw = (raw.citizenMedia as Record<string, unknown> | undefined) ?? {};
  const mediaUrl = String(mediaRaw.url || raw.citizenMediaUrl || "");
  return {
    ...(raw as unknown as FraudQueueItem),
    semanticIssueId: String(raw.semanticIssueId || ""),
    departmentCode: normalizeDeptCode(raw.departmentCode),
    category: String(raw.category || "Civic Issue"),
    reportedAddress: String(raw.reportedAddress || ""),
    latitude: Number(raw.latitude ?? 0),
    longitude: Number(raw.longitude ?? 0),
    reporterCredibilityScore: Number(raw.reporterCredibilityScore ?? 100),
    reporterMaskedId: String(raw.reporterMaskedId || "CIT-DEMO"),
    evidenceCount: Number(raw.evidenceCount ?? 1),
    citizenMedia: {
      type:
        String(mediaRaw.mediaType || mediaRaw.type || "IMAGE").toUpperCase() === "VIDEO"
          ? "VIDEO"
          : "IMAGE",
      url: mediaUrl,
      thumbnail: String(mediaRaw.thumbnail || mediaUrl),
    },
    officerName: String(raw.officerName || "Department Officer"),
    officerDesignation: String(raw.officerDesignation || "Inspector"),
    reasonCode: (raw.reasonCode || "DUPLICATE_SPAM") as FraudQueueItem["reasonCode"],
    explanation: String(raw.explanation || ""),
    onSiteProofUrl: String(raw.onSiteProofUrl || ""),
    officerLatitude: Number(raw.officerLatitude ?? 0),
    officerLongitude: Number(raw.officerLongitude ?? 0),
    geofenceDistanceMeters: Number(raw.geofenceDistanceMeters ?? 0),
    flaggedAt: String(raw.flaggedAt || new Date().toISOString()),
  };
}

export async function fetchAdminFraudConsole(): Promise<{
  queue: FraudQueueItem[];
  killSwitch: KillSwitchState;
  directory: JurisdictionDirectoryRow[];
  slaBenchmarks: SlaBenchmarkConfig[];
}> {
  if (!isBackendConfigured()) {
    return demoGetFraudQueue();
  }
  const res = await apiClient.get("/v1/admin/fraud-queue");
  const payload = (res.data?.data ?? {}) as Record<string, unknown>;
  const rawQueue = Array.isArray(payload.queue)
    ? (payload.queue as Record<string, unknown>[])
    : [];
  const rawDir = Array.isArray(payload.directory)
    ? (payload.directory as Record<string, unknown>[])
    : [];
  const rawBenchmarks = Array.isArray(payload.slaBenchmarks)
    ? (payload.slaBenchmarks as Record<string, unknown>[])
    : [];
  const rawKs = (payload.killSwitch as Record<string, unknown> | undefined) ?? {};

  return {
    queue: rawQueue.map(normalizeFraudQueueItem),
    killSwitch: {
      paused: Boolean(rawKs.paused),
      reason: String(rawKs.reason || "Normal auto-escalation active"),
      updatedAt: String(rawKs.updatedAt || new Date().toISOString()),
      updatedBy: String(rawKs.updatedBy || "SYSTEM"),
      districtHourlyPostsUsed: Number(rawKs.districtHourlyPostsUsed ?? 0),
      districtHourlyPostsCap: Number(rawKs.districtHourlyPostsCap ?? 20),
    },
    directory: rawDir.map(normalizeDirectoryRow),
    slaBenchmarks: rawBenchmarks.map(normalizeSlaBenchmark),
  };
}

export async function discardFakeIssue(params: {
  semanticIssueId: string;
  discardReason: string;
  auditNotes: string;
  penalizeReporter: boolean;
}) {
  if (!isBackendConfigured()) {
    return demoDiscardFraudIssue(
      params.semanticIssueId,
      params.auditNotes,
      params.penalizeReporter
    );
  }
  const res = await apiClient.post(
    `/v1/admin/fraud-queue/${params.semanticIssueId}/discard`,
    {
      discardReason: params.discardReason,
      auditNotes: params.auditNotes,
      penalizeReporter: params.penalizeReporter,
    }
  );
  return res.data.data;
}

export async function dismissRedFlag(params: {
  semanticIssueId: string;
  auditNotes: string;
}) {
  if (!isBackendConfigured()) {
    return demoDismissRedFlag(params.semanticIssueId, params.auditNotes);
  }
  const res = await apiClient.post(
    `/v1/admin/fraud-queue/${params.semanticIssueId}/dismiss`,
    { auditNotes: params.auditNotes }
  );
  return res.data.data;
}

export async function updateSocialKillSwitch(params: {
  action: "PAUSE" | "RESUME";
  reason: string;
}): Promise<KillSwitchState> {
  if (!isBackendConfigured()) {
    return demoToggleKillSwitch(params.action, params.reason);
  }
  const res = await apiClient.post<ApiResponseEnvelope<KillSwitchState>>(
    "/v1/admin/social-escalation/kill-switch",
    params
  );
  return res.data.data;
}

export async function saveSlaBenchmarks(
  next: SlaBenchmarkConfig[]
): Promise<SlaBenchmarkConfig[]> {
  return demoSaveSlaBenchmarks(next);
}

export async function fetchDepartmentHeads(): Promise<DepartmentHeadRecord[]> {
  if (!isBackendConfigured()) {
    return [];
  }
  const res = await apiClient.get<ApiResponseEnvelope<DepartmentHeadRecord[]>>(
    "/v1/admin/department-heads"
  );
  return res.data.data || [];
}

export async function createDepartmentHead(params: {
  name: string;
  email: string;
  password: string;
  designation: string;
  districtCode: string;
  departmentCode: string;
}): Promise<DepartmentHeadRecord> {
  const res = await apiClient.post<ApiResponseEnvelope<DepartmentHeadRecord>>(
    "/v1/admin/department-heads",
    params
  );
  return res.data.data;
}
