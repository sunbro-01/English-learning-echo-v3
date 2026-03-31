import { ClientAiCredentials } from "@/lib/ai/types";

export function parseClientCredentials(body: unknown): ClientAiCredentials | undefined {
  if (!body || typeof body !== "object") {
    return undefined;
  }
  const raw = (body as { credentials?: unknown }).credentials;
  if (!raw || typeof raw !== "object") {
    return undefined;
  }
  const c = raw as Record<string, unknown>;
  const openai = typeof c.openai === "string" ? c.openai : undefined;
  const deepseek = typeof c.deepseek === "string" ? c.deepseek : undefined;
  if (!openai?.trim() && !deepseek?.trim()) {
    return undefined;
  }
  return { openai, deepseek };
}
