import test from "node:test";
import assert from "node:assert/strict";
import { APIGatewayProxyEventV2 } from "aws-lambda";
import { createPublicMapHandler } from "../controller/publicMapController";
import { IssuePinEntity } from "../entity/IssuePinEntity";
import { IAnalyticsRepo } from "../repository/interfaces/IAnalyticsRepo";
import { SuperclusterMapServiceImpl } from "../service/impl/SuperclusterMapServiceImpl";

class MockAnalyticsRepo implements IAnalyticsRepo {
  private readonly items: IssuePinEntity[] = [
    {
      PK: "ISSUE#MUM-KW-RD-2026-0001",
      SK: "METADATA",
      semanticIssueId: "MUM-KW-RD-2026-0001",
      deptCode: "RD",
      departmentName: "Roads & Bridges Department",
      subcategory: "Deep Pothole",
      status: "REPORTED",
      severity: "HIGH",
      latitude: 19.1198,
      longitude: 72.8465,
      districtCode: "MUM",
      officeId: "MUM_KW",
      officeName: "Ward K-West Municipal Office",
      reportedAddress: "MG Road, Andheri West",
      supportCount: 5,
      evidenceCount: 2,
      aiEstimatedHours: 48,
      thumbnailKey: "images/med_1.webp",
      createdAt: new Date(Date.now() - 3600_000).toISOString(),
    },
    {
      PK: "ISSUE#MUM-KW-DS-2026-0002",
      SK: "METADATA",
      semanticIssueId: "MUM-KW-DS-2026-0002",
      deptCode: "DS",
      subcategory: "Open Manhole",
      status: "REOPENED",
      severity: "CRITICAL",
      latitude: 19.1181,
      longitude: 72.8453,
      districtCode: "MUM",
      officeId: "MUM_KW",
      officeName: "Ward K-West Municipal Office",
      supportCount: 12,
      evidenceCount: 3,
      aiEstimatedHours: 4,
      aiDeadlineAt: Math.floor(Date.now() / 1000) - 7200,
      socialMediaPostUrl: "https://x.com/JanSetuOfficial/status/12345",
      createdAt: new Date(Date.now() - 36000_000).toISOString(),
    },
    {
      PK: "ISSUE#MUM-L-WS-2026-0003",
      SK: "METADATA",
      semanticIssueId: "MUM-L-WS-2026-0003",
      deptCode: "WS",
      subcategory: "Suspected Fake",
      status: "RED_FLAGGED",
      severity: "HIGH",
      latitude: 19.0865,
      longitude: 72.8891,
      districtCode: "MUM",
      officeId: "MUM_L",
      officeName: "Ward L Municipal Office",
      supportCount: 1,
      evidenceCount: 1,
      aiEstimatedHours: 24,
      createdAt: new Date().toISOString(),
    },
    {
      PK: "ISSUE#MUM-KW-RD-2026-0004",
      SK: "METADATA",
      semanticIssueId: "MUM-KW-RD-2026-0004",
      deptCode: "RD",
      subcategory: "Repaired Crater",
      status: "CLOSED",
      severity: "HIGH",
      latitude: 19.1205,
      longitude: 72.8470,
      districtCode: "MUM",
      officeId: "MUM_KW",
      citizenVotesYes: 8,
      citizenVotesNo: 1,
      resolvedAt: new Date().toISOString(),
      createdAt: new Date(Date.now() - 10 * 3600_000).toISOString(),
    },
    {
      PK: "ISSUE#MUM-KW-SW-2026-0005",
      SK: "METADATA",
      semanticIssueId: "MUM-KW-SW-2026-0005",
      deptCode: "SW",
      subcategory: "Spam Photo",
      status: "DISCARDED",
      severity: "LOW",
      latitude: 19.1210,
      longitude: 72.8475,
      districtCode: "MUM",
      officeId: "MUM_KW",
      createdAt: new Date().toISOString(),
    },
  ];

  async findIssuesInBoundingBox(
    _minLat: number,
    _maxLat: number,
    _minLng: number,
    _maxLng: number,
    categoryFilter?: string
  ): Promise<IssuePinEntity[]> {
    return categoryFilter ? this.items.filter((i) => i.deptCode === categoryFilter) : this.items;
  }

  async findAllIssuesForScoreboard(): Promise<IssuePinEntity[]> {
    return this.items;
  }

  async signThumbnailKey(key?: string): Promise<string> {
    return key ? `https://signed.example.com/${key}` : "";
  }
}

function makeEvent(path: string, qs: Record<string, string> = {}): APIGatewayProxyEventV2 {
  return {
    version: "2.0",
    routeKey: `GET ${path}`,
    rawPath: path,
    rawQueryString: "",
    headers: { "x-correlation-id": "corr-test-001" },
    queryStringParameters: qs,
    requestContext: {
      accountId: "123",
      apiId: "api",
      domainName: "localhost",
      domainPrefix: "api",
      http: { method: "GET", path, protocol: "HTTP/1.1", sourceIp: "127.0.0.1", userAgent: "node" },
      requestId: "req-1",
      routeKey: `GET ${path}`,
      stage: "$default",
      time: "",
      timeEpoch: Date.now(),
    },
    isBase64Encoded: false,
  };
}

test("GET /v1/public/map/pins excludes CLOSED/DISCARDED, includes Cache-Control, and exposes D:\\jansetu fields", async () => {
  const handler = createPublicMapHandler(new SuperclusterMapServiceImpl(new MockAnalyticsRepo()));
  const res = (await handler(
    makeEvent("/v1/public/map/pins", {
      minLat: "18.8",
      maxLat: "19.3",
      minLng: "72.7",
      maxLng: "73.0",
      zoom: "14",
      category: "ALL",
    })
  )) as { statusCode: number; headers: Record<string, string>; body: string };

  assert.equal(res.statusCode, 200);
  assert.equal(res.headers["Cache-Control"], "public, max-age=15");

  const payload = JSON.parse(res.body);
  assert.equal(payload.success, true);
  assert.equal(payload.metadata.correlationId, "corr-test-001");
  assert.equal(payload.data.type, "FeatureCollection");

  const ids = payload.data.features.map((f: any) => f.properties.semanticIssueId);
  assert.deepEqual(ids.sort(), [
    "MUM-KW-DS-2026-0002",
    "MUM-KW-RD-2026-0001",
    "MUM-L-WS-2026-0003",
  ]);

  const reopened = payload.data.features.find(
    (f: any) => f.properties.semanticIssueId === "MUM-KW-DS-2026-0002"
  );
  assert.equal(reopened.properties.flashingRed, true);
  assert.equal(reopened.properties.departmentCode, "DS");

  const flagged = payload.data.features.find(
    (f: any) => f.properties.semanticIssueId === "MUM-L-WS-2026-0003"
  );
  assert.equal(flagged.properties.redFlagBadge, true);
});

test("GET /v1/public/map/pins returns supercluster clusters cleanly at zoom 10 and zoom 6", async () => {
  const handler = createPublicMapHandler(new SuperclusterMapServiceImpl(new MockAnalyticsRepo()));

  // At zoom 10, two nearby Andheri pins cluster (point_count=2) while Kurla (~5.8km away) stays distinct
  const zoom10 = (await handler(
    makeEvent("/v1/public/map/pins", {
      minLat: "18.8",
      maxLat: "19.3",
      minLng: "72.7",
      maxLng: "73.0",
      zoom: "10",
    })
  )) as { statusCode: number; body: string };

  assert.equal(zoom10.statusCode, 200);
  const p10 = JSON.parse(zoom10.body);
  assert.equal(p10.data.features.length, 2);
  const cluster10 = p10.data.features.find((f: any) => f.properties.cluster === true);
  assert.ok(cluster10);
  assert.equal(cluster10.properties.point_count, 2);

  // At zoom 6, all 3 active Mumbai pins merge into a single cluster node
  const zoom6 = (await handler(
    makeEvent("/v1/public/map/pins", {
      minLat: "18.8",
      maxLat: "19.3",
      minLng: "72.7",
      maxLng: "73.0",
      zoom: "6",
    })
  )) as { statusCode: number; body: string };
  const p6 = JSON.parse(zoom6.body);
  assert.equal(p6.data.features.length, 1);
  assert.equal(p6.data.features[0].properties.cluster, true);
  assert.equal(p6.data.features[0].properties.point_count, 3);
});

test("GET /v1/public/map/pins enforces category filter, strips PII, and rejects NaN params", async () => {
  const handler = createPublicMapHandler(new SuperclusterMapServiceImpl(new MockAnalyticsRepo()));

  const filtered = (await handler(
    makeEvent("/v1/public/map/pins", {
      minLat: "18.8",
      maxLat: "19.3",
      minLng: "72.7",
      maxLng: "73.0",
      zoom: "14",
      category: "RD",
    })
  )) as { statusCode: number; body: string };

  assert.equal(filtered.statusCode, 200);
  const fp = JSON.parse(filtered.body);
  assert.equal(fp.data.features.length, 1);
  assert.equal(fp.data.features[0].properties.semanticIssueId, "MUM-KW-RD-2026-0001");
  assert.equal("phoneHash" in fp.data.features[0].properties, false);
  assert.equal("createdByUserId" in fp.data.features[0].properties, false);

  const bad = (await handler(
    makeEvent("/v1/public/map/pins", { minLat: "abc", maxLat: "19.3", minLng: "72.7", maxLng: "73.0" })
  )) as { statusCode: number; body: string };
  assert.equal(bad.statusCode, 400);
  assert.equal(JSON.parse(bad.body).error.errorCode, "VALIDATION_ERROR");
});

test("GET /v1/public/scoreboard returns ScoreboardData schema matching D:\\jansetu UI", async () => {
  const handler = createPublicMapHandler(new SuperclusterMapServiceImpl(new MockAnalyticsRepo()));
  const res = (await handler(
    makeEvent("/v1/public/scoreboard", { districtCode: "MUM" })
  )) as { statusCode: number; headers: Record<string, string>; body: string };

  assert.equal(res.statusCode, 200);
  assert.equal(res.headers["Cache-Control"], "public, max-age=30");

  const payload = JSON.parse(res.body);
  assert.equal(payload.data.districtCode, "MUM");
  assert.equal(payload.data.kpis.activeUnresolved, 3);
  assert.equal(payload.data.kpis.citizenVerifiedClosed, 1);
  assert.equal(payload.data.kpis.activeTier4Escalations, 1);
  assert.equal(payload.data.departmentTable.length, 6);
  assert.equal(payload.data.recentEscalations.length, 1);
});
