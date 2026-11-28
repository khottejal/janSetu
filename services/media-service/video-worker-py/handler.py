import time
from typing import Any, Dict, List, Optional
import urllib.parse

from repository.impl.s3_dynamo_media_repo import S3DynamoMediaRepo
from service.helper.exif_sanitizer import MediaValidationError
from service.impl.ffmpeg_video_processor import FFmpegVideoProcessor
from service.interfaces.video_processor_interface import IVideoProcessor
from shared_contracts.logger import get_correlation_id, log_structured

_default_processor: Optional[IVideoProcessor] = None


def _get_default_processor() -> IVideoProcessor:
    global _default_processor
    if _default_processor is None:
        _default_processor = FFmpegVideoProcessor(S3DynamoMediaRepo())
    return _default_processor


def create_handler(processor: Optional[IVideoProcessor] = None):
    """Creates an S3 ObjectCreated Lambda handler with optional processor injection for testing."""

    def _lambda_handler(event: Dict[str, Any], context: Any = None) -> Dict[str, Any]:
        started = int(time.time() * 1000)
        correlation_id = get_correlation_id()
        active_processor = processor or _get_default_processor()
        processed: List[Dict[str, Any]] = []

        for record in event.get("Records", []):
            event_name = str(record.get("eventName", "ObjectCreated:Put"))
            if not event_name.startswith("ObjectCreated"):
                continue

            bucket = record["s3"]["bucket"]["name"]
            key = urllib.parse.unquote_plus(record["s3"]["object"]["key"])
            try:
                result = active_processor.process_raw_object(bucket, key)
                processed.append(result)
                log_structured(
                    correlation_id=correlation_id,
                    service="media-video-worker",
                    route=f"s3://{bucket}/{key}",
                    status=200,
                    latency_ms=int(time.time() * 1000) - started,
                    extra={
                        "trackingId": result.get("trackingId"),
                        "status": result.get("status"),
                        "duplicateSkipped": bool(result.get("duplicateSkipped", False)),
                    },
                )
            except MediaValidationError as exc:
                log_structured(
                    correlation_id=correlation_id,
                    service="media-video-worker",
                    route=f"s3://{bucket}/{key}",
                    status=400,
                    latency_ms=int(time.time() * 1000) - started,
                    extra={"errorCode": exc.error_code, "error": exc.message},
                )
                raise
            except Exception as exc:
                log_structured(
                    correlation_id=correlation_id,
                    service="media-video-worker",
                    route=f"s3://{bucket}/{key}",
                    status=500,
                    latency_ms=int(time.time() * 1000) - started,
                    extra={"error": str(exc)},
                )
                raise

        return {"processed": processed}

    return _lambda_handler


handler = create_handler()
