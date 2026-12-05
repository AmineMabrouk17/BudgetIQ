import crypto from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "admin_session_token";
export const ADMIN_SESSION_MAX_AGE = 60 * 60 * 8;

const SESSION_VERSION = 1;
const MIN_SECRET_LENGTH = 16;

function adminSecret(): string | null {
  const secret = process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD;
  if (!secret || secret.length < MIN_SECRET_LENGTH) return null;
  return secret;
}

function sign(payload: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(payload).digest("base64url");
}

/** Creates a short-lived, signed admin session token. */
export function createAdminSessionToken(now = Date.now()): string | null {
  const secret = adminSecret();
  if (!secret) return null;

  const payload = Buffer.from(
    JSON.stringify({
      v: SESSION_VERSION,
      exp: Math.floor(now / 1000) + ADMIN_SESSION_MAX_AGE,
    })
  ).toString("base64url");

  return `${payload}.${sign(payload, secret)}`;
}

/** Verifies the token signature and expiry without touching the database. */
export function verifyAdminSessionToken(
  token: string | null | undefined,
  now = Date.now()
): boolean {
  if (!token) return false;
  const secret = adminSecret();
  if (!secret) return false;

  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const [payload, signature] = parts;
  if (!payload || !signature) return false;

  const expected = sign(payload, secret);
  if (signature.length !== expected.length) return false;
  if (
    !crypto.timingSafeEqual(
      Buffer.from(signature, "utf8"),
      Buffer.from(expected, "utf8")
    )
  ) {
    return false;
  }

  try {
    const data = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { v?: unknown; exp?: unknown };
    if (
      data.v !== SESSION_VERSION ||
      typeof data.exp !== "number" ||
      !Number.isFinite(data.exp)
    ) {
      return false;
    }
    return data.exp * 1000 > now;
  } catch {
    return false;
  }
}

/**
 * Optimistic, display-only read used by the dashboard shell.
 *
 * `verifyAdminSession()` in `app/actions/admin.ts` remains the check every
 * admin route and action must use; this only decides whether to show the nav.
 */
export async function isAdminSession(): Promise<boolean> {
  const cookieStore = await cookies();
  return verifyAdminSessionToken(cookieStore.get(ADMIN_COOKIE_NAME)?.value);
}
