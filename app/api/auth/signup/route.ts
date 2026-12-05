import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { signupSchema } from "@/lib/auth/schemas";
import { isSameOriginRequest, siteOrigin } from "@/lib/auth/site-origin";
import { getClientIp } from "@/lib/request-ip";
import { rateLimit } from "@/lib/rate-limit";
import { verifyTurnstileToken } from "@/lib/turnstile";
import { hashForLog, logSecurityEvent } from "@/lib/security-log";

export const runtime = "nodejs";

const MAX_BODY_BYTES = 16 * 1024;

function json(body: Record<string, unknown>, status = 200): NextResponse {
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
  const perMinute = await rateLimit({
    prefix: "auth-signup-ip-minute",
    identifier: ip,
    limit: 3,
    window: 60,
  });
  const perHour = await rateLimit({
    prefix: "auth-signup-ip-hour",
    identifier: ip,
    limit: 10,
    window: 3600,
  });
  if (perMinute.unavailable || perHour.unavailable) {
    return json({ error: "Sign-up is temporarily unavailable." }, 503);
  }
  if (!perMinute.success || !perHour.success) {
    return json(
      { error: "Too many attempts. Please wait before trying again." },
      429
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid request body." }, 400);
  }

  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    const passwordIssue = parsed.error.issues.some((issue) =>
      issue.path.includes("password")
    );
    return json(
      {
        error: passwordIssue
          ? "Password must be at least 12 characters."
          : "Enter a valid email and password.",
      },
      400
    );
  }

  const turnstile = await verifyTurnstileToken(parsed.data.turnstileToken, ip);
  if (!turnstile.ok) {
    return json({ error: turnstile.error }, turnstile.status);
  }

  const fullName = `${parsed.data.firstName} ${parsed.data.lastName}`.trim();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: fullName ? { full_name: fullName } : {},
      emailRedirectTo: `${siteOrigin(request)}/auth/callback`,
    },
  });

  if (error) {
    logSecurityEvent("signup_failure", {
      ipHash: hashForLog(ip),
      emailHash: hashForLog(parsed.data.email),
      code: error.code ?? "unknown",
    });

    if (error.code === "user_already_exists" || error.code === "email_exists") {
      return json({ ok: true, needsConfirmation: true });
    }
    if (error.code === "weak_password") {
      return json(
        { error: "Password must be at least 12 characters." },
        400
      );
    }
    if (error.code === "over_email_send_rate_limit") {
      return json(
        { error: "Too many emails sent. Please wait a moment and try again." },
        429
      );
    }
    if (error.code === "signup_disabled") {
      return json({ error: "Sign-up is currently disabled." }, 403);
    }
    if (error.status && error.status >= 500) {
      return json({ error: "Sign-up is temporarily unavailable." }, 503);
    }
    return json({ error: "Could not create the account." }, 400);
  }

  // Supabase returns a fake user with an empty identities array for an existing
  // account. Returning the same generic success avoids account enumeration.
  logSecurityEvent("signup_success", {
    ipHash: hashForLog(ip),
    emailHash: hashForLog(parsed.data.email),
    hasSession: Boolean(data.session),
  });

  return json({
    ok: true,
    signedIn: Boolean(data.session),
    needsConfirmation: !data.session,
  });
}
