import { PracticeSession } from "@/lib/types";

const DRAFT_KEY = "echo-english-draft";
const HISTORY_KEY = "echo-english-history";

export function loadDraft(): PracticeSession | null {
  if (typeof window === "undefined") {
    return null;
  }

  const raw = window.localStorage.getItem(DRAFT_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as PracticeSession;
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
    return JSON.parse(raw) as PracticeSession[];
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
