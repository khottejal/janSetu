import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  QueryCommand,
  ScanCommand,
  TransactWriteCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import * as AWSXRay from "aws-xray-sdk-core";
import { DynamoKeys } from "../../contracts/dynamoKeys";
import { ErrorCodeEnum } from "../../contracts/errorCodes";
import { IssueMasterEntity, MediaRecordEntity, OfficeIndexEntity } from "../../entity/IssueMasterEntity";
import { IssueException } from "../../exception/IssueException";
import { IIssueRepository } from "../interfaces/IIssueRepository";

export class DynamoIssueRepositoryImpl implements IIssueRepository {
  private readonly docClient: DynamoDBDocumentClient;
  private readonly tableName: string;

  constructor() {
    const raw = process.env.AWS_XRAY_DAEMON_ADDRESS
      ? AWSXRay.captureAWSv3Client(new DynamoDBClient({}))
      : new DynamoDBClient({});
    this.docClient = DynamoDBDocumentClient.from(raw);
    this.tableName = process.env.DYNAMO_TABLE_NAME || "JanSetuMasterTable-dev";
  }

  async getMediaRecord(trackingId: string): Promise<MediaRecordEntity | null> {
    const resp = await this.docClient.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { PK: DynamoKeys.mediaPk(trackingId), SK: DynamoKeys.mediaMetaSk() },
      })
    );
    return (resp.Item as MediaRecordEntity) || null;
  }

  async cacheAiOnMedia(trackingId: string, aiResult: unknown): Promise<void> {
    await this.docClient.send(
      new UpdateCommand({
        TableName: this.tableName,
        Key: { PK: DynamoKeys.mediaPk(trackingId), SK: DynamoKeys.mediaMetaSk() },
        UpdateExpression: "SET aiCachedPerception = :ai",
        ExpressionAttributeValues: { ":ai": aiResult },
      })
    );
  }

  async incrementSemanticSequence(counterPk: string): Promise<number> {
    const resp = await this.docClient.send(
      new UpdateCommand({
        TableName: this.tableName,
        Key: { PK: counterPk, SK: DynamoKeys.counterSk() },
        UpdateExpression: "ADD seq :inc",
        ExpressionAttributeValues: { ":inc": 1 },
        ReturnValues: "UPDATED_NEW",
      })
    );
    return Number(resp.Attributes?.seq || 1);
  }

  async findNearbyIssuesByGeohash(geohash5: string, deptCode: string): Promise<IssueMasterEntity[]> {
    const resp = await this.docClient.send(
      new QueryCommand({
        TableName: this.tableName,
        IndexName: "GSI-2",
        KeyConditionExpression: "GSI2_PK = :geoPk AND begins_with(GSI2_SK, :deptPrefix)",
        ExpressionAttributeValues: {
          ":geoPk": DynamoKeys.geoGsi2Pk(geohash5),
          ":deptPrefix": `${deptCode}#`,
        },
      })
    );
    return (resp.Items || []) as IssueMasterEntity[];
  }

  async saveIssueWithCreatorSupport(
    issue: IssueMasterEntity,
    officeIndex: OfficeIndexEntity,
    userId: string
  ): Promise<void> {
    await this.docClient.send(
      new TransactWriteCommand({
        TransactItems: [
          {
            Put: {
              TableName: this.tableName,
              Item: issue,
              ConditionExpression: "attribute_not_exists(PK)",
            },
          },
          {
            Put: {
              TableName: this.tableName,
              Item: officeIndex,
            },
          },
          {
            Put: {
              TableName: this.tableName,
              Item: {
                PK: issue.PK,
                SK: DynamoKeys.supportSk(userId),
                userId,
                createdAt: issue.createdAt,
              },
              ConditionExpression: "attribute_not_exists(SK)",
            },
          },
        ],
      })
    );
  }

  async findBySemanticId(semanticIssueId: string): Promise<IssueMasterEntity | null> {
    const resp = await this.docClient.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { PK: DynamoKeys.issuePk(semanticIssueId), SK: DynamoKeys.metaSk() },
      })
    );
    return (resp.Item as IssueMasterEntity) || null;
  }

  async findIssuesByReporter(userId: string): Promise<IssueMasterEntity[]> {
    const deduped = new Map<string, IssueMasterEntity>();
    let lastKey: Record<string, unknown> | undefined;
    do {
      const resp = await this.docClient.send(
        new ScanCommand({
          TableName: this.tableName,
          FilterExpression:
            "begins_with(PK, :issuePrefix) AND SK = :meta AND (createdByUserId = :uid OR reportedByUserId = :uid)",
          ExpressionAttributeValues: {
            ":issuePrefix": "ISSUE#",
            ":meta": DynamoKeys.metaSk(),
            ":uid": userId,
          },
          ExclusiveStartKey: lastKey,
        })
      );
      for (const item of (resp.Items || []) as IssueMasterEntity[]) {
        if (item.semanticIssueId) {
          deduped.set(item.semanticIssueId, item);
        }
      }
      lastKey = resp.LastEvaluatedKey as Record<string, unknown> | undefined;
    } while (lastKey);

    return Array.from(deduped.values()).sort((a, b) =>
      (b.createdAt || "").localeCompare(a.createdAt || "")
    );
  }

  async findIssuesSupportedByUser(userId: string): Promise<IssueMasterEntity[]> {
    const supportedPks = new Set<string>();
    let lastKey: Record<string, unknown> | undefined;
    do {
      const resp = await this.docClient.send(
        new ScanCommand({
          TableName: this.tableName,
          FilterExpression: "begins_with(PK, :issuePrefix) AND SK = :supportSk",
          ExpressionAttributeValues: {
            ":issuePrefix": "ISSUE#",
            ":supportSk": DynamoKeys.supportSk(userId),
          },
          ExclusiveStartKey: lastKey,
        })
      );
      for (const item of resp.Items || []) {
        if (typeof item.PK === "string" && item.PK.startsWith("ISSUE#")) {
          supportedPks.add(item.PK.slice("ISSUE#".length));
        }
      }
      lastKey = resp.LastEvaluatedKey as Record<string, unknown> | undefined;
    } while (lastKey);

    const entities = await Promise.all(
      Array.from(supportedPks).map((semanticId) => this.findBySemanticId(semanticId))
    );
    return entities
      .filter((e): e is IssueMasterEntity => Boolean(e))
      .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  }

  async atomicIncrementSupport(
    semanticIssueId: string,
    userId: string
  ): Promise<{ supportCount: number; severity: string }> {
    try {
      await this.docClient.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Put: {
                TableName: this.tableName,
                Item: {
                  PK: DynamoKeys.issuePk(semanticIssueId),
                  SK: DynamoKeys.supportSk(userId),
                  userId,
                  createdAt: new Date().toISOString(),
                },
                ConditionExpression: "attribute_not_exists(SK)",
              },
            },
            {
              Update: {
                TableName: this.tableName,
                Key: { PK: DynamoKeys.issuePk(semanticIssueId), SK: DynamoKeys.metaSk() },
                UpdateExpression: "ADD supportCount :inc",
                ConditionExpression: "attribute_exists(PK)",
                ExpressionAttributeValues: { ":inc": 1 },
              },
            },
          ],
        })
      );
    } catch (err: unknown) {
      if ((err as { name?: string }).name === "TransactionCanceledException") {
        throw new IssueException(
          ErrorCodeEnum.DUPLICATE_SUPPORT_BLOCKED,
          "You are already supporting this issue.",
          409
        );
      }
      throw err;
    }

    const updated = await this.findBySemanticId(semanticIssueId);
    if (!updated) {
      throw new IssueException(ErrorCodeEnum.ISSUE_NOT_FOUND, "Issue not found.", 404);
    }
    return { supportCount: updated.supportCount, severity: updated.severity };
  }

  async bumpPriorityToCritical(semanticIssueId: string): Promise<void> {
    await this.docClient.send(
      new UpdateCommand({
        TableName: this.tableName,
        Key: { PK: DynamoKeys.issuePk(semanticIssueId), SK: DynamoKeys.metaSk() },
        UpdateExpression: "SET severity = :crit",
        ExpressionAttributeValues: { ":crit": "CRITICAL" },
      })
    );
  }

  async addCorroboratingEvidence(
    semanticIssueId: string,
    evidenceItem: Record<string, unknown>
  ): Promise<number> {
    const epoch = Math.floor(Date.now() / 1000);
    await this.docClient.send(
      new TransactWriteCommand({
        TransactItems: [
          {
            Put: {
              TableName: this.tableName,
              Item: {
                PK: DynamoKeys.issuePk(semanticIssueId),
                SK: DynamoKeys.evidenceSk(epoch, String(evidenceItem.mediaTrackingId)),
                ...evidenceItem,
              },
            },
          },
          {
            Update: {
              TableName: this.tableName,
              Key: { PK: DynamoKeys.issuePk(semanticIssueId), SK: DynamoKeys.metaSk() },
              UpdateExpression: "ADD evidenceCount :inc",
              ExpressionAttributeValues: { ":inc": 1 },
            },
          },
        ],
      })
    );

    const updated = await this.findBySemanticId(semanticIssueId);
    return updated?.evidenceCount ?? 1;
  }
}
