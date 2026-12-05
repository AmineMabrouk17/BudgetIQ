import { describe, expect, it } from "vitest";
import {
  emailSchema,
  loginSchema,
  signupSchema,
} from "@/lib/auth/schemas";

describe("auth schemas", () => {
  it("normalizes email addresses", () => {
    expect(emailSchema.parse("  USER@Example.COM ")).toBe("user@example.com");
  });

  it("requires 12 characters for a new password", () => {
    const short = signupSchema.safeParse({
      email: "user@example.com",
      password: "short",
    });
    const valid = signupSchema.safeParse({
      email: "user@example.com",
      password: "a".repeat(12),
    });

    expect(short.success).toBe(false);
    expect(valid.success).toBe(true);
  });

  it("keeps short existing passwords usable for sign-in", () => {
    expect(
      loginSchema.safeParse({
        email: "user@example.com",
        password: "old-password",
      }).success
    ).toBe(true);
  });
});
