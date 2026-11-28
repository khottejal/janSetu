import glob
import json
import os
import shutil
import subprocess
import tempfile
from typing import Any, Dict, List, Tuple

from repository.interfaces.media_storage_interface import IMediaStorageRepo
from service.helper.exif_sanitizer import MediaValidationError, strip_exif_and_convert
from service.interfaces.video_processor_interface import IVideoProcessor
from shared_contracts.error_codes import ErrorCodeEnum

MAX_VIDEO_BYTES = 25 * 1024 * 1024  # 25 MB
MAX_VIDEO_SECONDS = 15.0
ALLOWED_VIDEO_CONTAINERS = {"mp4", "mov", "m4a", "3gp", "3g2", "mj2", "webm", "matroska"}


def _find_binary(env_var: str, binary_name: str, opt_paths: List[str]) -> str:
    env_path = os.getenv(env_var)
    if env_path and os.path.exists(env_path):
        return env_path
    for candidate in opt_paths:
        if os.path.exists(candidate):
            return candidate
    found = shutil.which(binary_name)
    if not found:
        raise RuntimeError(f"{binary_name} binary not found in {opt_paths} or PATH.")
    return found


def _find_ffmpeg() -> str:
    return _find_binary("FFMPEG_BIN", "ffmpeg", ["/opt/bin/ffmpeg", "/opt/ffmpeg/ffmpeg"])


def _find_ffprobe() -> str:
    return _find_binary("FFPROBE_BIN", "ffprobe", ["/opt/bin/ffprobe", "/opt/ffmpeg/ffprobe"])


class FFmpegVideoProcessor(IVideoProcessor):
    """Validates, sanitizes, transcodes, and extracts keyframes for raw civic images and videos."""

    def __init__(self, repo: IMediaStorageRepo) -> None:
        self.repo = repo

    def _parse_key(self, raw_s3_key: str) -> Tuple[str, str]:
        # Key format from Part 1: raw/{IMAGE|VIDEO}/{year}/{trackingId}.{ext}
        parts = [p for p in raw_s3_key.split("/") if p]
        if len(parts) < 4 or parts[0] != "raw":
            raise MediaValidationError(
                ErrorCodeEnum.VALIDATION_ERROR.value,
                f"Invalid raw S3 key format: '{raw_s3_key}'",
            )
        media_type = parts[1].upper()
        if media_type not in ("IMAGE", "VIDEO"):
            raise MediaValidationError(
                ErrorCodeEnum.VALIDATION_ERROR.value,
                f"Unsupported mediaType in S3 key: '{media_type}'",
            )
        filename = parts[-1]
        tracking_id, ext = os.path.splitext(filename)
        if not tracking_id or not ext:
            raise MediaValidationError(
                ErrorCodeEnum.VALIDATION_ERROR.value,
                f"Invalid filename in S3 key: '{filename}'",
            )
        return media_type, tracking_id

    def _probe_and_validate_video(self, local_raw_path: str) -> float:
        if not os.path.exists(local_raw_path):
            raise MediaValidationError(
                ErrorCodeEnum.VALIDATION_ERROR.value,
                "Downloaded video file is missing.",
            )

        size_bytes = os.path.getsize(local_raw_path)
        if size_bytes <= 0 or size_bytes > MAX_VIDEO_BYTES:
            raise MediaValidationError(
                ErrorCodeEnum.VALIDATION_ERROR.value,
                f"Video file size ({size_bytes} bytes) violates 1..{MAX_VIDEO_BYTES} byte limit.",
            )

        ffprobe_bin = _find_ffprobe()
        probe_res = subprocess.run(
            [
                ffprobe_bin,
                "-v",
                "error",
                "-show_format",
                "-show_streams",
                "-of",
                "json",
                local_raw_path,
            ],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
        )
        if probe_res.returncode != 0:
            raise MediaValidationError(
                ErrorCodeEnum.VALIDATION_ERROR.value,
                f"Corrupted or unsupported video container: {probe_res.stderr.strip()}",
            )

        try:
            probe_data = json.loads(probe_res.stdout or "{}")
        except json.JSONDecodeError as exc:
            raise MediaValidationError(
                ErrorCodeEnum.VALIDATION_ERROR.value,
                "Unable to parse ffprobe metadata.",
            ) from exc

        fmt = probe_data.get("format", {})
        fmt_names = {
            name.strip().lower()
            for name in str(fmt.get("format_name", "")).split(",")
            if name.strip()
        }
        if not (fmt_names & ALLOWED_VIDEO_CONTAINERS):
            raise MediaValidationError(
                ErrorCodeEnum.VALIDATION_ERROR.value,
                f"Unsupported video container format: {fmt.get('format_name', 'unknown')}",
            )

        video_streams = [
            s
            for s in probe_data.get("streams", [])
            if s.get("codec_type") == "video"
            and int(s.get("width") or 0) > 0
            and int(s.get("height") or 0) > 0
        ]
        if not video_streams:
            raise MediaValidationError(
                ErrorCodeEnum.VALIDATION_ERROR.value,
                "No valid video stream found in uploaded file.",
            )

        raw_duration = fmt.get("duration") or video_streams[0].get("duration")
        try:
            duration = float(raw_duration)
        except (TypeError, ValueError) as exc:
            raise MediaValidationError(
                ErrorCodeEnum.VALIDATION_ERROR.value,
                "Video duration could not be determined.",
            ) from exc

        if duration <= 0:
            raise MediaValidationError(
                ErrorCodeEnum.VALIDATION_ERROR.value,
                "Video duration must be greater than 0 seconds.",
            )
        if duration > MAX_VIDEO_SECONDS:
            raise MediaValidationError(
                ErrorCodeEnum.VIDEO_DURATION_EXCEEDED.value,
                f"Video duration ({duration:.2f}s) exceeds maximum {MAX_VIDEO_SECONDS:.0f} seconds.",
            )

        return duration

    def extract_keyframes(
        self, local_mp4_path: str, output_dir: str, max_frames: int = 5
    ) -> List[str]:
        ffmpeg_bin = _find_ffmpeg()
        pattern = os.path.join(output_dir, "kf_%d.jpg")
        subprocess.run(
            [
                ffmpeg_bin,
                "-y",
                "-i",
                local_mp4_path,
                "-vf",
                "fps=1",
                "-frames:v",
                str(max_frames),
                pattern,
            ],
            check=True,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
        )
        frames = sorted(glob.glob(os.path.join(output_dir, "kf_*.jpg")))
        if not frames:
            fallback_frame = os.path.join(output_dir, "kf_1.jpg")
            subprocess.run(
                [ffmpeg_bin, "-y", "-ss", "00:00:00", "-i", local_mp4_path, "-vframes", "1", fallback_frame],
                check=True,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
            )
            frames = sorted(glob.glob(os.path.join(output_dir, "kf_*.jpg")))
        return frames

    def process_raw_object(self, raw_bucket: str, raw_s3_key: str) -> Dict[str, Any]:
        media_type, tracking_id = self._parse_key(raw_s3_key)

        existing = self.repo.get_media_meta(tracking_id)
        if existing is None:
            raise MediaValidationError(
                ErrorCodeEnum.ISSUE_NOT_FOUND.value,
                f"Media metadata record not found for trackingId '{tracking_id}'.",
            )

        existing_status = existing.get("status")
        if existing_status in ("READY", "PROCESSING"):
            return {
                "trackingId": tracking_id,
                "status": existing_status,
                "duplicateSkipped": True,
                "processedKey": existing.get("processedKey"),
                "thumbnailKey": existing.get("thumbnailKey"),
                "keyframeKeys": existing.get("keyframeKeys", []),
            }
        if existing_status == "FAILED":
            return {
                "trackingId": tracking_id,
                "status": "FAILED",
                "duplicateSkipped": True,
                "errorMessage": existing.get("errorMessage"),
            }

        expected_type = str(existing.get("mediaType") or "").upper()
        if expected_type and expected_type != media_type:
            err_msg = f"S3 mediaType '{media_type}' does not match DynamoDB mediaType '{expected_type}'."
            self.repo.mark_failed(tracking_id, err_msg)
            raise MediaValidationError(ErrorCodeEnum.VALIDATION_ERROR.value, err_msg)

        claimed = self.repo.mark_processing(tracking_id)
        if not claimed:
            latest = self.repo.get_media_meta(tracking_id) or {}
            return {
                "trackingId": tracking_id,
                "status": latest.get("status", "PROCESSING"),
                "duplicateSkipped": True,
                "processedKey": latest.get("processedKey"),
                "thumbnailKey": latest.get("thumbnailKey"),
                "keyframeKeys": latest.get("keyframeKeys", []),
            }

        work_dir = tempfile.mkdtemp(prefix=f"{tracking_id}_")

        try:
            local_raw = os.path.join(work_dir, f"raw_{os.path.basename(raw_s3_key)}")
            self.repo.download_raw(raw_bucket, raw_s3_key, local_raw)

            if media_type == "IMAGE":
                webp_local = os.path.join(work_dir, f"{tracking_id}.webp")
                jpg_local = os.path.join(work_dir, "kf_1.jpg")
                strip_exif_and_convert(local_raw, webp_local, jpg_local)

                processed_key = self.repo.upload_processed(
                    webp_local, f"images/{tracking_id}.webp", "image/webp"
                )
                kf_key = self.repo.upload_processed(
                    jpg_local, f"keyframes/{tracking_id}/kf_1.jpg", "image/jpeg"
                )
                keyframe_keys = [kf_key]
                thumbnail_key = processed_key
            else:
                self._probe_and_validate_video(local_raw)

                ffmpeg_bin = _find_ffmpeg()
                mp4_local = os.path.join(work_dir, f"{tracking_id}.mp4")
                thumb_local = os.path.join(work_dir, f"{tracking_id}.webp")

                # Scale 720p, strip device metadata (-map_metadata -1)
                transcode_res = subprocess.run(
                    [
                        ffmpeg_bin,
                        "-y",
                        "-i",
                        local_raw,
                        "-vf",
                        "scale=-2:720",
                        "-c:v",
                        "libx264",
                        "-preset",
                        "fast",
                        "-crf",
                        "28",
                        "-c:a",
                        "aac",
                        "-movflags",
                        "+faststart",
                        "-map_metadata",
                        "-1",
                        mp4_local,
                    ],
                    stdout=subprocess.PIPE,
                    stderr=subprocess.PIPE,
                    text=True,
                )
                if transcode_res.returncode != 0 or not os.path.exists(mp4_local):
                    raise MediaValidationError(
                        ErrorCodeEnum.VALIDATION_ERROR.value,
                        f"FFmpeg transcode failed on corrupted video: {transcode_res.stderr[-300:]}",
                    )

                # Extract thumbnail at 1s (fallback 0s if clip < 1s)
                thumb_res = subprocess.run(
                    [
                        ffmpeg_bin,
                        "-y",
                        "-ss",
                        "00:00:01",
                        "-i",
                        mp4_local,
                        "-vframes",
                        "1",
                        thumb_local,
                    ],
                    stdout=subprocess.PIPE,
                    stderr=subprocess.PIPE,
                )
                if thumb_res.returncode != 0 or not os.path.exists(thumb_local):
                    subprocess.run(
                        [
                            ffmpeg_bin,
                            "-y",
                            "-ss",
                            "00:00:00",
                            "-i",
                            mp4_local,
                            "-vframes",
                            "1",
                            thumb_local,
                        ],
                        check=True,
                        stdout=subprocess.PIPE,
                        stderr=subprocess.PIPE,
                    )

                kf_files = self.extract_keyframes(mp4_local, work_dir, max_frames=5)
                processed_key = self.repo.upload_processed(
                    mp4_local, f"video/{tracking_id}.mp4", "video/mp4"
                )
                thumbnail_key = self.repo.upload_processed(
                    thumb_local, f"thumbs/{tracking_id}.webp", "image/webp"
                )

                keyframe_keys = []
                for idx, kf_path in enumerate(kf_files, start=1):
                    key = self.repo.upload_processed(
                        kf_path, f"keyframes/{tracking_id}/kf_{idx}.jpg", "image/jpeg"
                    )
                    keyframe_keys.append(key)

            self.repo.mark_ready(tracking_id, processed_key, thumbnail_key, keyframe_keys)
            self.repo.publish_media_ready(tracking_id, media_type, keyframe_keys)
            return {
                "trackingId": tracking_id,
                "status": "READY",
                "processedKey": processed_key,
                "thumbnailKey": thumbnail_key,
                "keyframeKeys": keyframe_keys,
            }
        except Exception as exc:
            self.repo.mark_failed(tracking_id, str(exc))
            raise
        finally:
            shutil.rmtree(work_dir, ignore_errors=True)
