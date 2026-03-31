import { NextResponse } from "next/server";
import { getConfiguredAiProvider } from "@/lib/ai/provider";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { text?: string; provider?: string };

    if (!body.text?.trim()) {
      return NextResponse.json({ error: "Text is required for TTS." }, { status: 400 });
    }

    const aiProvider = getConfiguredAiProvider(body.provider);
    const payload = await aiProvider.createSpeechAudio(body.text);
    return NextResponse.json(payload);
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Failed to generate speech.",
      },
      { status: 500 },
    );
  }
}
