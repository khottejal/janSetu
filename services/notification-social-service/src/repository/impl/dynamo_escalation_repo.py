import json
import os
import time
import uuid
from pathlib import Path
from typing import Any, Optional

import boto3
from boto3.dynamodb.conditions import Key
from botocore.exceptions import ClientError

from src.entity.models import EscalationIssueState, NotificationTarget
from src.repository.interfaces.escalation_repo import IEscalationRepository
from src.shared_contracts.dynamo_keys import DynamoKeys

if os.getenv("AWS_XRAY_DAEMON_ADDRESS"):
    from aws_xray_sdk.core import patch_all

    patch_all()


class DynamoEscalationRepoImpl(IEscalationRepository):
    def __init__(self) -> None:
        region = os.getenv("AWS_REGION", "ap-south-1")
        self.table_name = os.getenv("DYNAMO_TABLE_NAME", "JanSetuMasterTable-dev")
        self.processed_bucket = os.getenv("PROCESSED_BUCKET", "")
        self.ddb_resource = boto3.resource("dynamodb", region_name=region)
        self.table = self.ddb_resource.Table(self.table_name)
        self.s3 = boto3.client("s3", region_name=region)
        self._directory_cache: Optional[dict[str, Any]] = None

    def get_user_target(self, user_id: str) -> Optional[NotificationTarget]:
        if not user_id:
            return None
        resp = self.table.get_item(Key={"PK": f"USER#{user_id}", "SK": "PROFILE"})
        item = resp.get("Item")
        if not item:
            return NotificationTarget(user_id=user_id, role="CITIZEN", name=user_id)
        return NotificationTarget(
            user_id=user_id,
            role=str(item.get("role", "CITIZEN")),
            name=str(item.get("name", user_id)),
            email=str(item.get("email", "")),
            phone=str(item.get("phoneNumber", "")),
        )

    def get_admin_targets(self) -> list[NotificationTarget]:
        resp = self.table.query(
            IndexName="GSI-1",
            KeyConditionExpression=Key("GSI1_PK").eq("TEAM#ALL#ALL"),
        )
        targets: list[NotificationTarget] = []
        for item in resp.get("Items", []):
            if item.get("role") == "ADMIN":
                pk = str(item.get("PK", ""))
                uid = pk.replace("USER#", "", 1)
                targets.append(
                    NotificationTarget(
                        user_id=uid,
                        role="ADMIN",
                        name=str(item.get("name", "Platform Admin")),
                        email=str(item.get("email", "")),
                        phone=str(item.get("phoneNumber", "")),
                    )
                )
        return targets

    def save_in_app_notification(
        self,
        user_id: str,
        title: str,
        body: str,
        event_type: str,
        semantic_issue_id: str,
        action_url: str = "",
    ) -> None:
        if not user_id:
            return
        now_ms = int(time.time() * 1000)
        notif_id = f"NOTIF#{now_ms}#{uuid.uuid4().hex[:6]}"
        self.table.put_item(
            Item={
                "PK": f"USER#{user_id}",
                "SK": notif_id,
                "title": title,
                "body": body,
                "eventType": event_type,
                "semanticIssueId": semantic_issue_id,
                "actionUrl": action_url,
                "read": False,
                "createdAtEpoch": int(time.time()),
                "TTL": int(time.time()) + 30 * 86400,
            }
        )

    def list_supporter_user_ids(self, semantic_issue_id: str) -> list[str]:
        resp = self.table.query(
            KeyConditionExpression=Key("PK").eq(DynamoKeys.issue_pk(semantic_issue_id))
            & Key("SK").begins_with("SUPPORT#")
        )
        ids: list[str] = []
        for item in resp.get("Items", []):
            sk = str(item.get("SK", ""))
            uid = sk.replace("SUPPORT#", "", 1)
            if uid:
                ids.append(uid)
        return ids

    def get_issue_state(self, semantic_issue_id: str) -> Optional[EscalationIssueState]:
        resp = self.table.get_item(
            Key={"PK": DynamoKeys.issue_pk(semantic_issue_id), "SK": DynamoKeys.meta_sk()}
        )
        item = resp.get("Item")
        if not item:
            return None
        dept = str(item.get("deptCode", "RD"))
        office_id = str(item.get("officeId", "MUM_KW")).replace("OFFICE#", "")
        return EscalationIssueState(
            semantic_issue_id=str(item.get("semanticIssueId", semantic_issue_id)),
            status=str(item.get("status", "REPORTED")),
            dept_code=dept,
            department_name=str(item.get("departmentName", "Municipal Department")),
            district_code=str(item.get("districtCode", "MUM")),
            office_id=office_id,
            office_name=str(item.get("officeName", "Responsible Office")),
            reported_address=str(item.get("reportedAddress", "")),
            support_count=int(item.get("supportCount", 1)),
            ai_estimated_hours=int(item.get("aiEstimatedHours", 48)),
            ai_deadline_at=int(item.get("aiDeadlineAt", 0)),
            viewed_at=str(item.get("viewedAt", "") or ""),
            processed_key=str(item.get("processedKey", "") or ""),
            thumbnail_key=str(item.get("thumbnailKey", "") or ""),
            dept_head_user_id=str(item.get("deptHeadUserId", "") or ""),
            office_head_user_id=str(item.get("officeHeadUserId", "") or ""),
            reported_by_user_id=str(item.get("reportedByUserId", "") or ""),
            social_handles=self.get_official_handles(dept, office_id),
        )

    def query_breached_sla_issues(self, now_epoch: int) -> list[str]:
        resp = self.table.query(
            IndexName="GSI-3",
            KeyConditionExpression=Key("GSI3_PK").eq("SLA#PENDING") & Key("GSI3_SK").lte(str(now_epoch)),
            Limit=50,
        )
        return [
            str(item["semanticIssueId"])
            for item in resp.get("Items", [])
            if item.get("semanticIssueId")
        ]

    def query_unviewed_candidates(self, cutoff_epoch: int) -> list[str]:
        resp = self.table.query(
            IndexName="GSI-3",
            KeyConditionExpression=Key("GSI3_PK").eq("SLA#PENDING"),
            Limit=100,
        )
        candidates: list[str] = []
        for item in resp.get("Items", []):
            created_iso = str(item.get("createdAt", ""))
            viewed_at = item.get("viewedAt")
            if viewed_at:
                continue
            if item.get("status") not in ("REPORTED", "REOPENED"):
                continue
            if int(item.get("createdEpoch", cutoff_epoch)) <= cutoff_epoch or not created_iso:
                candidates.append(str(item["semanticIssueId"]))
        return candidates

    def is_social_kill_switch_paused(self) -> bool:
        resp = self.table.get_item(
            Key={
                "PK": DynamoKeys.global_config_pk(),
                "SK": DynamoKeys.social_kill_switch_sk(),
            }
        )
        item = resp.get("Item") or {}
        return bool(item.get("paused", False))

    def acquire_social_trigger_lock(self, semantic_issue_id: str, trigger_reason: str) -> bool:
        attr_name = f"socialTrigger_{trigger_reason}"
        try:
            self.table.update_item(
                Key={"PK": DynamoKeys.issue_pk(semantic_issue_id), "SK": DynamoKeys.meta_sk()},
                UpdateExpression=f"SET #lock = :yes, socialMediaEscalated = :yes",
                ConditionExpression="attribute_not_exists(#lock) AND #st IN (:r, :wa, :wip, :reo)",
                ExpressionAttributeNames={"#lock": attr_name, "#st": "status"},
                ExpressionAttributeValues={
                    ":yes": True,
                    ":r": "REPORTED",
                    ":wa": "WORK_ASSIGNED",
                    ":wip": "WORK_IN_PROGRESS",
                    ":reo": "REOPENED",
                },
            )
            return True
        except ClientError as exc:
            if exc.response["Error"]["Code"] == "ConditionalCheckFailedException":
                return False
            raise

    def increment_district_hourly_social_cap(self, district_code: str, cap: int) -> bool:
        bucket = time.strftime("%Y%m%d%H", time.gmtime())
        pk = f"RATELIMIT#SOCIAL#{district_code}#{bucket}"
        resp = self.table.update_item(
            Key={"PK": pk, "SK": "COUNTER"},
            UpdateExpression="ADD postCount :one SET #ttl = if_not_exists(#ttl, :exp)",
            ExpressionAttributeNames={"#ttl": "TTL"},
            ExpressionAttributeValues={":one": 1, ":exp": int(time.time()) + 7200},
            ReturnValues="UPDATED_NEW",
        )
        count = int(resp["Attributes"]["postCount"])
        return count <= cap

    def record_social_post_audit(
        self,
        semantic_issue_id: str,
        trigger_reason: str,
        post_url: str,
        caption: str,
        platform: str,
        dry_run: bool,
    ) -> None:
        now_epoch = int(time.time())
        self.table.put_item(
            Item={
                "PK": DynamoKeys.issue_pk(semantic_issue_id),
                "SK": f"SOCIAL#{now_epoch}",
                "semanticIssueId": semantic_issue_id,
                "triggerReason": trigger_reason,
                "platform": platform,
                "postUrl": post_url,
                "caption": caption,
                "dryRun": dry_run,
                "postedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(now_epoch)),
            }
        )
        self.table.update_item(
            Key={"PK": DynamoKeys.issue_pk(semantic_issue_id), "SK": DynamoKeys.meta_sk()},
            UpdateExpression="SET socialMediaPostUrl = :url, socialMediaEscalated = :yes",
            ExpressionAttributeValues={":url": post_url, ":yes": True},
        )

    def download_media_bytes(self, key: str) -> Optional[tuple[bytes, str]]:
        if not key or not self.processed_bucket:
            return None
        try:
            obj = self.s3.get_object(Bucket=self.processed_bucket, Key=key)
            raw = obj["Body"].read()
            filename = Path(key).name or "evidence.webp"
            return raw, filename
        except Exception:
            return None

    def get_official_handles(self, dept_code: str, office_id: str) -> list[str]:
        if self._directory_cache is None:
            dir_path = Path(__file__).resolve().parents[3] / "data" / "office_directory.json"
            if dir_path.exists():
                self._directory_cache = json.loads(dir_path.read_text(encoding="utf-8"))
            else:
                self._directory_cache = {}
        dept_map = self._directory_cache.get(dept_code, {})
        office_entry = dept_map.get(office_id) or dept_map.get("DEFAULT") or {}
        handles = office_entry.get("socialHandles", [])
        return [str(h) for h in handles] if isinstance(handles, list) else []
