import { parseJsonContent } from "@/lib/ai/parse-json-content";
import { AiProvider, ClientAiCredentials, SpeechGenerationResult, StructuredGenerationParams } from "@/lib/ai/types";

function jsonShapeHint(schemaName: string): string {
  if (schemaName === "english_diary_prompt_pack") {
    return (
      "\n\nYou MUST return a single JSON object with exactly these two keys (use these exact spellings): " +
      '"patterns" (array of 3–5 English sentence-frame strings) and ' +
      '"vocabularyHints" (array of exactly 10 strings; each string is English plus a short Chinese gloss). ' +
      "Do not use alternative key names such as sentence_patterns or vocabulary."
    );
  }
  if (schemaName === "english_diary_revision") {
    return (
      "\n\nYou MUST return a single JSON object with exactly these keys: " +
      '"feedback" (array of objects with issue, suggestion, type) and "improvedVersion" (string). ' +
      "Do not rename keys."
    );
  }
  return "";
}

function resolveApiKey(credentials?: ClientAiCredentials) {
  const apiKey = credentials?.deepseek?.trim() || process.env.DEEPSEEK_API_KEY?.trim();

  if (!apiKey) {
    throw new Error("缺少 DeepSeek API Key：请在网页中粘贴，或在服务器 .env 中配置 DEEPSEEK_API_KEY。");
  }

  return apiKey;
}

function getBaseUrl() {
  return process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com/v1";
}

async function deepseekFetch(path: string, init: RequestInit, credentials?: ClientAiCredentials) {
  const response = await fetch(`${getBaseUrl()}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${resolveApiKey(credentials)}`,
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
    return Boolean(process.env.DEEPSEEK_API_KEY?.trim());
  },
  supportsTts() {
    return false;
  },
  async generateStructuredJson<T>({
    schemaName,
    systemPrompt,
    userPrompt,
    model = process.env.DEEPSEEK_TEXT_MODEL || "deepseek-chat",
    credentials,
  }: StructuredGenerationParams): Promise<T> {
    const shapeHint = jsonShapeHint(schemaName);
    const response = await deepseekFetch(
      "/chat/completions",
      {
        method: "POST",
        body: JSON.stringify({
          model,
          messages: [
            {
              role: "system",
              content: `${systemPrompt}\n\nReturn valid JSON only, with no markdown or extra text.${shapeHint}`,
            },
            { role: "user", content: userPrompt },
          ],
          response_format: { type: "json_object" },
          stream: false,
        }),
      },
      credentials,
    );

    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };

    const content = payload.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error("DeepSeek response did not include message content.");
    }

    try {
      return parseJsonContent(content) as T;
    } catch {
      throw new Error("DeepSeek 返回的内容不是合法 JSON，请重试。");
    }
  },
  async createSpeechAudio(_input: string, _credentials?: ClientAiCredentials): Promise<SpeechGenerationResult> {
    throw new Error("DeepSeek 当前未接入本项目所需的朗读音频能力，请切换到支持 TTS 的模型。");
  },
};
