import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
from typing import Any, Dict, List, Optional

from PIL import Image
from PIL.TiffImagePlugin import IFDRational
import pytest

WORKER_ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = WORKER_ROOT.parents[2]
if str(WORKER_ROOT) not in sys.path:
    sys.path.insert(0, str(WORKER_ROOT))

from handler import create_handler  # noqa: E402
from repository.impl.s3_dynamo_media_repo import S3DynamoMediaRepo  # noqa: E402
from repository.interfaces.media_storage_interface import IMediaStorageRepo  # noqa: E402
from service.helper.exif_sanitizer import MediaValidationError, strip_exif_and_convert  # noqa: E402
from service.impl.ffmpeg_video_processor import FFmpegVideoProcessor, _find_ffmpeg, _find_ffprobe  # noqa: E402
from shared_contracts.error_codes import ErrorCodeEnum  # noqa: E402


class InMemoryMediaRepo(IMediaStorageRepo):
    """Mocked S3 + DynamoDB + EventBridge repository preserving DynamoDB attributes like Part 1."""

    def __init__(self) -> None:
        self.raw_objects: Dict[tuple[str, str], bytes] = {}
        self.processed_objects: Dict[str, Dict[str, Any]] = {}
        self.ddb_items: Dict[str, Dict[str, Any]] = {}
        self.events: List[Dict[str, Any]] = []
        self.download_count = 0
        self.simulate_race_on_claim = False

    def seed_pending(self, tracking_id: str, media_type: str, s3_key: str) -> None:
        self.ddb_items[tracking_id] = {
            "PK": f"MEDIA#{tracking_id}",
            "SK": "META",
            "trackingId": tracking_id,
            "status": "PENDING_UPLOAD",
            "mediaType": media_type,
            "mimeType": "image/jpeg" if media_type == "IMAGE" else "video/mp4",
            "s3ObjectKey": s3_key,
            "latitude": 19.1198,
            "longitude": 72.8465,
            "capturedBy": "citizen_test_1",
        }

    def get_media_meta(self, tracking_id: str) -> Optional[Dict[str, Any]]:
        item = self.ddb_items.get(tracking_id)
        return dict(item) if item else None

    def download_raw(self, raw_bucket: str, raw_key: str, dest_path: str) -> None:
        self.download_count += 1
        data = self.raw_objects[(raw_bucket, raw_key)]
        with open(dest_path, "wb") as f:
            f.write(data)

    def upload_processed(self, local_path: str, dest_key: str, content_type: str) -> str:
        with open(local_path, "rb") as f:
            self.processed_objects[dest_key] = {
                "bytes": f.read(),
                "contentType": content_type,
            }
        return dest_key

    def mark_processing(self, tracking_id: str) -> bool:
        item = self.ddb_items.get(tracking_id)
        if not item or item.get("status") != "PENDING_UPLOAD":
            return False
        if self.simulate_race_on_claim:
            item["status"] = "PROCESSING"
            return False
        item["status"] = "PROCESSING"
        return True

    def mark_ready(
        self,
        tracking_id: str,
        processed_key: str,
        thumbnail_key: str,
        keyframe_keys: List[str],
    ) -> None:
        item = self.ddb_items[tracking_id]
        item["status"] = "READY"
        item["processedKey"] = processed_key
        item["thumbnailKey"] = thumbnail_key
        item["keyframeKeys"] = keyframe_keys

    def mark_failed(self, tracking_id: str, error_message: str) -> None:
        if tracking_id in self.ddb_items:
            self.ddb_items[tracking_id]["status"] = "FAILED"
            self.ddb_items[tracking_id]["errorMessage"] = error_message[:500]

    def publish_media_ready(
        self, tracking_id: str, media_type: str, keyframe_keys: List[str]
    ) -> None:
        self.events.append(
            {
                "Source": "jansetu.media",
                "DetailType": "media.ready",
                "Detail": {
                    "trackingId": tracking_id,
                    "mediaType": media_type,
                    "keyframeKeys": keyframe_keys,
                },
            }
        )


def _s3_event(bucket: str, key: str) -> Dict[str, Any]:
    return {
        "Records": [
            {
                "eventName": "ObjectCreated:Put",
                "s3": {"bucket": {"name": bucket}, "object": {"key": key}},
            }
        ]
    }


def _make_sample_mp4(dest: Path, duration_sec: float, size_expr: str = "1280x720") -> None:
    ffmpeg_bin = _find_ffmpeg()
    subprocess.run(
        [
            ffmpeg_bin,
            "-y",
            "-f",
            "lavfi",
            "-i",
            f"testsrc=duration={duration_sec}:size={size_expr}:rate=10",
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


def test_ffmpeg_and_ffprobe_available():
    ffmpeg_bin = _find_ffmpeg()
    ffprobe_bin = _find_ffprobe()
    assert Path(ffmpeg_bin).exists()
    assert Path(ffprobe_bin).exists()


@pytest.mark.parametrize("filename", ["pothole.jpg", "garbage.jpg"])
def test_image_processing_with_real_test_data(filename: str, tmp_path: Path):
    img_path = REPO_ROOT / "test-data" / filename
    if not img_path.exists():
        img_path = tmp_path / filename
        _make_sample_jpeg(img_path)

    repo = InMemoryMediaRepo()
    tracking_id = f"med_trk_{filename.split('.')[0]}"
    raw_key = f"raw/IMAGE/2026/{tracking_id}.jpg"
    repo.raw_objects[("jansetu-media-raw-289436350200-dev", raw_key)] = img_path.read_bytes()
    repo.seed_pending(tracking_id, "IMAGE", raw_key)

    lambda_fn = create_handler(FFmpegVideoProcessor(repo))
    resp = lambda_fn(_s3_event("jansetu-media-raw-289436350200-dev", raw_key))

    assert resp["processed"][0]["status"] == "READY"
    assert resp["processed"][0]["processedKey"] == f"images/{tracking_id}.webp"
    assert resp["processed"][0]["thumbnailKey"] == f"images/{tracking_id}.webp"
    assert resp["processed"][0]["keyframeKeys"] == [f"keyframes/{tracking_id}/kf_1.jpg"]

    # Verify processed S3 artifacts & DynamoDB state (preserving lat/lon)
    assert f"images/{tracking_id}.webp" in repo.processed_objects
    assert repo.processed_objects[f"images/{tracking_id}.webp"]["contentType"] == "image/webp"
    assert f"keyframes/{tracking_id}/kf_1.jpg" in repo.processed_objects
    assert repo.processed_objects[f"keyframes/{tracking_id}/kf_1.jpg"]["contentType"] == "image/jpeg"

    item = repo.ddb_items[tracking_id]
    assert item["status"] == "READY"
    assert item["latitude"] == 19.1198
    assert item["longitude"] == 72.8465
    assert len(repo.events) == 1
    assert repo.events[0]["DetailType"] == "media.ready"


def test_exif_removal_preserves_dynamo_coordinates(tmp_path: Path):
    src = tmp_path / "with_exif.jpg"
    webp_out = tmp_path / "out.webp"
    jpg_out = tmp_path / "out.jpg"

    img = Image.new("RGB", (400, 300), color=(120, 80, 40))
    exif = Image.Exif()
    exif[0x010F] = "PixelPhone"  # Make
    exif[0x0110] = "Pixel 9"     # Model
    exif[0x8825] = {1: "N", 2: (IFDRational(19, 1), IFDRational(7, 1), IFDRational(11, 1))}  # GPSInfo
    img.save(src, format="JPEG", exif=exif)

    with Image.open(src) as before:
        assert len(before.getexif()) > 0

    strip_exif_and_convert(str(src), str(webp_out), str(jpg_out))

    for cleaned in (webp_out, jpg_out):
        with Image.open(cleaned) as after:
            assert len(after.getexif()) == 0
            assert "exif" not in after.info


def test_video_processing_end_to_end(tmp_path: Path):
    road_damage_path = REPO_ROOT / "test-data" / "road_damage.mp4"
    if not road_damage_path.exists():
        # Create temporary 3-second 1080p MP4 with metadata when test-data/road_damage.mp4 is absent
        road_damage_path = tmp_path / "road_damage.mp4"
        _make_sample_mp4(road_damage_path, duration_sec=3.0, size_expr="1920x1080")

    repo = InMemoryMediaRepo()
    tracking_id = "med_trk_vid001"
    raw_key = f"raw/VIDEO/2026/{tracking_id}.mp4"
    repo.raw_objects[("jansetu-media-raw-289436350200-dev", raw_key)] = road_damage_path.read_bytes()
    repo.seed_pending(tracking_id, "VIDEO", raw_key)

    lambda_fn = create_handler(FFmpegVideoProcessor(repo))
    resp = lambda_fn(_s3_event("jansetu-media-raw-289436350200-dev", raw_key))

    result = resp["processed"][0]
    assert result["status"] == "READY"
    assert result["processedKey"] == f"video/{tracking_id}.mp4"
    assert result["thumbnailKey"] == f"thumbs/{tracking_id}.webp"
    assert 1 <= len(result["keyframeKeys"]) <= 5
    assert result["keyframeKeys"][0] == f"keyframes/{tracking_id}/kf_1.jpg"

    # Verify transcoded video is scaled to <=720p and device metadata stripped
    out_mp4 = tmp_path / "verify.mp4"
    out_mp4.write_bytes(repo.processed_objects[f"video/{tracking_id}.mp4"]["bytes"])
    probe = json.loads(
        subprocess.check_output(
            [_find_ffprobe(), "-v", "error", "-show_format", "-show_streams", "-of", "json", str(out_mp4)],
            text=True,
        )
    )
    video_stream = next(s for s in probe["streams"] if s["codec_type"] == "video")
    assert int(video_stream["height"]) == 720
    assert "location" not in probe.get("format", {}).get("tags", {})


def test_corrupted_and_unsupported_media_rejected(tmp_path: Path):
    repo = InMemoryMediaRepo()
    processor = FFmpegVideoProcessor(repo)

    # 1. Corrupted image bytes
    corrupt_key = "raw/IMAGE/2026/med_trk_corrupt1.jpg"
    repo.raw_objects[("raw-bkt", corrupt_key)] = b"\xff\xd8\xff\xe0not-a-valid-jpeg-payload"
    repo.seed_pending("med_trk_corrupt1", "IMAGE", corrupt_key)
    with pytest.raises(MediaValidationError):
        processor.process_raw_object("raw-bkt", corrupt_key)
    assert repo.ddb_items["med_trk_corrupt1"]["status"] == "FAILED"
    assert len(repo.events) == 0

    # 2. Unsupported image format (GIF disguised as .jpg)
    gif_path = tmp_path / "fake.jpg"
    Image.new("RGB", (64, 64), color=(10, 20, 30)).save(gif_path, format="GIF")
    gif_key = "raw/IMAGE/2026/med_trk_gif1.jpg"
    repo.raw_objects[("raw-bkt", gif_key)] = gif_path.read_bytes()
    repo.seed_pending("med_trk_gif1", "IMAGE", gif_key)
    with pytest.raises(MediaValidationError):
        processor.process_raw_object("raw-bkt", gif_key)
    assert repo.ddb_items["med_trk_gif1"]["status"] == "FAILED"

    # 3. Corrupted video bytes
    corrupt_vid_key = "raw/VIDEO/2026/med_trk_corruptvid.mp4"
    repo.raw_objects[("raw-bkt", corrupt_vid_key)] = b"this is not an mp4 video"
    repo.seed_pending("med_trk_corruptvid", "VIDEO", corrupt_vid_key)
    with pytest.raises(MediaValidationError):
        processor.process_raw_object("raw-bkt", corrupt_vid_key)
    assert repo.ddb_items["med_trk_corruptvid"]["status"] == "FAILED"


def test_oversized_files_and_excessive_video_duration_rejected(tmp_path: Path):
    repo = InMemoryMediaRepo()
    processor = FFmpegVideoProcessor(repo)

    # 1. Oversized image (> 2 MB)
    big_img_key = "raw/IMAGE/2026/med_trk_bigimg.jpg"
    repo.raw_objects[("raw-bkt", big_img_key)] = b"0" * (2 * 1024 * 1024 + 1)
    repo.seed_pending("med_trk_bigimg", "IMAGE", big_img_key)
    with pytest.raises(MediaValidationError):
        processor.process_raw_object("raw-bkt", big_img_key)
    assert repo.ddb_items["med_trk_bigimg"]["status"] == "FAILED"

    # 2. Oversized video (> 25 MB)
    big_vid_key = "raw/VIDEO/2026/med_trk_bigvid.mp4"
    repo.raw_objects[("raw-bkt", big_vid_key)] = b"0" * (25 * 1024 * 1024 + 1)
    repo.seed_pending("med_trk_bigvid", "VIDEO", big_vid_key)
    with pytest.raises(MediaValidationError):
        processor.process_raw_object("raw-bkt", big_vid_key)
    assert repo.ddb_items["med_trk_bigvid"]["status"] == "FAILED"

    # 3. Excessive duration video (> 15s)
    long_mp4 = tmp_path / "long.mp4"
    _make_sample_mp4(long_mp4, duration_sec=16.5, size_expr="320x240")
    long_key = "raw/VIDEO/2026/med_trk_longvid.mp4"
    repo.raw_objects[("raw-bkt", long_key)] = long_mp4.read_bytes()
    repo.seed_pending("med_trk_longvid", "VIDEO", long_key)
    with pytest.raises(MediaValidationError) as exc_info:
        processor.process_raw_object("raw-bkt", long_key)
    assert exc_info.value.error_code == ErrorCodeEnum.VIDEO_DURATION_EXCEEDED.value
    assert repo.ddb_items["med_trk_longvid"]["status"] == "FAILED"


def test_duplicate_s3_event_handling_and_temp_cleanup(monkeypatch, tmp_path: Path):
    created_dirs: List[Path] = []
    real_mkdtemp = __import__("tempfile").mkdtemp

    def tracking_mkdtemp(prefix: str = "tmp"):
        d = Path(real_mkdtemp(prefix=prefix, dir=tmp_path))
        created_dirs.append(d)
        return str(d)

    monkeypatch.setattr("service.impl.ffmpeg_video_processor.tempfile.mkdtemp", tracking_mkdtemp)

    img_path = REPO_ROOT / "test-data" / "pothole.jpg"
    if not img_path.exists():
        img_path = tmp_path / "pothole.jpg"
        _make_sample_jpeg(img_path)
    repo = InMemoryMediaRepo()
    tracking_id = "med_trk_dup01"
    raw_key = f"raw/IMAGE/2026/{tracking_id}.jpg"
    repo.raw_objects[("raw-bkt", raw_key)] = img_path.read_bytes()
    repo.seed_pending(tracking_id, "IMAGE", raw_key)

    lambda_fn = create_handler(FFmpegVideoProcessor(repo))
    first = lambda_fn(_s3_event("raw-bkt", raw_key))
    second = lambda_fn(_s3_event("raw-bkt", raw_key))

    assert first["processed"][0]["status"] == "READY"
    assert second["processed"][0]["duplicateSkipped"] is True
    assert repo.download_count == 1
    assert len(repo.events) == 1
    assert len(created_dirs) == 1
    assert not created_dirs[0].exists()

    # Simulate concurrent claim race in DynamoDB ConditionalCheckFailedException
    repo_race = InMemoryMediaRepo()
    repo_race.raw_objects[("raw-bkt", raw_key)] = img_path.read_bytes()
    repo_race.seed_pending(tracking_id, "IMAGE", raw_key)
    repo_race.simulate_race_on_claim = True
    race_resp = create_handler(FFmpegVideoProcessor(repo_race))(_s3_event("raw-bkt", raw_key))
    assert race_resp["processed"][0]["duplicateSkipped"] is True
    assert repo_race.download_count == 0


def test_s3_dynamo_media_repo_with_mocked_boto3():
    class FakeConditionalCheckFailed(Exception):
        pass

    class FakeExceptions:
        ConditionalCheckFailedException = FakeConditionalCheckFailed

    class FakeMetaClient:
        exceptions = FakeExceptions()

    class FakeMeta:
        client = FakeMetaClient()

    class FakeTable:
        meta = FakeMeta()

        def __init__(self) -> None:
            self.calls: List[tuple[str, Dict[str, Any]]] = []
            self.fail_conditional = False

        def get_item(self, **kwargs):
            self.calls.append(("get_item", kwargs))
            return {"Item": {"PK": "MEDIA#t1", "SK": "META", "status": "PENDING_UPLOAD"}}

        def update_item(self, **kwargs):
            self.calls.append(("update_item", kwargs))
            if self.fail_conditional:
                raise FakeConditionalCheckFailed("condition failed")
            return {}

    class FakeS3:
        def __init__(self) -> None:
            self.uploads: List[tuple[str, str, str, Dict[str, Any]]] = []

        def download_file(self, bucket, key, dest):
            pass

        def upload_file(self, local_path, bucket, key, ExtraArgs=None):
            self.uploads.append((local_path, bucket, key, ExtraArgs or {}))

    class FakeEB:
        def __init__(self) -> None:
            self.entries: List[Dict[str, Any]] = []

        def put_events(self, Entries):
            self.entries.extend(Entries)
            return {"FailedEntryCount": 0}

    table = FakeTable()
    s3 = FakeS3()
    eb = FakeEB()
    repo = S3DynamoMediaRepo(
        s3_client=s3,
        eb_client=eb,
        dynamo_table=table,
        processed_bucket="jansetu-media-processed-289436350200-dev",
        event_bus_name="jansetu-bus-dev",
    )

    meta = repo.get_media_meta("t1")
    assert meta["PK"] == "MEDIA#t1"
    assert meta["SK"] == "META"
    assert repo.mark_processing("t1") is True

    table.fail_conditional = True
    assert repo.mark_processing("t1") is False

    table.fail_conditional = False
    repo.mark_ready("t1", "images/t1.webp", "images/t1.webp", ["keyframes/t1/kf_1.jpg"])
    repo.publish_media_ready("t1", "IMAGE", ["keyframes/t1/kf_1.jpg"])
    assert eb.entries[0]["EventBusName"] == "jansetu-bus-dev"
    assert eb.entries[0]["DetailType"] == "media.ready"
