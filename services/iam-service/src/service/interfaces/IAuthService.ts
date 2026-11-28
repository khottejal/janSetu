import { AuthTokenDto, OfficerAuthDto, OtpSessionDto, UserClaimsDto } from "../../dto/UserClaimsDto";

export interface IAuthService {
  sendCitizenOtp(phoneNumber: string, locale: string): Promise<OtpSessionDto>;
  verifyCitizenOtp(sessionToken: string, otpCode: string): Promise<AuthTokenDto>;
  loginOfficer(email: string, password: string, mfaCode?: string): Promise<OfficerAuthDto>;
  authorizeRequest(jwtToken: string, rawPath: string, method: string): Promise<UserClaimsDto>;
}
