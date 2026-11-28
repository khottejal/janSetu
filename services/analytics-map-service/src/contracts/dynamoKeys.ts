export const DynamoKeys = {
  issuePk: (semanticId: string) => `ISSUE#${semanticId}`,
  metaSk: () => "METADATA",
  officeIndexSk: () => "OFFICE_INDEX",
  redFlagSk: () => "RED_FLAG",
  supportSk: (userId: string) => `SUPPORT#${userId}`,
  voteSk: (userId: string) => `VOTE#${userId}`,
  evidenceSk: (epochSec: number, trackingId: string) => `EVIDENCE#${epochSec}#${trackingId}`,
  socialSk: (epochSec: number) => `SOCIAL#${epochSec}`,
  userPk: (cognitoSub: string) => `USER#${cognitoSub}`,
  userProfileSk: () => "PROFILE",
  otpPk: (sessionToken: string) => `OTP#${sessionToken}`,
  deptGsi1Pk: (deptCode: string, districtCode: string) => `DEPT#${deptCode}#${districtCode}`,
  // CRITICAL: officeId NEVER carries an OFFICE# prefix (e.g. pass "MUM_KW", not "OFFICE#MUM_KW")
  officeGsi1Pk: (officeId: string) => `OFFICE#${officeId}`,
  fraudQueueGsi1Pk: () => "ADMIN#FRAUD_QUEUE",
  geoGsi2Pk: (geohash5: string) => `GEO#${geohash5}`,
  // Sparse GSI-3: attach ONLY when status is REPORTED or REOPENED
  slaGsi3Pk: () => "SLA#PENDING",
  counterPk: (dist: string, office: string, dept: string, year: number) =>
    `COUNTER#${dist}-${office}-${dept}-${year}`,
  counterSk: () => "SEQ",
  mediaPk: (trackingId: string) => `MEDIA#${trackingId}`,
  mediaMetaSk: () => "META",
  phashCachePk: (phash: string) => `CACHE#PHASH#${phash}`,
  phashCacheSk: () => "RESULT",
  globalConfigPk: () => "CONFIG#GLOBAL",
  socialKillSwitchSk: () => "SOCIAL_KILL_SWITCH",
};
