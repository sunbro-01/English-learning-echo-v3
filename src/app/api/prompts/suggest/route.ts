import { NextResponse } from "next/server";
import { generateStructuredJson, hasOpenAiApiKey } from "@/lib/openai";
import { SuggestPromptsResponse } from "@/lib/types";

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
    const body = (await request.json()) as { chineseText?: string };

    if (!body.chineseText?.trim()) {
      return NextResponse.json({ error: "Chinese text is required." }, { status: 400 });
    }

    if (!hasOpenAiApiKey()) {
      const mockPayload: SuggestPromptsResponse = {
        patterns: [
          "One of the best parts of my day was when...",
          "I did not expect today to turn out this way, but...",
          "What stayed with me most was that...",
          "I ended up realizing that...",
          "Looking back, it felt like a day when...",
        ],
        vocabularyHints: [
          "catch up 叙旧，聊近况",
          "run into 偶然遇见",
          "treat oneself 犒劳一下自己",
          "packed schedule 行程很满",
          "small talk 寒暄，闲聊",
          "a sense of relief 松了一口气的感觉",
          "overwhelmed 应接不暇的，压力大的",
          "heartwarming 让人觉得温暖的",
          "wrap up 结束，收尾",
          "make the most of 充分利用",
        ],
      };

      return NextResponse.json(mockPayload);
    }

    const payload = await generateStructuredJson<SuggestPromptsResponse>({
      schemaName: "english_diary_prompt_pack",
      schema,
      systemPrompt:
        "You are an English diary coach. Given a Chinese diary entry, return 3 to 5 practical English sentence frames and exactly 10 likely English vocabulary hints. Each vocabulary hint must include a short Chinese explanation in the same string. Keep the hints specific, natural, and easy to use for an intermediate English learner.",
      userPrompt: `Chinese diary entry:\n${body.chineseText}`,
    });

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
