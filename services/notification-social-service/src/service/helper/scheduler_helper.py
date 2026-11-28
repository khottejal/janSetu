import json
import os
import re
import time
import boto3


class EventBridgeSchedulerHelper:
    def __init__(self) -> None:
        region = os.getenv("AWS_REGION", "ap-south-1")
        self.scheduler = boto3.client("scheduler", region_name=region)
        self.role_arn = os.getenv("EVENTBRIDGE_SCHEDULER_ROLE_ARN", "")
        self.scanner_arn = os.getenv("SLA_SCANNER_FUNCTION_ARN", "")

    def schedule_one_shot(
        self,
        schedule_prefix: str,
        semantic_issue_id: str,
        trigger_epoch: int,
        payload: dict,
    ) -> None:
        if not self.role_arn or not self.scanner_arn:
            return
        safe_ts = max(trigger_epoch, int(time.time()) + 5)
        at_expr = time.strftime("at(%Y-%m-%dT%H:%M:%S)", time.gmtime(safe_ts))
        raw_name = f"{schedule_prefix}-{semantic_issue_id}-{safe_ts}"
        safe_name = re.sub(r"[^A-Za-z0-9_.-]", "-", raw_name)[:64]

        try:
            self.scheduler.create_schedule(
                Name=safe_name,
                ScheduleExpression=at_expr,
                ScheduleExpressionTimezone="UTC",
                FlexibleTimeWindow={"Mode": "OFF"},
                ActionAfterCompletion="DELETE",
                Target={
                    "Arn": self.scanner_arn,
                    "RoleArn": self.role_arn,
                    "Input": json.dumps(payload),
                },
            )
        except Exception:
            # Safe idempotent handling if schedule already exists
            pass
