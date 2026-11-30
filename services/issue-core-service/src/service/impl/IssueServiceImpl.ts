import { EventBridgeClient, PutEventsCommand } from "@aws-sdk/client-eventbridge";
import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import * as ngeohash from "ngeohash";
import { DynamoKeys } from "../../contracts/dynamoKeys";
import { ErrorCodeEnum } from "../../contracts/errorCodes";
import { AiPerceptionResult, DepartmentCode } from "../../contracts/types";
import { IssueCreateDto, IssueDto, PreviewRoutingDto, RoutingPreviewResDto } from "../../dto/IssueDto";
import { IssueMasterEntity, OfficeIndexEntity } from "../../entity/IssueMasterEntity";
import { IssueException } from "../../exception/IssueException";
import { AiGatewayClient } from "../../http/AiGatewayClient";
import { GisServiceClient } from "../../http/GisServiceClient";
import { IIssueRepository } from "../../repository/interfaces/IIssueRepository";
import { findNearestActiveDuplicate } from "../helper/DuplicateClusterHelper";
import { SemanticIdHelper } from "../helper/SemanticIdHelper";
import { IIssueService } from "../interfaces/IIssueService";

const BASELINE_HOURS: Record<DepartmentCode, number> = {
  RD: 48,
  WS: 24,
  DS: 6,
  EL: 12,
  SW: 12,
  EN: 72,
};

const DEPT_LABELS: Record<DepartmentCode, string> = {
  RD: "Roads & Bridges Department",
  WS: "Water Supply Department",
  DS: "Drainage & Sewerage Department",
  EL: "Electricity & Streetlights",
  SW: "Solid Waste Management",
  EN: "Encroachment & Safety",
};

export class IssueServiceImpl implements IIssueService {
  private readonly s3 = new S3Client({});
  private readonly eb = new EventBridgeClient({});
  private readonly processedBucket = process.env.PROCESSED_BUCKET || "";
  private readonly eventBusName = process.env.EVENT_BUS_NAME || "jansetu-bus-dev";
  private readonly semanticHelper: SemanticIdHelper;

  constructor(
    private readonly issueRepo: IIssueRepository,
    private readonly aiClient: AiGatewayClient,
    private readonly gisClient: GisServiceClient
  ) {
    this.semanticHelper = new SemanticIdHelper(issueRepo);
  }

  private async signProcessedKey(key?: string): Promise<string> {
    if (!key || !this.processedBucket) return "";
    if (key.startsWith("http")) return key;
    return getSignedUrl(
      this.s3,
      new GetObjectCommand({ Bucket: this.processedBucket, Key: key }),
      { expiresIn: 3600 }
    );
  }

  private async resolveRouting(params: {
    ai: AiPerceptionResult;
    deptCode: DepartmentCode;
    assetHint: string;
    latitude: number;
    longitude: number;
    reportedAddress?: string;
    correlationId: string;
  }) {
    const gis = await this.gisClient.resolveCoordinates(
      {
        latitude: params.latitude,
        longitude: params.longitude,
        departmentCode: params.deptCode,
        aiAssetHint: params.assetHint,
      },
      params.correlationId
    );

    if (gis.territoryMatched && gis.responsibleOffice && gis.district && gis.department && gis.hierarchyType) {
      return {
        resolutionSource: "GIS_EXACT" as const,
        hierarchyType: gis.hierarchyType,
        districtCode: gis.district.code,
        districtName: gis.district.name,
        officeCode: gis.responsibleOffice.officeCode,
        officeId: gis.responsibleOffice.officeId.replace(/^OFFICE#/, ""),
        officeName: gis.responsibleOffice.name,
        departmentName: gis.department.name,
        deptHeadUserId: gis.department.headOfficerId,
        deptHeadName: gis.department.headName || "Department Head",
        officeHeadUserId: gis.responsibleOffice.headOfficerId,
        officeHeadName: gis.responsibleOffice.headName || "Responsible Office Head",
        geohash5: gis.geohash5,
        socialHandles: gis.socialHandles,
      };
    }

    // Outside pilot polygons -> invoke AI Geographic Fallback
    const fb = await this.aiClient.predictFallbackOffice(
      {
        latitude: params.latitude,
        longitude: params.longitude,
        reverseGeocodedAddress: params.reportedAddress,
        departmentCode: params.deptCode,
        departmentName: DEPT_LABELS[params.deptCode],
        infrastructureAssetHint: params.assetHint,
        predictedOfficeType: params.ai.predictedOfficeType,
      },
      params.correlationId
    );

    return {
      resolutionSource: "AI_GEO_FALLBACK" as const,
      hierarchyType: fb.hierarchyType,
      districtCode: fb.districtCode,
      districtName: fb.districtName,
      officeCode: fb.officeCode,
      officeId: fb.officeId.replace(/^OFFICE#/, ""),
      officeName: fb.officeName,
      departmentName: fb.departmentName,
      deptHeadUserId: "off_sunil_desai_ce",
      deptHeadName: "District Department Head",
      officeHeadUserId: "off_sneha_kulkarni_amc",
      officeHeadName: "Local Office Head",
      geohash5: ngeohash.encode(params.latitude, params.longitude, 5),
      socialHandles: ["@JanSetuOfficial"],
    };
  }

  async previewRouting(dto: PreviewRoutingDto, correlationId: string): Promise<RoutingPreviewResDto> {
    const media = await this.issueRepo.getMediaRecord(dto.mediaTrackingId);
    if (!media) {
      throw new IssueException(ErrorCodeEnum.ISSUE_NOT_FOUND, "Media tracking record not found.", 404);
    }
    if (media.status !== "READY") {
      throw new IssueException(
        ErrorCodeEnum.MEDIA_STILL_PROCESSING,
        "Media is still processing keyframes. Retrying automatically...",
        202
      );
    }

    let ai = media.aiCachedPerception;
    if (!ai) {
      ai = await this.aiClient.analyze(
        {
          mediaTrackingId: media.trackingId,
          mediaType: media.mediaType,
          s3Bucket: this.processedBucket,
          keyframeKeys: media.keyframeKeys || (media.processedKey ? [media.processedKey] : []),
          citizenDescription: dto.description,
          reverseGeocodedAddress: dto.reportedAddress,
          latitude: dto.latitude,
          longitude: dto.longitude,
        },
        correlationId
      );
      await this.issueRepo.cacheAiOnMedia(media.trackingId, ai);
    }

    const routed = await this.resolveRouting({
      ai,
      deptCode: ai.departmentCode,
      assetHint: ai.infrastructureAssetHint,
      latitude: dto.latitude,
      longitude: dto.longitude,
      reportedAddress: dto.reportedAddress,
      correlationId,
    });

    const nearby = await this.issueRepo.findNearbyIssuesByGeohash(routed.geohash5, ai.departmentCode);
    const duplicateCandidate = findNearestActiveDuplicate(nearby, dto.latitude, dto.longitude, 30);

    return {
      departmentCode: ai.departmentCode,
      departmentName: routed.departmentName,
      subcategory: ai.subcategory,
      severity: ai.severity,
      infrastructureAssetHint: ai.infrastructureAssetHint,
      predictedOfficeType: ai.predictedOfficeType,
      officeId: routed.officeId,
      officeName: routed.officeName,
      districtName: routed.districtName,
      hierarchyType: routed.hierarchyType,
      resolutionSource: routed.resolutionSource,
      aiRoutingReasoning: ai.aiRoutingReasoning,
      aiEstimatedHours: ai.aiEstimatedHours,
      confidence: ai.confidence,
      duplicateCandidate,
    };
  }

  async reportIssue(dto: IssueCreateDto, userId: string, correlationId: string): Promise<IssueDto> {
    const media = await this.issueRepo.getMediaRecord(dto.mediaTrackingId);
    if (!media) {
      throw new IssueException(ErrorCodeEnum.ISSUE_NOT_FOUND, "Media record not found.", 404);
    }
    if (media.status !== "READY") {
      throw new IssueException(
        ErrorCodeEnum.MEDIA_STILL_PROCESSING,
        "Media processing has not completed yet.",
        202
      );
    }

    let ai = media.aiCachedPerception;
    if (!ai) {
      ai = await this.aiClient.analyze(
        {
          mediaTrackingId: media.trackingId,
          mediaType: media.mediaType,
          s3Bucket: this.processedBucket,
          keyframeKeys: media.keyframeKeys || (media.processedKey ? [media.processedKey] : []),
          citizenDescription: dto.description,
          reverseGeocodedAddress: dto.reportedAddress,
          latitude: dto.latitude,
          longitude: dto.longitude,
        },
        correlationId
      );
      await this.issueRepo.cacheAiOnMedia(media.trackingId, ai);
    }

    // Handle citizen override cleanly (clear incompatible road hints & adjust SLA baseline)
    const effectiveDept: DepartmentCode = dto.citizenCategoryOverride || ai.departmentCode;
    const isOverridden = Boolean(dto.citizenCategoryOverride && dto.citizenCategoryOverride !== ai.departmentCode);
    const effectiveAssetHint =
      isOverridden && effectiveDept !== "RD" ? "MUNICIPAL_GENERAL" : ai.infrastructureAssetHint;
    const estimatedHours = isOverridden ? BASELINE_HOURS[effectiveDept] : ai.aiEstimatedHours;

    const routed = await this.resolveRouting({
      ai,
      deptCode: effectiveDept,
      assetHint: effectiveAssetHint,
      latitude: dto.latitude,
      longitude: dto.longitude,
      reportedAddress: dto.reportedAddress,
      correlationId,
    });

    // 30m Duplicate Check on GSI-2
    if (!dto.forceNewIssue) {
      const nearby = await this.issueRepo.findNearbyIssuesByGeohash(routed.geohash5, effectiveDept);
      const existingIssue = findNearestActiveDuplicate(nearby, dto.latitude, dto.longitude, 30);
      if (existingIssue) {
        throw new IssueException(
          ErrorCodeEnum.DUPLICATE_ISSUE_DETECTED,
          `Similar ${effectiveDept} issue (${existingIssue.semanticIssueId}) already reported ${existingIssue.distanceMeters}m away.`,
          409,
          { duplicateFound: true, duplicateCandidate: existingIssue, existingIssue }
        );
      }
    }

    const semanticIssueId = await this.semanticHelper.generate(
      routed.districtCode,
      routed.officeCode,
      effectiveDept
    );

    const nowEpoch = Math.floor(Date.now() / 1000);
    const nowIso = new Date(nowEpoch * 1000).toISOString();
    const aiDeadlineAt = nowEpoch + estimatedHours * 3600;
    const aiResolutionDeadline = new Date(aiDeadlineAt * 1000).toISOString();

    const issueEntity: IssueMasterEntity = {
      PK: DynamoKeys.issuePk(semanticIssueId),
      SK: DynamoKeys.metaSk(),
      GSI1_PK: DynamoKeys.deptGsi1Pk(effectiveDept, routed.districtCode),
      GSI1_SK: `REPORTED#${nowEpoch}`,
      GSI2_PK: DynamoKeys.geoGsi2Pk(routed.geohash5),
      GSI2_SK: `${effectiveDept}#REPORTED`,
      // Sparse GSI-3: attached on REPORTED/REOPENED ONLY
      GSI3_PK: DynamoKeys.slaGsi3Pk(),
      GSI3_SK: String(aiDeadlineAt),
      semanticIssueId,
      status: "REPORTED",
      deptCode: effectiveDept,
      departmentName: routed.departmentName,
      subcategory: isOverridden ? `${effectiveDept} Citizen Categorized` : ai.subcategory,
      severity: ai.severity,
      aiConfidenceScore: ai.confidence,
      aiEstimatedHours: estimatedHours,
      aiDeadlineAt,
      aiResolutionDeadline,
      aiRoutingReasoning: ai.aiRoutingReasoning,
      hierarchyType: routed.hierarchyType,
      districtCode: routed.districtCode,
      districtName: routed.districtName,
      officeCode: routed.officeCode,
      officeId: routed.officeId,
      officeName: routed.officeName,
      deptHeadUserId: routed.deptHeadUserId,
      deptHeadName: routed.deptHeadName,
      officeHeadUserId: routed.officeHeadUserId,
      officeHeadName: routed.officeHeadName,
      resolutionSource: routed.resolutionSource,
      latitude: dto.latitude,
      longitude: dto.longitude,
      geohash5: routed.geohash5,
      reportedAddress: dto.reportedAddress || `${routed.officeName}, ${routed.districtName}`,
      description: dto.description || "",
      createdByUserId: userId,
      supportCount: 1,
      evidenceCount: 1,
      viewedAt: null,
      mediaType: media.mediaType,
      processedKey: media.processedKey || "",
      thumbnailKey: media.thumbnailKey || media.processedKey || "",
      socialHandles: routed.socialHandles,
      timeline: [{ status: "REPORTED", actor: "Verified Citizen", timestamp: nowIso }],
      createdAt: nowIso,
    };

    const officeIndex: OfficeIndexEntity = {
      PK: DynamoKeys.issuePk(semanticIssueId),
      SK: DynamoKeys.officeIndexSk(),
      GSI1_PK: DynamoKeys.officeGsi1Pk(routed.officeId),
      GSI1_SK: `${effectiveDept}#REPORTED#${nowEpoch}`,
      semanticIssueId,
      deptCode: effectiveDept,
      status: "REPORTED",
      officeId: routed.officeId,
      severity: ai.severity,
      createdAt: nowIso,
    };

    await this.issueRepo.saveIssueWithCreatorSupport(issueEntity, officeIndex, userId);

    // Emit issue.reported to EventBridge (routed cleanly to SQS NotificationQueue)
    await this.eb.send(
      new PutEventsCommand({
        Entries: [
          {
            EventBusName: this.eventBusName,
            Source: "jansetu.issue-core",
            DetailType: "issue.reported",
            Detail: JSON.stringify({
              semanticIssueId,
              deptCode: effectiveDept,
              departmentName: routed.departmentName,
              officeId: routed.officeId,
              officeName: routed.officeName,
              deptHeadUserId: routed.deptHeadUserId,
              officeHeadUserId: routed.officeHeadUserId,
              aiEstimatedHours: estimatedHours,
              aiDeadlineAt,
              latitude: dto.latitude,
              longitude: dto.longitude,
              reportedAddress: issueEntity.reportedAddress,
            }),
          },
        ],
      })
    );

    return this.toIssueDto(issueEntity);
  }

  async getIssueBySemanticId(semanticIssueId: string): Promise<IssueDto> {
    const entity = await this.issueRepo.findBySemanticId(semanticIssueId);
    if (!entity) {
      throw new IssueException(ErrorCodeEnum.ISSUE_NOT_FOUND, `Issue ${semanticIssueId} not found.`, 404);
    }
    return this.toIssueDto(entity);
  }

  async addSupport(semanticIssueId: string, userId: string) {
    const { supportCount, severity } = await this.issueRepo.atomicIncrementSupport(semanticIssueId, userId);
    let bumped = false;
    if (supportCount >= 50 && severity !== "CRITICAL") {
      await this.issueRepo.bumpPriorityToCritical(semanticIssueId);
      bumped = true;
    }
    return {
      semanticIssueId,
      updatedSupportCount: supportCount,
      isPriorityBumped: bumped || severity === "CRITICAL",
    };
  }

  async addEvidence(
    semanticIssueId: string,
    mediaTrackingId: string,
    caption: string,
    userId: string
  ) {
    const issue = await this.issueRepo.findBySemanticId(semanticIssueId);
    if (!issue) {
      throw new IssueException(ErrorCodeEnum.ISSUE_NOT_FOUND, `Issue ${semanticIssueId} not found.`, 404);
    }
    const media = await this.issueRepo.getMediaRecord(mediaTrackingId);
    if (!media || media.status !== "READY") {
      throw new IssueException(
        ErrorCodeEnum.MEDIA_STILL_PROCESSING,
        "Evidence media is missing or still processing.",
        400
      );
    }
    // Photo-only civic relevance check (no area/officer/GIS routing)
    await this.aiClient.analyze(
      {
        mediaTrackingId,
        mediaType: media.mediaType,
        s3Bucket: this.processedBucket,
        keyframeKeys: media.keyframeKeys || (media.processedKey ? [media.processedKey] : []),
        citizenDescription: caption || "Civic issue evidence photo",
        latitude: issue.latitude,
        longitude: issue.longitude,
      },
      `ev-${Date.now()}`
    );
    const evidenceCount = await this.issueRepo.addCorroboratingEvidence(semanticIssueId, {
      mediaTrackingId,
      mediaType: media.mediaType,
      processedKey: media.processedKey,
      thumbnailKey: media.thumbnailKey,
      caption,
      uploadedBy: userId,
      createdAt: new Date().toISOString(),
    });
    return { semanticIssueId, evidenceCount, supportCount: issue.supportCount };
  }

  async getMyIssues(userId: string): Promise<IssueDto[]> {
    const [reported, supported] = await Promise.all([
      this.issueRepo.findIssuesByReporter(userId),
      this.issueRepo.findIssuesSupportedByUser(userId),
    ]);
    const reportedIds = new Set(reported.map((e) => e.semanticIssueId));
    const supportedIds = new Set(supported.map((e) => e.semanticIssueId));

    const combined = new Map<string, IssueMasterEntity>();
    for (const item of [...reported, ...supported]) {
      combined.set(item.semanticIssueId, item);
    }

    const sorted = Array.from(combined.values()).sort((a, b) =>
      (b.createdAt || "").localeCompare(a.createdAt || "")
    );

    return Promise.all(
      sorted.map(async (e) => {
        const dto = await this.toIssueDto(e);
        return {
          ...dto,
          isReportedByMe: reportedIds.has(e.semanticIssueId),
          hasCurrentUserSupported: supportedIds.has(e.semanticIssueId),
        };
      })
    );
  }

  async verifyCivicPhoto(
    mediaTrackingId: string,
    correlationId: string
  ): Promise<{ isCivicIssue: boolean; confidence: number }> {
    const media = await this.issueRepo.getMediaRecord(mediaTrackingId);
    if (!media || media.status !== "READY") {
      throw new IssueException(
        ErrorCodeEnum.MEDIA_STILL_PROCESSING,
        "Photo is still processing or missing.",
        400
      );
    }
    const ai = await this.aiClient.analyze(
      {
        mediaTrackingId,
        mediaType: media.mediaType,
        s3Bucket: this.processedBucket,
        keyframeKeys: media.keyframeKeys || (media.processedKey ? [media.processedKey] : []),
        citizenDescription: "Verify outdoor civic issue or repair photo",
        latitude: 19.076,
        longitude: 72.8777,
      },
      correlationId
    );
    return {
      isCivicIssue: Boolean(ai.confidence > 0),
      confidence: Number(ai.confidence ?? 0.9),
    };
  }

  private async toIssueDto(entity: IssueMasterEntity): Promise<IssueDto> {
    const [mediaUrl, thumbUrl, afterUrl, afterThumb] = await Promise.all([
      this.signProcessedKey(entity.processedKey),
      this.signProcessedKey(entity.thumbnailKey),
      this.signProcessedKey(entity.afterProcessedKey),
      this.signProcessedKey(entity.afterThumbnailKey),
    ]);

    return {
      semanticIssueId: entity.semanticIssueId,
      status: entity.status,
      categoryCode: entity.deptCode,
      category: entity.departmentName,
      subcategory: entity.subcategory,
      severity: entity.severity,
      description: entity.description,
      reportedAddress: entity.reportedAddress,
      latitude: entity.latitude,
      longitude: entity.longitude,
      aiConfidenceScore: entity.aiConfidenceScore,
      aiEstimatedHours: entity.aiEstimatedHours,
      aiResolutionDeadline: entity.aiResolutionDeadline,
      aiRoutingReasoning: entity.aiRoutingReasoning,
      hierarchyType: entity.hierarchyType,
      districtName: entity.districtName,
      responsibleOffice: entity.officeName,
      officeId: entity.officeId,
      resolutionSource: entity.resolutionSource,
      supportCount: entity.supportCount,
      evidenceCount: entity.evidenceCount,
      media: { mediaType: entity.mediaType, mediaUrl, thumbnailUrl: thumbUrl },
      beforeMedia: { type: entity.mediaType, url: mediaUrl, thumbnail: thumbUrl },
      ...(afterUrl
        ? {
            afterMedia: {
              type: entity.afterMediaType || "IMAGE",
              url: afterUrl,
              thumbnail: afterThumb,
              submittedBy: entity.afterSubmittedBy,
              submittedAt: entity.afterSubmittedAt,
              geofenceDistanceMeters: entity.afterGeofenceMeters,
            },
          }
        : {}),
      socialMediaPostUrl: entity.socialMediaPostUrl,
      notificationsDispatchedTo: [entity.deptHeadName, entity.officeHeadName],
      timeline: entity.timeline || [],
      createdAt: entity.createdAt,
    };
  }
}
