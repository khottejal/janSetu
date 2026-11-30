import type SuperclusterType from "supercluster";

const importSupercluster = new Function('return import("supercluster")') as () => Promise<{
  default: typeof SuperclusterType;
}>;
import { DepartmentCode } from "../../contracts/types";
import {
  DepartmentTableRowDto,
  HeatmapPointDto,
  RecentEscalationDto,
  RepresentativeScoreDto,
} from "../../dto/ScoreboardDto";
import { MapPinDto } from "../../dto/MapPinDto";
import { IssuePinEntity } from "../../entity/IssuePinEntity";
import {
  GeoJsonFeature,
  GeoJsonMapRes,
  PublicPinProperties,
} from "../../pojo/res/GeoJsonMapRes";
import { ScoreboardRes } from "../../pojo/res/ScoreboardRes";
import { IAnalyticsRepo } from "../../repository/interfaces/IAnalyticsRepo";
import { IMapService } from "../interfaces/IMapService";

const DEPT_NAMES: Record<DepartmentCode, string> = {
  RD: "Roads & Bridges",
  WS: "Water Supply",
  DS: "Drainage & Sewerage",
  EL: "Street Lighting & Power",
  SW: "Solid Waste Management",
  EN: "Encroachment & Safety",
};

const DISTRICT_DISPLAY: Record<string, string> = {
  MUM: "Mumbai Urban (BMC)",
  SAT: "Satara Rural (Zilla Parishad)",
  ALL: "Maharashtra Civic Grid",
};

const PILOT_REPRESENTATIVES: Record<string, RepresentativeScoreDto[]> = {
  SAT: [
    {
      id: "rep_phaltan",
      name: "Phaltan MLA / Barad Gram Sarpanch",
      roleTitle: "MLA & Gram Panchayat",
      constituency: "Phaltan Block • Satara ZP",
      hierarchyType: "RURAL",
      resolutionRatePercent: 80,
      slaCompliancePercent: 82,
      tier4AlertCount: 0,
      handle: "@MLAPhaltan",
    },
  ],
  MUM: [
    {
      id: "rep_kw",
      name: "Andheri West MLA & Ward K-West Committee",
      roleTitle: "Ward K-West Corporator & MLA",
      constituency: "Andheri West (Ward K-West)",
      hierarchyType: "URBAN",
      resolutionRatePercent: 87,
      slaCompliancePercent: 89,
      tier4AlertCount: 0,
      handle: "@CorpWardKW",
    },
    {
      id: "rep_l",
      name: "Kurla MLA & Ward L Committee",
      roleTitle: "Ward L Corporator & MLA",
      constituency: "Kurla West (Ward L)",
      hierarchyType: "URBAN",
      resolutionRatePercent: 76,
      slaCompliancePercent: 74,
      tier4AlertCount: 0,
      handle: "@CorpWardL",
    },
    {
      id: "rep_weh",
      name: "Mumbai North Central Corridor",
      roleTitle: "MP & NHAI Oversight",
      constituency: "WEH / NH-48 Stretch",
      hierarchyType: "URBAN",
      resolutionRatePercent: 85,
      slaCompliancePercent: 86,
      tier4AlertCount: 0,
      handle: "@NHAISocialmedia",
    },
  ],
};

export class SuperclusterMapServiceImpl implements IMapService {
  constructor(private readonly analyticsRepo: IAnalyticsRepo) {}

  async getActiveMapPins(
    bbox: [number, number, number, number],
    zoom: number,
    categoryFilter?: string
  ): Promise<GeoJsonMapRes> {
    const [minLng, minLat, maxLng, maxLat] = bbox;
    const entities = await this.analyticsRepo.findIssuesInBoundingBox(
      minLat,
      maxLat,
      minLng,
      maxLng,
      categoryFilter
    );

    // FR-5.5 Strict Rule: CLOSED & DISCARDED issues MUST NEVER appear on active map
    const activeEntities = entities.filter(
      (e) => e.status !== "CLOSED" && e.status !== "DISCARDED"
    );

    const activeDtos = await Promise.all(activeEntities.map((e) => this.toMapPinDto(e)));

    const pointFeatures: Array<SuperclusterType.PointFeature<PublicPinProperties>> = activeDtos.map(
      (pin) => ({
        type: "Feature",
        geometry: {
          type: "Point",
          coordinates: [pin.longitude, pin.latitude],
        },
        properties: {
          cluster: false,
          semanticIssueId: pin.semanticIssueId,
          status: pin.status,
          departmentCode: pin.departmentCode,
          categoryCode: pin.categoryCode,
          category: pin.category,
          subcategory: pin.subcategory,
          severity: pin.severity,
          reportedAddress: pin.reportedAddress,
          responsibleOffice: pin.responsibleOffice,
          officeName: pin.officeName,
          hierarchyType: pin.hierarchyType,
          supportCount: pin.supportCount,
          evidenceCount: pin.evidenceCount,
          aiEstimatedHours: pin.aiEstimatedHours,
          aiResolutionDeadline: pin.aiResolutionDeadline,
          createdAt: pin.createdAt,
          thumbnailUrl: pin.thumbnailUrl,
          redFlagBadge: pin.redFlagBadge,
          flashingRed: pin.flashingRed,
          socialMediaPostUrl: pin.socialMediaPostUrl,
        },
      })
    );

    // Cluster cleanly at regional zoom (< 14) while emitting full individual active points at zoom >= 14
    const { default: Supercluster } = await importSupercluster();
    const clusterIndex = new Supercluster<PublicPinProperties>({
      radius: 40,
      maxZoom: 13,
    });
    clusterIndex.load(pointFeatures);

    const safeZoom = Math.max(0, Math.min(20, Math.round(zoom)));
    const features = clusterIndex.getClusters(bbox, safeZoom) as unknown as GeoJsonFeature[];

    return {
      type: "FeatureCollection",
      bbox,
      zoom: safeZoom,
      totalFeatures: features.length,
      features,
    };
  }

  async getPublicScoreboard(districtCode = "MUM"): Promise<ScoreboardRes> {
    const normalizedDistrict = (districtCode || "MUM").toUpperCase();
    const allItems = await this.analyticsRepo.findAllIssuesForScoreboard(normalizedDistrict);
    const deptCodes: DepartmentCode[] = ["RD", "WS", "DS", "EL", "SW", "EN"];

    type DeptAcc = {
      departmentCode: DepartmentCode;
      departmentName: string;
      activeCount: number;
      closedCount: number;
      withinSla: number;
      evaluatedSla: number;
      votesYes: number;
      votesTotal: number;
      totalResolutionHours: number;
      resolvedSamples: number;
      overdueOrTweetedCount: number;
    };

    const byDept = new Map<DepartmentCode, DeptAcc>();
    for (const code of deptCodes) {
      byDept.set(code, {
        departmentCode: code,
        departmentName: DEPT_NAMES[code],
        activeCount: 0,
        closedCount: 0,
        withinSla: 0,
        evaluatedSla: 0,
        votesYes: 0,
        votesTotal: 0,
        totalResolutionHours: 0,
        resolvedSamples: 0,
        overdueOrTweetedCount: 0,
      });
    }

    const nowEpoch = Math.floor(Date.now() / 1000);
    let activeUnresolved = 0;
    let citizenVerifiedClosed = 0;
    let totalWithinSla = 0;
    let totalEvaluated = 0;
    let activeTier4Escalations = 0;

    const heatmapPoints: HeatmapPointDto[] = [];
    const recentEscalations: RecentEscalationDto[] = [];

    for (const item of allItems) {
      if (item.status === "DISCARDED") continue;

      const acc = byDept.get(item.deptCode);
      const yes = Number(item.citizenVotesYes || 0);
      const no = Number(item.citizenVotesNo || 0);
      const totalVotes = yes + no;

      if (acc) {
        acc.votesYes += yes;
        acc.votesTotal += totalVotes;
      }

      if (item.status === "CLOSED") {
        citizenVerifiedClosed += 1;
        totalEvaluated += 1;
        const createdMs = Date.parse(item.createdAt || "") || Date.now();
        const resolvedMs = Date.parse(item.resolvedAt || "") || createdMs;
        const fixHours = Math.max(1, (resolvedMs - createdMs) / 3_600_000);
        const within = !item.aiDeadlineAt || Math.floor(resolvedMs / 1000) <= item.aiDeadlineAt;

        if (within) totalWithinSla += 1;
        if (acc) {
          acc.closedCount += 1;
          acc.evaluatedSla += 1;
          if (within) acc.withinSla += 1;
          acc.totalResolutionHours += fixHours;
          acc.resolvedSamples += 1;
        }
      } else {
        activeUnresolved += 1;
        if (acc) acc.activeCount += 1;

        const isOverdue = Boolean(item.aiDeadlineAt && nowEpoch > item.aiDeadlineAt);
        const hasTweet = Boolean(item.socialMediaPostUrl);
        if (isOverdue || hasTweet) {
          totalEvaluated += 1;
          if (acc) {
            acc.evaluatedSla += 1;
            acc.overdueOrTweetedCount += 1;
          }
        }
        if (hasTweet) {
          activeTier4Escalations += 1;
          const createdEpoch = Math.floor((Date.parse(item.createdAt || "") || Date.now()) / 1000);
          recentEscalations.push({
            semanticIssueId: item.semanticIssueId,
            departmentName: item.departmentName || DEPT_NAMES[item.deptCode] || item.deptCode,
            location: item.reportedAddress || item.officeName || item.districtCode,
            hoursPending: Math.max(1, Math.round((nowEpoch - createdEpoch) / 3600)),
            aiHours: item.aiEstimatedHours || 48,
            tweetUrl: item.socialMediaPostUrl!,
            handlesTagged: item.socialHandles || ["@JanSetuOfficial"],
            timestamp: item.createdAt,
            text: `CIVIC ACCOUNTABILITY ALERT: ${item.subcategory || item.deptCode} (${item.semanticIssueId}) at ${item.reportedAddress || item.officeName || "local ward"}.`,
          });
        }

        const intensity =
          item.severity === "CRITICAL" ? 1.0 : item.severity === "HIGH" ? 0.8 : 0.55;
        heatmapPoints.push({
          lat: item.latitude,
          lng: item.longitude,
          intensity,
          label: item.reportedAddress || item.semanticIssueId,
        });
      }
    }

    const departmentTable: DepartmentTableRowDto[] = deptCodes.map((code) => {
      const a = byDept.get(code)!;
      const slaPct =
        a.evaluatedSla > 0 ? Math.round((a.withinSla / a.evaluatedSla) * 1000) / 10 : 100;
      const votePct =
        a.votesTotal > 0 ? Math.round((a.votesYes / a.votesTotal) * 1000) / 10 : 100;
      const avgHrs =
        a.resolvedSamples > 0
          ? Math.round((a.totalResolutionHours / a.resolvedSamples) * 10) / 10
          : 0;

      return {
        departmentCode: a.departmentCode,
        departmentName: a.departmentName,
        activeCount: a.activeCount,
        slaCompliancePercent: slaPct,
        citizenApprovalPercent: votePct,
        avgResolutionHours: avgHrs,
        overdueOrTweetedCount: a.overdueOrTweetedCount,
      };
    });

    const overallSla =
      totalEvaluated > 0 ? Math.round((totalWithinSla / totalEvaluated) * 1000) / 10 : 100;

    const reps = (PILOT_REPRESENTATIVES[normalizedDistrict] || PILOT_REPRESENTATIVES.MUM).map(
      (r) => ({ ...r, tier4AlertCount: activeTier4Escalations })
    );

    return {
      districtCode: normalizedDistrict,
      districtName: DISTRICT_DISPLAY[normalizedDistrict] || normalizedDistrict,
      lastUpdatedAt: new Date().toISOString(),
      kpis: {
        activeUnresolved,
        citizenVerifiedClosed,
        aiSlaCompliancePercent: overallSla,
        activeTier4Escalations,
      },
      departmentTable,
      heatmapPoints,
      representatives: reps,
      recentEscalations,
    };
  }

  private async toMapPinDto(entity: IssuePinEntity): Promise<MapPinDto> {
    const signedThumb = await this.analyticsRepo.signThumbnailKey(
      entity.thumbnailKey,
      entity.thumbnailUrl
    );
    const estHours = entity.aiEstimatedHours || 48;
    const deadlineIso =
      entity.aiResolutionDeadline ||
      (entity.aiDeadlineAt
        ? new Date(entity.aiDeadlineAt * 1000).toISOString()
        : new Date(Date.now() + estHours * 3600 * 1000).toISOString());

    return {
      semanticIssueId: entity.semanticIssueId,
      status: entity.status,
      departmentCode: entity.deptCode,
      categoryCode: entity.deptCode,
      category: entity.departmentName || DEPT_NAMES[entity.deptCode] || entity.deptCode,
      subcategory: entity.subcategory || entity.deptCode,
      severity: entity.severity || "MEDIUM",
      latitude: entity.latitude,
      longitude: entity.longitude,
      reportedAddress: entity.reportedAddress || entity.officeName || "Verified Site Pin",
      responsibleOffice: entity.officeName || "Local Civic Office",
      officeName: entity.officeName || "Local Civic Office",
      hierarchyType: entity.hierarchyType || (entity.districtCode === "SAT" ? "RURAL" : "URBAN"),
      supportCount: entity.supportCount || 1,
      evidenceCount: entity.evidenceCount || 1,
      aiEstimatedHours: estHours,
      aiResolutionDeadline: deadlineIso,
      createdAt: entity.createdAt,
      thumbnailUrl: signedThumb,
      redFlagBadge: entity.status === "RED_FLAGGED",
      flashingRed: entity.status === "REOPENED",
      socialMediaPostUrl: entity.socialMediaPostUrl ?? null,
    };
  }
}
