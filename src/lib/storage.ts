import { PracticeSession } from "@/lib/types";

const DRAFT_KEY = "echo-english-draft";
const HISTORY_KEY = "echo-english-history";

/** Merge partial/legacy stored JSON into a valid PracticeSession (missing arrays, etc.). */
export function normalizePracticeSession(raw: unknown): PracticeSession {
  const o = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    id: typeof o.id === "string" ? o.id : crypto.randomUUID(),
    createdAt: typeof o.createdAt === "string" ? o.createdAt : new Date().toISOString(),
    chineseText: typeof o.chineseText === "string" ? o.chineseText : "",
    suggestedPatterns: Array.isArray(o.suggestedPatterns) ? (o.suggestedPatterns as string[]) : [],
    vocabularyHints: Array.isArray(o.vocabularyHints) ? (o.vocabularyHints as string[]) : [],
    englishDraft: typeof o.englishDraft === "string" ? o.englishDraft : "",
    revisionFeedback: Array.isArray(o.revisionFeedback) ? (o.revisionFeedback as PracticeSession["revisionFeedback"]) : [],
    improvedEnglish: typeof o.improvedEnglish === "string" ? o.improvedEnglish : "",
    ttsAudioRef: typeof o.ttsAudioRef === "string" ? o.ttsAudioRef : null,
    userAudioRef: typeof o.userAudioRef === "string" ? o.userAudioRef : null,
    userVideoRef: typeof o.userVideoRef === "string" ? o.userVideoRef : null,
  };
}

export function loadDraft(): PracticeSession | null {
  if (typeof window === "undefined") {
    return null;
  }

  const raw = window.localStorage.getItem(DRAFT_KEY);
  if (!raw) {
    return null;
  }

  try {
    return normalizePracticeSession(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveDraft(session: PracticeSession) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(DRAFT_KEY, JSON.stringify(session));
}

export function loadHistory(): PracticeSession[] {
  if (typeof window === "undefined") {
    return [];
  }

  const raw = window.localStorage.getItem(HISTORY_KEY);
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.map((item) => normalizePracticeSession(item));
  } catch {
    return [];
  }
}

export function upsertHistory(session: PracticeSession) {
  if (typeof window === "undefined") {
    return;
  }

  const history = loadHistory();
  const next = [session, ...history.filter((item) => item.id !== session.id)].slice(0, 12);
  window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
}
