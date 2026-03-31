import { NextResponse } from "next/server";
import { generateStructuredJson, hasOpenAiApiKey } from "@/lib/openai";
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
    };

    if (!body.englishDraft?.trim()) {
      return NextResponse.json({ error: "English draft is required." }, { status: 400 });
    }

    if (!hasOpenAiApiKey()) {
      const draft = body.englishDraft.trim();
      const mockPayload: ReviseEnglishResponse = {
        feedback: [
          {
            issue: "Tense and article usage",
            suggestion: "Check whether each event happened in the past and add articles like 'a' or 'the' where needed.",
            type: "error",
          },
          {
            issue: "Some phrasing feels translated from Chinese",
            suggestion: "Shorter clauses usually sound more natural in English, especially when describing feelings or daily events.",
            type: "awkward",
          },
          {
            issue: "You can make the story sound more personal",
            suggestion: "Add one emotional detail, such as how the meeting made you feel or what surprised you most.",
            type: "more_native",
          },
        ],
        improvedVersion: `Today was more meaningful than I expected. ${draft.charAt(0).toUpperCase()}${draft.slice(1)} I tried to describe the key moments more clearly and in a more natural English way, so the whole story now flows better and sounds closer to the way native speakers usually express this kind of experience.`,
      };

      return NextResponse.json(mockPayload);
    }

    const payload = await generateStructuredJson<ReviseEnglishResponse>({
      schemaName: "english_diary_revision",
      schema,
      systemPrompt:
        "You are an English writing coach for Chinese learners. Analyze the learner's English draft using the Chinese context. Return concise feedback items labeled as error, awkward, or more_native. Then provide one polished English version that sounds natural, coherent, and like something a fluent speaker would actually say. Avoid literal translation and keep the tone warm and personal.",
      userPrompt: `Chinese context:\n${body.chineseText || "(No Chinese context provided)"}\n\nEnglish draft:\n${body.englishDraft}`,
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
