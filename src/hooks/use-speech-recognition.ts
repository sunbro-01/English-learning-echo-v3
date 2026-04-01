"use client";

import { useEffect, useRef, useState } from "react";

interface SpeechRecognitionAlternative {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternative;
  isFinal: boolean;
  length: number;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
}

type BrowserSpeechRecognitionConstructor = new () => SpeechRecognitionLike;

declare global {
  interface Window {
    SpeechRecognition?: BrowserSpeechRecognitionConstructor;
    webkitSpeechRecognition?: BrowserSpeechRecognitionConstructor;
  }
}

function mapSpeechError(error: string): string {
  switch (error) {
    case "not-allowed":
      return "麦克风权限被拒绝，请在浏览器设置中允许本站使用麦克风。";
    case "no-speech":
      return "未检测到语音，请靠近麦克风后重试。";
    case "audio-capture":
      return "无法访问麦克风，请检查设备或权限。";
    case "network":
      return "语音识别需要网络连接，请检查网络后重试。";
    case "aborted":
      return "";
    default:
      return `语音识别出错：${error}`;
  }
}

export function useSpeechRecognition(language: string, onResult: (text: string) => void) {
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;

  const [isSupported] = useState(() => {
    if (typeof window === "undefined") {
      return false;
    }

    return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  });
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const SpeechRecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) {
      return;
    }

    const recognition = new SpeechRecognitionCtor();
    recognition.lang = language;
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const row = event.results[i];
        if (!row?.isFinal) {
          continue;
        }
        const transcript = row[0]?.transcript?.trim() ?? "";
        if (transcript) {
          onResultRef.current(transcript);
        }
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      if (event.error === "aborted") {
        return;
      }
      const message = mapSpeechError(event.error);
      if (message) {
        setError(message);
      }
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;

    return () => {
      recognition.abort();
      recognitionRef.current = null;
    };
  }, [language]);

  const startListening = () => {
    const recognition = recognitionRef.current;
    if (!recognition) {
      setError("当前浏览器不支持语音输入，请使用 Chrome、Edge 或 Safari（桌面端）。");
      return;
    }

    setError(null);
    setIsListening(true);

    try {
      recognition.start();
    } catch (err) {
      if (err instanceof DOMException && err.name === "InvalidStateError") {
        try {
          recognition.stop();
        } catch {
          /* ignore */
        }
        window.setTimeout(() => {
          try {
            recognition.start();
            setIsListening(true);
          } catch {
            setError("无法启动语音识别，请稍后再试。");
            setIsListening(false);
          }
        }, 0);
        return;
      }
      setError("无法启动语音识别，请稍后再试。");
      setIsListening(false);
    }
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    setIsListening(false);
  };

  return {
    isSupported,
    isListening,
    error,
    startListening,
    stopListening,
  };
}
