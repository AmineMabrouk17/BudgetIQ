import { describe, expect, it } from "vitest";
import { AUTH_COOKIE_OPTIONS } from "@/lib/supabase/cookie-options";

describe("AUTH_COOKIE_OPTIONS", () => {
  it("keeps session cookies server-only and scoped", () => {
    expect(AUTH_COOKIE_OPTIONS).toMatchObject({
      path: "/",
      sameSite: "lax",
      httpOnly: true,
    });
    expect(AUTH_COOKIE_OPTIONS.maxAge).toBe(60 * 60 * 24 * 30);
  });

  it("marks cookies Secure outside development", () => {
    expect(AUTH_COOKIE_OPTIONS.secure).toBe(
      process.env.NODE_ENV === "production"
    );
  });
});
