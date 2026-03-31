import { NextResponse } from "next/server";
import { getConfiguredAiProvider } from "@/lib/ai/provider";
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
    const body = (await request.json()) as { chineseText?: string; provider?: string };

    if (!body.chineseText?.trim()) {
      return NextResponse.json({ error: "Chinese text is required." }, { status: 400 });
    }

    const aiProvider = getConfiguredAiProvider(body.provider);
    const payload = await aiProvider.generateStructuredJson<SuggestPromptsResponse>({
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
