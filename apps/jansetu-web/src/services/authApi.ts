import { apiClient } from "../config/apiClient";
import type {
  ApiResponseEnvelope,
  AuthTokenResponse,
  Locale,
  OtpSendResponse,
} from "../types/api";
import {
  demoOfficerLogin,
  demoSendCitizenOtp,
  demoVerifyCitizenOtp,
  isBackendConfigured,
} from "./demoStore";

export async function sendCitizenOtp(
  phoneNumber: string,
  locale: Locale
): Promise<OtpSendResponse> {
  if (!isBackendConfigured()) {
    return demoSendCitizenOtp(phoneNumber);
  }
  const res = await apiClient.post<ApiResponseEnvelope<OtpSendResponse>>(
    "/v1/auth/otp/send",
    { phoneNumber, locale }
  );
  return res.data.data;
}

export async function verifyCitizenOtp(
  sessionToken: string,
  otpCode: string
): Promise<AuthTokenResponse> {
  if (!isBackendConfigured()) {
    return demoVerifyCitizenOtp(sessionToken, otpCode);
  }
  const res = await apiClient.post<ApiResponseEnvelope<AuthTokenResponse>>(
    "/v1/auth/otp/verify",
    { sessionToken, otpCode }
  );
  return res.data.data;
}

export async function loginOfficer(
  email: string,
  password: string,
  mfaCode?: string,
  districtCode?: string,
  departmentCode?: string,
  role?: string
): Promise<AuthTokenResponse> {
  if (!isBackendConfigured()) {
    return demoOfficerLogin(email, password, mfaCode);
  }
  const res = await apiClient.post<ApiResponseEnvelope<AuthTokenResponse>>(
    "/v1/auth/officer/login",
    { email, password, mfaCode, districtCode, departmentCode, role }
  );
  return res.data.data;
}
