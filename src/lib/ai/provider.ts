import { openAiProvider } from "@/lib/ai/providers/openai-provider";
import { deepseekProvider } from "@/lib/ai/providers/deepseek-provider";
import { mockProvider } from "@/lib/ai/providers/mock-provider";
import { AiProvider, AiProviderSummary, ClientAiCredentials } from "@/lib/ai/types";

const providers: Record<string, AiProvider> = {
  openai: openAiProvider,
  deepseek: deepseekProvider,
  mock: mockProvider,
};

const providerSummaries: Record<string, Omit<AiProviderSummary, "envConfigured">> = {
  mock: {
    id: "mock",
    label: "演示模式",
    description: "无需 API Key，使用本地模拟数据体验完整流程与界面。",
    supportsTts: true,
  },
  openai: {
    id: "openai",
    label: "OpenAI",
    description: "OpenAI 官方 API：表达提示、润色与朗读（需在下方粘贴 Key 或在服务器配置环境变量）。",
    supportsTts: true,
  },
  deepseek: {
    id: "deepseek",
    label: "DeepSeek",
    description: "DeepSeek 官方 API：表达提示与润色（不支持本项目的朗读音频）。",
    supportsTts: false,
  },
};

export function isProviderConfigured(id: string, credentials?: ClientAiCredentials): boolean {
  if (id === "mock") {
    return true;
  }
  if (id === "openai") {
    return Boolean(process.env.OPENAI_API_KEY?.trim() || credentials?.openai?.trim());
  }
  if (id === "deepseek") {
    return Boolean(process.env.DEEPSEEK_API_KEY?.trim() || credentials?.deepseek?.trim());
  }
  return false;
}

export function resolveAiProvider(providerId?: string, credentials?: ClientAiCredentials): AiProvider {
  const requestedProvider =
    providerId?.trim().toLowerCase() || process.env.AI_PROVIDER?.trim().toLowerCase();

  if (!requestedProvider || requestedProvider === "auto") {
    if (isProviderConfigured("openai", credentials)) {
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

  if (!isProviderConfigured(requestedProvider, credentials)) {
    throw new Error(`AI provider "${requestedProvider}" is selected but not configured.`);
  }

  return provider;
}

export function getConfiguredAiProvider(providerId?: string, credentials?: ClientAiCredentials): AiProvider {
  return resolveAiProvider(providerId, credentials);
}

const providerOrder = ["mock", "openai", "deepseek"] as const;

export function getAvailableAiProviders(): AiProviderSummary[] {
  return providerOrder.map((id) => ({
    ...providerSummaries[id],
    envConfigured: isProviderConfigured(id, undefined),
    supportsTts: providers[id].supportsTts(),
  }));
}
