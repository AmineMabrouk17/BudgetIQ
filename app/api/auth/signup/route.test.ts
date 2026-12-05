// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  signUp: vi.fn(),
  rateLimit: vi.fn(),
  verifyTurnstile: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { signUp: mocks.signUp },
  }),
}));

vi.mock("@/lib/rate-limit", () => ({
  rateLimit: (...args: unknown[]) => mocks.rateLimit(...args),
}));

vi.mock("@/lib/turnstile", () => ({
  verifyTurnstileToken: (...args: unknown[]) =>
    mocks.verifyTurnstile(...args),
}));

import { POST } from "@/app/api/auth/signup/route";

function request(body: Record<string, unknown>) {
  return new NextRequest("http://localhost/api/auth/signup", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "http://localhost",
    },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.rateLimit.mockResolvedValue({ success: true });
  mocks.verifyTurnstile.mockResolvedValue({ ok: true });
  mocks.signUp.mockResolvedValue({
    data: { user: { id: "user-1" }, session: null },
    error: null,
  });
});

describe("POST /api/auth/signup", () => {
  it("rejects a password shorter than 12 characters before Supabase", async () => {
    const response = await POST(
      request({
        email: "user@example.com",
        password: "elevenchars",
        turnstileToken: "good-token",
      })
    );

    expect(response.status).toBe(400);
    expect(mocks.signUp).not.toHaveBeenCalled();
  });

  it("creates the account with a 12-character password", async () => {
    const response = await POST(
      request({
        email: "user@example.com",
        password: "twelvechars!",
        firstName: "Ada",
        lastName: "Lovelace",
        turnstileToken: "good-token",
      })
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      ok: true,
      needsConfirmation: true,
    });
    expect(mocks.signUp).toHaveBeenCalledWith(
      expect.objectContaining({
        email: "user@example.com",
        options: expect.objectContaining({
          data: { full_name: "Ada Lovelace" },
        }),
      })
    );
  });
});
