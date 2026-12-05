import crypto from "crypto";

export interface SyntheticUserSession {
  user: {
    id: string;
    email: string;
    name: string;
    role?: string;
    aud: string;
    app_metadata: Record<string, unknown>;
    user_metadata: { full_name: string; name: string; avatar_url?: string | null };
    created_at: string;
    updated_at: string;
  };
  expires: string;
}

type HeaderReader = { get(name: string): string | null };

export const PREVIEW_USER_ID = "preview-synthetic-user";
export const PREVIEW_USER_EMAIL = "preview-bot@internal.test";
export const PREVIEW_USER_NAME = "Preview Test Bot";
export const PREVIEW_NONCE_HEADER = "x-test-auth-nonce";

const MAX_TIMESTAMP_DRIFT_MS = 60 * 1000;
const SESSION_TTL_MS = 60 * 60 * 1000;
const MIN_SECRET_LENGTH = 32;
const MAX_NONCE_LENGTH = 128;
const FORBIDDEN_SECRETS = new Set([
  "local-preview-secret",
  "local-evidence-secret",
  "local-secret",
]);

function previewSecret(): string | null {
  const secret = process.env.PREVIEW_TEST_SECRET?.trim();
  if (
    !secret ||
    secret.length < MIN_SECRET_LENGTH ||
    FORBIDDEN_SECRETS.has(secret)
  ) {
    return null;
  }
  return secret;
}

export function getPreviewMockSession(
  headersList: HeaderReader
): SyntheticUserSession | null {
  // STRICT GUARD: only active on Vercel preview deploys (or local runs that
  // explicitly set VERCEL_ENV=preview). Always inert in production.
  if (process.env.VERCEL_ENV !== "preview") {
    return null;
  }

  const secret = previewSecret();
  if (!secret) return null;

  const signature = headersList.get("x-test-auth-signature");
  const timestamp = headersList.get("x-test-auth-timestamp");
  const nonce = headersList.get(PREVIEW_NONCE_HEADER);
  if (!signature || !timestamp || !nonce) return null;
  if (nonce.length < 16 || nonce.length > MAX_NONCE_LENGTH) return null;

  const timestampMs = Number.parseInt(timestamp, 10);
  if (!Number.isFinite(timestampMs)) return null;
  const now = Date.now();
  if (Math.abs(now - timestampMs) > MAX_TIMESTAMP_DRIFT_MS) return null;

  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${nonce}`)
    .digest("hex");

  if (
    signature.length !== expectedSignature.length ||
    !crypto.timingSafeEqual(
      Buffer.from(signature, "utf8"),
      Buffer.from(expectedSignature, "utf8")
    )
  ) {
    return null;
  }

  return {
    user: {
      id: PREVIEW_USER_ID,
      email: PREVIEW_USER_EMAIL,
      name: PREVIEW_USER_NAME,
      role: "authenticated",
      aud: "authenticated",
      app_metadata: {},
      user_metadata: {
        full_name: PREVIEW_USER_NAME,
        name: PREVIEW_USER_NAME,
      },
      created_at: new Date(now).toISOString(),
      updated_at: new Date(now).toISOString(),
    },
    expires: new Date(now + SESSION_TTL_MS).toISOString(),
  };
}
