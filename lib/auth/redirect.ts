const DEFAULT_PATH = "/dashboard";
const SAFE_BASE = "https://budgetiq.invalid";

/**
 * Accepts only a same-origin, root-relative redirect target.
 *
 * `new URL("//evil.example", origin)` would otherwise resolve to another
 * origin, so absolute, protocol-relative, backslash and encoded variants all
 * fall back to the dashboard.
 */
export function safeRedirectPath(
  raw: string | null | undefined,
  fallback: string = DEFAULT_PATH
): string {
  if (!raw) return fallback;

  let decoded: string;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    return fallback;
  }

  if (
    !raw.startsWith("/") ||
    raw.startsWith("//") ||
    raw.includes("\\") ||
    decoded.startsWith("//") ||
    decoded.includes("\\") ||
    raw.includes("\0")
  ) {
    return fallback;
  }

  try {
    const url = new URL(raw, SAFE_BASE);
    if (url.origin !== SAFE_BASE) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
