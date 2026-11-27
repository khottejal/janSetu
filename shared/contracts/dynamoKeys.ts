export const DynamoKeys = {
  issuePk: (semanticId: string) => `ISSUE#${semanticId}`,
  metaSk: () => "METADATA",
  officeIndexSk: () => "OFFICE_INDEX",
  redFlagSk: () => "RED_FLAG",
  deptGsi1Pk: (deptCode: string, districtCode: string) => `DEPT#${deptCode}#${districtCode}`,
  officeGsi1Pk: (officeId: string) => `OFFICE#${officeId}`, // officeId NEVER carries OFFICE# prefix
  fraudQueueGsi1Pk: () => "ADMIN#FRAUD_QUEUE",
  geoGsi2Pk: (geohash5: string) => `GEO#${geohash5}`,
  slaGsi3Pk: () => "SLA#PENDING", // Sparse: attach ONLY on REPORTED or REOPENED
  counterPk: (dist: string, office: string, dept: string, year: number) =>
    `COUNTER#${dist}-${office}-${dept}-${year}`,
  mediaPk: (trackingId: string) => `MEDIA#${trackingId}`,
  phashCachePk: (phash: string) => `CACHE#PHASH#${phash}`,
  globalConfigPk: () => "CONFIG#GLOBAL",
};
