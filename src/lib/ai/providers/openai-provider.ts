import { AiProvider, ClientAiCredentials, SpeechGenerationResult, StructuredGenerationParams } from "@/lib/ai/types";

function getBaseUrl() {
  return process.env.OPENAI_BASE_URL || "https://api.openai.com/v1";
}

function resolveApiKey(credentials?: ClientAiCredentials) {
  const apiKey = credentials?.openai?.trim() || process.env.OPENAI_API_KEY?.trim();

  if (!apiKey) {
    throw new Error("缺少 OpenAI API Key：请在网页中粘贴，或在服务器 .env 中配置 OPENAI_API_KEY。");
  }

  return apiKey;
}

async function openAiFetch(path: string, init: RequestInit, credentials?: ClientAiCredentials) {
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
    throw new Error(errorText || `OpenAI request failed with status ${response.status}`);
  }

  return response;
}

function extractOutputText(payload: Record<string, unknown>) {
  const directText = payload.output_text;
  if (typeof directText === "string" && directText.trim()) {
    return directText;
  }

  const output = Array.isArray(payload.output) ? payload.output : [];

  for (const item of output) {
    if (!item || typeof item !== "object") {
      continue;
    }

    const content = Array.isArray((item as { content?: unknown[] }).content)
      ? ((item as { content?: unknown[] }).content as unknown[])
      : [];

    for (const entry of content) {
      if (!entry || typeof entry !== "object") {
        continue;
      }

      const parsed = (entry as { parsed?: unknown }).parsed;
      if (parsed && typeof parsed === "object") {
        return JSON.stringify(parsed);
      }

      const text = (entry as { text?: unknown }).text;
      if (typeof text === "string" && text.trim()) {
        return text;
      }
    }
  }

  throw new Error("OpenAI response did not include parsable text output.");
}

export const openAiProvider: AiProvider = {
  name: "openai",
  isConfigured() {
    return Boolean(process.env.OPENAI_API_KEY?.trim());
  },
  supportsTts() {
    return true;
  },
  async generateStructuredJson<T>({
    schemaName,
    schema,
    systemPrompt,
    userPrompt,
    model = process.env.OPENAI_TEXT_MODEL || "gpt-4.1-mini",
    credentials,
  }: StructuredGenerationParams): Promise<T> {
    const response = await openAiFetch(
      "/responses",
      {
        method: "POST",
        body: JSON.stringify({
          model,
          input: [
            {
              role: "system",
              content: [{ type: "input_text", text: systemPrompt }],
            },
            {
              role: "user",
              content: [{ type: "input_text", text: userPrompt }],
            },
          ],
          text: {
            format: {
              type: "json_schema",
              name: schemaName,
              strict: true,
              schema,
            },
          },
        }),
      },
      credentials,
    );

    const payload = (await response.json()) as Record<string, unknown>;
    const text = extractOutputText(payload);

    return JSON.parse(text) as T;
  },
  async createSpeechAudio(input: string, credentials?: ClientAiCredentials): Promise<SpeechGenerationResult> {
    const model = process.env.OPENAI_TTS_MODEL || "gpt-4o-mini-tts";
    const voice = process.env.OPENAI_TTS_VOICE || "alloy";

    const response = await fetch(`${getBaseUrl()}/audio/speech`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resolveApiKey(credentials)}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        voice,
        input,
        response_format: "mp3",
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || `Speech request failed with status ${response.status}`);
    }

    const buffer = Buffer.from(await response.arrayBuffer());

    return {
      mimeType: "audio/mpeg",
      audioBase64: buffer.toString("base64"),
    };
  },
};
