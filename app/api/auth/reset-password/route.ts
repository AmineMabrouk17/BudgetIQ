import { NextRequest, NextResponse } from "next/server";
import { createClient, getUser } from "@/lib/supabase/server";
import { resetPasswordSchema } from "@/lib/auth/schemas";
import { isSameOriginRequest } from "@/lib/auth/site-origin";
import { rateLimit } from "@/lib/rate-limit";
import { hashForLog, logSecurityEvent } from "@/lib/security-log";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const user = await getUser();
  if (!user) {
    return NextResponse.json(
      { error: "Your reset link has expired. Request a new one." },
      { status: 401 }
    );
  }

  const rate = await rateLimit({
    prefix: "auth-reset-password",
    identifier: user.id,
    limit: 3,
    window: 60,
  });
  if (rate.unavailable) {
    return NextResponse.json(
      { error: "Password reset is temporarily unavailable." },
      { status: 503 }
    );
  }
  if (!rate.success) {
    return NextResponse.json(
      { error: "Too many attempts. Please wait a minute and try again." },
      { status: 429 }
    );
  }

  const parsed = resetPasswordSchema.safeParse(
    await request.json().catch(() => null)
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Password must be at least 12 characters." },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    logSecurityEvent("password_reset_failure", {
      userHash: hashForLog(user.id),
      code: error.code ?? "unknown",
    });
    return NextResponse.json(
      { error: "Could not update the password. Request a new reset link." },
      { status: 400 }
    );
  }

  logSecurityEvent("password_reset_success", {
    userHash: hashForLog(user.id),
  });
  return NextResponse.json({ ok: true });
}
