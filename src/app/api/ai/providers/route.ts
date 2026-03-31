import { NextResponse } from "next/server";
import { getAvailableAiProviders, resolveAiProvider } from "@/lib/ai/provider";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const requestedProvider = searchParams.get("provider") || undefined;
    const current = resolveAiProvider(requestedProvider);

    return NextResponse.json({
      currentProvider: current.name,
      providers: getAvailableAiProviders(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Failed to load AI providers.",
      },
      { status: 500 },
    );
  }
}
