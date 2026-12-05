import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  isSameOriginRequest,
  requestOrigin,
} from "@/lib/auth/site-origin";
import { getClientIp } from "@/lib/request-ip";
import { rateLimit } from "@/lib/rate-limit";
import { hashForLog, logSecurityEvent } from "@/lib/security-log";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const ip = getClientIp(request.headers);
  const rate = await rateLimit({
    prefix: "auth-oauth-ip",
    identifier: ip,
    limit: 10,
    window: 60,
  });
  if (rate.unavailable) {
    return NextResponse.json(
      { error: "Sign-in is temporarily unavailable." },
      { status: 503 }
    );
  }
  if (!rate.success) {
    return NextResponse.json(
      { error: "Too many attempts. Please wait a minute and try again." },
      { status: 429 }
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${requestOrigin(request)}/auth/callback`,
      skipBrowserRedirect: true,
    },
  });

  if (error || !data.url) {
    logSecurityEvent("oauth_start_failure", {
      ipHash: hashForLog(ip),
      code: error?.code ?? "missing_url",
    });
    return NextResponse.json(
      { error: "Could not start Google sign-in." },
      { status: 502 }
    );
  }

  logSecurityEvent("oauth_start", { ipHash: hashForLog(ip) });
  return NextResponse.json({ url: data.url });
}
