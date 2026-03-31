import { NextResponse } from "next/server";
import { parseClientCredentials } from "@/lib/ai/parse-request-credentials";
import { getConfiguredAiProvider } from "@/lib/ai/provider";
import { ReviseEnglishResponse } from "@/lib/types";

const schema = {
  type: "object",
  additionalProperties: false,
  required: ["feedback", "improvedVersion"],
  properties: {
    feedback: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["issue", "suggestion", "type"],
        properties: {
          issue: { type: "string" },
          suggestion: { type: "string" },
          type: {
            type: "string",
            enum: ["error", "awkward", "more_native"],
          },
        },
      },
    },
    improvedVersion: {
      type: "string",
    },
  },
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      chineseText?: string;
      englishDraft?: string;
      provider?: string;
    };
    const credentials = parseClientCredentials(body);

    if (!body.englishDraft?.trim()) {
      return NextResponse.json({ error: "English draft is required." }, { status: 400 });
    }

    const aiProvider = getConfiguredAiProvider(body.provider, credentials);
    const payload = await aiProvider.generateStructuredJson<ReviseEnglishResponse>({
      schemaName: "english_diary_revision",
      schema,
      systemPrompt:
        "You are an English writing coach for Chinese learners. Analyze the learner's English draft using the Chinese context. Return concise feedback items labeled as error, awkward, or more_native. Then provide one polished English version that sounds natural, coherent, and like something a fluent speaker would actually say. Avoid literal translation and keep the tone warm and personal.",
      userPrompt: `Chinese context:\n${body.chineseText || "(No Chinese context provided)"}\n\nEnglish draft:\n${body.englishDraft}`,
      credentials,
    });

    return NextResponse.json(payload);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to revise the English draft.",
      },
      { status: 500 },
    );
  }
}
