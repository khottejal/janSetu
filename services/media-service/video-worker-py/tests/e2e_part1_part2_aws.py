import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import urllib.request

import boto3
from PIL import Image

WORKER_ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = WORKER_ROOT.parents[2]
PART1_CONTROLLER = REPO_ROOT / "services" / "media-service" / "api-presigner-ts" / "dist" / "controller" / "mediaController.js"

if str(WORKER_ROOT) not in sys.path:
    sys.path.insert(0, str(WORKER_ROOT))

# Configure required environment variables
os.environ.setdefault("AWS_REGION", "ap-south-1")
os.environ.setdefault("RAW_BUCKET", "jansetu-media-raw-289436350200-dev")
os.environ.setdefault("PROCESSED_BUCKET", "jansetu-media-processed-289436350200-dev")
os.environ.setdefault("DYNAMO_TABLE_NAME", "JanSetuMasterTable-dev")
os.environ.setdefault("EVENT_BUS_NAME", "jansetu-bus-dev")

from handler import create_handler  # noqa: E402
from repository.impl.s3_dynamo_media_repo import S3DynamoMediaRepo  # noqa: E402
from service.helper.exif_sanitizer import MediaValidationError  # noqa: E402
from service.impl.ffmpeg_video_processor import FFmpegVideoProcessor, _find_ffmpeg, _find_ffprobe  # noqa: E402

REGION = os.environ["AWS_REGION"]
RAW_BUCKET = os.environ["RAW_BUCKET"]
PROCESSED_BUCKET = os.environ["PROCESSED_BUCKET"]
TABLE_NAME = os.environ["DYNAMO_TABLE_NAME"]
EVENT_BUS = os.environ["EVENT_BUS_NAME"]
TEST_USER_ID = "inttest_citizen_e2e_01"
OTHER_USER_ID = "inttest_citizen_e2e_unauth_02"


def redact_url(raw_url: str) -> str:
    base, _, _ = raw_url.partition("?")
    return f"{base}?[REDACTED]"


def invoke_part1_lambda(event: dict) -> dict:
    node_code = (
        "const { handler } = require(process.argv[1]);"
        "let raw = '';"
        "process.stdin.on('data', c => raw += c);"
        "process.stdin.on('end', async () => {"
        "  const res = await handler(JSON.parse(raw));"
        "  process.stdout.write(JSON.stringify(res));"
        "});"
    )
    proc = subprocess.run(
        ["node", "-e", node_code, str(PART1_CONTROLLER)],
        input=json.dumps(event),
        text=True,
        capture_output=True,
        check=True,
    )
    # handler logs structured JSON to stdout before our process.stdout.write; take last line
    last_line = proc.stdout.strip().splitlines()[-1]
    return json.loads(last_line)


def http_put_bytes(url: str, data: bytes, content_type: str) -> int:
    req = urllib.request.Request(url, data=data, method="PUT", headers={"Content-Type": content_type})
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.status


def http_get_bytes(url: str) -> tuple[int, str, bytes]:
    with urllib.request.urlopen(url, timeout=30) as resp:
        return resp.status, resp.headers.get("Content-Type", ""), resp.read()


class ObservingRepo(S3DynamoMediaRepo):
    """Real AWS S3DynamoMediaRepo that records live PROCESSING verification & EventBridge response."""

    def __init__(self) -> None:
        super().__init__()
        self.observed_processing_statuses: dict[str, str] = {}
        self.observed_eb_responses: dict[str, dict] = {}
        real_eb = self.eb

        class _EbObserver:
            def __init__(self, outer: "ObservingRepo") -> None:
                self._outer = outer

            def put_events(self, **kwargs):
                resp = real_eb.put_events(**kwargs)
                entries = kwargs.get("Entries", [])
                if entries:
                    detail = json.loads(entries[0]["Detail"])
                    tid = detail.get("trackingId", "unknown")
                    self._outer.observed_eb_responses[tid] = {
                        "FailedEntryCount": resp.get("FailedEntryCount"),
                        "EventId": (resp.get("Entries") or [{}])[0].get("EventId"),
                    }
                return resp

        self.eb = _EbObserver(self)

    def mark_processing(self, tracking_id: str) -> bool:
        claimed = super().mark_processing(tracking_id)
        if claimed:
            meta = self.get_media_meta(tracking_id)
            self.observed_processing_statuses[tracking_id] = str(meta.get("status")) if meta else "MISSING"
        return claimed


def verify_s3_image_clean(s3_client, bucket: str, key: str) -> dict:
    head = s3_client.head_object(Bucket=bucket, Key=key)
    with s3_client.get_object(Bucket=bucket, Key=key)["Body"] as body:
        payload = body.read()
    with tempfile.NamedTemporaryFile(suffix=Path(key).suffix, delete=False) as tmp:
        tmp.write(payload)
        tmp_path = tmp.name
    try:
        with Image.open(tmp_path) as img:
            img.load()
            exif_len = len(img.getexif())
            has_exif_info = "exif" in img.info
            fmt = img.format
            size = img.size
    finally:
        os.unlink(tmp_path)
    return {
        "key": key,
        "contentType": head.get("ContentType"),
        "contentLength": head.get("ContentLength"),
        "format": fmt,
        "dimensions": list(size),
        "exifTagCount": exif_len,
        "hasExifInfo": has_exif_info,
    }


def make_synthetic_video(dest: Path, duration_sec: float = 3.0) -> bytes:
    ffmpeg_bin = _find_ffmpeg()
    subprocess.run(
        [
            ffmpeg_bin,
            "-y",
            "-f",
            "lavfi",
            "-i",
            f"testsrc=duration={duration_sec}:size=1280x720:rate=10",
            "-f",
            "lavfi",
            "-i",
            f"sine=frequency=440:duration={duration_sec}",
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "aac",
            "-metadata",
            "location=+19.1198+072.8465/",
            "-shortest",
            str(dest),
        ],
        check=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    return dest.read_bytes()


def run_happy_path_case(
    label: str,
    media_type: str,
    mime_type: str,
    payload: bytes,
    repo: ObservingRepo,
    part2_handler,
    s3_client,
    ddb_table,
) -> dict:
    # 1-2. Invoke Part 1 POST /v1/media/presign-upload
    presign_res = invoke_part1_lambda(
        {
            "rawPath": "/v1/media/presign-upload",
            "headers": {"x-correlation-id": f"e2e-{label}-presign"},
            "requestContext": {
                "http": {"method": "POST"},
                "authorizer": {"lambda": {"userId": TEST_USER_ID, "role": "CITIZEN"}},
            },
            "body": json.dumps(
                {
                    "mediaType": media_type,
                    "mimeType": mime_type,
                    "fileSizeBytes": len(payload),
                    **({"durationSeconds": 3.0} if media_type == "VIDEO" else {}),
                    "captureMode": "ENVIRONMENT_CAMERA",
                    "latitude": 19.1198,
                    "longitude": 72.8465,
                }
            ),
        }
    )
    assert presign_res["statusCode"] == 201, presign_res
    presign_data = json.loads(presign_res["body"])["data"]
    tracking_id = presign_data["trackingId"]
    raw_key = presign_data["s3ObjectKey"]
    upload_url = presign_data["presignedUrl"]

    # 3. Upload via presigned PUT URL
    put_status = http_put_bytes(upload_url, payload, mime_type)
    assert put_status == 200

    # 4. Verify raw S3 object + DynamoDB PENDING_UPLOAD
    raw_head = s3_client.head_object(Bucket=RAW_BUCKET, Key=raw_key)
    pending_item = ddb_table.get_item(Key={"PK": f"MEDIA#{tracking_id}", "SK": "META"})["Item"]
    assert pending_item["status"] == "PENDING_UPLOAD"

    # 5-6. Construct S3 ObjectCreated event and invoke Part 2 handler
    s3_event = {
        "Records": [
            {
                "eventName": "ObjectCreated:Put",
                "s3": {"bucket": {"name": RAW_BUCKET}, "object": {"key": raw_key}},
            }
        ]
    }
    p2_res = part2_handler(s3_event, None)
    assert p2_res["processed"][0]["status"] == "READY"
    assert repo.observed_processing_statuses.get(tracking_id) == "PROCESSING"

    # 8-10. Verify DynamoDB READY + processed S3 objects + EXIF removal
    ready_item = ddb_table.get_item(Key={"PK": f"MEDIA#{tracking_id}", "SK": "META"})["Item"]
    assert ready_item["status"] == "READY"
    assert float(ready_item["latitude"]) == 19.1198
    assert float(ready_item["longitude"]) == 72.8465
    processed_key = ready_item["processedKey"]
    thumbnail_key = ready_item["thumbnailKey"]
    keyframe_keys = ready_item["keyframeKeys"]

    if media_type == "IMAGE":
        processed_check = verify_s3_image_clean(s3_client, PROCESSED_BUCKET, processed_key)
        assert processed_check["exifTagCount"] == 0 and not processed_check["hasExifInfo"]
        kf_check = verify_s3_image_clean(s3_client, PROCESSED_BUCKET, keyframe_keys[0])
        assert kf_check["exifTagCount"] == 0 and not kf_check["hasExifInfo"]
        artifact_checks = {"processed": processed_check, "keyframe1": kf_check}
    else:
        vid_head = s3_client.head_object(Bucket=PROCESSED_BUCKET, Key=processed_key)
        thumb_check = verify_s3_image_clean(s3_client, PROCESSED_BUCKET, thumbnail_key)
        kf_check = verify_s3_image_clean(s3_client, PROCESSED_BUCKET, keyframe_keys[0])
        artifact_checks = {
            "processedVideo": {
                "key": processed_key,
                "contentType": vid_head.get("ContentType"),
                "contentLength": vid_head.get("ContentLength"),
            },
            "thumbnail": thumb_check,
            "keyframe1": kf_check,
            "keyframeCount": len(keyframe_keys),
        }

    # 11. EventBridge publication verification
    eb_info = repo.observed_eb_responses.get(tracking_id, {})
    assert eb_info.get("FailedEntryCount") == 0

    # 12-13. Part 1 GET /v1/media/{trackingId} + fetch presigned preview URLs
    get_res = invoke_part1_lambda(
        {
            "rawPath": f"/v1/media/{tracking_id}",
            "headers": {"x-correlation-id": f"e2e-{label}-get"},
            "requestContext": {
                "http": {"method": "GET"},
                "authorizer": {"lambda": {"userId": TEST_USER_ID, "role": "CITIZEN"}},
            },
        }
    )
    assert get_res["statusCode"] == 200, get_res
    get_data = json.loads(get_res["body"])["data"]
    assert get_data["status"] == "READY"
    p_status, p_ctype, p_bytes = http_get_bytes(get_data["processedUrl"])
    t_status, t_ctype, t_bytes = http_get_bytes(get_data["thumbnailUrl"])
    assert p_status == 200 and len(p_bytes) > 0
    assert t_status == 200 and len(t_bytes) > 0

    # Verify unauthorized citizen blocked (403)
    unauth_get = invoke_part1_lambda(
        {
            "rawPath": f"/v1/media/{tracking_id}",
            "headers": {"x-correlation-id": f"e2e-{label}-unauth"},
            "requestContext": {
                "http": {"method": "GET"},
                "authorizer": {"lambda": {"userId": OTHER_USER_ID, "role": "CITIZEN"}},
            },
        }
    )
    assert unauth_get["statusCode"] == 403

    # 14. Duplicate S3 event check
    dup_res = part2_handler(s3_event, None)
    assert dup_res["processed"][0]["duplicateSkipped"] is True

    return {
        "case": label,
        "trackingId": tracking_id,
        "rawKey": raw_key,
        "rawBytes": raw_head["ContentLength"],
        "processedKey": processed_key,
        "thumbnailKey": thumbnail_key,
        "keyframeKeys": keyframe_keys,
        "observedProcessingTransition": repo.observed_processing_statuses.get(tracking_id),
        "finalDynamoStatus": ready_item["status"],
        "eventBridge": eb_info,
        "previewFetch": {
            "processedHttp": p_status,
            "processedContentType": p_ctype,
            "processedBytes": len(p_bytes),
            "processedUrlRedacted": redact_url(get_data["processedUrl"]),
            "thumbnailHttp": t_status,
            "thumbnailContentType": t_ctype,
            "thumbnailBytes": len(t_bytes),
        },
        "duplicateSkipped": dup_res["processed"][0]["duplicateSkipped"],
        "artifactChecks": artifact_checks,
    }


def run_corrupted_case(part2_handler, ddb_table) -> dict:
    corrupt_bytes = b"\xff\xd8\xff\xe0CORRUPTED_E2E_INTEGRATION_TEST_DATA"
    presign_res = invoke_part1_lambda(
        {
            "rawPath": "/v1/media/presign-upload",
            "headers": {"x-correlation-id": "e2e-corrupt-presign"},
            "requestContext": {
                "http": {"method": "POST"},
                "authorizer": {"lambda": {"userId": TEST_USER_ID, "role": "CITIZEN"}},
            },
            "body": json.dumps(
                {
                    "mediaType": "IMAGE",
                    "mimeType": "image/jpeg",
                    "fileSizeBytes": len(corrupt_bytes),
                    "captureMode": "ENVIRONMENT_CAMERA",
                    "latitude": 19.1198,
                    "longitude": 72.8465,
                }
            ),
        }
    )
    assert presign_res["statusCode"] == 201
    data = json.loads(presign_res["body"])["data"]
    tracking_id = data["trackingId"]
    raw_key = data["s3ObjectKey"]
    assert http_put_bytes(data["presignedUrl"], corrupt_bytes, "image/jpeg") == 200

    raised = False
    try:
        part2_handler(
            {
                "Records": [
                    {
                        "eventName": "ObjectCreated:Put",
                        "s3": {"bucket": {"name": RAW_BUCKET}, "object": {"key": raw_key}},
                    }
                ]
            },
            None,
        )
    except MediaValidationError:
        raised = True
    assert raised, "Expected MediaValidationError for corrupted JPEG"

    failed_item = ddb_table.get_item(Key={"PK": f"MEDIA#{tracking_id}", "SK": "META"})["Item"]
    assert failed_item["status"] == "FAILED"

    get_res = invoke_part1_lambda(
        {
            "rawPath": f"/v1/media/{tracking_id}",
            "headers": {"x-correlation-id": "e2e-corrupt-get"},
            "requestContext": {
                "http": {"method": "GET"},
                "authorizer": {"lambda": {"userId": TEST_USER_ID, "role": "CITIZEN"}},
            },
        }
    )
    assert get_res["statusCode"] == 200
    get_data = json.loads(get_res["body"])["data"]
    assert get_data["status"] == "FAILED"
    return {
        "case": "corrupted_image",
        "trackingId": tracking_id,
        "rawKey": raw_key,
        "finalDynamoStatus": failed_item["status"],
        "errorMessage": failed_item.get("errorMessage"),
        "part1GetHttp": get_res["statusCode"],
    }


def run_failure_recovery_checks(repo: ObservingRepo, part2_handler, ddb_table) -> dict:
    # Check 1: Interrupted PROCESSING state leaves record non-recoverable on S3 retry
    presign_res = invoke_part1_lambda(
        {
            "rawPath": "/v1/media/presign-upload",
            "headers": {"x-correlation-id": "e2e-interrupted-presign"},
            "requestContext": {
                "http": {"method": "POST"},
                "authorizer": {"lambda": {"userId": TEST_USER_ID, "role": "CITIZEN"}},
            },
            "body": json.dumps(
                {
                    "mediaType": "IMAGE",
                    "mimeType": "image/jpeg",
                    "fileSizeBytes": 1024,
                    "captureMode": "ENVIRONMENT_CAMERA",
                    "latitude": 19.1198,
                    "longitude": 72.8465,
                }
            ),
        }
    )
    tid = json.loads(presign_res["body"])["data"]["trackingId"]
    raw_key = json.loads(presign_res["body"])["data"]["s3ObjectKey"]
    # Simulate worker claiming PROCESSING then crashing before finishing
    assert repo.mark_processing(tid) is True
    retry_res = part2_handler(
        {
            "Records": [
                {
                    "eventName": "ObjectCreated:Put",
                    "s3": {"bucket": {"name": RAW_BUCKET}, "object": {"key": raw_key}},
                }
            ]
        },
        None,
    )
    stuck_item = ddb_table.get_item(Key={"PK": f"MEDIA#{tid}", "SK": "META"})["Item"]
    return {
        "interruptedProcessingTest": {
            "trackingId": tid,
            "dynamoStatusAfterCrashAndRetry": stuck_item["status"],
            "retryDuplicateSkipped": retry_res["processed"][0].get("duplicateSkipped"),
            "gap": "No processingStartedAt lease timeout; crashed PROCESSING record is permanently skipped on retries.",
        }
    }


def main() -> None:
    s3_client = boto3.client("s3", region_name=REGION)
    ddb_table = boto3.resource("dynamodb", region_name=REGION).Table(TABLE_NAME)
    eb_client = boto3.client("events", region_name=REGION)
    sqs_client = boto3.client("sqs", region_name=REGION)

    # Pre-check EventBridge rules & SQS queue counts
    rules = eb_client.list_rules(EventBusName=EVENT_BUS).get("Rules", [])
    q_url = f"https://sqs.{REGION}.amazonaws.com/289436350200/jansetu-notification-queue-dev"
    q_before = sqs_client.get_queue_attributes(
        QueueUrl=q_url, AttributeNames=["ApproximateNumberOfMessages"]
    )["Attributes"]["ApproximateNumberOfMessages"]

    repo = ObservingRepo()
    part2_handler = create_handler(FFmpegVideoProcessor(repo))

    cases = []
    # Case 1: pothole.jpg
    pothole_bytes = (REPO_ROOT / "test-data" / "pothole.jpg").read_bytes()
    cases.append(
        run_happy_path_case("pothole_jpg", "IMAGE", "image/jpeg", pothole_bytes, repo, part2_handler, s3_client, ddb_table)
    )

    # Case 2: garbage.jpg
    garbage_bytes = (REPO_ROOT / "test-data" / "garbage.jpg").read_bytes()
    cases.append(
        run_happy_path_case("garbage_jpg", "IMAGE", "image/jpeg", garbage_bytes, repo, part2_handler, s3_client, ddb_table)
    )

    # Case 3: water_leakage.jpg (if available)
    water_path = REPO_ROOT / "test-data" / "water_leakage.jpg"
    if water_path.exists():
        cases.append(
            run_happy_path_case("water_leakage_jpg", "IMAGE", "image/jpeg", water_path.read_bytes(), repo, part2_handler, s3_client, ddb_table)
        )

    # Case 4: video (road_damage.mp4 if available, else synthetic MP4)
    road_vid = REPO_ROOT / "test-data" / "road_damage.mp4"
    with tempfile.TemporaryDirectory() as tmpdir:
        if road_vid.exists():
            vid_bytes = road_vid.read_bytes()
            vid_label = "road_damage_mp4"
        else:
            vid_bytes = make_synthetic_video(Path(tmpdir) / "synthetic_road_damage.mp4", duration_sec=3.0)
            vid_label = "synthetic_road_damage_mp4"
        cases.append(
            run_happy_path_case(vid_label, "VIDEO", "video/mp4", vid_bytes, repo, part2_handler, s3_client, ddb_table)
        )

    corrupt_result = run_corrupted_case(part2_handler, ddb_table)
    recovery_checks = run_failure_recovery_checks(repo, part2_handler, ddb_table)

    q_after = sqs_client.get_queue_attributes(
        QueueUrl=q_url, AttributeNames=["ApproximateNumberOfMessages"]
    )["Attributes"]["ApproximateNumberOfMessages"]

    summary = {
        "environment": {
            "region": REGION,
            "rawBucket": RAW_BUCKET,
            "processedBucket": PROCESSED_BUCKET,
            "dynamoTable": TABLE_NAME,
            "eventBus": EVENT_BUS,
            "ffmpeg": _find_ffmpeg(),
            "ffprobe": _find_ffprobe(),
        },
        "eventBridgeRuleCount": len(rules),
        "sqsQueueMessagesBefore": q_before,
        "sqsQueueMessagesAfter": q_after,
        "happyPathCases": cases,
        "corruptedMediaCase": corrupt_result,
        "failureRecoveryChecks": recovery_checks,
    }
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
