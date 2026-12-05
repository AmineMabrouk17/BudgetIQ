import crypto from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getPreviewMockSession } from "@/lib/auth/preview-bypass";

const SECRET = "preview-secret-".padEnd(40, "x");

function headers(
  overrides: Record<string, string | null> = {},
  timestamp = String(Date.now()),
  nonce = crypto.randomBytes(16).toString("hex")
): Headers {
  const signature = crypto
    .createHmac("sha256", SECRET)
    .update(`${timestamp}.${nonce}`)
    .digest("hex");
  const values: Record<string, string> = {
    "x-test-auth-signature": signature,
    "x-test-auth-timestamp": timestamp,
    "x-test-auth-nonce": nonce,
  };
  for (const [key, value] of Object.entries(overrides)) {
    if (value === null) delete values[key];
    else values[key] = value;
  }
  return new Headers(values);
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("preview auth", () => {
  it("accepts a valid signed timestamp and nonce", () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("PREVIEW_TEST_SECRET", SECRET);

    expect(getPreviewMockSession(headers())).not.toBeNull();
  });

  it("rejects a tampered nonce", () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("PREVIEW_TEST_SECRET", SECRET);
    const original = headers();
    const tampered = new Headers(original);
    tampered.set("x-test-auth-nonce", `${original.get("x-test-auth-nonce")}x`);

    expect(getPreviewMockSession(original)).not.toBeNull();
    expect(getPreviewMockSession(tampered)).toBeNull();
  });

  it("rejects a known weak secret", () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("PREVIEW_TEST_SECRET", "local-preview-secret");

    expect(getPreviewMockSession(headers())).toBeNull();
  });

  it("rejects a stale timestamp", () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("PREVIEW_TEST_SECRET", SECRET);

    expect(
      getPreviewMockSession(headers({}, String(Date.now() - 61_000)))
    ).toBeNull();
  });

  it("is inert outside preview", () => {
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("PREVIEW_TEST_SECRET", SECRET);

    expect(getPreviewMockSession(headers())).toBeNull();
  });
});
