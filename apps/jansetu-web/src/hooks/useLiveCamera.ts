import { useCallback, useEffect, useRef, useState } from "react";
import imageCompression from "browser-image-compression";
import type { MediaType } from "../types/api";

export const MAX_PHOTO_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_VIDEO_SECONDS = 15;
export const MAX_VIDEO_BYTES = 25 * 1024 * 1024; // 25 MB

export interface CapturedMediaItem {
  id: string;
  mediaType: MediaType;
  blob: Blob;
  mimeType: string;
  previewUrl: string;
  durationSeconds: number;
  capturedAt: number;
  captureMode: "ENVIRONMENT_CAMERA";
}

function selectSupportedVideoMime(): string {
  const candidates = [
    "video/webm;codecs=vp8,opus",
    "video/webm;codecs=vp9,opus",
    "video/webm",
    "video/mp4",
  ];
  for (const mime of candidates) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return "video/webm";
}

export function useLiveCamera() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<number | null>(null);
  const hardStopRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const [compressing, setCompressing] = useState(false);

  const stopCamera = useCallback(() => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (hardStopRef.current) {
      window.clearTimeout(hardStopRef.current);
      hardStopRef.current = null;
    }
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setRecording(false);
    setCameraActive(false);
    setAudioLevel(0);
  }, []);

  const startCamera = useCallback(
    async (withAudio: boolean) => {
      stopCamera();
      setCameraError(null);
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setCameraError(
          "Hardware getUserMedia camera requires HTTPS (AWS Amplify) or localhost. Use Live Capture Fallback below on mobile."
        );
        return false;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: withAudio,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }

        if (withAudio && stream.getAudioTracks().length > 0) {
          try {
            const ctx = new AudioContext();
            audioCtxRef.current = ctx;
            const source = ctx.createMediaStreamSource(stream);
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 64;
            source.connect(analyser);
            const data = new Uint8Array(analyser.frequencyBinCount);
            const tick = () => {
              analyser.getByteFrequencyData(data);
              const avg = data.reduce((sum, v) => sum + v, 0) / Math.max(1, data.length);
              setAudioLevel(Math.min(1, avg / 90));
              rafRef.current = window.requestAnimationFrame(tick);
            };
            tick();
          } catch {
            // Audio level visualization is optional
          }
        }

        setCameraActive(true);
        return true;
      } catch {
        setCameraError(
          "Live hardware camera access was blocked or no camera was detected. Gallery uploads remain strictly disabled (NFR-3.1)."
        );
        return false;
      }
    },
    [stopCamera]
  );

  const compressPhotoFile = useCallback(async (rawFile: File): Promise<CapturedMediaItem> => {
    setCompressing(true);
    try {
      const compressed = await imageCompression(rawFile, {
        maxSizeMB: 0.45,
        maxWidthOrHeight: 1600,
        fileType: "image/webp",
        useWebWorker: true,
      });
      if (compressed.size > MAX_PHOTO_BYTES) {
        throw new Error("Compressed photo exceeded 2 MB maximum limit.");
      }
      const previewUrl = URL.createObjectURL(compressed);
      return {
        id: `cam_${Date.now()}_${Math.random().toString(16).slice(2, 6)}`,
        mediaType: "IMAGE",
        blob: compressed,
        mimeType: compressed.type || "image/webp",
        previewUrl,
        durationSeconds: 0,
        capturedAt: Date.now(),
        captureMode: "ENVIRONMENT_CAMERA",
      };
    } finally {
      setCompressing(false);
    }
  }, []);

  const capturePhotoFrame = useCallback(async (): Promise<CapturedMediaItem | null> => {
    const videoEl = videoRef.current;
    if (!videoEl || !streamRef.current) return null;
    const width = videoEl.videoWidth || 1280;
    const height = videoEl.videoHeight || 720;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(videoEl, 0, 0, width, height);

    const rawBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/jpeg", 0.92)
    );
    if (!rawBlob) return null;
    const file = new File([rawBlob], `capture-${Date.now()}.jpg`, {
      type: "image/jpeg",
    });
    return compressPhotoFile(file);
  }, [compressPhotoFile]);

  const captureEnvironmentFallbackFile = useCallback(
    async (file: File): Promise<CapturedMediaItem> => {
      if (file.type.startsWith("video/")) {
        if (file.size > MAX_VIDEO_BYTES) {
          throw new Error("Video exceeds 25 MB maximum size.");
        }
        return {
          id: `vid_${Date.now()}`,
          mediaType: "VIDEO",
          blob: file,
          mimeType: file.type || "video/mp4",
          previewUrl: URL.createObjectURL(file),
          durationSeconds: 8,
          capturedAt: Date.now(),
          captureMode: "ENVIRONMENT_CAMERA",
        };
      }
      return compressPhotoFile(file);
    },
    [compressPhotoFile]
  );

  const captureDemoSnapshot = useCallback(
    async (label: string): Promise<CapturedMediaItem> => {
      const canvas = document.createElement("canvas");
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext("2d")!;
      const grad = ctx.createLinearGradient(0, 0, 1280, 720);
      grad.addColorStop(0, "#1E293B");
      grad.addColorStop(1, "#334155");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1280, 720);

      // Asphalt surface + civic defect visualization
      ctx.fillStyle = "#475569";
      ctx.fillRect(0, 280, 1280, 440);
      ctx.fillStyle = "#1E293B";
      ctx.beginPath();
      ctx.ellipse(640, 490, 210, 92, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#F59E0B";
      ctx.lineWidth = 6;
      ctx.stroke();

      ctx.fillStyle = "#F8FAFC";
      ctx.font = "bold 30px Inter, sans-serif";
      ctx.fillText(`JANSETU LIVE CAMERA PROOF • ${label}`, 48, 72);
      ctx.font = "22px monospace";
      ctx.fillStyle = "#93C5FD";
      ctx.fillText(
        `ENVIRONMENT_CAMERA • ${new Date().toISOString()}`,
        48,
        118
      );

      const rawBlob = await new Promise<Blob>((resolve) =>
        canvas.toBlob((b) => resolve(b!), "image/jpeg", 0.9)
      );
      const file = new File([rawBlob], `live-camera-${Date.now()}.jpg`, {
        type: "image/jpeg",
      });
      return compressPhotoFile(file);
    },
    [compressPhotoFile]
  );

  const startVideoRecording = useCallback(
    (onCompleted: (item: CapturedMediaItem) => void) => {
      if (!streamRef.current || recording) return;
      const mimeType = selectSupportedVideoMime();
      const chunks: BlobPart[] = [];
      const startedAt = Date.now();

      const recorder = new MediaRecorder(streamRef.current, {
        mimeType,
        videoBitsPerSecond: 1_500_000,
      });
      recorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      recorder.onstop = () => {
        if (timerRef.current) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        if (hardStopRef.current) {
          window.clearTimeout(hardStopRef.current);
          hardStopRef.current = null;
        }
        setRecording(false);
        const durationSeconds = Math.min(
          MAX_VIDEO_SECONDS,
          Math.max(1, Math.round((Date.now() - startedAt) / 100) / 10)
        );
        const blob = new Blob(chunks, { type: mimeType });
        if (blob.size > 0 && blob.size <= MAX_VIDEO_BYTES) {
          onCompleted({
            id: `vid_${Date.now()}`,
            mediaType: "VIDEO",
            blob,
            mimeType,
            previewUrl: URL.createObjectURL(blob),
            durationSeconds,
            capturedAt: Date.now(),
            captureMode: "ENVIRONMENT_CAMERA",
          });
        }
      };

      setElapsedSeconds(0);
      setRecording(true);
      recorder.start(250);

      timerRef.current = window.setInterval(() => {
        setElapsedSeconds((prev) => Math.min(MAX_VIDEO_SECONDS, prev + 1));
      }, 1000);

      hardStopRef.current = window.setTimeout(() => {
        if (recorder.state !== "inactive") {
          recorder.stop();
        }
      }, MAX_VIDEO_SECONDS * 1000);
    },
    [recording]
  );

  const stopVideoRecording = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  return {
    videoRef,
    cameraActive,
    cameraError,
    recording,
    elapsedSeconds,
    audioLevel,
    compressing,
    startCamera,
    stopCamera,
    capturePhotoFrame,
    captureEnvironmentFallbackFile,
    captureDemoSnapshot,
    startVideoRecording,
    stopVideoRecording,
  };
}
