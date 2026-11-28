import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import * as AWSXRay from "aws-xray-sdk-core";
import { DynamoKeys } from "../../contracts/dynamoKeys";
import { MediaMetaEntity } from "../../entity/MediaMetaEntity";
import { IMediaTrackingRepo } from "../interfaces/IMediaTrackingRepo";

// Guide specifies SK="META" via DynamoKeys.mediaMetaSk(), which is missing in shared/contracts/dynamoKeys.ts.
const MEDIA_META_SK: MediaMetaEntity["SK"] = "META";

/**
 * DynamoDB repository for tracking raw and processed media records in JanSetuMasterTable.
 */
export class DynamoMediaRepoImpl implements IMediaTrackingRepo {
  private readonly docClient: DynamoDBDocumentClient;
  private readonly tableName: string;

  constructor(docClient?: DynamoDBDocumentClient, tableName?: string) {
    if (docClient) {
      this.docClient = docClient;
    } else {
      const baseClient = new DynamoDBClient({ region: process.env.AWS_REGION || "ap-south-1" });
      const raw = process.env.AWS_XRAY_DAEMON_ADDRESS
        ? AWSXRay.captureAWSv3Client(baseClient)
        : baseClient;
      this.docClient = DynamoDBDocumentClient.from(raw);
    }
    this.tableName = tableName || process.env.DYNAMO_TABLE_NAME || "JanSetuMasterTable-dev";
  }

  async createPendingMedia(entity: MediaMetaEntity): Promise<void> {
    await this.docClient.send(
      new PutCommand({
        TableName: this.tableName,
        Item: entity,
        ConditionExpression: "attribute_not_exists(PK)",
      })
    );
  }

  async findByTrackingId(trackingId: string): Promise<MediaMetaEntity | null> {
    const resp = await this.docClient.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { PK: DynamoKeys.mediaPk(trackingId), SK: MEDIA_META_SK },
      })
    );
    return (resp.Item as MediaMetaEntity) || null;
  }
}
