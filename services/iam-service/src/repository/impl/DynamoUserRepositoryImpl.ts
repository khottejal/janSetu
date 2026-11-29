import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DeleteCommand,
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import * as AWSXRay from "aws-xray-sdk-core";
import { DynamoKeys } from "../../contracts/dynamoKeys";
import { OtpSessionEntity, UserProfileEntity } from "../../entity/UserProfileEntity";
import { IUserProfileRepository } from "../interfaces/IUserProfileRepository";

export class DynamoUserRepositoryImpl implements IUserProfileRepository {
  private readonly docClient: DynamoDBDocumentClient;
  private readonly tableName: string;

  constructor() {
    const raw = process.env.AWS_XRAY_DAEMON_ADDRESS
      ? AWSXRay.captureAWSv3Client(new DynamoDBClient({}))
      : new DynamoDBClient({});
    this.docClient = DynamoDBDocumentClient.from(raw);
    this.tableName = process.env.DYNAMO_TABLE_NAME || "JanSetuMasterTable-dev";
  }

  async saveOtpSession(session: OtpSessionEntity): Promise<void> {
    await this.docClient.send(
      new PutCommand({
        TableName: this.tableName,
        Item: session,
      })
    );
  }

  async getOtpSession(sessionToken: string): Promise<OtpSessionEntity | null> {
    const resp = await this.docClient.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { PK: DynamoKeys.otpPk(sessionToken), SK: "META" },
      })
    );
    return (resp.Item as OtpSessionEntity) || null;
  }

  async deleteOtpSession(sessionToken: string): Promise<void> {
    await this.docClient.send(
      new DeleteCommand({
        TableName: this.tableName,
        Key: { PK: DynamoKeys.otpPk(sessionToken), SK: "META" },
      })
    );
  }

  async upsertCitizenProfile(
    userUuid: string,
    phoneHash: string,
    locale: string
  ): Promise<UserProfileEntity> {
    const now = new Date().toISOString();
    const resp = await this.docClient.send(
      new UpdateCommand({
        TableName: this.tableName,
        Key: { PK: DynamoKeys.userPk(userUuid), SK: DynamoKeys.userProfileSk() },
        UpdateExpression:
          "SET #role = :role, phoneHash = :ph, locale = :loc, updatedAt = :now, reputationScore = if_not_exists(reputationScore, :initScore)",
        ExpressionAttributeNames: { "#role": "role" },
        ExpressionAttributeValues: {
          ":role": "CITIZEN",
          ":ph": phoneHash,
          ":loc": locale,
          ":now": now,
          ":initScore": 100,
        },
        ReturnValues: "ALL_NEW",
      })
    );
    return resp.Attributes as UserProfileEntity;
  }

  async findUserById(userUuid: string): Promise<UserProfileEntity | null> {
    const resp = await this.docClient.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { PK: DynamoKeys.userPk(userUuid), SK: DynamoKeys.userProfileSk() },
      })
    );
    return (resp.Item as UserProfileEntity) || null;
  }

  async saveOfficerProfile(profile: UserProfileEntity): Promise<void> {
    await this.docClient.send(
      new PutCommand({
        TableName: this.tableName,
        Item: profile,
      })
    );
  }

  async listOfficersByRole(
    role: string,
    districtCode?: string,
    deptCode?: string
  ): Promise<UserProfileEntity[]> {
    const resp = await this.docClient.send(
      new QueryCommand({
        TableName: this.tableName,
        IndexName: "GSI-1",
        KeyConditionExpression: "GSI1_PK = :gpk",
        ExpressionAttributeValues: { ":gpk": `ROLE#${role}` },
      })
    );
    const items = (resp.Items as UserProfileEntity[]) || [];
    return items.filter((item) => {
      if (districtCode && districtCode !== "ALL" && item.districtCode !== districtCode) {
        return false;
      }
      if (deptCode && deptCode !== "ALL" && item.deptCode !== deptCode) {
        return false;
      }
      return true;
    });
  }

  async adjustReputationScore(userUuid: string, delta: number): Promise<number> {
    const resp = await this.docClient.send(
      new UpdateCommand({
        TableName: this.tableName,
        Key: { PK: DynamoKeys.userPk(userUuid), SK: DynamoKeys.userProfileSk() },
        UpdateExpression: "ADD reputationScore :delta",
        ExpressionAttributeValues: { ":delta": delta },
        ReturnValues: "UPDATED_NEW",
      })
    );
    return Number(resp.Attributes?.reputationScore ?? 100);
  }
}
