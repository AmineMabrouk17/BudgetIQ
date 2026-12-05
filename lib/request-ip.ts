type HeaderReader = { get(name: string): string | null };

/**
 * Resolves the caller IP from headers a trusted proxy controls.
 *
 * `x-forwarded-for` is append-only in most proxies, so the *last* entry is the
 * one added closest to the application. Using the first entry lets a client
 * prepend a fake address and reset its rate-limit bucket.
 */
export function getClientIp(headers: HeaderReader): string {
  for (const name of [
    "x-vercel-forwarded-for",
    "cf-connecting-ip",
    "x-real-ip",
  ]) {
    const value = headers.get(name);
    if (value) return value.split(",").at(-1)?.trim() || "unknown";
  }

  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",").at(-1)?.trim() || "unknown";
  }

  return "unknown";
}
