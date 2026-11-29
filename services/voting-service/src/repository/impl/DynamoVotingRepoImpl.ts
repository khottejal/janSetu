import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { EventBridgeClient, PutEventsCommand } from "@aws-sdk/client-eventbridge";
import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import {
  DynamoDBDocumentClient,
  GetCommand,
  TransactWriteCommand,
} from "@aws-sdk/lib-dynamodb";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import * as AWSXRay from "aws-xray-sdk-core";
import { DynamoKeys } from "../../contracts/dynamoKeys";
import { ErrorCodeEnum } from "../../contracts/errorCodes";
import { DepartmentCode } from "../../contracts/types";
import { VoteChoice } from "../../dto/VoteOutcomeDto";
import { CitizenVoteRecordEntity, IssueVotingEntity } from "../../entity/VotingEntities";
import { VotingException } from "../../exception/VotingException";
import { IVotingRepository, VoteTallyResult } from "../interfaces/IVotingRepository";

/**
 * Single-Table DynamoDB persistence layer for Citizen Voting ballots, conditional
 * 1-citizen-1-vote transactions, and atomic CLOSED / REOPENED outcome transitions.
 */
export class DynamoVotingRepoImpl implements IVotingRepository {
  private readonly docClient: DynamoDBDocumentClient;
  private readonly s3: S3Client;
  private readonly eb: EventBridgeClient;
  private readonly tableName: string;
  private readonly processedBucket: string;
  private readonly eventBusName: string;

  constructor() {
    const rawDdb = process.env.AWS_XRAY_DAEMON_ADDRESS
      ? AWSXRay.captureAWSv3Client(new DynamoDBClient({}))
      : new DynamoDBClient({});
    this.docClient = DynamoDBDocumentClient.from(rawDdb);
    this.s3 = new S3Client({});
    this.eb = new EventBridgeClient({});
    this.tableName = process.env.DYNAMO_TABLE_NAME || "JanSetuMasterTable-dev";
    this.processedBucket = process.env.PROCESSED_BUCKET || "";
    this.eventBusName = process.env.EVENT_BUS_NAME || "jansetu-bus-dev";
  }

  async getIssueVotingState(semanticId: string): Promise<IssueVotingEntity | null> {
    const resp = await this.docClient.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { PK: DynamoKeys.issuePk(semanticId), SK: DynamoKeys.metaSk() },
      })
    );
    return (resp.Item as IssueVotingEntity) || null;
  }

  async getExistingUserVote(
    semanticId: string,
    userId: string
  ): Promise<CitizenVoteRecordEntity | null> {
    const resp = await this.docClient.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { PK: DynamoKeys.issuePk(semanticId), SK: DynamoKeys.voteSk(userId) },
      })
    );
    return (resp.Item as CitizenVoteRecordEntity) || null;
  }

  async recordUniqueVoteTransaction(
    semanticId: string,
    userId: string,
    vote: VoteChoice,
    receiptHash: string,
    optionalFeedback?: string
  ): Promise<VoteTallyResult> {
    const isYes = vote === "YES_FIXED";
    const voteField = isYes ? "citizenVotesYes" : "citizenVotesNo";

    try {
      await this.docClient.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Put: {
                TableName: this.tableName,
                Item: {
                  PK: DynamoKeys.issuePk(semanticId),
                  SK: DynamoKeys.voteSk(userId),
                  userId,
                  vote,
                  optionalFeedback: optionalFeedback || "",
                  receiptHash,
                  castAt: new Date().toISOString(),
                },
                ConditionExpression: "attribute_not_exists(SK)",
              },
            },
            {
              Update: {
                TableName: this.tableName,
                Key: { PK: DynamoKeys.issuePk(semanticId), SK: DynamoKeys.metaSk() },
                UpdateExpression: `ADD ${voteField} :inc`,
                ConditionExpression: "#st = :pending",
                ExpressionAttributeNames: { "#st": "status" },
                ExpressionAttributeValues: {
                  ":inc": 1,
                  ":pending": "PENDING_CITIZEN_VOTE",
                },
              },
            },
          ],
        })
      );
    } catch (err: unknown) {
      if ((err as { name?: string }).name === "TransactionCanceledException") {
        const existingVote = await this.getExistingUserVote(semanticId, userId);
        if (existingVote) {
          throw new VotingException(
            ErrorCodeEnum.DUPLICATE_VOTE_BLOCKED,
            "You have already cast your verification vote on this issue.",
            409
          );
        }
        throw new VotingException(
          ErrorCodeEnum.SLA_DEADLINE_BREACHED,
          "Citizen verification voting is no longer open for this issue.",
          410
        );
      }
      throw err;
    }

    const updated = await this.getIssueVotingState(semanticId);
    return {
      yesVotes: Number(updated?.citizenVotesYes || 0),
      noVotes: Number(updated?.citizenVotesNo || 0),
      receiptHash,
    };
  }

  async finalizeVoteOutcome(params: {
    semanticId: string;
    deptCode: DepartmentCode;
    newStatus: "CLOSED" | "REOPENED";
    approvalRate: number;
    autoVerified: boolean;
    nextDeadlineEpoch?: number;
  }): Promise<void> {
    const nowEpoch = Math.floor(Date.now() / 1000);
    const nowIso = new Date(nowEpoch * 1000).toISOString();
    const issuePk = DynamoKeys.issuePk(params.semanticId);

    const actor =
      params.newStatus === "CLOSED"
        ? params.autoVerified
          ? "System Auto-Verified (0 Objections in Window)"
          : `Citizen Majority (${params.approvalRate.toFixed(1)}% Yes -> Closed)`
        : `Citizen Majority Rejected (${(100 - params.approvalRate).toFixed(1)}% Still Broken)`;

    const timelineEntry = { status: params.newStatus, actor, timestamp: nowIso };

    if (params.newStatus === "CLOSED") {
      await this.docClient.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Update: {
                TableName: this.tableName,
                Key: { PK: issuePk, SK: DynamoKeys.metaSk() },
                // Keep sparse GSI3_PK/GSI3_SK removed when CLOSED
                UpdateExpression:
                  "SET #st = :st, GSI1_SK = :g1sk, GSI2_SK = :g2sk, resolvedAt = :now, timeline = list_append(if_not_exists(timeline, :empty), :entry) REMOVE GSI3_PK, GSI3_SK",
                ExpressionAttributeNames: { "#st": "status" },
                ExpressionAttributeValues: {
                  ":st": "CLOSED",
                  ":g1sk": `CLOSED#${nowEpoch}`,
                  ":g2sk": `${params.deptCode}#CLOSED`,
                  ":now": nowIso,
                  ":empty": [],
                  ":entry": [timelineEntry],
                },
              },
            },
            {
              Update: {
                TableName: this.tableName,
                Key: { PK: issuePk, SK: DynamoKeys.officeIndexSk() },
                UpdateExpression: "SET #st = :st, GSI1_SK = :g1sk",
                ExpressionAttributeNames: { "#st": "status" },
                ExpressionAttributeValues: {
                  ":st": "CLOSED",
                  ":g1sk": `${params.deptCode}#CLOSED#${nowEpoch}`,
                },
              },
            },
          ],
        })
      );
      return;
    }

    // REOPENED: reset aiDeadlineAt AND re-attach sparse GSI3_PK = SLA#PENDING
    const deadlineEpoch = params.nextDeadlineEpoch || nowEpoch + 48 * 3600;
    const deadlineIso = new Date(deadlineEpoch * 1000).toISOString();

    await this.docClient.send(
      new TransactWriteCommand({
        TransactItems: [
          {
            Update: {
              TableName: this.tableName,
              Key: { PK: issuePk, SK: DynamoKeys.metaSk() },
              UpdateExpression:
                "SET #st = :st, GSI1_SK = :g1sk, GSI2_SK = :g2sk, GSI3_PK = :g3pk, GSI3_SK = :g3sk, aiDeadlineAt = :dl, aiResolutionDeadline = :dlIso, citizenVotesYes = :zero, citizenVotesNo = :zero, timeline = list_append(if_not_exists(timeline, :empty), :entry)",
              ExpressionAttributeNames: { "#st": "status" },
              ExpressionAttributeValues: {
                ":st": "REOPENED",
                ":g1sk": `REOPENED#${nowEpoch}`,
                ":g2sk": `${params.deptCode}#REOPENED`,
                ":g3pk": DynamoKeys.slaGsi3Pk(),
                ":g3sk": String(deadlineEpoch),
                ":dl": deadlineEpoch,
                ":dlIso": deadlineIso,
                ":zero": 0,
                ":empty": [],
                ":entry": [timelineEntry],
              },
            },
          },
          {
            Update: {
              TableName: this.tableName,
              Key: { PK: issuePk, SK: DynamoKeys.officeIndexSk() },
              UpdateExpression: "SET #st = :st, GSI1_SK = :g1sk",
              ExpressionAttributeNames: { "#st": "status" },
              ExpressionAttributeValues: {
                ":st": "REOPENED",
                ":g1sk": `${params.deptCode}#REOPENED#${nowEpoch}`,
              },
            },
          },
        ],
      })
    );
  }

  async signProcessedMediaKey(key?: string): Promise<string> {
    if (!key || !this.processedBucket) return key || "";
    if (key.startsWith("http")) return key;
    return getSignedUrl(
      this.s3,
      new GetObjectCommand({ Bucket: this.processedBucket, Key: key }),
      { expiresIn: 3600 }
    );
  }

  async publishVoteConcludedEvent(payload: Record<string, unknown>): Promise<void> {
    await this.eb.send(
      new PutEventsCommand({
        Entries: [
          {
            EventBusName: this.eventBusName,
            Source: "jansetu.voting",
            DetailType: "vote.concluded",
            Detail: JSON.stringify(payload),
          },
        ],
      })
    );
  }
}
