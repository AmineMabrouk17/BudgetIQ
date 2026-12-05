import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { askGemini } from "@/lib/gemini";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

const CHAT_RATE_LIMIT = 20;
const CHAT_RATE_WINDOW = 60;

const MAX_MESSAGE_LENGTH = 1000;

function timingHeaders(name: string, startedAt: number) {
  const durationMs = Math.max(0, Math.round(performance.now() - startedAt));
  return {
    "Server-Timing": `${name};dur=${durationMs}`,
    [`X-${name}-Ms`]: String(durationMs),
  };
}

export async function POST(request: NextRequest) {
  const startedAt = performance.now();
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rate = await rateLimit({
    prefix: "chat",
    identifier: user.id,
    limit: CHAT_RATE_LIMIT,
    window: CHAT_RATE_WINDOW,
  });
  if (rate.unavailable) {
    return NextResponse.json(
      { error: "The assistant is temporarily unavailable." },
      { status: 503 }
    );
  }
  if (!rate.success) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const message =
    typeof body === "object" &&
    body !== null &&
    typeof (body as Record<string, unknown>).message === "string"
      ? (body as { message: string }).message.trim()
      : "";

  if (message.length === 0) {
    return NextResponse.json({ error: "message is required" }, { status: 400 });
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    return NextResponse.json(
      { error: "Message is too long" },
      { status: 413 }
    );
  }

  try {
    const response = await askGemini(message);
    return NextResponse.json(response, {
      headers: timingHeaders("Chat", startedAt),
    });
  } catch (error) {
    console.error("Gemini chat failed:", error);
    return NextResponse.json(
      {
        message: "Sorry, I couldn't process that. Please try again.",
        hasAction: false,
      },
      { headers: timingHeaders("Chat", startedAt) }
    );
  }
}
