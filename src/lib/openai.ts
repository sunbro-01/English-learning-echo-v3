const OPENAI_BASE_URL = "https://api.openai.com/v1";

export function hasOpenAiApiKey() {
  return Boolean(process.env.OPENAI_API_KEY);
}

function getApiKey() {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error("Missing OPENAI_API_KEY. Add it to your .env.local file.");
  }

  return apiKey;
}

async function openAiFetch(path: string, init: RequestInit) {
  const response = await fetch(`${OPENAI_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getApiKey()}`,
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

export async function generateStructuredJson<T>({
  schemaName,
  schema,
  systemPrompt,
  userPrompt,
  model = process.env.OPENAI_TEXT_MODEL || "gpt-4.1-mini",
}: {
  schemaName: string;
  schema: Record<string, unknown>;
  systemPrompt: string;
  userPrompt: string;
  model?: string;
}): Promise<T> {
  const response = await openAiFetch("/responses", {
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
  });

  const payload = (await response.json()) as Record<string, unknown>;
  const text = extractOutputText(payload);

  return JSON.parse(text) as T;
}

export async function createSpeechAudio(input: string) {
  const model = process.env.OPENAI_TTS_MODEL || "gpt-4o-mini-tts";
  const voice = process.env.OPENAI_TTS_VOICE || "alloy";

  const response = await fetch(`${OPENAI_BASE_URL}/audio/speech`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${getApiKey()}`,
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
}
