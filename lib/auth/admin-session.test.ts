import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ADMIN_SESSION_MAX_AGE,
  createAdminSessionToken,
  verifyAdminSessionToken,
} from "@/lib/auth/admin-session";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("admin session tokens", () => {
  it("accepts a freshly signed token and rejects tampering", () => {
    vi.stubEnv("ADMIN_PASSWORD", "a".repeat(16));
    const now = Date.now();
    const token = createAdminSessionToken(now);

    expect(token).toBeTruthy();
    expect(verifyAdminSessionToken(token, now)).toBe(true);

    const tampered = `${token!.slice(0, -1)}${token!.endsWith("a") ? "b" : "a"}`;
    expect(verifyAdminSessionToken(tampered, now)).toBe(false);
  });

  it("rejects an expired token", () => {
    vi.stubEnv("ADMIN_PASSWORD", "b".repeat(16));
    const now = Date.now();
    const token = createAdminSessionToken(now);

    expect(
      verifyAdminSessionToken(token, now + (ADMIN_SESSION_MAX_AGE + 1) * 1000)
    ).toBe(false);
  });

  it("fails closed without a long enough secret", () => {
    vi.stubEnv("ADMIN_PASSWORD", "short");
    vi.stubEnv("ADMIN_SESSION_SECRET", "");
    expect(createAdminSessionToken()).toBeNull();
    expect(verifyAdminSessionToken("anything")).toBe(false);
  });

  it("supports a separate session secret", () => {
    vi.stubEnv("ADMIN_PASSWORD", "");
    vi.stubEnv("ADMIN_SESSION_SECRET", "c".repeat(32));
    const token = createAdminSessionToken();

    expect(token).toBeTruthy();
    expect(verifyAdminSessionToken(token)).toBe(true);
  });
});
