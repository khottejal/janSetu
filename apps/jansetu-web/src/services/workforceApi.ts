import { apiClient } from "../config/apiClient";
import type {
  ApiResponseEnvelope,
  DepartmentCode,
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
  // Opening detail via inbox or issue endpoint logs viewedAt on backend
  await apiClient.get(`/v1/issues/${semanticIssueId}`);
  return new Date().toISOString();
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
  return res.data.data;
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
