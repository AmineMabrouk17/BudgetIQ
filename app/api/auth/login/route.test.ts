// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
  rateLimit: vi.fn(),
  verifyTurnstile: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { signInWithPassword: mocks.signInWithPassword },
  }),
}));

vi.mock("@/lib/rate-limit", () => ({
  rateLimit: (...args: unknown[]) => mocks.rateLimit(...args),
}));

vi.mock("@/lib/turnstile", () => ({
  verifyTurnstileToken: (...args: unknown[]) =>
    mocks.verifyTurnstile(...args),
}));

import { POST } from "@/app/api/auth/login/route";

function request(body: Record<string, unknown>) {
  return new NextRequest("http://localhost/api/auth/login", {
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
  mocks.signInWithPassword.mockResolvedValue({
    data: { session: { access_token: "token" }, user: { id: "user-1" } },
    error: null,
  });
});

describe("POST /api/auth/login", () => {
  it("verifies Turnstile on the server before calling Supabase", async () => {
    mocks.verifyTurnstile.mockResolvedValue({
      ok: false,
      error: "Security check failed.",
      status: 403,
    });

    const response = await POST(
      request({
        email: "user@example.com",
        password: "correct-password",
        turnstileToken: "bad-token",
      })
    );

    expect(response.status).toBe(403);
    expect(mocks.signInWithPassword).not.toHaveBeenCalled();
  });

  it("signs in after rate limit and Turnstile pass", async () => {
    const response = await POST(
      request({
        email: "user@example.com",
        password: "correct-password",
        turnstileToken: "good-token",
      })
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true });
    expect(mocks.signInWithPassword).toHaveBeenCalledWith({
      email: "user@example.com",
      password: "correct-password",
    });
  });

  it("rejects a cross-site origin", async () => {
    const crossSite = new NextRequest("http://localhost/api/auth/login", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "https://evil.example",
      },
      body: JSON.stringify({
        email: "user@example.com",
        password: "correct-password",
      }),
    });

    const response = await POST(crossSite);
    expect(response.status).toBe(403);
    expect(mocks.signInWithPassword).not.toHaveBeenCalled();
  });
});
