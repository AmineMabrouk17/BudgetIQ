import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { loginSchema } from "@/lib/auth/schemas";
import { isSameOriginRequest } from "@/lib/auth/site-origin";
import { getClientIp } from "@/lib/request-ip";
import { rateLimit } from "@/lib/rate-limit";
import { verifyTurnstileToken } from "@/lib/turnstile";
import { hashForLog, logSecurityEvent } from "@/lib/security-log";

export const runtime = "nodejs";

const MAX_BODY_BYTES = 16 * 1024;

function json(
  body: Record<string, unknown>,
  status = 200
): NextResponse {
  return NextResponse.json(body, { status });
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return json({ error: "Invalid request origin." }, 403);
  }

  const contentLength = Number(request.headers.get("content-length") ?? "");
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return json({ error: "Request body is too large." }, 413);
  }

  const ip = getClientIp(request.headers);
  const rate = await rateLimit({
    prefix: "auth-login-ip",
    identifier: ip,
    limit: 10,
    window: 60,
  });
  if (rate.unavailable) {
    return json({ error: "Sign-in is temporarily unavailable." }, 503);
  }
  if (!rate.success) {
    return json(
      { error: "Too many attempts. Please wait a minute and try again." },
      429
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid request body." }, 400);
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return json({ error: "Enter a valid email and password." }, 400);
  }

  const turnstile = await verifyTurnstileToken(parsed.data.turnstileToken, ip);
  if (!turnstile.ok) {
    return json({ error: turnstile.error }, turnstile.status);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    const failRate = await rateLimit({
      prefix: "auth-login-fail",
      identifier: `${ip}:${parsed.data.email}`,
      limit: 5,
      window: 60,
    });
    if (!failRate.success && !failRate.unavailable) {
      logSecurityEvent("login_rate_limited", {
        ipHash: hashForLog(ip),
        emailHash: hashForLog(parsed.data.email),
      });
      return json(
        { error: "Too many attempts. Please wait a minute and try again." },
        429
      );
    }

    logSecurityEvent("login_failure", {
      ipHash: hashForLog(ip),
      emailHash: hashForLog(parsed.data.email),
      code: error.code ?? "unknown",
    });

    if (error.code === "email_not_confirmed") {
      return json(
        {
          error:
            "Your email isn't confirmed yet. Check your inbox (and spam) for the confirmation link.",
          code: "email_not_confirmed",
          action: "resend",
        },
        401
      );
    }

    if (
      error.code === "over_request_rate_limit" ||
      error.code === "over_email_send_rate_limit"
    ) {
      return json(
        { error: "Too many attempts. Please wait a moment and try again." },
        429
      );
    }

    if (error.status && error.status >= 500) {
      return json({ error: "Sign-in is temporarily unavailable." }, 503);
    }

    return json(
      { error: "Incorrect email or password.", code: "invalid_credentials" },
      401
    );
  }

  if (!data.session) {
    return json(
      { error: "Incorrect email or password.", code: "invalid_credentials" },
      401
    );
  }

  logSecurityEvent("login_success", {
    ipHash: hashForLog(ip),
    userHash: hashForLog(data.user?.id),
  });
  return json({ ok: true });
}
