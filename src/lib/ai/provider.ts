import { openAiProvider } from "@/lib/ai/providers/openai-provider";
import { deepseekProvider } from "@/lib/ai/providers/deepseek-provider";
import { mockProvider } from "@/lib/ai/providers/mock-provider";
import { AiProvider, AiProviderSummary } from "@/lib/ai/types";

const providers: Record<string, AiProvider> = {
  openai: openAiProvider,
  deepseek: deepseekProvider,
  mock: mockProvider,
};

const providerSummaries: Record<string, Omit<AiProviderSummary, "configured">> = {
  mock: {
    id: "mock",
    label: "Mock 模型",
    description: "使用本地模拟结果，适合体验完整流程和界面调试。",
    supportsTts: true,
  },
  openai: {
    id: "openai",
    label: "OpenAI",
    description: "使用真实 OpenAI 接口生成提示、润色结果和朗读音频。",
    supportsTts: true,
  },
  deepseek: {
    id: "deepseek",
    label: "DeepSeek",
    description: "使用 DeepSeek 官方聊天模型生成表达提示和英文润色结果。",
    supportsTts: false,
  },
};

export function resolveAiProvider(providerId?: string): AiProvider {
  const requestedProvider =
    providerId?.trim().toLowerCase() || process.env.AI_PROVIDER?.trim().toLowerCase();

  if (!requestedProvider || requestedProvider === "auto") {
    if (openAiProvider.isConfigured()) {
      return openAiProvider;
    }

    return mockProvider;
  }

  const provider = providers[requestedProvider];

  if (!provider) {
    throw new Error(
      `Unsupported AI provider "${requestedProvider}". Supported providers: auto, ${Object.keys(providers).join(", ")}.`,
    );
  }

  if (!provider.isConfigured()) {
    throw new Error(`AI provider "${requestedProvider}" is selected but not configured.`);
  }

  return provider;
}

export function getConfiguredAiProvider(providerId?: string): AiProvider {
  return resolveAiProvider(providerId);
}

export function getAvailableAiProviders(): AiProviderSummary[] {
  return Object.keys(providers).map((id) => ({
    ...providerSummaries[id],
    configured: providers[id].isConfigured(),
    supportsTts: providers[id].supportsTts(),
  }));
}
