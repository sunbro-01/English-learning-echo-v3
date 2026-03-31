import { AiProvider, SpeechGenerationResult, StructuredGenerationParams } from "@/lib/ai/types";

function getApiKey() {
  const apiKey = process.env.DEEPSEEK_API_KEY;

  if (!apiKey) {
    throw new Error("Missing DEEPSEEK_API_KEY. Add it to your .env.local file.");
  }

  return apiKey;
}

function getBaseUrl() {
  return process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com/v1";
}

async function deepseekFetch(path: string, init: RequestInit) {
  const response = await fetch(`${getBaseUrl()}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getApiKey()}`,
      ...(init.headers ?? {}),
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || `DeepSeek request failed with status ${response.status}`);
  }

  return response;
}

export const deepseekProvider: AiProvider = {
  name: "deepseek",
  isConfigured() {
    return Boolean(process.env.DEEPSEEK_API_KEY);
  },
  supportsTts() {
    return false;
  },
  async generateStructuredJson<T>({
    systemPrompt,
    userPrompt,
    model = process.env.DEEPSEEK_TEXT_MODEL || "deepseek-chat",
  }: StructuredGenerationParams): Promise<T> {
    const response = await deepseekFetch("/chat/completions", {
      method: "POST",
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: `${systemPrompt}\n\nReturn valid JSON only.` },
          { role: "user", content: userPrompt },
        ],
        response_format: { type: "json_object" },
        stream: false,
      }),
    });

    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };

    const content = payload.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error("DeepSeek response did not include message content.");
    }

    return JSON.parse(content) as T;
  },
  async createSpeechAudio(): Promise<SpeechGenerationResult> {
    throw new Error("DeepSeek 当前未接入本项目所需的朗读音频能力，请切换到支持 TTS 的模型。");
  },
};
