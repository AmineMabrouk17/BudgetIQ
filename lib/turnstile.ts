const SITEVERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export const TURNSTILE_FAILURE_MESSAGE =
  "Security check failed. Please confirm you are not a robot and try again.";

export type TurnstileResult =
  | { ok: true }
  | { ok: false; error: string; status: number };

export function isTurnstileRequired(): boolean {
  return (
    Boolean(process.env.TURNSTILE_SECRET_KEY) ||
    Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) ||
    process.env.NODE_ENV === "production"
  );
}

/**
 * Server-side Turnstile verification. This is the only place a token is
 * trusted; the browser cannot skip it by calling Supabase's auth endpoint
 * directly because password auth now goes through our Route Handlers.
 */
export async function verifyTurnstileToken(
  token: string | undefined,
  remoteIp?: string
): Promise<TurnstileResult> {
  if (!token) {
    return isTurnstileRequired()
      ? { ok: false, error: TURNSTILE_FAILURE_MESSAGE, status: 400 }
      : { ok: true };
  }

  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    return {
      ok: false,
      error: "Bot protection isn't configured yet. Please try again later.",
      status: 503,
    };
  }

  try {
    const formBody = new URLSearchParams({ secret, response: token });
    if (remoteIp && remoteIp !== "unknown") formBody.set("remoteip", remoteIp);

    const response = await fetch(SITEVERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: formBody,
      signal: AbortSignal.timeout(5_000),
    });

    const result = (await response.json()) as { success?: boolean };
    if (!result.success) {
      return { ok: false, error: TURNSTILE_FAILURE_MESSAGE, status: 403 };
    }
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "Something went wrong on our end. Please try again in a moment.",
      status: 503,
    };
  }
}
