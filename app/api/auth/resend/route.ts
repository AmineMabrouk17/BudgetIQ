import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { emailOnlySchema } from "@/lib/auth/schemas";
import { isSameOriginRequest, siteOrigin } from "@/lib/auth/site-origin";
import { getClientIp } from "@/lib/request-ip";
import { rateLimit } from "@/lib/rate-limit";
import { hashForLog, logSecurityEvent } from "@/lib/security-log";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const ip = getClientIp(request.headers);
  const parsed = emailOnlySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: true });
  }

  const perIp = await rateLimit({
    prefix: "auth-resend-ip",
    identifier: ip,
    limit: 3,
    window: 60,
  });
  const perEmail = await rateLimit({
    prefix: "auth-resend-email",
    identifier: parsed.data.email,
    limit: 1,
    window: 60,
  });
  if (perIp.unavailable || perEmail.unavailable) {
    return NextResponse.json(
      { error: "Confirmation email is temporarily unavailable." },
      { status: 503 }
    );
  }
  if (!perIp.success || !perEmail.success) {
    return NextResponse.json(
      { error: "Too many emails requested. Please wait a moment." },
      { status: 429 }
    );
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: parsed.data.email,
    options: { emailRedirectTo: `${siteOrigin(request)}/auth/callback` },
  });

  logSecurityEvent("confirmation_resend", {
    ipHash: hashForLog(ip),
    emailHash: hashForLog(parsed.data.email),
    outcome: error ? (error.code ?? "error") : "sent",
  });

  // Never reveal whether the address exists or is already confirmed.
  return NextResponse.json({ ok: true });
}
