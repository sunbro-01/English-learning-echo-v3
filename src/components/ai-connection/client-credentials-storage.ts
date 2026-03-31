import { ClientAiCredentials } from "@/lib/ai/types";

const STORAGE_KEY = "echo-ai-client-credentials";

export type StoredClientCredentials = {
  openai: string;
  deepseek: string;
};

export function loadStoredCredentials(): StoredClientCredentials {
  if (typeof window === "undefined") {
    return { openai: "", deepseek: "" };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { openai: "", deepseek: "" };
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") {
      return { openai: "", deepseek: "" };
    }
    const o = parsed as Record<string, unknown>;
    return {
      openai: typeof o.openai === "string" ? o.openai : "",
      deepseek: typeof o.deepseek === "string" ? o.deepseek : "",
    };
  } catch {
    return { openai: "", deepseek: "" };
  }
}

export function saveStoredCredentials(next: StoredClientCredentials) {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
}

export function toRequestCredentials(stored: StoredClientCredentials): ClientAiCredentials {
  const openai = stored.openai.trim();
  const deepseek = stored.deepseek.trim();
  return {
    ...(openai ? { openai } : {}),
    ...(deepseek ? { deepseek } : {}),
  };
}
