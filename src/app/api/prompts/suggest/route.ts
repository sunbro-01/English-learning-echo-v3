import { NextResponse } from "next/server";
import { parseClientCredentials } from "@/lib/ai/parse-request-credentials";
import { getConfiguredAiProvider } from "@/lib/ai/provider";
import { SuggestPromptsResponse } from "@/lib/types";

function pickStringArray(obj: Record<string, unknown>, keys: string[]): string[] {
  for (const key of keys) {
    const v = obj[key];
    if (Array.isArray(v)) {
      const strings = v.filter((x): x is string => typeof x === "string" && x.trim().length > 0);
      if (strings.length > 0) {
        return strings;
      }
    }
  }
  const nested = obj.result ?? obj.data ?? obj.output;
  if (nested && typeof nested === "object" && !Array.isArray(nested)) {
    return pickStringArray(nested as Record<string, unknown>, keys);
  }
  return [];
}

/** Map alternate model key names to our SuggestPromptsResponse shape (DeepSeek / other APIs). */
function normalizeSuggestResponse(raw: unknown): SuggestPromptsResponse {
  if (!raw || typeof raw !== "object") {
    throw new Error("AI 返回的内容格式无效。");
  }
  const o = raw as Record<string, unknown>;

  const patternKeys = [
    "patterns",
    "sentencePatterns",
    "sentence_patterns",
    "recommendedPatterns",
    "recommended_patterns",
    "englishPatterns",
    "english_patterns",
    "frames",
    "sentenceFrames",
    "suggestions",
  ];
  const vocabKeys = [
    "vocabularyHints",
    "vocabulary_hints",
    "vocabulary",
    "words",
    "hints",
    "wordHints",
    "word_hints",
    "vocabList",
    "vocab_list",
    "lexicalHints",
  ];

  const patterns = pickStringArray(o, patternKeys);
  const vocabularyHints = pickStringArray(o, vocabKeys);

  if (patterns.length === 0 || vocabularyHints.length === 0) {
    throw new Error(
      "模型返回的 JSON 中缺少句式（patterns）或词汇（vocabularyHints）字段。请重试，或尝试切换到 OpenAI / Mock 模型。",
    );
  }

  return {
    patterns: patterns.slice(0, 5),
    vocabularyHints: vocabularyHints.slice(0, 10),
  };
}

const schema = {
  type: "object",
  additionalProperties: false,
  required: ["patterns", "vocabularyHints"],
  properties: {
    patterns: {
      type: "array",
      minItems: 3,
      maxItems: 5,
      items: { type: "string" },
    },
    vocabularyHints: {
      type: "array",
      minItems: 10,
      maxItems: 10,
      items: { type: "string" },
    },
  },
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { chineseText?: string; provider?: string };
    const credentials = parseClientCredentials(body);

    if (!body.chineseText?.trim()) {
      return NextResponse.json({ error: "Chinese text is required." }, { status: 400 });
    }

    const aiProvider = getConfiguredAiProvider(body.provider, credentials);
    const raw = await aiProvider.generateStructuredJson<SuggestPromptsResponse>({
      schemaName: "english_diary_prompt_pack",
      schema,
      systemPrompt:
        "You are an English diary coach. Given a Chinese diary entry, return 3 to 5 practical English sentence frames and exactly 10 likely English vocabulary hints. Each vocabulary hint must include a short Chinese explanation in the same string. Keep the hints specific, natural, and easy to use for an intermediate English learner.",
      userPrompt: `Chinese diary entry:\n${body.chineseText}`,
      credentials,
    });

    const payload = normalizeSuggestResponse(raw);

    return NextResponse.json(payload);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to generate prompt suggestions.",
      },
      { status: 500 },
    );
  }
}
