"use client";

import { useEffect, useRef, useState } from "react";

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
        video: kind === "video",
      });

      streamRef.current = stream;
      chunksRef.current = [];

      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: kind === "audio" ? "audio/webm" : "video/webm",
        });
        const nextUrl = URL.createObjectURL(blob);

        if (previewUrl) {
          URL.revokeObjectURL(previewUrl);
        }

        setPreviewUrl(nextUrl);
        onRecorded(nextUrl);
        stopTracks();
      };

      recorder.start();
      setIsRecording(true);
    } catch (recordingError) {
      setError(
        recordingError instanceof Error
          ? recordingError.message
          : "Unable to access microphone or camera.",
      );
      setIsRecording(false);
      stopTracks();
    }
  };

  const stopRecording = () => {
    recorderRef.current?.stop();
    setIsRecording(false);
  };

  const resetRecording = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setPreviewUrl(null);
    onRecorded(null);
  };

  const downloadRecording = () => {
    if (!previewUrl) {
      return;
    }

    const anchor = document.createElement("a");
    anchor.href = previewUrl;
    anchor.download = `${kind}-practice-${Date.now()}.webm`;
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
          {kind === "audio" ? "Mic" : "Camera"}
        </span>
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={isRecording ? stopRecording : startRecording}
          disabled={!isSupported}
          className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {isRecording ? "Stop" : "Start"}
        </button>
        <button
          type="button"
          onClick={resetRecording}
          disabled={!previewUrl}
          className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Re-record
        </button>
        <button
          type="button"
          onClick={downloadRecording}
          disabled={!previewUrl}
          className="rounded-full border border-accent/40 bg-accent/10 px-4 py-2 text-sm font-semibold text-accent transition hover:bg-accent/20 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Export
        </button>
      </div>

      {!isSupported ? (
        <p className="mt-4 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-700">
          Your browser does not support MediaRecorder. Try the latest Chrome or Edge.
        </p>
      ) : null}

      {error ? (
        <p className="mt-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>
      ) : null}

      {previewUrl ? (
        <div className="mt-4 overflow-hidden rounded-[24px] border border-slate-200 bg-slate-950/95">
          {kind === "audio" ? (
            <audio controls className="w-full p-4">
              <source src={previewUrl} />
            </audio>
          ) : (
            <video controls className="aspect-video w-full" src={previewUrl} />
          )}
        </div>
      ) : null}
    </div>
  );
}
