import axios from "axios";

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "",
  timeout: 15000,
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("jansetu_access_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  const correlationId =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? `corr-${crypto.randomUUID()}`
      : `corr-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
  config.headers["X-Correlation-ID"] = correlationId;
  return config;
});

export interface ExtractedApiError {
  message: string;
  code?: string;
  correlationId?: string;
  statusCode?: number;
  data?: unknown;
}

export function extractApiError(err: unknown): ExtractedApiError {
  if (axios.isAxiosError(err) && err.response?.data) {
    const body = err.response.data as {
      message?: string;
      statusCode?: number;
      data?: unknown;
      error?: { errorCode?: string; details?: string };
      metadata?: { correlationId?: string };
    };
    let normalizedData = body.data;
    if (body.data && typeof body.data === "object") {
      const dataObj = body.data as Record<string, unknown>;
      const rawDup =
        (dataObj.duplicateCandidate as Record<string, unknown> | undefined) ??
        (dataObj.existingIssue as Record<string, unknown> | undefined);
      if (rawDup && !dataObj.duplicateCandidate) {
        normalizedData = {
          ...dataObj,
          duplicateCandidate: {
            category: rawDup.category || rawDup.subcategory || "Civic Issue",
            departmentCode: rawDup.departmentCode || rawDup.categoryCode || "RD",
            reportedAddress: rawDup.reportedAddress || "Nearby Reported Site",
            thumbnailUrl: rawDup.thumbnailUrl || "",
            createdAt: rawDup.createdAt || new Date().toISOString(),
            ...rawDup,
          },
        };
      }
    }
    return {
      message: body.message || body.error?.details || "Request failed.",
      code: body.error?.errorCode,
      correlationId: body.metadata?.correlationId,
      statusCode: body.statusCode ?? err.response.status,
      data: normalizedData,
    };
  }
  if (err && typeof err === "object" && "code" in err && "message" in err) {
    const customErr = err as ExtractedApiError;
    return customErr;
  }
  return { message: "Network unavailable. Please retry." };
}
