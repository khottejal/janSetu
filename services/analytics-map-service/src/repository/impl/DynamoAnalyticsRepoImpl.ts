import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { DynamoDBDocumentClient, QueryCommand, ScanCommand } from "@aws-sdk/lib-dynamodb";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import * as AWSXRay from "aws-xray-sdk-core";
import * as ngeohash from "ngeohash";
import { DynamoKeys } from "../../contracts/dynamoKeys";
import { IssuePinEntity } from "../../entity/IssuePinEntity";
import { IAnalyticsRepo } from "../interfaces/IAnalyticsRepo";

const PUBLIC_PROJECTION =
  "PK, SK, semanticIssueId, deptCode, departmentName, subcategory, #st, severity, latitude, longitude, hierarchyType, districtCode, districtName, officeId, officeName, reportedAddress, supportCount, evidenceCount, aiEstimatedHours, aiDeadlineAt, aiResolutionDeadline, resolvedAt, citizenVotesYes, citizenVotesNo, thumbnailKey, thumbnailUrl, socialHandles, socialMediaPostUrl, createdAt";

export class DynamoAnalyticsRepoImpl implements IAnalyticsRepo {
  private readonly docClient: DynamoDBDocumentClient;
  private readonly s3: S3Client;
  private readonly tableName: string;
  private readonly processedBucket: string;

  constructor() {
    const rawDdb = process.env.AWS_XRAY_DAEMON_ADDRESS
      ? AWSXRay.captureAWSv3Client(new DynamoDBClient({}))
      : new DynamoDBClient({});
    const rawS3 = process.env.AWS_XRAY_DAEMON_ADDRESS
      ? AWSXRay.captureAWSv3Client(new S3Client({}))
      : new S3Client({});

    this.docClient = DynamoDBDocumentClient.from(rawDdb);
    this.s3 = rawS3;
    this.tableName = process.env.DYNAMO_TABLE_NAME || "JanSetuMasterTable-dev";
    this.processedBucket = process.env.PROCESSED_BUCKET || "";
  }

  async findIssuesInBoundingBox(
    minLat: number,
    maxLat: number,
    minLng: number,
    maxLng: number,
    categoryFilter?: string
  ): Promise<IssuePinEntity[]> {
    const geohashCells = ngeohash.bboxes(minLat, minLng, maxLat, maxLng, 5);

    // For local ward viewports (<= 24 geohash5 cells), run parallel GSI-2 spatial queries.
    if (geohashCells.length > 0 && geohashCells.length <= 24) {
      const queries = geohashCells.map(async (cell) => {
        const exprAttrValues: Record<string, unknown> = {
          ":geoPk": DynamoKeys.geoGsi2Pk(cell),
        };
        let keyCond = "GSI2_PK = :geoPk";
        if (categoryFilter) {
          keyCond += " AND begins_with(GSI2_SK, :deptPrefix)";
          exprAttrValues[":deptPrefix"] = `${categoryFilter}#`;
        }

        const resp = await this.docClient.send(
          new QueryCommand({
            TableName: this.tableName,
            IndexName: "GSI-2",
            KeyConditionExpression: keyCond,
            ExpressionAttributeValues: exprAttrValues,
            ExpressionAttributeNames: { "#st": "status" },
            ProjectionExpression: PUBLIC_PROJECTION,
          })
        );
        return (resp.Items || []) as IssuePinEntity[];
      });

      const batches = await Promise.all(queries);
      const deduped = new Map<string, IssuePinEntity>();
      for (const batch of batches) {
        for (const item of batch) {
          if (
            typeof item.latitude === "number" &&
            typeof item.longitude === "number" &&
            item.latitude >= minLat &&
            item.latitude <= maxLat &&
            item.longitude >= minLng &&
            item.longitude <= maxLng
          ) {
            deduped.set(item.semanticIssueId, item);
          }
        }
      }
      return Array.from(deduped.values());
    }

    // Wide city/regional bbox (e.g. Mumbai + Satara overview) uses one capped projection scan.
    const filterParts = [
      "begins_with(PK, :issuePrefix)",
      "SK = :meta",
      "latitude BETWEEN :minLat AND :maxLat",
      "longitude BETWEEN :minLng AND :maxLng",
    ];
    const exprValues: Record<string, unknown> = {
      ":issuePrefix": "ISSUE#",
      ":meta": DynamoKeys.metaSk(),
      ":minLat": minLat,
      ":maxLat": maxLat,
      ":minLng": minLng,
      ":maxLng": maxLng,
    };

    if (categoryFilter) {
      filterParts.push("deptCode = :deptCode");
      exprValues[":deptCode"] = categoryFilter;
    }

    const scanResp = await this.docClient.send(
      new ScanCommand({
        TableName: this.tableName,
        FilterExpression: filterParts.join(" AND "),
        ExpressionAttributeValues: exprValues,
        ExpressionAttributeNames: { "#st": "status" },
        ProjectionExpression: PUBLIC_PROJECTION,
        Limit: 500,
      })
    );

    const deduped = new Map<string, IssuePinEntity>();
    for (const item of (scanResp.Items || []) as IssuePinEntity[]) {
      if (item.semanticIssueId) {
        deduped.set(item.semanticIssueId, item);
      }
    }
    return Array.from(deduped.values());
  }

  async findAllIssuesForScoreboard(districtCode?: string): Promise<IssuePinEntity[]> {
    const filterParts = ["begins_with(PK, :issuePrefix)", "SK = :meta"];
    const exprValues: Record<string, unknown> = {
      ":issuePrefix": "ISSUE#",
      ":meta": DynamoKeys.metaSk(),
    };

    if (districtCode && districtCode !== "ALL") {
      filterParts.push("districtCode = :districtCode");
      exprValues[":districtCode"] = districtCode;
    }

    const scanResp = await this.docClient.send(
      new ScanCommand({
        TableName: this.tableName,
        FilterExpression: filterParts.join(" AND "),
        ExpressionAttributeValues: exprValues,
        ExpressionAttributeNames: { "#st": "status" },
        ProjectionExpression: PUBLIC_PROJECTION,
        Limit: 1000,
      })
    );

    const deduped = new Map<string, IssuePinEntity>();
    for (const item of (scanResp.Items || []) as IssuePinEntity[]) {
      if (item.semanticIssueId) {
        deduped.set(item.semanticIssueId, item);
      }
    }
    return Array.from(deduped.values());
  }

  async signThumbnailKey(key?: string, existingUrl?: string): Promise<string> {
    if (key && key.startsWith("http")) return key;
    if (key && this.processedBucket) {
      try {
        return await getSignedUrl(
          this.s3,
          new GetObjectCommand({ Bucket: this.processedBucket, Key: key }),
          { expiresIn: 3600 }
        );
      } catch {
        return existingUrl || "";
      }
    }
    return existingUrl || "";
  }
}
