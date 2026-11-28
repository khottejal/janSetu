import json
import os
from typing import Any, Dict, List, Optional

import boto3
from boto3.dynamodb.conditions import Attr
from botocore.config import Config

from repository.interfaces.media_storage_interface import IMediaStorageRepo
from shared_contracts.dynamo_keys import DynamoKeys


class S3DynamoMediaRepo(IMediaStorageRepo):
    """Repository handling raw/processed S3 transfers, DynamoDB media state, and EventBridge events."""

    def __init__(
        self,
        s3_client: Optional[Any] = None,
        eb_client: Optional[Any] = None,
        dynamo_table: Optional[Any] = None,
        processed_bucket: Optional[str] = None,
        event_bus_name: Optional[str] = None,
    ) -> None:
        region = os.getenv("AWS_REGION", "ap-south-1")
        client_config = Config(retries={"total_max_attempts": 3, "mode": "standard"})

        self.s3 = s3_client or boto3.client("s3", region_name=region, config=client_config)
        self.eb = eb_client or boto3.client("events", region_name=region, config=client_config)
        if dynamo_table is not None:
            self.table = dynamo_table
        else:
            ddb = boto3.resource("dynamodb", region_name=region, config=client_config)
            self.table = ddb.Table(os.getenv("DYNAMO_TABLE_NAME", "JanSetuMasterTable-dev"))

        self.processed_bucket = (
            processed_bucket if processed_bucket is not None else os.getenv("PROCESSED_BUCKET", "")
        )
        self.event_bus_name = event_bus_name or os.getenv("EVENT_BUS_NAME", "jansetu-bus-dev")

    def get_media_meta(self, tracking_id: str) -> Optional[Dict[str, Any]]:
        resp = self.table.get_item(
            Key={
                "PK": DynamoKeys.media_pk(tracking_id),
                "SK": DynamoKeys.media_meta_sk(),
            }
        )
        return resp.get("Item")

    def download_raw(self, raw_bucket: str, raw_key: str, dest_path: str) -> None:
        self.s3.download_file(raw_bucket, raw_key, dest_path)

    def upload_processed(self, local_path: str, dest_key: str, content_type: str) -> str:
        if not self.processed_bucket:
            raise ValueError("PROCESSED_BUCKET environment variable is not configured.")
        self.s3.upload_file(
            local_path,
            self.processed_bucket,
            dest_key,
            ExtraArgs={"ContentType": content_type},
        )
        return dest_key

    def mark_processing(self, tracking_id: str) -> bool:
        try:
            self.table.update_item(
                Key={
                    "PK": DynamoKeys.media_pk(tracking_id),
                    "SK": DynamoKeys.media_meta_sk(),
                },
                UpdateExpression="SET #st = :st",
                ConditionExpression=Attr("status").eq("PENDING_UPLOAD"),
                ExpressionAttributeNames={"#st": "status"},
                ExpressionAttributeValues={":st": "PROCESSING"},
            )
            return True
        except self.table.meta.client.exceptions.ConditionalCheckFailedException:
            return False

    def mark_ready(
        self,
        tracking_id: str,
        processed_key: str,
        thumbnail_key: str,
        keyframe_keys: List[str],
    ) -> None:
        self.table.update_item(
            Key={
                "PK": DynamoKeys.media_pk(tracking_id),
                "SK": DynamoKeys.media_meta_sk(),
            },
            UpdateExpression=(
                "SET #st = :st, processedKey = :pk, thumbnailKey = :tk, keyframeKeys = :kf"
            ),
            ExpressionAttributeNames={"#st": "status"},
            ExpressionAttributeValues={
                ":st": "READY",
                ":pk": processed_key,
                ":tk": thumbnail_key,
                ":kf": keyframe_keys,
            },
        )

    def mark_failed(self, tracking_id: str, error_message: str) -> None:
        self.table.update_item(
            Key={
                "PK": DynamoKeys.media_pk(tracking_id),
                "SK": DynamoKeys.media_meta_sk(),
            },
            UpdateExpression="SET #st = :st, errorMessage = :err",
            ExpressionAttributeNames={"#st": "status"},
            ExpressionAttributeValues={":st": "FAILED", ":err": error_message[:500]},
        )

    def publish_media_ready(
        self, tracking_id: str, media_type: str, keyframe_keys: List[str]
    ) -> None:
        resp = self.eb.put_events(
            Entries=[
                {
                    "EventBusName": self.event_bus_name,
                    "Source": "jansetu.media",
                    "DetailType": "media.ready",
                    "Detail": json.dumps(
                        {
                            "trackingId": tracking_id,
                            "mediaType": media_type,
                            "keyframeKeys": keyframe_keys,
                        }
                    ),
                }
            ]
        )
        if resp.get("FailedEntryCount", 0) > 0:
            raise RuntimeError(f"Failed to publish media.ready EventBridge event: {resp}")
