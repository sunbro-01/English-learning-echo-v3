import { NextResponse } from "next/server";
import { PracticeSession } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<PracticeSession>;

    if (!body.id || !body.createdAt) {
      return NextResponse.json(
        { ok: false, error: "Session id and createdAt are required." },
        { status: 400 },
      );
    }

    return NextResponse.json({
      ok: true,
      message: "Session validated. Persist it in local storage on the client.",
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid session payload." },
      { status: 400 },
    );
  }
}
