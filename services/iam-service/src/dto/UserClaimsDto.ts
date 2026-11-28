import { UserClaimsDto } from "../contracts/types";

export type { UserClaimsDto };

export interface OtpSessionDto {
  sessionToken: string;
  expiresInSeconds: number;
  resendAvailableInSeconds: number;
  demoMode?: boolean;
  demoOtpHint?: string;
}

export interface AuthTokenDto {
  accessToken: string;
  idToken: string;
  refreshToken: string;
  expiresIn: number;
  user: {
    userId: string;
    role: "CITIZEN";
    reputationScore: number;
  };
}

export interface OfficerAuthDto {
  accessToken: string;
  idToken: string;
  refreshToken: string;
  expiresIn: number;
  officer: {
    officerId: string;
    name: string;
    designation: string;
    role: string;
    departmentCode: string;
    officeId: string;
    jurisdictionType: "URBAN" | "RURAL" | "ALL";
    districtCode: string;
  };
}
