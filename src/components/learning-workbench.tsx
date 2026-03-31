"use client";

import { useEffect, useMemo, useState } from "react";
import { MediaRecorderCard } from "@/components/media-recorder-card";
import { useSpeechRecognition } from "@/hooks/use-speech-recognition";
import { loadDraft, loadHistory, saveDraft, upsertHistory } from "@/lib/storage";
import {
  PracticeSession,
  ReviseEnglishResponse,
  RevisionFeedbackItem,
  SuggestPromptsResponse,
} from "@/lib/types";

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

function mergeTranscript(current: string, transcript: string) {
  return current ? `${current.trim()} ${transcript}`.trim() : transcript.trim();
}

function formatCreatedAt(value: string) {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

type AsyncState = "idle" | "loading" | "success" | "error";

export function LearningWorkbench() {
  const [session, setSession] = useState<PracticeSession | null>(null);
  const [history, setHistory] = useState<PracticeSession[]>([]);
  const [suggestState, setSuggestState] = useState<AsyncState>("idle");
  const [reviseState, setReviseState] = useState<AsyncState>("idle");
  const [ttsState, setTtsState] = useState<AsyncState>("idle");
  const [saveState, setSaveState] = useState<AsyncState>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const draft = loadDraft();
    const existingHistory = loadHistory();
    setSession(draft ?? createEmptySession());
    setHistory(existingHistory);
  }, []);

  useEffect(() => {
    if (!session) {
      return;
    }

    saveDraft(session);
  }, [session]);

  const chineseSpeech = useSpeechRecognition("zh-CN", (transcript) => {
    setSession((current) =>
      current
        ? {
            ...current,
            chineseText: mergeTranscript(current.chineseText, transcript),
          }
        : current,
    );
  });

  const englishSpeech = useSpeechRecognition("en-US", (transcript) => {
    setSession((current) =>
      current
        ? {
            ...current,
            englishDraft: mergeTranscript(current.englishDraft, transcript),
          }
        : current,
    );
  });

  const feedbackByType = useMemo(() => {
    return (session?.revisionFeedback ?? []).reduce<Record<RevisionFeedbackItem["type"], RevisionFeedbackItem[]>>(
      (acc, item) => {
        acc[item.type].push(item);
        return acc;
      },
      {
        error: [],
        awkward: [],
        more_native: [],
      },
    );
  }, [session?.revisionFeedback]);

  const patchSession = (patch: Partial<PracticeSession>) => {
    setSession((current) => (current ? { ...current, ...patch } : current));
  };

  const loadSession = (nextSession: PracticeSession) => {
    setSession(nextSession);
    setErrorMessage(null);
  };

  const resetSession = () => {
    setSession(createEmptySession());
    setErrorMessage(null);
    setSuggestState("idle");
    setReviseState("idle");
    setTtsState("idle");
    setSaveState("idle");
  };

  const handleSuggest = async () => {
    if (!session?.chineseText.trim()) {
      setErrorMessage("Please write or dictate your Chinese diary first.");
      return;
    }

    try {
      setErrorMessage(null);
      setSuggestState("loading");

      const response = await fetch("/api/prompts/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chineseText: session.chineseText }),
      });

      const payload = (await response.json()) as SuggestPromptsResponse & { error?: string };

      if (!response.ok) {
        throw new Error(payload.error || "Failed to generate prompts.");
      }

      patchSession({
        suggestedPatterns: payload.patterns,
        vocabularyHints: payload.vocabularyHints,
      });
      setSuggestState("success");
    } catch (error) {
      setSuggestState("error");
      setErrorMessage(error instanceof Error ? error.message : "Failed to generate prompts.");
    }
  };

  const handleRevise = async () => {
    if (!session?.englishDraft.trim()) {
      setErrorMessage("Please write or dictate your English attempt first.");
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
        }),
      });

      const payload = (await response.json()) as ReviseEnglishResponse & { error?: string };

      if (!response.ok) {
        throw new Error(payload.error || "Failed to revise English.");
      }

      patchSession({
        revisionFeedback: payload.feedback,
        improvedEnglish: payload.improvedVersion,
      });
      setReviseState("success");
    } catch (error) {
      setReviseState("error");
      setErrorMessage(error instanceof Error ? error.message : "Failed to revise English.");
    }
  };

  const handleGenerateTts = async () => {
    if (!session?.improvedEnglish.trim()) {
      setErrorMessage("Generate the improved English version before creating audio.");
      return;
    }

    try {
      setErrorMessage(null);
      setTtsState("loading");

      const response = await fetch("/api/audio/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: session.improvedEnglish }),
      });

      const payload = (await response.json()) as {
        audioBase64?: string;
        mimeType?: string;
        error?: string;
      };

      if (!response.ok || !payload.audioBase64 || !payload.mimeType) {
        throw new Error(payload.error || "Failed to create TTS audio.");
      }

      const byteCharacters = window.atob(payload.audioBase64);
      const byteNumbers = new Array(byteCharacters.length)
        .fill(0)
        .map((_, index) => byteCharacters.charCodeAt(index));
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: payload.mimeType });
      const objectUrl = URL.createObjectURL(blob);

      if (session.ttsAudioRef) {
        URL.revokeObjectURL(session.ttsAudioRef);
      }

      patchSession({ ttsAudioRef: objectUrl });
      setTtsState("success");
    } catch (error) {
      setTtsState("error");
      setErrorMessage(error instanceof Error ? error.message : "Failed to create audio.");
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
        throw new Error(payload.error || "Failed to validate session.");
      }

      upsertHistory(session);
      setHistory(loadHistory());
      setSaveState("success");
    } catch (error) {
      setSaveState("error");
      setErrorMessage(error instanceof Error ? error.message : "Failed to save practice.");
    }
  };

  const insertPromptHint = (hint: string) => {
    setSession((current) =>
      current
        ? {
            ...current,
            englishDraft: current.englishDraft ? `${current.englishDraft.trim()} ${hint}` : hint,
          }
        : current,
    );
  };

  if (!session) {
    return <main className="min-h-screen p-8">Loading...</main>;
  }

  return (
    <main className="min-h-screen px-4 py-6 text-ink sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <section className="panel overflow-hidden rounded-[34px] border p-6 sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold uppercase tracking-[0.28em] text-ocean/70">
                Echo English Diary
              </p>
              <h1 className="section-title mt-3 text-4xl leading-tight text-slate-900 sm:text-5xl">
                Turn today&apos;s Chinese diary into natural English you can say out loud.
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-7 text-slate-600 sm:text-base">
                Write what happened today, get AI-guided expressions, revise your English, listen to a
                polished version, and finish with speaking practice through recording and video.
              </p>
            </div>

            <div className="grid gap-3 rounded-[28px] bg-white/70 p-4 sm:grid-cols-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                  Today
                </p>
                <p className="mt-2 text-lg font-semibold text-slate-900">
                  {formatCreatedAt(session.createdAt)}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                  Draft
                </p>
                <p className="mt-2 text-lg font-semibold text-slate-900">Saved locally</p>
              </div>
              <div className="flex items-end justify-start gap-2 sm:justify-end">
                <button
                  type="button"
                  onClick={handleSave}
                  className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  {saveState === "loading" ? "Saving..." : "Save entry"}
                </button>
                <button
                  type="button"
                  onClick={resetSession}
                  className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-500"
                >
                  New entry
                </button>
              </div>
            </div>
          </div>

          <div className="mt-8 rounded-[28px] border border-accent/10 bg-gradient-to-r from-accent/10 via-white to-leaf/10 p-4 text-sm leading-7 text-slate-700">
            Privacy note: practice text is stored only in this browser by default. Your audio and
            video are recorded locally and exported by the browser, not uploaded for storage.
          </div>

          {errorMessage ? (
            <div className="mt-6 rounded-[24px] bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {errorMessage}
            </div>
          ) : null}
        </section>

        <div className="mt-8 grid gap-8 xl:grid-cols-[1.55fr_0.85fr]">
          <div className="space-y-6">
            <section className="panel rounded-[30px] p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.24em] text-ocean/70">
                    Step 1
                  </p>
                  <h2 className="section-title mt-2 text-2xl text-slate-900">Today in Chinese</h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={chineseSpeech.isListening ? chineseSpeech.stopListening : chineseSpeech.startListening}
                    disabled={!chineseSpeech.isSupported}
                    className="rounded-full border border-ocean/30 bg-white px-4 py-2 text-sm font-semibold text-ocean transition hover:border-ocean disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {chineseSpeech.isListening ? "Stop dictation" : "Voice input"}
                  </button>
                  <button
                    type="button"
                    onClick={handleSuggest}
                    disabled={!session.chineseText.trim() || suggestState === "loading"}
                    className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#f76542] disabled:cursor-not-allowed disabled:bg-slate-300"
                  >
                    {suggestState === "loading" ? "Thinking..." : "Get AI hints"}
                  </button>
                </div>
              </div>

              <textarea
                value={session.chineseText}
                onChange={(event) => patchSession({ chineseText: event.target.value })}
                placeholder="例如：今天我去见了一个很久没见的朋友，我们一起吃晚饭，聊了很多最近的变化。"
                className="mt-5 min-h-[180px] w-full rounded-[26px] border border-slate-200 bg-white/90 px-5 py-4 text-base leading-7 text-slate-900 outline-none transition focus:border-accent focus:soft-ring"
              />

              {chineseSpeech.error ? (
                <p className="mt-3 text-sm text-amber-700">{chineseSpeech.error}</p>
              ) : null}
            </section>

            <section className="panel rounded-[30px] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.24em] text-ocean/70">
                    Step 2
                  </p>
                  <h2 className="section-title mt-2 text-2xl text-slate-900">
                    AI sentence frames and vocabulary
                  </h2>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                  {session.suggestedPatterns.length ? "Ready" : "Waiting"}
                </span>
              </div>

              {session.suggestedPatterns.length ? (
                <div className="mt-5 grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
                  <div className="rounded-[24px] bg-sand/80 p-4">
                    <p className="text-sm font-semibold text-slate-800">Recommended patterns</p>
                    <div className="mt-3 flex flex-col gap-3">
                      {session.suggestedPatterns.map((pattern) => (
                        <button
                          type="button"
                          key={pattern}
                          onClick={() => insertPromptHint(pattern)}
                          className="rounded-[20px] border border-white/80 bg-white px-4 py-3 text-left text-sm leading-6 text-slate-700 transition hover:-translate-y-0.5 hover:border-accent/30"
                        >
                          {pattern}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-[24px] bg-white p-4">
                    <p className="text-sm font-semibold text-slate-800">Likely words to use</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {session.vocabularyHints.map((word) => (
                        <button
                          type="button"
                          key={word}
                          onClick={() => insertPromptHint(word)}
                          className="rounded-full border border-ocean/20 bg-ocean/5 px-3 py-2 text-sm font-medium text-ocean transition hover:border-ocean/40 hover:bg-ocean/10"
                        >
                          {word}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-5 rounded-[24px] border border-dashed border-slate-300 bg-white/60 px-5 py-6 text-sm leading-7 text-slate-500">
                  After you submit the Chinese diary, AI will return 3-5 sentence patterns and 10
                  predicted vocabulary hints here.
                </div>
              )}
            </section>

            <section className="panel rounded-[30px] p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.24em] text-ocean/70">
                    Step 3
                  </p>
                  <h2 className="section-title mt-2 text-2xl text-slate-900">Your English attempt</h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={englishSpeech.isListening ? englishSpeech.stopListening : englishSpeech.startListening}
                    disabled={!englishSpeech.isSupported || !session.suggestedPatterns.length}
                    className="rounded-full border border-ocean/30 bg-white px-4 py-2 text-sm font-semibold text-ocean transition hover:border-ocean disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {englishSpeech.isListening ? "Stop dictation" : "Voice input"}
                  </button>
                  <button
                    type="button"
                    onClick={handleRevise}
                    disabled={!session.englishDraft.trim() || reviseState === "loading"}
                    className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
                  >
                    {reviseState === "loading" ? "Revising..." : "Revise with AI"}
                  </button>
                </div>
              </div>

              <textarea
                value={session.englishDraft}
                onChange={(event) => patchSession({ englishDraft: event.target.value })}
                disabled={!session.suggestedPatterns.length}
                placeholder="Start writing in English here..."
                className="mt-5 min-h-[180px] w-full rounded-[26px] border border-slate-200 bg-white/90 px-5 py-4 text-base leading-7 text-slate-900 outline-none transition focus:border-accent focus:soft-ring disabled:cursor-not-allowed disabled:bg-slate-100"
              />

              <p className="mt-3 text-sm leading-6 text-slate-500">
                Tap any sentence frame or vocabulary hint above to drop it into your draft as a gentle
                prompt.
              </p>
            </section>

            <section className="panel rounded-[30px] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.24em] text-ocean/70">
                    Step 4
                  </p>
                  <h2 className="section-title mt-2 text-2xl text-slate-900">
                    Feedback and polished version
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={handleGenerateTts}
                  disabled={!session.improvedEnglish.trim() || ttsState === "loading"}
                  className="rounded-full border border-accent/30 bg-white px-4 py-2 text-sm font-semibold text-accent transition hover:border-accent hover:bg-accent/5 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {ttsState === "loading" ? "Generating audio..." : "Generate audio"}
                </button>
              </div>

              {session.improvedEnglish ? (
                <div className="mt-5 grid gap-5 xl:grid-cols-2">
                  <div className="rounded-[24px] bg-white p-4">
                    <p className="text-sm font-semibold text-slate-800">Your draft</p>
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                      {session.englishDraft}
                    </p>
                  </div>

                  <div className="rounded-[24px] bg-gradient-to-br from-ocean/10 to-white p-4">
                    <p className="text-sm font-semibold text-slate-800">Natural English version</p>
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-800">
                      {session.improvedEnglish}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="mt-5 rounded-[24px] border border-dashed border-slate-300 bg-white/60 px-5 py-6 text-sm leading-7 text-slate-500">
                  Once AI revises your English, this section will show your draft, suggestions, and a
                  more natural English version shaped for spoken fluency.
                </div>
              )}

              {!!session.revisionFeedback.length && (
                <div className="mt-5 grid gap-4 lg:grid-cols-3">
                  {[
                    { title: "Fix first", items: feedbackByType.error, tone: "bg-rose-50 text-rose-700" },
                    { title: "Sounds awkward", items: feedbackByType.awkward, tone: "bg-amber-50 text-amber-700" },
                    {
                      title: "More natural",
                      items: feedbackByType.more_native,
                      tone: "bg-emerald-50 text-emerald-700",
                    },
                  ].map((group) => (
                    <div key={group.title} className="rounded-[24px] bg-white p-4">
                      <div className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${group.tone}`}>
                        {group.title}
                      </div>
                      <div className="mt-4 space-y-3">
                        {group.items.length ? (
                          group.items.map((item, index) => (
                            <div key={`${item.issue}-${index}`} className="rounded-[18px] bg-slate-50 p-3">
                              <p className="text-sm font-semibold text-slate-800">{item.issue}</p>
                              <p className="mt-2 text-sm leading-6 text-slate-600">{item.suggestion}</p>
                            </div>
                          ))
                        ) : (
                          <p className="text-sm text-slate-400">No items in this category.</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {session.ttsAudioRef ? (
                <div className="mt-5 rounded-[24px] border border-slate-200 bg-white p-4">
                  <p className="text-sm font-semibold text-slate-800">Listen to the polished version</p>
                  <audio controls className="mt-3 w-full">
                    <source src={session.ttsAudioRef} type="audio/mpeg" />
                  </audio>
                </div>
              ) : null}
            </section>

            <section className="panel rounded-[30px] p-5 sm:p-6">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.24em] text-ocean/70">
                  Step 5
                </p>
                <h2 className="section-title mt-2 text-2xl text-slate-900">
                  Speak it back with audio and video
                </h2>
              </div>

              <div className="mt-5 grid gap-5 lg:grid-cols-2">
                <MediaRecorderCard
                  kind="audio"
                  label="Pronunciation practice"
                  helperText="Record yourself reading the improved English version. Replay and export it locally."
                  onRecorded={(mediaUrl) => patchSession({ userAudioRef: mediaUrl })}
                />
                <MediaRecorderCard
                  kind="video"
                  label="Video rehearsal"
                  helperText="Capture your expression and delivery. This is great for daily speaking review."
                  onRecorded={(mediaUrl) => patchSession({ userVideoRef: mediaUrl })}
                />
              </div>
            </section>
          </div>

          <aside className="space-y-6">
            <section className="panel rounded-[30px] p-5">
              <p className="text-sm font-semibold uppercase tracking-[0.24em] text-ocean/70">Workflow</p>
              <div className="mt-4 space-y-3">
                {[
                  "Write your day in Chinese or dictate it.",
                  "Generate expression hints and topic vocabulary.",
                  "Write your English draft with text or voice.",
                  "Read the revision feedback and improved version.",
                  "Listen, record, export, and repeat.",
                ].map((item, index) => (
                  <div key={item} className="flex gap-3 rounded-[22px] bg-white/80 p-4">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ocean text-sm font-semibold text-white">
                      {index + 1}
                    </span>
                    <p className="text-sm leading-6 text-slate-600">{item}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="panel rounded-[30px] p-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.24em] text-ocean/70">History</p>
                  <p className="mt-2 text-sm text-slate-500">Recent entries stored in this browser.</p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                  {history.length}
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {history.length ? (
                  history.map((entry) => (
                    <button
                      type="button"
                      key={entry.id}
                      onClick={() => loadSession(entry)}
                      className="w-full rounded-[22px] border border-slate-200 bg-white p-4 text-left transition hover:-translate-y-0.5 hover:border-accent/40"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-semibold text-slate-900">{formatCreatedAt(entry.createdAt)}</p>
                        <span className="rounded-full bg-slate-100 px-2 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">
                          {entry.improvedEnglish ? "Done" : "Draft"}
                        </span>
                      </div>
                      <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">
                        {entry.chineseText}
                      </p>
                    </button>
                  ))
                ) : (
                  <div className="rounded-[22px] border border-dashed border-slate-300 bg-white/60 px-4 py-6 text-sm leading-7 text-slate-500">
                    Your saved entries will appear here after you tap Save entry.
                  </div>
                )}
              </div>
            </section>

            <section className="panel rounded-[30px] p-5">
              <p className="text-sm font-semibold uppercase tracking-[0.24em] text-ocean/70">
                MVP guardrails
              </p>
              <div className="mt-4 space-y-3 text-sm leading-7 text-slate-600">
                <p>Speech recognition uses the browser first, then gracefully falls back to typing.</p>
                <p>If no `OPENAI_API_KEY` is provided, the app automatically switches to mock AI responses so you can test the full flow.</p>
                <p>Audio and video exports stay on-device and are not uploaded for storage.</p>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
