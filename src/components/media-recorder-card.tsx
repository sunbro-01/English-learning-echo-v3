"use client";

import { useEffect, useRef, useState } from "react";

/** Pick a MediaRecorder MIME type that works on this device (iOS Safari often uses MP4, desktop Chrome often WebM). */
function pickRecorderMimeType(kind: "audio" | "video"): string | undefined {
  if (typeof MediaRecorder === "undefined" || !MediaRecorder.isTypeSupported) {
    return undefined;
  }

  const videoCandidates = [
    "video/mp4",
    "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
  ];
  const audioCandidates = [
    "audio/mp4",
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4;codecs=aac",
  ];

  const list = kind === "video" ? videoCandidates : audioCandidates;
  for (const mime of list) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return undefined;
}

function fileExtensionForMime(mime: string): string {
  if (mime.includes("mp4")) {
    return "mp4";
  }
  if (mime.includes("webm")) {
    return "webm";
  }
  return "bin";
}

interface MediaRecorderCardProps {
  kind: "audio" | "video";
  label: string;
  helperText: string;
  onRecorded: (mediaUrl: string | null) => void;
}

export function MediaRecorderCard({
  kind,
  label,
  helperText,
  onRecorded,
}: MediaRecorderCardProps) {
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const recordedMimeRef = useRef<string>("");
  const [isSupported] = useState(() => {
    if (typeof window === "undefined") {
      return true;
    }

    return (
      typeof window.MediaRecorder !== "undefined" &&
      typeof navigator !== "undefined" &&
      !!navigator.mediaDevices?.getUserMedia
    );
  });
  const [isRecording, setIsRecording] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }

      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, [previewUrl]);

  const stopTracks = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  const startRecording = async () => {
    try {
      setError(null);

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video:
          kind === "video"
            ? {
                facingMode: "user",
                width: { ideal: 1280 },
                height: { ideal: 720 },
              }
            : false,
      });

      streamRef.current = stream;
      chunksRef.current = [];

      const preferred = pickRecorderMimeType(kind);
      let recorder: MediaRecorder;
      try {
        recorder = preferred ? new MediaRecorder(stream, { mimeType: preferred }) : new MediaRecorder(stream);
      } catch {
        recorder = new MediaRecorder(stream);
      }
      recorderRef.current = recorder;
      recordedMimeRef.current = recorder.mimeType || preferred || "";

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const chunks = chunksRef.current;
        const totalBytes = chunks.reduce((sum, part) => {
          if (part instanceof Blob) {
            return sum + part.size;
          }
          if (part instanceof ArrayBuffer) {
            return sum + part.byteLength;
          }
          return sum;
        }, 0);
        if (totalBytes === 0) {
          setError("未采集到有效媒体数据，请重试；若仍失败可尝试更新系统或换用 Chrome / Safari。");
          stopTracks();
          return;
        }

        const mime =
          recordedMimeRef.current ||
          recorder.mimeType ||
          (kind === "audio" ? "audio/webm" : "video/webm");
        const blob = new Blob(chunks, { type: mime || undefined });
        const nextUrl = URL.createObjectURL(blob);

        if (previewUrl) {
          URL.revokeObjectURL(previewUrl);
        }

        setPreviewUrl(nextUrl);
        onRecorded(nextUrl);
        stopTracks();
      };

      recorder.start(250);
      setIsRecording(true);
    } catch (recordingError) {
      const msg =
        recordingError instanceof Error ? recordingError.message : "Unable to access microphone or camera.";
      const friendly =
        /not allowed|permission|denied|NotAllowedError/i.test(msg)
          ? "无法使用麦克风或摄像头：请在系统或浏览器设置中允许本站访问麦克风/摄像头，并使用 HTTPS 或 localhost 打开页面。"
          : msg;
      setError(friendly);
      setIsRecording(false);
      stopTracks();
    }
  };

  const stopRecording = () => {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === "inactive") {
      setIsRecording(false);
      return;
    }
    try {
      if (recorder.state === "recording") {
        recorder.requestData();
      }
    } catch {
      /* ignore */
    }
    recorder.stop();
    setIsRecording(false);
  };

  const resetRecording = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    recordedMimeRef.current = "";
    setPreviewUrl(null);
    onRecorded(null);
  };

  const downloadRecording = () => {
    if (!previewUrl) {
      return;
    }

    const anchor = document.createElement("a");
    anchor.href = previewUrl;
    const ext = fileExtensionForMime(recordedMimeRef.current || (kind === "audio" ? "audio/webm" : "video/webm"));
    anchor.download = `${kind}-practice-${Date.now()}.${ext}`;
    anchor.click();
  };

  return (
    <div className="rounded-[28px] border border-white/70 bg-white/80 p-5 shadow-card">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.22em] text-ocean/70">
            {label}
          </p>
          <p className="mt-2 text-sm leading-6 text-slate-600">{helperText}</p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
          {kind === "audio" ? "麦克风" : "摄像头"}
        </span>
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={isRecording ? stopRecording : startRecording}
          disabled={!isSupported}
          className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {isRecording ? "结束录制" : "开始录制"}
        </button>
        <button
          type="button"
          onClick={resetRecording}
          disabled={!previewUrl}
          className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          重新录制
        </button>
        <button
          type="button"
          onClick={downloadRecording}
          disabled={!previewUrl}
          className="rounded-full border border-accent/40 bg-accent/10 px-4 py-2 text-sm font-semibold text-accent transition hover:bg-accent/20 disabled:cursor-not-allowed disabled:opacity-40"
        >
          导出到本地
        </button>
      </div>

      {!isSupported ? (
        <p className="mt-4 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-700">
          当前浏览器不支持录音或录像。手机请使用 iOS 15+ Safari / 新版 Chrome，并尽量用 HTTPS 访问。
        </p>
      ) : null}

      {error ? (
        <p className="mt-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>
      ) : null}

      {previewUrl ? (
        <div className="mt-4 overflow-hidden rounded-[24px] border border-slate-200 bg-slate-950/95">
          {kind === "audio" ? (
            <audio controls className="w-full p-4" preload="metadata">
              <source src={previewUrl} type={recordedMimeRef.current || undefined} />
            </audio>
          ) : (
            <video
              controls
              playsInline
              className="aspect-video w-full"
              src={previewUrl}
              preload="metadata"
            />
          )}
        </div>
      ) : null}
    </div>
  );
}
