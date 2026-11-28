export interface UserProfileEntity {
  PK: string; // USER#<cognito_sub>
  SK: "PROFILE";
  GSI1_PK?: string;
  GSI1_SK?: string;
  role: string;
  phoneHash?: string;
  reputationScore?: number;
  email?: string;
  officerId?: string;
  name?: string;
  designation?: string;
  deptCode?: string;
  officeId?: string; // clean value without OFFICE# prefix
  districtCode?: string;
  locale?: string;
  updatedAt: string;
}

export interface OtpSessionEntity {
  PK: string; // OTP#<sessionToken>
  SK: "META";
  phoneNumber: string;
  otpHash: string;
  locale: string;
  expiresAt: number; // DynamoDB TTL epoch seconds
}
