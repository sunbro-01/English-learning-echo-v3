"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AiConnectionPanel } from "@/components/ai-connection/ai-connection-panel";
import {
  loadStoredCredentials,
  saveStoredCredentials,
  StoredClientCredentials,
  toRequestCredentials,
} from "@/components/ai-connection/client-credentials-storage";
import { applyProviderUsability } from "@/components/ai-connection/provider-usability";
import { MainPanels } from "@/components/workbench/main-panels";
import { SidebarPanels } from "@/components/workbench/sidebar-panels";
import { AiProviderOption } from "@/components/workbench/types";
import { formatCreatedAt, mergeTranscript } from "@/components/workbench/utils";
import { useSpeechRecognition } from "@/hooks/use-speech-recognition";
import { AiProviderSummary } from "@/lib/ai/types";
import { loadDraft, loadHistory, saveDraft, upsertHistory } from "@/lib/storage";
import { stripEphemeralMediaRefs } from "@/lib/session-blob";
import { PracticeSession, ReviseEnglishResponse, SuggestPromptsResponse } from "@/lib/types";

const HistoryRecordModal = dynamic(
  () => import("./history-record-modal").then((mod) => ({ default: mod.HistoryRecordModal })),
  { ssr: false },
);

const PROVIDER_STORAGE_KEY = "echo-ai-provider";
const DRAFT_SAVE_DEBOUNCE_MS = 400;

function base64ToBlob(base64: string, mimeType: string): Blob {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

function createEmptySession(): PracticeSession {
  return {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    chineseText: "",
    suggestedPatterns: [],
    vocabularyHints: [],
    englishDraft: "",
    revisionFeedback: [],
    improvedEnglish: "",
    ttsAudioRef: null,
    userAudioRef: null,
    userVideoRef: null,
  };
}

type AsyncState = "idle" | "loading" | "success" | "error";

export function LearningWorkbenchPage() {
  const sessionRef = useRef<PracticeSession | null>(null);
  const [session, setSession] = useState<PracticeSession | null>(null);
  const [history, setHistory] = useState<PracticeSession[]>([]);
  const [baseProviders, setBaseProviders] = useState<AiProviderSummary[]>([]);
  const [storedCredentials, setStoredCredentials] = useState<StoredClientCredentials>({ openai: "", deepseek: "" });
  const [credentialsHydrated, setCredentialsHydrated] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState("");
  const [providerState, setProviderState] = useState<AsyncState>("idle");
  const [suggestState, setSuggestState] = useState<AsyncState>("idle");
  const [reviseState, setReviseState] = useState<AsyncState>("idle");
  const [ttsState, setTtsState] = useState<AsyncState>("idle");
  const [saveState, setSaveState] = useState<AsyncState>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [historyDetailSession, setHistoryDetailSession] = useState<PracticeSession | null>(null);

  const providerOptions: AiProviderOption[] = useMemo(
    () => applyProviderUsability(baseProviders, storedCredentials),
    [baseProviders, storedCredentials],
  );

  const loadProviders = useCallback(async (preferredProvider: string) => {
    try {
      setProviderState("loading");
      const suffix = `?provider=${encodeURIComponent(preferredProvider)}`;
      const response = await fetch(`/api/ai/providers${suffix}`);
      const payload = (await response.json()) as {
        currentProvider?: string;
        providers?: AiProviderSummary[];
        error?: string;
      };

      if (!response.ok || !payload.currentProvider || !payload.providers) {
        throw new Error(payload.error || "加载模型配置失败，请稍后再试。");
      }

      setBaseProviders(payload.providers);
      setSelectedProvider(payload.currentProvider);
      setProviderState("success");
    } catch (error) {
      setProviderState("error");
      setErrorMessage(error instanceof Error ? error.message : "加载模型配置失败，请稍后再试。");
    }
  }, []);

  useEffect(() => {
    const creds = loadStoredCredentials();
    setStoredCredentials(creds);
    setCredentialsHydrated(true);
    const draft = loadDraft();
    const existingHistory = loadHistory();
    const storedProvider =
      typeof window !== "undefined" ? window.localStorage.getItem(PROVIDER_STORAGE_KEY) || "mock" : "mock";

    setSession(draft ?? createEmptySession());
    setHistory(existingHistory);
    void loadProviders(storedProvider);
  }, [loadProviders]);

  useEffect(() => {
    if (!credentialsHydrated) {
      return;
    }
    saveStoredCredentials(storedCredentials);
  }, [storedCredentials, credentialsHydrated]);

  sessionRef.current = session;

  useEffect(() => {
    if (!session) {
      return;
    }
    const timer = window.setTimeout(() => {
      saveDraft(session);
    }, DRAFT_SAVE_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [session]);

  useEffect(() => {
    return () => {
      const latest = sessionRef.current;
      if (latest) {
        saveDraft(latest);
      }
    };
  }, []);

  useEffect(() => {
    if (selectedProvider && typeof window !== "undefined") {
      window.localStorage.setItem(PROVIDER_STORAGE_KEY, selectedProvider);
    }
  }, [selectedProvider]);

  const chineseSpeech = useSpeechRecognition("zh-CN", (transcript) => {
    setSession((current) =>
      current ? { ...current, chineseText: mergeTranscript(current.chineseText, transcript) } : current,
    );
  });

  const englishSpeech = useSpeechRecognition("en-US", (transcript) => {
    setSession((current) =>
      current ? { ...current, englishDraft: mergeTranscript(current.englishDraft, transcript) } : current,
    );
  });

  const requestCredentials = () => toRequestCredentials(storedCredentials);

  const patchSession = (patch: Partial<PracticeSession>) => {
    setSession((current) => (current ? { ...current, ...patch } : current));
  };

  const resetSession = () => {
    setSession(createEmptySession());
    setErrorMessage(null);
    setSuggestState("idle");
    setReviseState("idle");
    setTtsState("idle");
    setSaveState("idle");
  };

  const openHistoryInEditor = (nextSession: PracticeSession) => {
    setSession(stripEphemeralMediaRefs(nextSession));
    setErrorMessage(null);
    setHistoryDetailSession(null);
  };

  const handleSuggest = async () => {
    if (!session?.chineseText.trim()) {
      setErrorMessage("请先输入或语音记录今天发生的事情。");
      return;
    }

    try {
      setErrorMessage(null);
      setSuggestState("loading");
      const response = await fetch("/api/prompts/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chineseText: session.chineseText,
          provider: selectedProvider,
          credentials: requestCredentials(),
        }),
      });
      const payload = (await response.json()) as SuggestPromptsResponse & { error?: string };

      if (!response.ok) {
        throw new Error(payload.error || "生成表达提示失败，请稍后再试。");
      }

      patchSession({
        suggestedPatterns: Array.isArray(payload.patterns) ? payload.patterns : [],
        vocabularyHints: Array.isArray(payload.vocabularyHints) ? payload.vocabularyHints : [],
      });
      setSuggestState("success");
    } catch (error) {
      setSuggestState("error");
      setErrorMessage(error instanceof Error ? error.message : "生成表达提示失败，请稍后再试。");
    }
  };

  const handleRevise = async () => {
    if (!session?.englishDraft.trim()) {
      setErrorMessage("请先输入或语音说出你的英文表达。");
      return;
    }

    try {
      setErrorMessage(null);
      setReviseState("loading");
      const response = await fetch("/api/english/revise", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chineseText: session.chineseText,
          englishDraft: session.englishDraft,
          provider: selectedProvider,
          credentials: requestCredentials(),
        }),
      });
      const payload = (await response.json()) as ReviseEnglishResponse & { error?: string };

      if (!response.ok) {
        throw new Error(payload.error || "英文润色失败，请稍后再试。");
      }

      patchSession({ revisionFeedback: payload.feedback, improvedEnglish: payload.improvedVersion });
      setReviseState("success");
    } catch (error) {
      setReviseState("error");
      setErrorMessage(error instanceof Error ? error.message : "英文润色失败，请稍后再试。");
    }
  };

  const handleGenerateTts = async () => {
    if (!session?.improvedEnglish.trim()) {
      setErrorMessage("请先生成润色后的英文版本，再创建音频。");
      return;
    }

    try {
      setErrorMessage(null);
      setTtsState("loading");
      const response = await fetch("/api/audio/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: session.improvedEnglish,
          provider: selectedProvider,
          credentials: requestCredentials(),
        }),
      });
      const payload = (await response.json()) as { audioBase64?: string; mimeType?: string; error?: string };

      if (!response.ok || !payload.audioBase64 || !payload.mimeType) {
        throw new Error(payload.error || "生成朗读音频失败，请稍后再试。");
      }

      const blob = base64ToBlob(payload.audioBase64, payload.mimeType);
      const objectUrl = URL.createObjectURL(blob);

      if (session.ttsAudioRef) {
        URL.revokeObjectURL(session.ttsAudioRef);
      }

      patchSession({ ttsAudioRef: objectUrl });
      setTtsState("success");
    } catch (error) {
      setTtsState("error");
      setErrorMessage(error instanceof Error ? error.message : "生成朗读音频失败，请稍后再试。");
    }
  };

  const handleSave = async () => {
    if (!session) {
      return;
    }

    try {
      setErrorMessage(null);
      setSaveState("loading");
      const response = await fetch("/api/session/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(session),
      });
      const payload = (await response.json()) as { ok?: boolean; error?: string };

      if (!response.ok || !payload.ok) {
        throw new Error(payload.error || "保存练习记录失败，请稍后再试。");
      }

      upsertHistory(session);
      setHistory(loadHistory());
      setSaveState("success");
    } catch (error) {
      setSaveState("error");
      setErrorMessage(error instanceof Error ? error.message : "保存练习记录失败，请稍后再试。");
    }
  };

  if (!session) {
    return <main className="min-h-screen p-8">正在加载页面...</main>;
  }

  const currentProvider = providerOptions.find((provider) => provider.id === selectedProvider);

  return (
    <main className="min-h-screen px-4 py-6 text-ink sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <section className="panel overflow-hidden rounded-[34px] border p-6 sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold uppercase tracking-[0.28em] text-ocean/70">Echo Diary 回响日记</p>
              <h1 className="section-title mt-3 flex flex-col gap-2 sm:gap-2.5">
                <span className="block text-4xl leading-[1.12] tracking-tight text-slate-900 sm:text-5xl">生活有回响</span>
                <span className="block text-2xl font-normal leading-snug tracking-[0.08em] text-ocean sm:text-3xl">
                  表达更自然
                </span>
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-7 text-slate-600 sm:text-base">先用中文记录今天发生的事，再获得 AI 推荐的表达句式和词汇提示，完成英文表达、润色、跟读、录音和录像练习。</p>
            </div>
            <div className="grid gap-3 rounded-[28px] bg-white/70 p-4 sm:grid-cols-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">今天</p>
                <p className="mt-2 text-lg font-semibold text-slate-900">{formatCreatedAt(session.createdAt)}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">草稿状态</p>
                <p className="mt-2 text-lg font-semibold text-slate-900">已保存在本地</p>
              </div>
              <div className="flex items-end justify-start gap-2 sm:justify-end">
                <button type="button" onClick={handleSave} className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800">
                  {saveState === "loading" ? "保存中..." : "保存本次练习"}
                </button>
                <button type="button" onClick={resetSession} className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-500">
                  新建一条
                </button>
              </div>
            </div>
          </div>
          <div className="mt-8 rounded-[28px] border border-accent/10 bg-gradient-to-r from-accent/10 via-white to-leaf/10 p-4 text-sm leading-7 text-slate-700">隐私说明：练习内容默认只保存在当前浏览器中；录音和录像也仅在本地处理与导出，不会自动上传保存。</div>
          {errorMessage ? <div className="mt-6 rounded-[24px] bg-rose-50 px-4 py-3 text-sm text-rose-700">{errorMessage}</div> : null}
        </section>

        <div className="mt-6">
          <AiConnectionPanel
            providerOptions={providerOptions}
            selectedProvider={selectedProvider}
            providerLoading={providerState === "loading"}
            storedCredentials={storedCredentials}
            onStoredCredentialsChange={setStoredCredentials}
            onSelectProvider={(providerId) => void loadProviders(providerId)}
          />
        </div>

        <div className="mt-8 grid gap-8 xl:grid-cols-[1.55fr_0.85fr]">
          <MainPanels
            session={session}
            suggestState={suggestState}
            reviseState={reviseState}
            ttsState={ttsState}
            currentProviderSupportsTts={currentProvider?.supportsTts ?? true}
            chineseSpeechSupported={chineseSpeech.isSupported}
            chineseSpeechListening={chineseSpeech.isListening}
            chineseSpeechError={chineseSpeech.error}
            englishSpeechSupported={englishSpeech.isSupported}
            englishSpeechListening={englishSpeech.isListening}
            onChineseSpeechToggle={() => (chineseSpeech.isListening ? chineseSpeech.stopListening() : chineseSpeech.startListening())}
            onEnglishSpeechToggle={() => (englishSpeech.isListening ? englishSpeech.stopListening() : englishSpeech.startListening())}
            onChineseChange={(value) => patchSession({ chineseText: value })}
            onEnglishChange={(value) => patchSession({ englishDraft: value })}
            onSuggest={handleSuggest}
            onRevise={handleRevise}
            onGenerateTts={handleGenerateTts}
            onInsertHint={(value) => patchSession({ englishDraft: session.englishDraft ? `${session.englishDraft.trim()} ${value}` : value })}
            onAudioRecorded={(value) => patchSession({ userAudioRef: value })}
            onVideoRecorded={(value) => patchSession({ userVideoRef: value })}
          />

          <SidebarPanels history={history} onOpenRecordDetail={setHistoryDetailSession} />
        </div>
      </div>

      {historyDetailSession ? (
        <HistoryRecordModal
          session={historyDetailSession}
          onClose={() => setHistoryDetailSession(null)}
          onOpenInEditor={openHistoryInEditor}
        />
      ) : null}
    </main>
  );
}
