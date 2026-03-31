import { AiProviderOption } from "@/components/workbench/types";
import { AiProviderSummary } from "@/lib/ai/types";
import { StoredClientCredentials } from "@/components/ai-connection/client-credentials-storage";

export function applyProviderUsability(
  providers: AiProviderSummary[],
  stored: StoredClientCredentials,
): AiProviderOption[] {
  return providers.map((p) => ({
    ...p,
    usable:
      p.id === "mock" ||
      p.envConfigured ||
      (p.id === "openai" && Boolean(stored.openai.trim())) ||
      (p.id === "deepseek" && Boolean(stored.deepseek.trim())),
  }));
}
