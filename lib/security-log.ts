import { createHash } from "node:crypto";

/**
 * Writes one structured security event to the platform log stream.
 *
 * Events deliberately contain hashed identifiers, never raw emails, tokens,
 * passwords, or financial values. A log drain can alert on `level=security`
 * without exposing user data to the logging vendor.
 */
export function logSecurityEvent(
  event: string,
  details: Record<string, string | number | boolean | null> = {}
): void {
  console.info(
    JSON.stringify({
      level: "security",
      event,
      ts: new Date().toISOString(),
      ...details,
    })
  );
}

/** Stable, non-reversible identifier for log correlation. */
export function hashForLog(value: string | null | undefined): string {
  if (!value) return "unknown";
  return createHash("sha256").update(value).digest("hex").slice(0, 16);
}
