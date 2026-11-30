import { IssueMasterEntity, MediaRecordEntity, OfficeIndexEntity } from "../../entity/IssueMasterEntity";

export interface IIssueRepository {
  getMediaRecord(trackingId: string): Promise<MediaRecordEntity | null>;
  cacheAiOnMedia(trackingId: string, aiResult: unknown): Promise<void>;
  incrementSemanticSequence(counterPk: string): Promise<number>;
  findNearbyIssuesByGeohash(geohash5: string, deptCode: string): Promise<IssueMasterEntity[]>;
  saveIssueWithCreatorSupport(
    issue: IssueMasterEntity,
    officeIndex: OfficeIndexEntity,
    userId: string
  ): Promise<void>;
  findBySemanticId(semanticIssueId: string): Promise<IssueMasterEntity | null>;
  findIssuesByReporter(userId: string): Promise<IssueMasterEntity[]>;
  findIssuesSupportedByUser(userId: string): Promise<IssueMasterEntity[]>;
  atomicIncrementSupport(semanticIssueId: string, userId: string): Promise<{ supportCount: number; severity: string }>;
  bumpPriorityToCritical(semanticIssueId: string): Promise<void>;
  addCorroboratingEvidence(semanticIssueId: string, evidenceItem: Record<string, unknown>): Promise<number>;
}
