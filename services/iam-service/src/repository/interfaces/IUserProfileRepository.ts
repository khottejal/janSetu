import { OtpSessionEntity, UserProfileEntity } from "../../entity/UserProfileEntity";

export interface IUserProfileRepository {
  saveOtpSession(session: OtpSessionEntity): Promise<void>;
  getOtpSession(sessionToken: string): Promise<OtpSessionEntity | null>;
  deleteOtpSession(sessionToken: string): Promise<void>;
  upsertCitizenProfile(userUuid: string, phoneHash: string, locale: string): Promise<UserProfileEntity>;
  findUserById(userUuid: string): Promise<UserProfileEntity | null>;
  saveOfficerProfile(profile: UserProfileEntity): Promise<void>;
  listOfficersByRole(role: string, districtCode?: string, deptCode?: string): Promise<UserProfileEntity[]>;
  adjustReputationScore(userUuid: string, delta: number): Promise<number>;
}
