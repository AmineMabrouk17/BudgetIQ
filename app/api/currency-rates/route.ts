import { NextRequest, NextResponse } from "next/server";
import { getRatesForDisplay } from "@/lib/currency/rates";
import { getClientIp } from "@/lib/request-ip";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

export const dynamic = "force-dynamic";

const RATES_RATE_LIMIT = 30;
const RATES_RATE_WINDOW = 60;

export async function GET(request: NextRequest) {
  const rate = await rateLimit({
    prefix: "currency-rates",
    identifier: getClientIp(request.headers),
    limit: RATES_RATE_LIMIT,
    window: RATES_RATE_WINDOW,
  });
  if (rate.unavailable) {
    return NextResponse.json(
      { error: "Exchange rates are temporarily unavailable." },
      { status: 503 }
    );
  }
  if (!rate.success) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429 }
    );
  }

  const rates = await getRatesForDisplay();
  return NextResponse.json({ rates });
}
